/** Static world props in 3D: buildings, facilities, fires, ground piles; and where their taps go. */
import { WORLD_DEF } from '@features/world';
import type { World3d } from '@render/three';
import { CONTENT } from '@app/registry';
import { facilityOptions, fireOptions, groundOptions } from '@app/game/objectMenu';
import type { SceneDeps } from '@app/scenes/WorldScene';

type Props3dWorld = Pick<
  World3d,
  'setBuildings' | 'addFacility' | 'removeFacility' | 'addFire' | 'removeFire' | 'setGroundItems'
>;

/** Pick ids: nodes keep their own id; the rest are prefixed so kinds never collide. */
export const FACILITY_PREFIX = 'facility:';
export const FIRE_PREFIX = 'fire:';
export const GROUND_PREFIX = 'ground:';

export interface Props3d {
  tap(id: string): boolean;
  menu(id: string, x: number, y: number): boolean;
  destroy(): void;
}

export function createProps3d(world: Props3dWorld, deps: SceneDeps): Props3d {
  const facilities = new Map<string, { objectId: string; kind: string }>();
  world.setBuildings(WORLD_DEF.buildings);
  for (const o of CONTENT.objects.values()) {
    facilities.set(FACILITY_PREFIX + o.objectId, o);
    world.addFacility(FACILITY_PREFIX + o.objectId, o.kind, o.x, o.y);
  }

  const fires = new Set<string>();
  let lastFires: unknown = null;
  let lastGround: unknown = null;
  const sync = (): void => {
    const game = deps.store.getState().game;
    if (game.firemaking.fires !== lastFires) {
      lastFires = game.firemaking.fires;
      const live = new Set(game.firemaking.fires.map((f) => f.id));
      for (const id of [...fires]) {
        if (live.has(id)) continue;
        fires.delete(id);
        world.removeFire(FIRE_PREFIX + id);
      }
      for (const f of game.firemaking.fires) {
        if (fires.has(f.id)) continue;
        fires.add(f.id);
        world.addFire(FIRE_PREFIX + f.id, f.tile.x, f.tile.y);
      }
    }
    if (game.ground !== lastGround) {
      lastGround = game.ground;
      world.setGroundItems(
        game.ground.items.map((g) => ({
          id: GROUND_PREFIX + g.id,
          itemId: g.itemId,
          x: g.x,
          y: g.y,
          count: g.qty,
        })),
      );
    }
  };
  sync();
  const unsub = deps.store.subscribe(sync);

  const strip = (id: string, prefix: string): string | null =>
    id.startsWith(prefix) ? id.slice(prefix.length) : null;

  return {
    tap(id) {
      const store = deps.store.getState();
      const ground = strip(id, GROUND_PREFIX);
      if (ground !== null) {
        store.closeMenu();
        store.cancelUse();
        store.takeGroundItem(ground);
        return true;
      }
      const fac = facilities.get(id);
      const fire = strip(id, FIRE_PREFIX);
      if (!fac && fire === null) return false;
      store.closeMenu();
      if (store.useSelection !== null) {
        store.useItemOn({ kind: 'object', id: fac ? fac.objectId : fire! });
      } else if (fac) store.interactFacility(fac.objectId);
      else store.cookOnFire(fire!);
      return true;
    },
    menu(id, x, y) {
      const store = deps.store.getState();
      const ground = strip(id, GROUND_PREFIX);
      if (ground !== null) {
        const item = store.game.ground.items.find((g) => g.id === ground);
        if (!item) return true;
        const name = CONTENT.items.get(item.itemId)?.name ?? item.itemId;
        store.openMenu({ x, y, ...groundOptions(store, item, name) });
        return true;
      }
      const fac = facilities.get(id);
      if (fac) {
        store.openMenu({ x, y, ...facilityOptions(store, fac) });
        return true;
      }
      const fire = strip(id, FIRE_PREFIX);
      if (fire === null) return false;
      store.openMenu({ x, y, ...fireOptions(store, fire) });
      return true;
    },
    destroy() {
      unsub();
      for (const id of facilities.keys()) world.removeFacility(id);
      for (const id of fires) world.removeFire(FIRE_PREFIX + id);
      world.setGroundItems([]);
      world.setBuildings([]);
    },
  };
}

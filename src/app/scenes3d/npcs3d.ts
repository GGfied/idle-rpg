/** NPC figures in 3D: one per world instance with its look; taps run the same Talk/Use as 2D. */
import { getNpcDef } from '@features/npc';
import type { Facing } from '@features/npc';
import type { World3d } from '@render/three';
import { CONTENT } from '@app/registry';
import { npcMenu, npcMenuOptions } from '@app/game/menus';
import type { SceneDeps } from '@app/scenes/WorldScene';

export const NPC_PREFIX = 'npc:';

type Npcs3dWorld = Pick<World3d, 'addFigure' | 'moveFigure' | 'removeFigure' | 'setAnim'>;

/** Yaw for a compass facing (south = +y = 0). */
const FACING_RAD: Readonly<Record<Facing, number>> = {
  south: 0,
  east: Math.PI / 2,
  north: Math.PI,
  west: -Math.PI / 2,
};

/** 3D-only looks per npc def id. TODO: drop the arms_trader entry once its spriteKey has a 2D sprite. */
const LOOK_3D: Readonly<Record<string, string>> = { arms_trader: 'arms_trader' };

export interface Npcs3d {
  tap(id: string): boolean;
  menu(id: string, x: number, y: number): boolean;
  destroy(): void;
}

export function createNpcs3d(world: Npcs3dWorld, deps: SceneDeps): Npcs3d {
  const ids = new Map<string, { spawnId: string; npcId: string }>();
  for (const n of CONTENT.npcs.values()) {
    const def = getNpcDef(n.npcId);
    if (!def) continue;
    const id = NPC_PREFIX + n.spawnId;
    ids.set(id, n);
    world.addFigure(id, LOOK_3D[n.npcId] ?? def.spriteKey);
    world.moveFigure(id, n.x, n.y, FACING_RAD[n.facing] ?? 0);
    world.setAnim(id, 'idle');
  }
  return {
    tap(id) {
      const npc = ids.get(id);
      if (!npc) return false;
      const store = deps.store.getState();
      store.closeMenu();
      if (store.useSelection !== null) store.useItemOn({ kind: 'npc', id: npc.spawnId });
      else store.interactNpc(npc.spawnId);
      return true;
    },
    menu(id, x, y) {
      const npc = ids.get(id);
      if (!npc) return false;
      const store = deps.store.getState();
      store.openMenu({
        x,
        y,
        title: npcMenu(npc.npcId).title,
        options: [...npcMenuOptions(store, npc), { label: 'Cancel', onSelect: () => undefined }],
      });
      return true;
    },
    destroy() {
      for (const id of ids.keys()) world.removeFigure(id);
      ids.clear();
    },
  };
}

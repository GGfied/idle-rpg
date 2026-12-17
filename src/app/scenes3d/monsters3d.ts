/** Monster figures in 3D, driven by a state selector (the game has no monster state yet: default is none). */
import type { World3d } from '@render/three';
import type { AnimState3d } from '@render/three';
import { advanceTrail, renderPosition, startTrail } from '@app/scenes/renderTrail';
import type { Trail } from '@app/scenes/renderTrail';
import type { GameState } from '@app/game/types';
import type { MenuOption } from '@app/store';
import type { SceneDeps } from '@app/scenes/WorldScene';

export const MONSTER_PREFIX = 'mon:';

/** One live monster as the scene needs it. */
export interface MonsterSnap {
  id: string;
  /** Monster def id / name: the renderer picks the body plan from it. */
  kind: string;
  x: number;
  y: number;
  size?: number;
  hp: number;
  maxHp: number;
  inCombat: boolean;
  /** True on the tick it swung. */
  attacked?: boolean;
}

export interface MonsterHooks {
  select(game: GameState): readonly MonsterSnap[];
  attack(id: string): void;
  menu(id: string): { title: string; options: MenuOption[] };
}

export const NO_MONSTERS: MonsterHooks = {
  select: () => [],
  attack: () => undefined,
  menu: () => ({ title: 'Monster', options: [] }),
};

type Monsters3dWorld = Pick<
  World3d,
  'addMonster' | 'moveMonster' | 'removeMonster' | 'setAnim' | 'setHealth' | 'floatText'
>;

export interface Monsters3d {
  /** Per frame: interpolate positions between ticks. */
  frame(): void;
  tap(id: string): boolean;
  menu(id: string, x: number, y: number): boolean;
  destroy(): void;
}

interface Live {
  trail: Trail;
  hp: number;
  facing: number;
  anim: AnimState3d | null;
}

export function createMonsters3d(
  world: Monsters3dWorld,
  deps: SceneDeps,
  hooks: MonsterHooks = NO_MONSTERS,
): Monsters3d {
  const live = new Map<string, Live>();
  const sync = (): void => {
    const st = deps.store.getState();
    const snaps = hooks.select(st.game);
    const seen = new Set<string>();
    for (const m of snaps) {
      const pid = MONSTER_PREFIX + m.id;
      seen.add(pid);
      let l = live.get(pid);
      if (!l) {
        world.addMonster(pid, m.kind, m.x, m.y, m.size ?? 1);
        l = { trail: startTrail(m, deps.tick()), hp: m.hp, facing: 0, anim: null };
        live.set(pid, l);
      }
      const before = l.trail;
      l.trail = advanceTrail(before, m, deps.tick());
      const sx = l.trail.to.x - l.trail.from.x;
      const sy = l.trail.to.y - l.trail.from.y;
      if (l.trail !== before && (sx !== 0 || sy !== 0)) l.facing = Math.atan2(sx, sy);
      const next: AnimState3d =
        m.hp <= 0
          ? 'death'
          : m.hp < l.hp
            ? 'hit'
            : m.attacked
              ? 'attack'
              : sx !== 0 || sy !== 0
                ? 'walk'
                : 'idle';
      // One-shots replay on every event; looping states only on change.
      if (next !== l.anim || next === 'hit' || next === 'attack') world.setAnim(pid, next);
      if (m.hp < l.hp && st.prefs.visuals.vfx !== 'off')
        world.floatText(pid, String(l.hp - m.hp), '#ff4040');
      l.anim = next;
      l.hp = m.hp;
      world.setHealth(pid, m.hp < m.maxHp || m.inCombat ? Math.max(0, m.hp / m.maxHp) : null);
    }
    for (const pid of [...live.keys()]) {
      if (seen.has(pid)) continue;
      world.removeMonster(pid);
      live.delete(pid);
    }
  };
  sync();
  const unsub = deps.store.subscribe(sync);

  return {
    frame() {
      const a = deps.alpha();
      for (const [pid, l] of live) {
        const p = renderPosition(l.trail, a);
        world.moveMonster(pid, p.x, p.y, l.facing);
      }
    },
    tap(id) {
      if (!live.has(id)) return false;
      deps.store.getState().closeMenu();
      hooks.attack(id.slice(MONSTER_PREFIX.length));
      return true;
    },
    menu(id, x, y) {
      if (!live.has(id)) return false;
      const m = hooks.menu(id.slice(MONSTER_PREFIX.length));
      deps.store.getState().openMenu({
        x,
        y,
        title: m.title,
        options: [...m.options, { label: 'Cancel', onSelect: () => undefined }],
      });
      return true;
    },
    destroy() {
      unsub();
      for (const pid of live.keys()) world.removeMonster(pid);
      live.clear();
    },
  };
}

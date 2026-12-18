/** 2D monster views: spawn/despawn/interpolate from game state, swings and hits from combat events, tap + menu. */
import type { Tile } from '@core/contracts';
import { facingFromStep, facingIsBack, facingIsLeft } from '@render/animation';
import { advanceTrail, renderPosition, startTrail } from '@app/scenes/renderTrail';
import type { Trail } from '@app/scenes/renderTrail';
import type { MonsterSnap } from '@app/game/monsterSnaps';
import type { MenuOption } from '@app/store';
import type { SceneDeps } from '@app/scenes/WorldScene';

export const MONSTER_DEATH_MS = 1500;

type MonsterAnimName = 'idle' | 'walk' | 'attack' | 'hit' | 'death';

/** The slice of the render MonsterView this module drives (fakes implement it in tests). */
export interface MonsterViewLike {
  readonly anim: string;
  setWorldPosition(x: number, y: number): void;
  setFacing(left: boolean): void;
  setBackView(back: boolean): void;
  playAnim(anim: MonsterAnimName): void;
  update(dtMs: number): void;
  setHealth(frac: number | null): void;
  setLabel(text: string, color?: string): void;
  hitBounds(tileCentre: { x: number; y: number }): { x: number; y: number; w: number; h: number };
  destroy(): void;
}

export interface MonsterViewsOptions {
  deps: SceneDeps;
  create(opts: {
    id: string;
    modelKey: string;
    size?: number;
    x: number;
    y: number;
  }): MonsterViewLike;
  select(game: ReturnType<SceneDeps['store']['getState']>['game']): readonly MonsterSnap[];
  attack(id: string): void;
  menu(id: string): { title: string; options: MenuOption[] };
  tileToWorld(x: number, y: number): { x: number; y: number };
  /** Labels show unless Show HUD is off. */
  labelsOn(): boolean;
  /** The player swung at a monster this tick (optional: the pose is driven from combatPose now). */
  onPlayerSwing?(): void;
  now?: () => number;
}

export interface MonsterViews {
  frame(dtMs: number): void;
  /** Topmost monster whose drawn bounds hold the world point, or null. */
  hitAt(wx: number, wy: number): string | null;
  tap(id: string): void;
  /** World px of a live monster's feet (interpolated), or null. */
  feetOf(id: string): { x: number; y: number } | null;
  menu(id: string, x: number, y: number): void;
  destroy(): void;
}

interface Live {
  view: MonsterViewLike | null;
  trail: Trail;
  left: boolean;
  back: boolean;
  base: 'idle' | 'walk' | 'death';
  diedAt: number | null;
  snap: MonsterSnap;
  plate: string | null;
}

export function createMonsterViews(o: MonsterViewsOptions): MonsterViews {
  const { deps } = o;
  const now = o.now ?? ((): number => performance.now());
  const live = new Map<string, Live>();

  const spawn = (m: MonsterSnap, l?: Live): Live => {
    const p = o.tileToWorld(m.x, m.y);
    const view = o.create({ id: m.id, modelKey: m.kind, size: m.size, x: p.x, y: p.y });
    return {
      view,
      trail: startTrail(m, deps.tick()),
      left: l?.left ?? false,
      back: l?.back ?? false,
      base: 'idle',
      diedAt: null,
      snap: m,
      plate: null,
    };
  };

  const plate = (l: Live): void => {
    if (!l.view) return;
    const text = o.labelsOn() && !l.snap.dead ? (l.snap.label ?? '') : '';
    if (text === l.plate) return;
    l.plate = text;
    l.view.setLabel(text, l.snap.labelColor);
  };

  const sync = (): void => {
    const seen = new Set<string>();
    for (const m of o.select(deps.store.getState().game)) {
      seen.add(m.id);
      let l = live.get(m.id);
      // A gone (died + removed) view comes back when the instance is alive again (respawn).
      if (!l || (!l.view && !m.dead) || (l.view && l.diedAt !== null && !m.dead)) {
        l?.view?.destroy();
        l = spawn(m, l);
        live.set(m.id, l);
      }
      l.snap = m;
      if (!l.view) continue;
      const before = l.trail;
      l.trail = advanceTrail(before, m, deps.tick());
      const sx = l.trail.to.x - l.trail.from.x;
      const sy = l.trail.to.y - l.trail.from.y;
      if (l.trail !== before && (sx !== 0 || sy !== 0)) {
        const f = facingFromStep(sx, sy);
        l.left = facingIsLeft(f, l.left);
        l.back = facingIsBack(f);
        l.view.setFacing(l.left);
        l.view.setBackView(l.back);
      }
      if (m.dead) {
        if (l.diedAt === null) l.diedAt = now();
        l.base = 'death';
      } else {
        l.diedAt = null;
        l.base = sx !== 0 || sy !== 0 ? 'walk' : 'idle';
      }
      l.view.setHealth(
        !m.dead && (m.hp < m.maxHp || m.inCombat) ? Math.max(0, m.hp / m.maxHp) : null,
      );
      plate(l);
    }
    for (const [id, l] of [...live]) {
      if (seen.has(id)) continue;
      l.view?.destroy();
      live.delete(id);
    }
  };
  sync();
  const unsub = deps.store.subscribe(sync);

  const offEvents = deps.onEvents((events) => {
    for (const e of events) {
      if (e.type !== 'attackStarted' && e.type !== 'hitLanded' && e.type !== 'missed') continue;
      if (e.attacker.kind === 'monster') live.get(e.attacker.id)?.view?.playAnim('attack');
      else if (e.defender.kind === 'monster') o.onPlayerSwing?.();
      if (e.type === 'hitLanded' && e.defender.kind === 'monster') {
        const l = live.get(e.defender.id);
        if (l?.view && l.diedAt === null) l.view.playAnim('hit');
      }
    }
  });

  return {
    frame(dtMs) {
      const a = deps.alpha();
      const t = now();
      for (const l of live.values()) {
        if (!l.view) continue;
        if (l.diedAt !== null && t - l.diedAt >= MONSTER_DEATH_MS) {
          l.view.destroy();
          l.view = null;
          l.plate = null;
          continue;
        }
        const looping = l.view.anim === 'idle' || l.view.anim === 'walk';
        if (l.base === 'death' || (looping && l.view.anim !== l.base)) l.view.playAnim(l.base);
        const p = renderPosition(l.trail, a);
        const w = o.tileToWorld(p.x, p.y);
        l.view.setWorldPosition(w.x, w.y);
        plate(l);
        l.view.update(dtMs);
      }
    },
    hitAt(wx, wy) {
      let best: { id: string; y: number } | null = null;
      for (const [id, l] of live) {
        if (!l.view || l.snap.dead) continue;
        const centre: Tile = renderPosition(l.trail, deps.alpha());
        const w = o.tileToWorld(centre.x, centre.y);
        const b = l.view.hitBounds(w);
        if (wx < b.x || wx > b.x + b.w || wy < b.y || wy > b.y + b.h) continue;
        if (!best || w.y > best.y) best = { id, y: w.y };
      }
      return best?.id ?? null;
    },
    feetOf(id) {
      const l = live.get(id);
      if (!l?.view) return null;
      const p = renderPosition(l.trail, deps.alpha());
      return o.tileToWorld(p.x, p.y);
    },
    tap(id) {
      deps.store.getState().closeMenu();
      o.attack(id);
    },
    menu(id, x, y) {
      const m = o.menu(id);
      deps.store.getState().openMenu({
        x,
        y,
        title: m.title,
        options: [...m.options, { label: 'Cancel', onSelect: () => undefined }],
      });
    },
    destroy() {
      unsub();
      offEvents();
      for (const l of live.values()) l.view?.destroy();
      live.clear();
    },
  };
}

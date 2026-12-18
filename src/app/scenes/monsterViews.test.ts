import { describe, expect, it, vi } from 'vitest';
import type { MonsterSnap } from '@app/game/monsterSnaps';
import type { SceneDeps } from '@app/scenes/WorldScene';
import { createMonsterViews, MONSTER_DEATH_MS } from './monsterViews';
import type { MonsterViewLike } from './monsterViews';

const ME = { kind: 'player' } as const;
const G1 = { kind: 'monster', id: 'g1' } as const;

function fakeView() {
  const v = {
    anim: 'idle',
    setWorldPosition: vi.fn(),
    setFacing: vi.fn(),
    setBackView: vi.fn(),
    playAnim: vi.fn((a: string) => {
      v.anim = a;
    }),
    update: vi.fn(),
    setHealth: vi.fn(),
    setLabel: vi.fn(),
    hitBounds: (c: { x: number; y: number }) => ({ x: c.x - 10, y: c.y - 20, w: 20, h: 28 }),
    destroy: vi.fn(),
  };
  return v;
}

function setup() {
  const first: MonsterSnap = {
    id: 'g1',
    kind: 'goblin',
    x: 4,
    y: 5,
    size: 1,
    hp: 5,
    maxHp: 5,
    inCombat: false,
    label: 'Goblin (level 5)',
    labelColor: '#ffff40',
  };
  let mons: MonsterSnap[] = [first];
  const subs: Array<() => void> = [];
  let onEv: (e: unknown[]) => void = () => undefined;
  let tick = 0;
  let t = 0;
  const store = {
    closeMenu: vi.fn(),
    openMenu: vi.fn(),
    game: {},
    prefs: { hud: { hidden: false } },
  };
  const deps = {
    store: { getState: () => store, subscribe: (f: () => void) => (subs.push(f), () => undefined) },
    tick: () => tick,
    alpha: () => 1,
    onEvents: (cb: (e: unknown[]) => void) => ((onEv = cb), () => undefined),
  } as unknown as SceneDeps;
  const views: ReturnType<typeof fakeView>[] = [];
  const create = vi.fn((_o: unknown) => {
    const v = fakeView();
    views.push(v);
    return v as unknown as MonsterViewLike;
  });
  const attack = vi.fn();
  const onPlayerSwing = vi.fn();
  let labels = true;
  const mv = createMonsterViews({
    deps,
    create,
    select: () => mons,
    attack,
    menu: () => ({ title: 'Goblin', options: [{ label: 'Attack Goblin', onSelect: attack }] }),
    tileToWorld: (x, y) => ({ x: x * 10, y: y * 10 }),
    labelsOn: () => labels,
    onPlayerSwing,
    now: () => t,
  });
  const update = (next: MonsterSnap[]): void => {
    mons = next;
    tick++;
    subs.forEach((f) => f());
  };
  return {
    mv,
    views,
    create,
    attack,
    onPlayerSwing,
    store,
    first,
    update,
    emit: (e: unknown[]) => onEv(e),
    time: (n: number) => (t = n),
    setLabels: (on: boolean) => (labels = on),
  };
}

describe('monsterViews (2D)', () => {
  it('creates a view per instance with modelKey and size at its tile', () => {
    const s = setup();
    expect(s.create).toHaveBeenCalledWith({ id: 'g1', modelKey: 'goblin', size: 1, x: 40, y: 50 });
    expect(s.views[0]!.setLabel).toHaveBeenCalledWith('Goblin (level 5)', '#ffff40');
  });

  it('walks while moving and shows the HP bar when damaged', () => {
    const s = setup();
    s.update([{ ...s.first, x: 5, hp: 3 }]);
    s.mv.frame(16);
    expect(s.views[0]!.playAnim).toHaveBeenLastCalledWith('walk');
    expect(s.views[0]!.setHealth).toHaveBeenLastCalledWith(0.6);
  });

  it('tap attacks; long-press opens the menu with Cancel; hit tests respect bounds', () => {
    const s = setup();
    s.mv.frame(16);
    expect(s.mv.hitAt(40, 40)).toBe('g1');
    expect(s.mv.hitAt(400, 400)).toBeNull();
    s.mv.tap('g1');
    expect(s.attack).toHaveBeenCalledWith('g1');
    s.mv.menu('g1', 3, 4);
    const m = s.store.openMenu.mock.calls[0]![0] as { options: { label: string }[] };
    expect(m.options.map((o) => o.label)).toEqual(['Attack Goblin', 'Cancel']);
  });

  it('a monster swing plays attack; a hit on it plays hit; a player swing calls back', () => {
    const s = setup();
    s.emit([{ type: 'hitLanded', attacker: G1, defender: ME, damage: 1 }]);
    expect(s.views[0]!.playAnim).toHaveBeenLastCalledWith('attack');
    s.emit([{ type: 'hitLanded', attacker: ME, defender: G1, damage: 2 }]);
    expect(s.views[0]!.playAnim).toHaveBeenLastCalledWith('hit');
    expect(s.onPlayerSwing).toHaveBeenCalledTimes(1);
  });

  it('death plays death, destroys after the delay, respawn adds a new view', () => {
    const s = setup();
    s.update([{ ...s.first, hp: 0, dead: true }]);
    s.mv.frame(16);
    expect(s.views[0]!.playAnim).toHaveBeenLastCalledWith('death');
    s.time(MONSTER_DEATH_MS - 1);
    s.mv.frame(16);
    expect(s.views[0]!.destroy).not.toHaveBeenCalled();
    s.time(MONSTER_DEATH_MS);
    s.mv.frame(16);
    expect(s.views[0]!.destroy).toHaveBeenCalledTimes(1);
    s.update([s.first]);
    expect(s.views).toHaveLength(2);
  });

  it('the Show HUD pref hides labels', () => {
    const s = setup();
    s.setLabels(false);
    s.update([{ ...s.first }]);
    expect(s.views[0]!.setLabel).toHaveBeenLastCalledWith('', '#ffff40');
  });
});

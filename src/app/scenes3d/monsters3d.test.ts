import { describe, expect, it, vi } from 'vitest';
import type { SceneDeps } from '@app/scenes/WorldScene';
import { createMonsters3d } from './monsters3d';
import type { MonsterSnap } from './monsters3d';

function setup() {
  let mons: MonsterSnap[] = [
    { id: 'g1', kind: 'goblin', x: 4, y: 5, size: 1, hp: 5, maxHp: 5, inCombat: false },
  ];
  const subs: Array<() => void> = [];
  let tick = 0;
  const store = {
    closeMenu: vi.fn(),
    openMenu: vi.fn(),
    game: {},
    prefs: { visuals: { vfx: 'on' } },
  };
  const deps = {
    store: { getState: () => store, subscribe: (f: () => void) => (subs.push(f), () => undefined) },
    tick: () => tick,
    alpha: () => 1,
  } as unknown as SceneDeps;
  const world = {
    addMonster: vi.fn(),
    moveMonster: vi.fn(),
    removeMonster: vi.fn(),
    setAnim: vi.fn(),
    setHealth: vi.fn(),
    floatText: vi.fn(),
  };
  const attack = vi.fn();
  const m = createMonsters3d(world, deps, {
    select: () => mons,
    attack,
    menu: () => ({ title: 'Goblin', options: [{ label: 'Attack Goblin', onSelect: attack }] }),
  });
  const update = (next: MonsterSnap[]): void => {
    mons = next;
    tick++;
    subs.forEach((f) => f());
  };
  return { world, m, attack, update, store, first: mons[0]! };
}

describe('monsters3d', () => {
  it('adds a monster with its kind, size and no HP bar at full health', () => {
    const s = setup();
    expect(s.world.addMonster).toHaveBeenCalledWith('mon:g1', 'goblin', 4, 5, 1);
    expect(s.world.setHealth).toHaveBeenLastCalledWith('mon:g1', null);
  });

  it('a hit floats the damage over the monster', () => {
    const s = setup();
    s.update([{ ...s.first, hp: 3 }]);
    expect(s.world.floatText).toHaveBeenCalledWith('mon:g1', '2', '#ff4040');
  });

  it('tap attacks it', () => {
    const s = setup();
    expect(s.m.tap('mon:g1')).toBe(true);
    expect(s.attack).toHaveBeenCalledWith('g1');
    expect(s.m.tap('npc:x')).toBe(false);
  });

  it('long-press opens its menu', () => {
    const s = setup();
    s.m.menu('mon:g1', 1, 2);
    expect(s.store.openMenu.mock.calls[0]![0].title).toBe('Goblin');
  });

  it('damage shows the HP fraction and plays hit', () => {
    const s = setup();
    s.update([{ ...s.first, hp: 2 }]);
    expect(s.world.setHealth).toHaveBeenLastCalledWith('mon:g1', 0.4);
    expect(s.world.setAnim).toHaveBeenLastCalledWith('mon:g1', 'hit');
  });

  it('death plays death; a vanished monster is removed', () => {
    const s = setup();
    s.update([{ ...s.first, hp: 0 }]);
    expect(s.world.setAnim).toHaveBeenLastCalledWith('mon:g1', 'death');
    s.update([]);
    expect(s.world.removeMonster).toHaveBeenCalledWith('mon:g1');
  });

  it('a step walks it, then it idles', () => {
    const s = setup();
    s.update([{ ...s.first, x: 5 }]);
    expect(s.world.setAnim).toHaveBeenLastCalledWith('mon:g1', 'walk');
    s.update([{ ...s.first, x: 5 }]);
    expect(s.world.setAnim).toHaveBeenLastCalledWith('mon:g1', 'idle');
    s.m.frame();
    expect(s.world.moveMonster).toHaveBeenCalled();
  });
});

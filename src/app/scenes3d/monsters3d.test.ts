import { describe, expect, it, vi } from 'vitest';
import type { SceneDeps } from '@app/scenes/WorldScene';
import { createMonsters3d, DEATH_MS, SPLAT_HIT, SPLAT_MISS } from './monsters3d';
import type { MonsterSnap } from './monsters3d';

const ME = { kind: 'player' } as const;
const G1 = { kind: 'monster', id: 'g1' } as const;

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
    label: 'Goblin (level 2)',
    labelColor: '#40ff40',
  };
  let mons: MonsterSnap[] = [first];
  const subs: Array<() => void> = [];
  let onEv: (e: unknown[]) => void = () => undefined;
  let tick = 0;
  let t = 0;
  const store = {
    closeMenu: vi.fn(),
    openMenu: vi.fn(),
    game: { movement: { position: { x: 0, y: 0 } } },
    prefs: { visuals: { vfx: 'on' }, hud: { hidden: false } },
  };
  const deps = {
    store: { getState: () => store, subscribe: (f: () => void) => (subs.push(f), () => undefined) },
    tick: () => tick,
    alpha: () => 1,
    onEvents: (cb: (e: unknown[]) => void) => ((onEv = cb), () => undefined),
  } as unknown as SceneDeps;
  const world = {
    addMonster: vi.fn(),
    moveMonster: vi.fn(),
    removeMonster: vi.fn(),
    setAnim: vi.fn(),
    setHealth: vi.fn(),
    floatText: vi.fn(),
    setLabel: vi.fn(),
  };
  const attack = vi.fn();
  const m = createMonsters3d(
    world,
    deps,
    {
      select: () => mons,
      attack,
      menu: () => ({ title: 'Goblin', options: [{ label: 'Attack Goblin', onSelect: attack }] }),
    },
    () => t,
  );
  const update = (next: MonsterSnap[]): void => {
    mons = next;
    tick++;
    subs.forEach((f) => f());
  };
  return {
    world,
    m,
    attack,
    update,
    store,
    first,
    emit: (e: unknown[]) => onEv(e),
    time: (v: number) => (t = v),
  };
}

describe('monsters3d', () => {
  it('adds a monster with its kind, size, nameplate and no HP bar at full health', () => {
    const s = setup();
    expect(s.world.addMonster).toHaveBeenCalledWith('mon:g1', 'goblin', 4, 5, 1);
    expect(s.world.setHealth).toHaveBeenLastCalledWith('mon:g1', null);
    expect(s.world.setLabel).toHaveBeenCalledWith('mon:g1', 'Goblin (level 2)', {
      color: '#40ff40',
    });
  });

  it('Show HUD off hides the nameplate', () => {
    const s = setup();
    s.store.prefs.hud.hidden = true;
    s.update([s.first]);
    expect(s.world.setLabel).toHaveBeenLastCalledWith('mon:g1', null, { color: '#40ff40' });
  });

  it('tap attacks it', () => {
    const s = setup();
    expect(s.m.tap('mon:g1')).toBe(true);
    expect(s.attack).toHaveBeenCalledWith('g1');
    expect(s.m.tap('npc:x')).toBe(false);
  });

  it('tapNear: a ground tap on or beside the drawn monster attacks it; a far tap does not', () => {
    const s = setup();
    expect(s.m.tapNear({ x: 4, y: 6 })).toBe(true);
    expect(s.attack).toHaveBeenCalledWith('g1');
    s.attack.mockClear();
    expect(s.m.tapNear({ x: 7, y: 5 })).toBe(false);
    expect(s.m.tapNear({ x: 6, y: 7 })).toBe(false);
    expect(s.attack).not.toHaveBeenCalled();
  });

  it('long-press opens its menu with Cancel', () => {
    const s = setup();
    s.m.menu('mon:g1', 1, 2);
    const o = s.store.openMenu.mock.calls[0]![0];
    expect(o.title).toBe('Goblin');
    expect(o.options.map((x: { label: string }) => x.label)).toEqual(['Attack Goblin', 'Cancel']);
  });

  it('a landed hit plays hit and a red splat, with the HP bar', () => {
    const s = setup();
    s.update([{ ...s.first, hp: 2 }]);
    s.emit([{ type: 'hitLanded', attacker: ME, defender: G1, damage: 3 }]);
    expect(s.world.setHealth).toHaveBeenLastCalledWith('mon:g1', 0.4);
    expect(s.world.setAnim).toHaveBeenLastCalledWith('mon:g1', 'hit');
    expect(s.world.floatText).toHaveBeenCalledWith('mon:g1', '3', SPLAT_HIT, { splat: 'hit' });
  });

  it('a miss splats a blue 0 on the monster and on the player', () => {
    const s = setup();
    s.emit([{ type: 'missed', attacker: ME, defender: G1 }]);
    s.emit([{ type: 'missed', attacker: G1, defender: ME }]);
    expect(s.world.floatText).toHaveBeenCalledWith('mon:g1', '0', SPLAT_MISS, { splat: 'miss' });
    expect(s.world.floatText).toHaveBeenCalledWith('player', '0', SPLAT_MISS, { splat: 'miss' });
  });

  it('the monster swinging plays attack, then returns to idle', () => {
    const s = setup();
    s.emit([{ type: 'hitLanded', attacker: G1, defender: ME, damage: 1 }]);
    expect(s.world.setAnim).toHaveBeenLastCalledWith('mon:g1', 'attack');
    s.time(1000);
    s.m.frame();
    expect(s.world.setAnim).toHaveBeenLastCalledWith('mon:g1', 'idle');
  });

  it('the monster swing is not cut off before the render one-shot (0.7 s) finishes', () => {
    const s = setup();
    s.emit([{ type: 'hitLanded', attacker: G1, defender: ME, damage: 1 }]);
    s.time(720);
    s.m.frame();
    expect(s.world.setAnim).toHaveBeenLastCalledWith('mon:g1', 'attack');
    s.time(820);
    s.m.frame();
    expect(s.world.setAnim).toHaveBeenLastCalledWith('mon:g1', 'idle');
  });

  it('death plays death, removes after the delay, and a respawn adds it again', () => {
    const s = setup();
    s.update([{ ...s.first, hp: 0, dead: true }]);
    expect(s.world.setAnim).toHaveBeenLastCalledWith('mon:g1', 'death');
    s.m.frame();
    expect(s.world.removeMonster).not.toHaveBeenCalled();
    s.time(DEATH_MS + 1);
    s.m.frame();
    expect(s.world.removeMonster).toHaveBeenCalledWith('mon:g1');
    s.update([{ ...s.first, x: 6 }]);
    expect(s.world.addMonster).toHaveBeenCalledTimes(2);
    expect(s.world.addMonster).toHaveBeenLastCalledWith('mon:g1', 'goblin', 6, 5, 1);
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

  it('a monster in combat turns (damped) to face the player, standing still', () => {
    const s = setup();
    s.update([{ ...s.first, inCombat: true }]); // goblin at (4,5), player at (0,0)
    for (let i = 0; i < 40; i++) {
      s.time(i * 20);
      s.m.frame();
    }
    const want = Math.atan2(-4, -5);
    const last = s.world.moveMonster.mock.calls.at(-1)!;
    expect(last[3]).toBeCloseTo(want, 5);
    // Damped: the first frame after the order has not snapped there yet.
    expect(Math.abs(s.world.moveMonster.mock.calls[1]![3] - want)).toBeGreaterThan(0.5);
  });

  it('out of combat it keeps its facing', () => {
    const s = setup();
    for (let i = 0; i < 10; i++) {
      s.time(i * 20);
      s.m.frame();
    }
    expect(s.world.moveMonster.mock.calls.at(-1)![3]).toBe(0);
  });
});

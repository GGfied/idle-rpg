import { walkPlayback, runPlayback } from '@render/three';
import { describe, expect, it, vi } from 'vitest';
import { newGame } from '@app/game/newGame';
import { CONTENT } from '@app/registry';
import type { SceneDeps } from '@app/scenes/WorldScene';
import { createPlayer3d } from './player3d';

const tree = [...CONTENT.trees.values()][0]!;

function setup(animations: 'on' | 'reduced' | 'off' = 'on') {
  const g = newGame(CONTENT);
  let state: Record<string, unknown> = {
    game: g,
    prefs: { playerLook: 'player', visuals: { vfx: 'on', animations } },
  };
  const subs: Array<() => void> = [];
  let onEv: (e: unknown[]) => void = () => undefined;
  const deps = {
    store: { getState: () => state, subscribe: (f: () => void) => (subs.push(f), () => undefined) },
    onEvents: (cb: (e: unknown[]) => void) => ((onEv = cb), () => undefined),
  } as unknown as SceneDeps;
  const world = {
    addFigure: vi.fn(),
    removeFigure: vi.fn(),
    setAnim: vi.fn(),
    setHealth: vi.fn(),
    setMotionLevel: vi.fn(),
    setEquipment: vi.fn(),
    setPrayers: vi.fn(),
  };
  let t = 0;
  const player = createPlayer3d(world, deps, () => t);
  const set = (patch: Record<string, unknown>): void => {
    state = { ...state, ...patch };
    subs.forEach((f) => f());
  };
  const game = (patch: Record<string, unknown>): void =>
    set({ game: { ...(state.game as object), ...patch } });
  return {
    world,
    player,
    set,
    game,
    g,
    emit: (e: unknown[]) => onEv(e),
    time: (v: number) => (t = v),
  };
}
const anims = (w: { setAnim: ReturnType<typeof vi.fn> }): string[] =>
  w.setAnim.mock.calls.map((c) => c[1] as string);

describe('player3d', () => {
  it('walk and run pass a ground-speed playback arg (1 tile/tick vs 2)', () => {
    const s = setup();
    s.player.frame(true, 1);
    const walk = s.world.setAnim.mock.calls[0]!;
    expect(walk.slice(0, 2)).toEqual(['player', 'walk']);
    expect(walk[2]).toBeCloseTo(walkPlayback(1 / 0.6));
    s.game({ movement: { ...s.g.movement, running: true } });
    s.player.frame(true, 2);
    expect(s.world.setAnim.mock.calls[1]![2]).toBeCloseTo(runPlayback(2 / 0.6));
  });

  it('adds the figure by its string look id and holds a swing for the realistic length', () => {
    const s = setup();
    expect(s.world.addFigure).toHaveBeenCalledWith('player', 'player');
    s.emit([
      { type: 'missed', attacker: { kind: 'player' }, defender: { kind: 'monster', id: 'g' } },
    ]);
    s.time(860);
    s.player.frame(false);
    expect(anims(s.world)).toEqual(['attack']);
  });

  it('adds the figure with the look from prefs', () => {
    const s = setup();
    expect(s.world.addFigure).toHaveBeenCalledWith('player', expect.anything());
  });

  it('walking sets walk, then idle on arrival', () => {
    const s = setup();
    s.player.frame(true);
    s.player.frame(true);
    s.player.frame(false);
    expect(anims(s.world)).toEqual(['walk', 'idle']);
  });

  it('running sets run', () => {
    const s = setup();
    s.game({ movement: { ...s.g.movement, running: true } });
    s.player.frame(true);
    expect(anims(s.world)).toEqual(['run']);
  });

  it('chopping a tree sets chop', () => {
    const s = setup();
    s.game({
      gathering: {
        ...s.g.gathering,
        session: { nodeId: tree.nodeId, defId: tree.defId, cooldown: 3 },
      },
    });
    s.player.frame(false);
    expect(anims(s.world)).toEqual(['chop']);
  });

  it('Animations pref Off sets motion level off live', () => {
    const s = setup('on');
    expect(s.world.setMotionLevel).toHaveBeenLastCalledWith('on');
    s.set({ prefs: { playerLook: 'player', visuals: { vfx: 'on', animations: 'off' } } });
    expect(s.world.setMotionLevel).toHaveBeenLastCalledWith('off');
  });

  it('switching the look pref re-adds the figure', () => {
    const s = setup();
    s.set({ prefs: { playerLook: 'player_f', visuals: { vfx: 'on', animations: 'on' } } });
    expect(s.world.removeFigure).toHaveBeenCalledWith('player');
    expect(s.world.addFigure).toHaveBeenCalledTimes(2);
  });

  it('damage shows the HP bar and plays hit, then the base state resumes', () => {
    const s = setup();
    s.emit([{ type: 'hpChanged', current: 10, max: 10 }]);
    s.emit([{ type: 'hpChanged', current: 6, max: 10 }]);
    expect(s.world.setHealth).toHaveBeenLastCalledWith('player', 0.6);
    expect(anims(s.world)).toEqual(['hit']);
    s.time(100);
    s.player.frame(false);
    expect(anims(s.world)).toEqual(['hit']);
    s.time(600);
    s.player.frame(false);
    expect(anims(s.world)).toEqual(['hit', 'idle']);
  });

  it('death plays death and holds it', () => {
    const s = setup();
    s.emit([{ type: 'hpChanged', current: 0, max: 10 }]);
    s.player.frame(true);
    expect(anims(s.world)).toEqual(['death']);
  });

  it('the swing holds for the full 0.7 s render one-shot before the base pose returns', () => {
    const s = setup();
    const me = { kind: 'player' };
    const mon = { kind: 'monster', id: 'g1' };
    s.time(0);
    s.emit([{ type: 'hitLanded', attacker: me, defender: mon, damage: 2 }]);
    s.time(720);
    s.player.frame(false);
    expect(anims(s.world)).toEqual(['attack']);
    s.time(900);
    s.player.frame(false);
    expect(anims(s.world)).toEqual(['attack', 'idle']);
  });

  it('the players swing plays attack, a monster swing does not', () => {
    const s = setup();
    const me = { kind: 'player' } as const;
    const mon = { kind: 'monster', id: 'g1' } as const;
    s.emit([{ type: 'hitLanded', attacker: me, defender: mon, damage: 2 }]);
    expect(s.world.setAnim).toHaveBeenLastCalledWith('player', 'attack');
    s.emit([{ type: 'missed', attacker: me, defender: mon }]);
    expect(anims(s.world).filter((a) => a === 'attack')).toHaveLength(2);
    s.emit([{ type: 'missed', attacker: mon, defender: me }]);
    expect(anims(s.world).filter((a) => a === 'attack')).toHaveLength(2);
  });

  it('sends worn gear on add and when equipment changes (null on unequip)', () => {
    const t = setup();
    expect(t.world.setEquipment).toHaveBeenCalledTimes(1);
    const worn = (t.g as { equipment: object }).equipment;
    t.game({ equipment: { ...worn, weapon: 'bronze_sword' } });
    expect(t.world.setEquipment).toHaveBeenLastCalledWith(
      'player',
      expect.objectContaining({ weapon: 'bronze_sword' }),
    );
    t.game({ equipment: { ...worn, neck: 'amulet', cape: 'red_cape', ring: 'gold_ring' } });
    expect(t.world.setEquipment).toHaveBeenLastCalledWith(
      'player',
      expect.objectContaining({ neck: 'amulet', cape: 'red_cape', ring: 'gold_ring' }),
    );
    t.game({ equipment: { ...worn, ammo: 'bronze_arrow', ammoCount: 5 } });
    expect(t.world.setEquipment).toHaveBeenLastCalledWith(
      'player',
      expect.objectContaining({ ammo: 'bronze_arrow' }),
    );
    t.game({ equipment: { ...worn, weapon: null } });
    expect(t.world.setEquipment).toHaveBeenLastCalledWith(
      'player',
      expect.objectContaining({ weapon: null }),
    );
  });
});

describe('player3d prayers', () => {
  it('sends the active set to the world when it changes, and again after a look rebuild', () => {
    const { world, game, set, g } = setup();
    world.setPrayers.mockClear();
    game({ activePrayers: { active: ['oak_arm', 'stone_ward'], drainAcc: 0 } });
    expect(world.setPrayers).toHaveBeenLastCalledWith('player', ['oak_arm', 'stone_ward']);
    const calls = world.setPrayers.mock.calls.length;
    game({ chat: [] });
    expect(world.setPrayers.mock.calls.length).toBe(calls);
    set({ prefs: { playerLook: 'player_f', visuals: { vfx: 'on', animations: 'on' } } });
    expect(world.addFigure).toHaveBeenLastCalledWith('player', 'player_f');
    expect(world.setPrayers).toHaveBeenLastCalledWith('player', ['oak_arm', 'stone_ward']);
    game({ activePrayers: g.activePrayers });
    expect(world.setPrayers).toHaveBeenLastCalledWith('player', []);
  });
});

import { describe, expect, it, vi } from 'vitest';
import { getNpcDef } from '@features/npc';
import { skillColor } from '@core/progression';
import { CONTENT } from '@app/registry';
import type { SceneDeps } from '@app/scenes/WorldScene';
import { createFeedbackWiring } from './feedback3d';

const npc = [...CONTENT.npcs.values()][0]!;

function setup(prefs: Record<string, unknown> = {}) {
  const state = {
    prefs: {
      hud: { hidden: false },
      visuals: { vfx: 'on' },
      notifications: { xpDrops: true },
      ...prefs,
    },
  };
  const subs: Array<() => void> = [];
  let emit: (e: unknown[]) => void = () => undefined;
  const deps = {
    store: {
      getState: () => state,
      subscribe: (f: () => void) => (subs.push(f), () => undefined),
    },
    onEvents: (cb: (e: unknown[]) => void) => ((emit = cb), () => undefined),
  } as unknown as SceneDeps;
  const world = {
    setLabel: vi.fn(),
    showClickMarker: vi.fn(),
    floatText: vi.fn(),
    burst: vi.fn(),
  };
  const fb = createFeedbackWiring(world, deps);
  return {
    world,
    fb,
    emit: (e: unknown[]) => emit(e),
    state,
    notify: () => subs.forEach((f) => f()),
  };
}

describe('feedback3d wiring', () => {
  it('gives the player and every NPC their nameplate', () => {
    const s = setup();
    expect(s.world.setLabel).toHaveBeenCalledWith('player', 'You', { color: '#ffffff' });
    expect(s.world.setLabel).toHaveBeenCalledWith(
      `npc:${npc.spawnId}`,
      getNpcDef(npc.npcId)!.name,
      { color: '#ffffff' },
    );
  });

  it('turning labels off clears the nameplates', () => {
    const s = setup();
    s.state.prefs = { ...s.state.prefs, hud: { hidden: true } };
    s.notify();
    expect(s.world.setLabel).toHaveBeenCalledWith('player', null, { color: '#ffffff' });
    expect(s.world.setLabel).toHaveBeenCalledWith(`npc:${npc.spawnId}`, null, expect.anything());
  });

  it('markers: walk and action kinds pass through; vfx off hides them', () => {
    const s = setup();
    s.fb.marker(1, 2, 'walk');
    s.fb.marker(3, 4, 'action');
    expect(s.world.showClickMarker).toHaveBeenNthCalledWith(1, 1, 2, 'walk');
    expect(s.world.showClickMarker).toHaveBeenNthCalledWith(2, 3, 4, 'action');
    const off = setup({ visuals: { vfx: 'off' } });
    off.fb.marker(1, 2, 'walk');
    expect(off.world.showClickMarker).not.toHaveBeenCalled();
  });

  it('xpGained floats +N in the skill colour; the xp drops pref gates it', () => {
    const s = setup();
    s.emit([{ type: 'xpGained', skill: 'woodcutting', amount: 25 }]);
    expect(s.world.floatText).toHaveBeenCalledWith('player', '+25', skillColor('woodcutting'));
    const off = setup({ notifications: { xpDrops: false } });
    off.emit([{ type: 'xpGained', skill: 'woodcutting', amount: 25 }]);
    expect(off.world.floatText).not.toHaveBeenCalled();
  });

  it('fractional xp floats with at most one decimal (not +1.3299999999999272)', () => {
    const s = setup();
    s.emit([{ type: 'xpGained', skill: 'hitpoints', amount: 1.3299999999999272 }]);
    expect(s.world.floatText).toHaveBeenCalledWith('player', '+1.3', skillColor('hitpoints'));
  });

  it('levelUp bursts around the player', () => {
    const s = setup();
    s.emit([{ type: 'levelUp', skill: 'woodcutting', level: 2 }]);
    expect(s.world.burst).toHaveBeenCalledWith('player', expect.any(Number));
  });

  it('losing hitpoints floats the damage as a hit splat', () => {
    const s = setup();
    s.emit([{ type: 'hpChanged', current: 10, max: 10 }]);
    s.emit([{ type: 'hpChanged', current: 7, max: 10 }]);
    expect(s.world.floatText).toHaveBeenCalledWith('player', '3', '#ff4040', { splat: 'hit' });
  });
});

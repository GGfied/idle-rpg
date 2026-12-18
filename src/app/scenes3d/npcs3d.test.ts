import { describe, expect, it, vi } from 'vitest';
import { getNpcDef } from '@features/npc';
import { CONTENT } from '@app/registry';
import type { SceneDeps } from '@app/scenes/WorldScene';
import { createNpcs3d } from './npcs3d';

const npc = [...CONTENT.npcs.values()][0]!;

function setup(useSelection: unknown = null) {
  const store = {
    useSelection,
    closeMenu: vi.fn(),
    openMenu: vi.fn(),
    interactNpc: vi.fn(),
    examineNpc: vi.fn(),
    useItemOn: vi.fn(),
  };
  const deps = { store: { getState: () => store } } as unknown as SceneDeps;
  const world = {
    addFigure: vi.fn(),
    moveFigure: vi.fn(),
    removeFigure: vi.fn(),
    setAnim: vi.fn(),
  };
  return { store, world, npcs: createNpcs3d(world, deps) };
}

describe('npcs3d', () => {
  it('adds every NPC with its look at its tile, idle', () => {
    const s = setup();
    const def = getNpcDef(npc.npcId)!;
    expect(s.world.addFigure).toHaveBeenCalledTimes(CONTENT.npcs.size);
    expect(s.world.addFigure).toHaveBeenCalledWith(`npc:${npc.spawnId}`, def.spriteKey);
    expect(s.world.moveFigure).toHaveBeenCalledWith(
      `npc:${npc.spawnId}`,
      npc.x,
      npc.y,
      expect.any(Number),
    );
    expect(s.world.setAnim).toHaveBeenCalledWith(`npc:${npc.spawnId}`, 'idle');
  });

  it('tap runs the default action (Talk)', () => {
    const s = setup();
    expect(s.npcs.tap(`npc:${npc.spawnId}`)).toBe(true);
    expect(s.store.interactNpc).toHaveBeenCalledWith(npc.spawnId);
    expect(s.npcs.tap('mon:1')).toBe(false);
  });

  it('tap with an item selected uses it on the NPC', () => {
    const s = setup({ slot: 1 });
    s.npcs.tap(`npc:${npc.spawnId}`);
    expect(s.store.useItemOn).toHaveBeenCalledWith({ kind: 'npc', id: npc.spawnId });
  });

  it('long-press opens the NPC menu ending in Cancel', () => {
    const s = setup();
    expect(s.npcs.menu(`npc:${npc.spawnId}`, 5, 6)).toBe(true);
    const m = s.store.openMenu.mock.calls[0]![0];
    expect(m.options[0].label).toMatch(/Talk/);
    expect(m.options.at(-1).label).toBe('Cancel');
  });

  it('the arms trader gets the 3D arms_trader look', () => {
    const s = setup();
    expect(getNpcDef('arms_trader')?.spriteKey).toBe('arms_trader');
    expect(s.world.addFigure).toHaveBeenCalledWith('npc:arms_trader_1', 'arms_trader');
  });
});

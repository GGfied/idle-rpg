import { describe, expect, it, vi } from 'vitest';
import { addItem } from '@core/inventory';
import { skillColor } from '@core/progression';
import { CONTENT } from '@app/registry';
import type { AppEvent } from '@app/registry';
import { newGame } from '@app/game/newGame';
import { createAppStore } from '@app/store';
import type { SceneDeps } from '@app/scenes/WorldScene';
import { createFeedbackWiring } from './feedback3d';

function setup(xpDrops: boolean) {
  const g = newGame(CONTENT);
  const bag = addItem(g.inventory, CONTENT.items, 'bones', 1);
  if (!bag.ok) throw new Error('bag');
  const store = createAppStore({ ...g, inventory: bag.value });
  store.getState().setPref({ notifications: { xpDrops } });
  const world = { setLabel: vi.fn(), showClickMarker: vi.fn(), floatText: vi.fn(), burst: vi.fn() };
  const deps = {
    store,
    onEvents: (cb: (e: AppEvent[]) => void) => store.getState().onEvents(cb),
  } as unknown as SceneDeps;
  createFeedbackWiring(world, deps);
  return { store, world };
}

describe('store-action events reach the 3D feedback channel', () => {
  it('burying bones floats the Prayer xp over the player', () => {
    const { store, world } = setup(true);
    store.getState().buryItem('bones');
    expect(world.floatText).toHaveBeenCalledWith('player', '+4.5', skillColor('prayer'));
  });

  it('xp drops off floats nothing', () => {
    const { store, world } = setup(false);
    store.getState().buryItem('bones');
    expect(world.floatText).not.toHaveBeenCalled();
  });
});

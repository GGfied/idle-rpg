import { describe, expect, it, vi } from 'vitest';
import { WORLD_DEF } from '@features/world';
import { newGame } from '@app/game/newGame';
import { CONTENT } from '@app/registry';
import type { SceneDeps } from '@app/scenes/WorldScene';
import { createProps3d } from './props3d';

const facility =
  [...CONTENT.objects.values()].find((o) => o.kind === 'bank_chest') ??
  [...CONTENT.objects.values()][0]!;
const fireAt = (id: string) => ({ id, tile: { x: 3, y: 4 }, logsId: 'logs', expiresAtTick: 99 });

function setup() {
  const g = newGame(CONTENT);
  let state: Record<string, unknown> = {
    useSelection: null,
    game: g,
    closeMenu: vi.fn(),
    cancelUse: vi.fn(),
    openMenu: vi.fn(),
    interactFacility: vi.fn(),
    takeGroundItem: vi.fn(),
    cookOnFire: vi.fn(),
    useItemOn: vi.fn(),
  };
  const subs: Array<() => void> = [];
  const deps = {
    store: {
      getState: () => state,
      subscribe: (f: () => void) => (subs.push(f), () => undefined),
    },
  } as unknown as SceneDeps;
  const world = {
    setBuildings: vi.fn(),
    addFacility: vi.fn(),
    removeFacility: vi.fn(),
    addFire: vi.fn(),
    removeFire: vi.fn(),
    setGroundItems: vi.fn(),
  };
  const props = createProps3d(world, deps);
  const patch = (p: Record<string, unknown>): void => {
    state = { ...state, game: { ...(state.game as object), ...p } };
    subs.forEach((f) => f());
  };
  return { world, props, patch, state: () => state as Record<string, ReturnType<typeof vi.fn>> };
}

describe('props3d', () => {
  it('adds the world buildings and every facility on mount', () => {
    const { world } = setup();
    expect(world.setBuildings).toHaveBeenCalledWith(WORLD_DEF.buildings);
    expect(world.addFacility).toHaveBeenCalledWith(
      `facility:${facility.objectId}`,
      facility.kind,
      facility.x,
      facility.y,
    );
  });

  it('lighting a fire adds it and burn-out removes it', () => {
    const { world, patch } = setup();
    const base = newGame(CONTENT).firemaking;
    patch({ firemaking: { ...base, fires: [fireAt('f1')] } });
    expect(world.addFire).toHaveBeenCalledWith('fire:f1', 3, 4);
    patch({ firemaking: { ...base, fires: [] } });
    expect(world.removeFire).toHaveBeenCalledWith('fire:f1');
  });

  it('maps ground qty to count and updates on change', () => {
    const { world, patch } = setup();
    const ground = { items: [{ id: 'g1', itemId: 'logs', x: 1, y: 2, qty: 5 }], nextId: 2 };
    patch({ ground });
    expect(world.setGroundItems).toHaveBeenLastCalledWith([
      { id: 'ground:g1', itemId: 'logs', x: 1, y: 2, count: 5 },
    ]);
  });

  it('tap on a facility runs the same interact action as 2D', () => {
    const { props, state } = setup();
    expect(props.tap(`facility:${facility.objectId}`)).toBe(true);
    expect(state().interactFacility).toHaveBeenCalledWith(facility.objectId);
  });

  it('tap on a pile takes it; a fire cooks; unknown ids are ignored', () => {
    const { props, state } = setup();
    expect(props.tap('ground:g1')).toBe(true);
    expect(state().takeGroundItem).toHaveBeenCalledWith('g1');
    expect(props.tap('fire:f1')).toBe(true);
    expect(state().cookOnFire).toHaveBeenCalledWith('f1');
    expect(props.tap('tree_1')).toBe(false);
  });

  it('long-press on a facility opens its menu with Cancel last', () => {
    const { props, state } = setup();
    props.menu(`facility:${facility.objectId}`, 5, 6);
    const arg = (state().openMenu as ReturnType<typeof vi.fn>).mock.calls[0]![0];
    expect(arg.x).toBe(5);
    expect(arg.options.at(-1).label).toBe('Cancel');
  });
});

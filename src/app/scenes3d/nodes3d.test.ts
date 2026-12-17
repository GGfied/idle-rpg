import { describe, expect, it, vi } from 'vitest';
import { depleteNode } from '@core/skills';
import { newGame } from '@app/game/newGame';
import { CONTENT } from '@app/registry';
import type { SceneDeps } from '@app/scenes/WorldScene';
import { createNodes3d } from './nodes3d';

const tree = [...CONTENT.trees.values()][0]!;
const rock =
  [...CONTENT.rocks.values()].find((r) => r.defId === 'iron_rock') ??
  [...CONTENT.rocks.values()][0]!;
const spot = [...CONTENT.fishingSpots.values()][0]!;

const base = (nodes: Record<string, unknown>, spots: Record<string, unknown> = {}) => {
  const g = newGame(CONTENT);
  return {
    ...g,
    gathering: { ...g.gathering, nodes },
    fishing: { ...g.fishing, spots },
  } as never;
};

function setup(nodesState: Record<string, unknown> = {}) {
  let state: Record<string, unknown> = {
    useSelection: null,
    game: base(nodesState),
    closeMenu: vi.fn(),
    openMenu: vi.fn(),
    interactTree: vi.fn(),
    interactSpot: vi.fn(),
    useItemOn: vi.fn(),
    say: vi.fn(),
  };
  const subs: Array<() => void> = [];
  const deps = {
    store: {
      getState: () => state,
      subscribe: (f: () => void) => (subs.push(f), () => undefined),
    },
    onEvents: () => () => undefined,
    audio: { handleEvent: vi.fn() },
  } as unknown as SceneDeps;
  const world = { addNode: vi.fn(), setNodeState: vi.fn(), removeNode: vi.fn() };
  const nodes = createNodes3d(world, deps);
  const set = (patch: Record<string, unknown>): void => {
    state = { ...state, ...patch };
    subs.forEach((f) => f());
  };
  return {
    world,
    nodes,
    state: () => state as never as Record<string, ReturnType<typeof vi.fn>>,
    set,
  };
}

const depletedNode = depleteNode(0, 10);

describe('nodes3d', () => {
  it('adds each tree, rock and fishing spot with its look', () => {
    const { world } = setup();
    expect(world.addNode).toHaveBeenCalledWith(tree.nodeId, 'tree', tree.x, tree.y, tree.defId);
    expect(world.addNode).toHaveBeenCalledWith(rock.nodeId, 'rock', rock.x, rock.y, rock.defId);
    expect(world.addNode).toHaveBeenCalledWith(
      spot.spotId,
      'fishingSpot',
      spot.tiles[0]!.x,
      spot.tiles[0]!.y,
      spot.defId,
    );
  });

  it('a spot that hops is re-added at its new tile', () => {
    const { world, set } = setup();
    const to = spot.tiles[1];
    if (!to) return;
    set({ game: base({}, { [spot.spotId]: { tile: 1 } }) });
    expect(world.removeNode).toHaveBeenCalledWith(spot.spotId);
    expect(world.addNode).toHaveBeenLastCalledWith(
      spot.spotId,
      'fishingSpot',
      to.x,
      to.y,
      spot.defId,
    );
  });

  it('tap on a tree gathers it; with an item selected it uses the item', () => {
    const { nodes, state, set } = setup();
    expect(nodes.tap(tree.nodeId)).toBe(true);
    expect(state().interactTree).toHaveBeenCalledWith(tree.nodeId);
    expect(nodes.tap('nope')).toBe(false);
    set({ useSelection: { slot: 0 } });
    nodes.tap(tree.nodeId);
    expect(state().useItemOn).toHaveBeenCalledWith({ kind: 'object', id: tree.nodeId });
  });

  it('tap on a fishing spot fishes; long-press opens the menu at the pointer', () => {
    const { nodes, state } = setup();
    nodes.tap(spot.spotId);
    expect(state().interactSpot).toHaveBeenCalledWith(spot.spotId);
    expect(nodes.menu(spot.spotId, 7, 8)).toBe(true);
    expect(state().openMenu).toHaveBeenCalledWith(
      expect.objectContaining({ x: 7, y: 8, title: 'Fishing spot' }),
    );
  });

  it('syncs depletion: depleted then respawned', () => {
    const { world, set } = setup();
    world.setNodeState.mockClear();
    set({ game: base({ [tree.nodeId]: depletedNode }, {}) });
    expect(world.setNodeState).toHaveBeenCalledWith(tree.nodeId, 'depleted');
    set({ game: { gathering: { nodes: {}, session: null }, fishing: { spots: {} } } });
    expect(world.setNodeState).toHaveBeenLastCalledWith(tree.nodeId, 'idle');
  });
});

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { World3d } from '@render/three';
import type { GestureInput } from '@platform/input';
import type { SceneDeps } from '@app/scenes/WorldScene';
import { createGame3d } from './createGame3d';

type Handler = (p: unknown) => void;

function setup() {
  const walkTo = vi.fn();
  const pos = { x: 3, y: 4 };
  const store = {
    getState: () => ({
      game: {
        movement: { position: pos },
        combat: { target: null },
        gathering: { session: null },
        fishing: { session: null, spots: {} },
        cooking: { session: null },
        smithing: { session: null },
        firemaking: { fires: [], lighting: null },
        monsters: { instances: {} },
      },
      closeMenu: vi.fn(),
      cancelUse: vi.fn(),
      walkTo,
    }),
  };
  const world = {
    rig: { tilt: vi.fn() },
    setGround: vi.fn(),
    addFigure: vi.fn(),
    moveFigure: vi.fn(),
    removeFigure: vi.fn(),
    setFollow: vi.fn(),
    rotate: vi.fn(),
    zoomBy: vi.fn(),
    resize: vi.fn(),
    render: vi.fn(),
    dispose: vi.fn(),
    pickTile: vi.fn(() => ({ x: 9, y: 7 })),
    pickObject: vi.fn(
      (_x?: number, _y?: number, _o?: { skip?: readonly string[] }): string | null => null,
    ),
    addNode: vi.fn(),
    setNodeState: vi.fn(),
    removeNode: vi.fn(),
  };
  const feedback = { marker: vi.fn(), destroy: vi.fn() };
  const tapNear = vi.fn((_t: { x: number; y: number }) => false);
  const nodes = { tap: vi.fn(() => false), menu: vi.fn(() => false), destroy: vi.fn() };
  const handlers: Record<string, Handler> = {};
  const input = {
    on: (name: string, h: Handler) => {
      handlers[name] = h;
      return () => {};
    },
    destroy: vi.fn(),
  };
  const deps = {
    store,
    alpha: () => 0.5,
    tick: () => 0,
    audio: { play: vi.fn() },
  } as unknown as SceneDeps;
  const handle = createGame3d({ style: {} } as unknown as HTMLElement, deps, {
    createWorld: () => world as unknown as World3d,
    createNodes: () => nodes,
    createProps: () => ({ tap: () => false, menu: () => false, destroy: () => undefined }),
    createNpcs: () => ({ tap: () => false, menu: () => false, destroy: () => undefined }),
    createMonsters: () => ({
      tap: () => false,
      tapNear,
      menu: () => false,
      frame: () => undefined,
      destroy: () => undefined,
    }),
    createFeedback: () => feedback,
    createPlayer: () => ({ frame: () => undefined, destroy: () => undefined }),
    createInput: () => input as unknown as GestureInput,
  });
  return { walkTo, world, handlers, handle, input, nodes, feedback, tapNear };
}

describe('createGame3d', () => {
  beforeEach(() => {
    vi.stubGlobal('window', { addEventListener: vi.fn(), removeEventListener: vi.fn() });
    vi.stubGlobal('requestAnimationFrame', () => 1);
    vi.stubGlobal('cancelAnimationFrame', vi.fn());
  });
  afterEach(() => vi.unstubAllGlobals());

  it('a tap on a picked tile dispatches walkTo with that tile', () => {
    const { walkTo, handlers } = setup();
    handlers.tap!({ x: 10, y: 20 });
    expect(walkTo).toHaveBeenCalledWith({ x: 9, y: 7 });
  });

  it('a mesh-missing tap beside a monster attacks it instead of walking', () => {
    const { walkTo, handlers, tapNear, feedback } = setup();
    tapNear.mockReturnValueOnce(true);
    handlers.tap!({ x: 10, y: 20 });
    expect(tapNear).toHaveBeenCalledWith({ x: 9, y: 7 });
    expect(walkTo).not.toHaveBeenCalled();
    expect(feedback.marker).toHaveBeenCalledWith(9, 7, 'action');
  });

  it('a tap on a picked node runs the node action and does not walk', () => {
    const { walkTo, handlers, world, nodes } = setup();
    world.pickObject.mockReturnValueOnce('tree_1');
    nodes.tap.mockReturnValueOnce(true);
    handlers.tap!({ x: 1, y: 2 });
    expect(nodes.tap).toHaveBeenCalledWith('tree_1');
    expect(walkTo).not.toHaveBeenCalled();
  });

  it('a tap on a tree behind the player picks past the player and chops it', () => {
    const { walkTo, handlers, world, nodes, feedback } = setup();
    world.pickObject.mockImplementation(
      (_x?: number, _y?: number, o?: { skip?: readonly string[] }) =>
        o?.skip?.includes('player') ? 'tree_1' : 'player',
    );
    nodes.tap.mockReturnValueOnce(true);
    handlers.tap!({ x: 1, y: 2 });
    expect(world.pickObject).toHaveBeenCalledWith(1, 2, { skip: ['player'] });
    expect(nodes.tap).toHaveBeenCalledWith('tree_1');
    expect(walkTo).not.toHaveBeenCalled();
    expect(feedback.marker).toHaveBeenCalledWith(9, 7, 'action');
  });

  const onlyPlayer = (_x?: number, _y?: number, o?: { skip?: readonly string[] }) =>
    o?.skip ? null : 'player';

  it('a tap on yourself with a monster behind attacks it', () => {
    const { walkTo, handlers, world, tapNear } = setup();
    world.pickObject.mockImplementation(onlyPlayer);
    tapNear.mockReturnValueOnce(true);
    handlers.tap!({ x: 1, y: 2 });
    expect(tapNear).toHaveBeenCalledWith({ x: 9, y: 7 });
    expect(walkTo).not.toHaveBeenCalled();
  });

  it('a tap on yourself with ground behind walks there', () => {
    const { walkTo, handlers, world, feedback } = setup();
    world.pickObject.mockImplementation(onlyPlayer);
    handlers.tap!({ x: 1, y: 2 });
    expect(walkTo).toHaveBeenCalledWith({ x: 9, y: 7 });
    expect(feedback.marker).toHaveBeenCalledWith(9, 7, 'walk');
  });

  it('a walk tap shows a walk marker on the tile', () => {
    const { handlers, feedback } = setup();
    handlers.tap!({ x: 10, y: 20 });
    expect(feedback.marker).toHaveBeenCalledWith(9, 7, 'walk');
  });

  it('long-press on a picked node opens its menu at the pointer', () => {
    const { handlers, world, nodes } = setup();
    world.pickObject.mockReturnValue('tree_1');
    handlers.longPress!({ x: 5, y: 6 });
    expect(nodes.menu).toHaveBeenCalledWith('tree_1', 5, 6);
  });

  it('a tap that picks nothing does not walk', () => {
    const { walkTo, handlers, world } = setup();
    world.pickTile.mockReturnValueOnce(null as never);
    handlers.tap!({ x: 0, y: 0 });
    expect(walkTo).not.toHaveBeenCalled();
  });

  it('places the player figure and follows it; drag/pinch drive the camera', () => {
    const { world, handlers } = setup();
    expect(world.moveFigure).toHaveBeenCalledWith('player', 3, 4, 0);
    expect(world.setFollow).toHaveBeenCalledWith(3, 4);
    handlers.drag!({ dx: 10, dy: 10 });
    expect(world.rotate).toHaveBeenCalled();
    expect(world.rig.tilt).toHaveBeenCalled();
    handlers.pinch!({ scale: 1.2 });
    expect(world.zoomBy).toHaveBeenCalledWith(1.2);
  });

  it('destroy disposes the world and input', () => {
    const { world, input, handle } = setup();
    handle.destroy();
    expect(world.dispose).toHaveBeenCalled();
    expect(input.destroy).toHaveBeenCalled();
  });
});

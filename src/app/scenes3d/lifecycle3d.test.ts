import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { World3d } from '@render/three';
import type { GestureInput } from '@platform/input';
import type { SceneDeps } from '@app/scenes/WorldScene';
import { captureVisibilityListeners } from '@app/scenes/visibilityCapture';
import { createGame3d } from './createGame3d';

/** Counts every registration and its release; a leak is any difference. */
function ledger() {
  const live = new Map<string, number>();
  const bump = (k: string, d: number) => live.set(k, (live.get(k) ?? 0) + d);
  return { live, bump, leaked: () => [...live].filter(([, n]) => n !== 0) };
}

describe('createGame3d lifecycle', () => {
  const order: string[] = [];
  const led = ledger();
  let nextRaf = 1;
  const rafs = new Set<number>();
  let observers = 0;
  beforeEach(() => {
    led.live.clear();
    order.length = 0;
    rafs.clear();
    observers = 0;
    vi.stubGlobal('window', {
      addEventListener: (t: string) => led.bump('window:' + t, 1),
      removeEventListener: (t: string) => led.bump('window:' + t, -1),
    });
    vi.stubGlobal('requestAnimationFrame', () => {
      const id = nextRaf++;
      rafs.add(id);
      return id;
    });
    vi.stubGlobal('cancelAnimationFrame', (id: number) => rafs.delete(id));
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor() {
          observers++;
        }
        observe() {}
        disconnect() {
          observers--;
        }
      },
    );
  });
  afterEach(() => vi.unstubAllGlobals());

  function make() {
    const deps = {
      store: {
        getState: () => ({
          game: {
            movement: { position: { x: 1, y: 1 } },
            combat: { target: null },
            gathering: { session: null },
            fishing: { session: null, spots: {} },
            cooking: { session: null },
            smithing: { session: null },
            firemaking: { fires: [], lighting: null },
            monsters: { instances: {} },
          },
        }),
        subscribe: () => {
          led.bump('store', 1);
          return () => led.bump('store', -1);
        },
      },
      alpha: () => 0,
      tick: () => 0,
      audio: { play: vi.fn() },
      onEvents: () => {
        led.bump('events', 1);
        return () => led.bump('events', -1);
      },
    } as unknown as SceneDeps;
    const part = (k: string) => ({
      tap: () => false,
      menu: () => false,
      frame: () => undefined,
      marker: () => undefined,
      destroy: () => (led.bump(k, -1), order.push(k + '.destroy')),
    });
    const parts = (k: string) => () => (led.bump(k, 1), part(k));
    const world = {
      setGround: () => undefined,
      moveFigure: () => undefined,
      setFollow: () => undefined,
      render: () => undefined,
      resize: () => undefined,
      dispose: () => {
        led.bump('world', -1);
        order.push('world.dispose');
      },
    };
    led.bump('world', 1);
    return createGame3d({ style: {} } as unknown as HTMLElement, deps, {
      createWorld: () => world as unknown as World3d,
      createNodes: parts('nodes') as never,
      createProps: parts('props') as never,
      createNpcs: parts('npcs') as never,
      createMonsters: parts('monsters') as never,
      createFeedback: parts('feedback') as never,
      createPlayer: parts('player') as never,
      createInput: () => {
        led.bump('input', 1);
        return {
          on: () => () => undefined,
          destroy: () => led.bump('input', -1),
        } as unknown as GestureInput;
      },
    });
  }

  it('releases every listener, observer, rAF and part after repeated create/destroy', () => {
    for (let i = 0; i < 3; i++) make().destroy();
    expect(led.leaked()).toEqual([]);
    expect(rafs.size).toBe(0);
    expect(observers).toBe(0);
  });

  it('disposes the world before any part removes its figures', () => {
    make().destroy();
    expect(order[0]).toBe('world.dispose');
    expect(order.filter((o) => o === 'world.dispose')).toHaveLength(1);
    expect(order).toContain('player.destroy');
  });
});

describe('captureVisibilityListeners', () => {
  it('removes the visibilitychange listeners added while recording and restores addEventListener', () => {
    const added: string[] = [];
    const removed: string[] = [];
    const doc = {
      addEventListener: (t: string, _fn?: unknown) => void added.push(t),
      removeEventListener: (t: string) => void removed.push(t),
    };
    const original = doc.addEventListener;
    const cap = captureVisibilityListeners(doc as unknown as Document);
    doc.addEventListener('visibilitychange', () => undefined);
    doc.addEventListener('keydown', () => undefined);
    cap.stop();
    expect(doc.addEventListener).toBe(original);
    cap.release();
    expect(removed).toEqual(['visibilitychange']);
  });
});

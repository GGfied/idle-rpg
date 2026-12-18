import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { createWorld3d, type RendererLike } from './world3d';
import { disposeSharedResources, sharedTracked } from './sharedResources3d';
import { cm } from './creatureMats3d';
import { itemMat } from './itemModels3d';
import { sharedAtlasMaterial } from './texture3d';
import { buildGroundSprite } from './groundSprites3d';

function fakeRenderer(): RendererLike {
  const el = {
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 400, height: 300 }),
    parentNode: null,
  } as unknown as HTMLElement;
  return { domElement: el, setSize() {}, render() {}, dispose() {} };
}
const make = () =>
  createWorld3d({ clientWidth: 400, clientHeight: 300 } as unknown as HTMLElement, {
    renderer: fakeRenderer,
    chunkSize: 4,
    touch: true,
    shadows: 'off',
  });

function populate(w: ReturnType<typeof make>): void {
  w.setGround({ width: 8, height: 4, kindAt: () => 'grass' });
  w.addNode('t1', 'tree', 1, 1);
  w.addFacility('f1', 'furnace', 3, 1);
  w.addFire('fire1', 4, 2);
  w.setGroundItems([{ id: 'g1', itemId: 'logs', count: 2, x: 5, y: 2 }]);
  w.render(0.016);
}

describe('shared resources are released on world dispose', () => {
  it('disposes every tracked resource, empties lazy caches, and a second world re-creates them', () => {
    const w = make();
    populate(w);
    const eager = sharedTracked();
    expect(eager.length).toBeGreaterThan(15);
    const spies = eager.map((r) => vi.spyOn(r, 'dispose'));
    const lazyMat = cm('any', 'eye');
    const lazyItem = itemMat(0x123456);
    const atlasMat = sharedAtlasMaterial('object', true);
    const lazyDispose = [lazyMat, lazyItem, atlasMat].map((m) => vi.spyOn(m, 'dispose'));
    w.dispose();
    spies.forEach((s) => expect(s).toHaveBeenCalled());
    lazyDispose.forEach((s) => expect(s).toHaveBeenCalled());
    // caches were emptied: getters now build NEW objects
    expect(cm('any', 'eye')).not.toBe(lazyMat);
    expect(itemMat(0x123456)).not.toBe(lazyItem);
    expect(sharedAtlasMaterial('object', true)).not.toBe(atlasMat);

    // second world works (no use-after-dispose)
    const w2 = make();
    populate(w2);
    expect(() => w2.render(0.016)).not.toThrow();
    expect(buildGroundSprite('logs', 1)).toBeInstanceOf(THREE.Sprite);
    w2.dispose();
  });

  it('disposeSharedResources is idempotent', () => {
    disposeSharedResources();
    expect(() => disposeSharedResources()).not.toThrow();
  });
});

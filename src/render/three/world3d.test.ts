import { describe, expect, it } from 'vitest';
import { createWorld3d, type RendererLike } from './world3d';
import { CameraRig, MAX_DIST, MAX_PITCH, MIN_DIST, MIN_PITCH } from './cameraRig';
import { buildGround, WATER_SURFACE_Y } from './ground3d';
import * as THREE from 'three';
import { PALETTE_3D } from './palette3d';
import type { TileSource } from '@render/tilemap';

const W = 800;
const H = 600;

function fakeRenderer(): RendererLike {
  const el = {
    getBoundingClientRect: () => ({ left: 0, top: 0, width: W, height: H }),
    parentNode: null,
  } as unknown as HTMLElement;
  return { domElement: el, setSize() {}, render() {}, dispose() {} };
}
function makeWorld() {
  const parent = { clientWidth: W, clientHeight: H } as unknown as HTMLElement;
  return createWorld3d(parent, { renderer: fakeRenderer, chunkSize: 4 });
}
/** 8x4 map = 2 chunks of 4; x=2,y=1 and x=5,y=2 are water. */
const source: TileSource = {
  width: 8,
  height: 4,
  kindAt: (x, y) => ((x === 2 && y === 1) || (x === 5 && y === 2) ? 'water' : 'grass'),
};

describe('world3d picking', () => {
  it('screen centre picks the followed tile', () => {
    const w = makeWorld();
    w.setGround(source);
    w.setFollow(3, 2);
    w.rig.update(10);
    expect(w.pickTile(W / 2, H / 2)).toEqual({ x: 3, y: 2 });
  });
  it('corners pick off-map or in-map consistently with the ray', () => {
    const w = makeWorld();
    w.setGround({ width: 200, height: 200, kindAt: () => 'grass' });
    w.setFollow(100, 100);
    w.rig.update(10);
    const bottom = w.pickTile(W / 2, H - 1)!;
    const top = w.pickTile(W / 2, 1);
    // bottom of the screen is nearer the camera (camera sits at +x,+z of the target at yaw 45deg)
    expect(bottom.x + bottom.y).toBeGreaterThan(200);
    expect(top === null || top.x + top.y < 200).toBe(true);
    expect(w.pickTile(-5, 10)).toBeNull();
  });
  it('returns null outside map bounds', () => {
    const w = makeWorld();
    w.setGround(source);
    w.setFollow(0, 0);
    w.rig.update(10);
    expect(w.pickTile(W - 1, H - 1)).toBeNull();
  });
});

describe('camera rig', () => {
  it('clamps pitch', () => {
    const r = new CameraRig();
    r.tilt(10);
    expect(r.pitch).toBe(MAX_PITCH);
    r.tilt(-10);
    expect(r.pitch).toBe(MIN_PITCH);
  });
  it('clamps zoom', () => {
    const r = new CameraRig();
    r.zoomBy(1000);
    expect(r.dist).toBe(MIN_DIST);
    r.zoomBy(0.0001);
    expect(r.dist).toBe(MAX_DIST);
  });
  it('yaw rotation moves the camera around the target at constant radius', () => {
    const r = new CameraRig();
    const before = r.camera.position.clone();
    const d0 = before.distanceTo(r.target);
    r.rotate(Math.PI / 2);
    const after = r.camera.position;
    expect(after.distanceTo(before)).toBeGreaterThan(1);
    expect(after.distanceTo(r.target)).toBeCloseTo(d0, 5);
    expect(after.y).toBeCloseTo(before.y, 5);
  });
  it('snaps on teleport and lerps on short moves', () => {
    const r = new CameraRig();
    r.follow(50, 50);
    expect(r.target.x).toBeCloseTo(50.5);
    r.follow(52, 50);
    expect(r.target.x).toBeCloseTo(50.5);
    r.update(0.1);
    expect(r.target.x).toBeGreaterThan(50.5);
    expect(r.target.x).toBeLessThan(52.5);
  });
});

describe('ground3d', () => {
  it('builds one land mesh per chunk with palette vertex colours', () => {
    const g = buildGround(source, { chunkSize: 4 });
    expect(g.land).toHaveLength(2);
    const col = g.land[0]!.geometry.getAttribute('color');
    // Vertex colours are smooth (neighbour average + low-frequency wander) and stored linear: stay near the palette base.
    const base = new THREE.Color(PALETTE_3D.grass!.base);
    const near = (v: number, b: number) => expect(Math.abs(v - b)).toBeLessThan(0.1);
    near(col.getX(0), base.r);
    near(col.getY(0), base.g);
    near(col.getZ(0), base.b);
  });
  it('puts water tiles in the water meshes, lowered', () => {
    const g = buildGround(source, { chunkSize: 4 });
    expect(g.water).toHaveLength(2);
    for (const m of g.water) {
      const pos = m.geometry.getAttribute('position');
      for (let i = 0; i < pos.count; i++) expect(pos.getY(i)).toBeCloseTo(WATER_SURFACE_Y);
    }
    expect(g.group.children).toHaveLength(4);
  });
});

describe('world3d floatText', () => {
  it('forwards the splat option to the feedback text texture', async () => {
    const THREE = await import('three');
    const calls: Array<string | undefined> = [];
    const parent = { clientWidth: W, clientHeight: H } as unknown as HTMLElement;
    const w = createWorld3d(parent, {
      renderer: fakeRenderer,
      chunkSize: 4,
      textTexture: (_t, _c, splat) => {
        calls.push(splat);
        return { tex: new THREE.Texture(), w: 8, h: 8 };
      },
    });
    w.floatText({ x: 1, y: 1 }, '5', '#fff', { splat: 'hit' });
    expect(calls).toContain('hit');
  });
});

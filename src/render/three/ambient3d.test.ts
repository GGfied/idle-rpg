import { afterEach, describe, expect, it, vi } from 'vitest';
import type * as THREE from 'three';
import { AMBIENT, AMBIENT_AMP, AMBIENT_MAX_DT, tickAmbient, ambientVertex } from './ambient3d';
import { buildGround } from './ground3d';
import { resetTextureCache, setTextureQuality, sharedAtlasMaterial } from './texture3d';
import { createWorld3d } from './world3d';

function compile(m: THREE.Material): {
  uniforms: Record<string, THREE.IUniform>;
  v: string;
  f: string;
} {
  const shader = {
    uniforms: {} as Record<string, THREE.IUniform>,
    vertexShader: '#include <common>\n#include <begin_vertex>',
    fragmentShader: '#include <common>\n#include <map_fragment>',
  };
  (m.onBeforeCompile as (s: typeof shader) => void)(shader);
  return { uniforms: shader.uniforms, v: shader.vertexShader, f: shader.fragmentShader };
}

describe('ambient3d', () => {
  it('advances time per frame, at half speed when reduced, and stops when off', () => {
    AMBIENT.uTime.value = 0;
    tickAmbient(0.5, 'on');
    expect(AMBIENT.uTime.value).toBeCloseTo(0.5);
    tickAmbient(0.5, 'reduced');
    expect(AMBIENT.uTime.value).toBeCloseTo(0.75);
    const t = AMBIENT.uTime.value;
    tickAmbient(1, 'off');
    expect(AMBIENT.uTime.value).toBe(t);
  });

  it('halves the amplitude when reduced and zeroes it when off', () => {
    tickAmbient(0.1, 'on');
    expect(AMBIENT.uAmp.value).toBe(1);
    tickAmbient(0.1, 'reduced');
    expect(AMBIENT.uAmp.value).toBe(AMBIENT_AMP.on / 2);
    tickAmbient(0.1, 'off');
    expect(AMBIENT.uAmp.value).toBe(0);
  });

  it('shares ONE pair of uniforms between water, land and object materials', () => {
    const g = buildGround(
      { width: 8, height: 8, kindAt: (x) => (x < 4 ? 'water' : 'grass') },
      { chunkSize: 4 },
    );
    const mats = [
      g.water[0]!.material as THREE.Material,
      g.land[0]!.material as THREE.Material,
      sharedAtlasMaterial('object', true),
    ];
    for (const m of mats) {
      const c = compile(m);
      expect(c.uniforms.uTime).toBe(AMBIENT.uTime);
      expect(c.uniforms.uAmp).toBe(AMBIENT.uAmp);
    }
    const [w, l, o] = mats.map((m) => compile(m));
    expect(w!.v).toContain('transformed.y +=');
    expect(w!.f).toContain('uTime');
    expect(l!.f).toContain('aGust');
    expect(o!.v).toContain('instanceMatrix');
    expect(ambientVertex('objects', 1)).toContain('USE_INSTANCING');
  });

  it('gives water, land and objects distinct program keys', () => {
    const g = buildGround(
      { width: 8, height: 8, kindAt: (x) => (x < 4 ? 'water' : 'grass') },
      { chunkSize: 4 },
    );
    const keys = [
      g.water[0]!.material as THREE.Material,
      g.land[0]!.material as THREE.Material,
    ].map((m) => m.customProgramCacheKey());
    expect(new Set(keys).size).toBe(2);
  });
});

describe('tree shadow sway', () => {
  it('the depth pass uses the same sway code and the SAME shared uniforms, on every instanced batch', async () => {
    const { createSwayDepthMaterial } = await import('./ambient3d');
    const { InstancePool, treeDepthMaterial } = await import('./instancing3d');
    const dm = createSwayDepthMaterial(3);
    const c = compile(dm);
    expect(c.uniforms.uTime).toBe(AMBIENT.uTime);
    expect(c.uniforms.uAmp).toBe(AMBIENT.uAmp);
    expect(c.v).toContain(ambientVertex('objects', 3));
    expect(c.v).toContain('attribute float aCell');
    expect(dm.customProgramCacheKey()).not.toBe(
      sharedAtlasMaterial('object', true).customProgramCacheKey(),
    );
    const THREE_ = await import('three');
    const pool = new InstancePool(sharedAtlasMaterial('object', true));
    pool.add('t1', new THREE_.BufferGeometry(), new THREE_.Matrix4());
    expect(pool.meshes[0]!.customDepthMaterial).toBe(treeDepthMaterial());
  });
});

describe('world3d ambient wiring', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    setTextureQuality(false);
    resetTextureCache();
  });

  it('render() advances the shared time and setMotionLevel(off) freezes it', () => {
    const el = {
      getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 600 }),
      parentNode: null,
    } as unknown as HTMLElement;
    const parent = { clientWidth: 800, clientHeight: 600 } as unknown as HTMLElement;
    const w = createWorld3d(parent, {
      renderer: () => ({ domElement: el, setSize() {}, render() {}, dispose() {} }),
      chunkSize: 4,
      touch: true,
      shadows: 'off',
    });
    w.setGround({ width: 20, height: 20, kindAt: () => 'grass' });
    const t0 = AMBIENT.uTime.value;
    w.render(0.25);
    expect(AMBIENT.uTime.value).toBeCloseTo(t0 + 0.25);
    w.setMotionLevel('off');
    w.render(0.25);
    expect(AMBIENT.uTime.value).toBeCloseTo(t0 + 0.25);
  });

  it('after the first frame ambient time follows real elapsed time, not the fixed 1/60 default', () => {
    let now = 1000;
    vi.spyOn(performance, 'now').mockImplementation(() => now);
    const el = {
      getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 600 }),
      parentNode: null,
    } as unknown as HTMLElement;
    const parent = { clientWidth: 800, clientHeight: 600 } as unknown as HTMLElement;
    const w = createWorld3d(parent, {
      renderer: () => ({ domElement: el, setSize() {}, render() {}, dispose() {} }),
      chunkSize: 4,
      touch: true,
      shadows: 'off',
    });
    w.setGround({ width: 20, height: 20, kindAt: () => 'grass' });
    w.render();
    const t0 = AMBIENT.uTime.value;
    now += 120;
    w.render();
    expect(AMBIENT.uTime.value - t0).toBeGreaterThan(0.09);
    expect(AMBIENT.uTime.value - t0).toBeLessThanOrEqual(AMBIENT_MAX_DT);
  });
});

import { describe, expect, it } from 'vitest';
import type * as THREE from 'three';
import { AMBIENT, AMBIENT_AMP, tickAmbient, ambientVertex } from './ambient3d';
import { buildGround } from './ground3d';
import { sharedAtlasMaterial } from './texture3d';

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

describe('world3d ambient wiring', () => {
  it('render() advances the shared time and setMotionLevel(off) freezes it', async () => {
    const { createWorld3d } = await import('./world3d');
    const el = {
      getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 600 }),
      parentNode: null,
    } as unknown as HTMLElement;
    const parent = { clientWidth: 800, clientHeight: 600 } as unknown as HTMLElement;
    const w = createWorld3d(parent, {
      renderer: () => ({ domElement: el, setSize() {}, render() {}, dispose() {} }),
      chunkSize: 4,
    });
    w.setGround({ width: 20, height: 20, kindAt: () => 'grass' });
    const t0 = AMBIENT.uTime.value;
    w.render(0.25);
    expect(AMBIENT.uTime.value).toBeCloseTo(t0 + 0.25);
    w.setMotionLevel('off');
    w.render(0.25);
    expect(AMBIENT.uTime.value).toBeCloseTo(t0 + 0.25);
  });
});

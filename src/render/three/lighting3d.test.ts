import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { createWorld3d, type RendererLike } from './world3d';
import { planShadows, SHADOW_SIZE_DESKTOP, SHADOW_SIZE_TOUCH } from './lighting3d';
import { GOVERNOR, ShadowGovernor } from './shadowGovernor3d';
import { MAX_SAT, natural, PALETTE_3D, saturationOf, SKY_HORIZON } from './palette3d';

function fake(): RendererLike {
  const el = { getBoundingClientRect: () => ({ left: 0, top: 0, width: 8, height: 6 }) };
  return {
    domElement: el as unknown as HTMLElement,
    setSize() {},
    render() {},
    dispose() {},
    shadowMap: { enabled: false, type: THREE.BasicShadowMap },
  };
}
function make(o: { touch?: boolean; lowEnd?: boolean; shadows?: 'auto' | 'on' | 'off' }) {
  const r = fake();
  const parent = { clientWidth: 8, clientHeight: 6 } as unknown as HTMLElement;
  const w = createWorld3d(parent, { renderer: () => r, chunkSize: 4, ...o });
  const sun = w.scene.children.find(
    (c) => (c as THREE.DirectionalLight).isDirectionalLight,
  ) as THREE.DirectionalLight;
  return { r, w, sun };
}
const meshesOf = (o: THREE.Object3D) => {
  const out: THREE.Mesh[] = [];
  o.traverse((c) => {
    if ((c as THREE.Mesh).isMesh && (c as THREE.Mesh).material) out.push(c as THREE.Mesh);
  });
  return out;
};

describe('shadow plan per device class', () => {
  it('desktop 1024, touch 512, low-end touch off in auto, forced on by "on"', () => {
    expect(planShadows('auto', false, false)).toEqual({ enabled: true, size: SHADOW_SIZE_DESKTOP });
    expect(planShadows('auto', true, false)).toEqual({ enabled: true, size: SHADOW_SIZE_TOUCH });
    expect(planShadows('auto', true, true).enabled).toBe(false);
    expect(planShadows('on', true, true)).toEqual({ enabled: true, size: SHADOW_SIZE_TOUCH });
    expect(planShadows('off', false, false).enabled).toBe(false);
  });
  it('world sun gets the planned map size', () => {
    expect(make({ touch: false, lowEnd: false }).sun.shadow.mapSize.x).toBe(1024);
    expect(make({ touch: true, lowEnd: false }).sun.shadow.mapSize.x).toBe(512);
  });
});

describe('renderer + scene lighting', () => {
  it('sets sRGB output, ACES tone mapping, soft PCF shadows', () => {
    const { r, sun } = make({ touch: false, lowEnd: false });
    expect(r.outputColorSpace).toBe(THREE.SRGBColorSpace);
    expect(r.toneMapping).toBe(THREE.ACESFilmicToneMapping);
    expect(r.shadowMap).toEqual({ enabled: true, type: THREE.PCFSoftShadowMap });
    expect(sun.castShadow).toBe(true);
  });
  it("'off' disables shadows everywhere", () => {
    const { r, sun, w } = make({ shadows: 'off', touch: false, lowEnd: false });
    expect(r.shadowMap!.enabled).toBe(false);
    expect(sun.castShadow).toBe(false);
    w.render(0.016);
  });
  it('fog matches the sky horizon and keeps its distances', () => {
    const { w } = make({});
    const fog = w.scene.fog as THREE.Fog;
    expect(fog.color.getHex()).toBe(new THREE.Color(SKY_HORIZON).getHex());
    expect([fog.near, fog.far]).toEqual([30, 70]);
  });
  it('shadow frustum follows the camera target', () => {
    const { w, sun } = make({ touch: false, lowEnd: false });
    w.setFollow(30, 40);
    w.render(0.016);
    expect(Math.abs(sun.target.position.x - 30.5)).toBeLessThan(0.1);
    expect(Math.abs(sun.target.position.z - 40.5)).toBeLessThan(0.1);
  });
});

describe('casters and receivers', () => {
  it('only figures, monsters and instanced trees/rocks cast; ground, buildings, facilities, props, ground items receive only', () => {
    const { w } = make({});
    w.setGround({ width: 8, height: 4, kindAt: () => 'grass' });
    w.addFigure('p', 'player');
    w.addMonster('m', 'goblin', 2, 2);
    w.addNode('t', 'tree', 3, 3, 'tree');
    w.setBuildings([{ id: 'b', rect: { x: 4, y: 0, w: 3, h: 3 }, doors: [], roof: 'slate' }]);
    w.addFacility('f', 'anvil', 1, 1);
    w.render(0.016);
    for (const m of meshesOf(w.ground!.group)) expect(m.receiveShadow).toBe(true);
    for (const id of ['p', 'm']) {
      const g = w.scene.getObjectByName(id)!;
      const ms = meshesOf(g).filter((m) => !(m.material as THREE.Material).visible === false);
      expect(ms.some((m) => m.castShadow)).toBe(true);
    }
    const b = w.scene.getObjectByName('building_b')!;
    for (const m of meshesOf(b)) expect([m.castShadow, m.receiveShadow]).toEqual([false, true]);
    for (const m of meshesOf(w.scene.getObjectByName('facility_f') ?? new THREE.Group()))
      expect(m.castShadow).toBe(false);
    expect(b.matrixAutoUpdate).toBe(false);
    const inst = meshesOf(w.scene).filter(
      (m) => (m as THREE.InstancedMesh).isInstancedMesh && m.name !== 'tufts',
    );
    expect(inst.length).toBeGreaterThan(0);
    for (const m of inst) expect(m.castShadow).toBe(true);
  });
});

describe('adaptive auto shadows', () => {
  const slow = (g: ShadowGovernor, cpu: number, gap: number, n = 200) => {
    for (let i = 0; i < n; i++) g.sample(cpu, gap);
  };
  it('stays measuring through the settle window and keeps shadows on a fast device', () => {
    const g = new ShadowGovernor();
    slow(g, 40, 100, GOVERNOR.settleFrames); // slow warm-up frames are ignored
    expect(g.state).toBe('measuring');
    slow(g, 6, 16.7, GOVERNOR.windowFrames);
    expect(g.state).toBe('kept');
    slow(g, 50, 80); // never flips afterwards
    expect(g.state).toBe('kept');
  });
  it('turns off above the CPU or interval threshold and stays off', () => {
    const a = new ShadowGovernor();
    slow(a, 20, 16, GOVERNOR.settleFrames + GOVERNOR.windowFrames);
    expect(a.state).toBe('off');
    slow(a, 1, 16);
    expect(a.state).toBe('off');
    const b = new ShadowGovernor();
    slow(b, 5, 30, GOVERNOR.settleFrames + GOVERNOR.windowFrames);
    expect(b.state).toBe('off');
    const c = new ShadowGovernor(); // long pauses (hidden tab) are not slow frames
    slow(c, 5, 5000, GOVERNOR.settleFrames + GOVERNOR.windowFrames);
    expect(c.state).toBe('kept');
  });
  it('world: touch auto drops shadows after measuring; forced on/off and low-end do not measure', () => {
    const run = (o: Parameters<typeof make>[0]) => {
      const { w, r, sun } = make(o);
      for (let i = 0; i < GOVERNOR.settleFrames + GOVERNOR.windowFrames + 5; i++) {
        const t = performance.now();
        while (performance.now() - t < 0.2); // fake renderer is instant, so fake the cost below
        w.render(0.016);
      }
      return { s: w.stats(), r, sun };
    };
    const spy = vi.spyOn(performance, 'now');
    let t = 0;
    spy.mockImplementation(() => (t += 20)); // every call advances 20 ms: cpu 20 ms per frame
    const auto = run({ touch: true, lowEnd: false });
    expect([auto.s.shadows, auto.s.shadowGovernor]).toEqual(['off', 'off']);
    expect(auto.r.shadowMap!.enabled).toBe(false);
    expect(auto.sun.castShadow).toBe(false);
    const forced = run({ touch: true, lowEnd: false, shadows: 'on' });
    expect([forced.s.shadows, forced.s.shadowGovernor]).toEqual(['on', 'fixed']);
    const low = run({ touch: true, lowEnd: true });
    expect([low.s.shadows, low.s.shadowGovernor]).toEqual(['off', 'fixed']);
    spy.mockRestore();
  });
});

describe('stats across passes', () => {
  it('reports main-pass calls with the shadow pass separate, reset once per frame', () => {
    const info = {
      render: { calls: 0, triangles: 0 },
      autoReset: true,
      reset: vi.fn(() => {
        info.render.calls = 0;
        info.render.triangles = 0;
      }),
    };
    const r = fake() as RendererLike & { shadowMap: { render?: () => void } };
    r.info = info;
    r.shadowMap.render = () => {
      info.render.calls += 30;
      info.render.triangles += 3000;
    };
    r.render = () => {
      r.shadowMap.render!();
      info.render.calls += 12;
      info.render.triangles += 500;
    };
    const parent = { clientWidth: 8, clientHeight: 6 } as unknown as HTMLElement;
    const w = createWorld3d(parent, { renderer: () => r, chunkSize: 4, touch: false });
    expect(info.autoReset).toBe(false);
    w.render(0.016);
    w.render(0.016);
    expect(info.reset).toHaveBeenCalledTimes(2);
    const s = w.stats();
    expect([s.drawCalls, s.triangles, s.shadowDrawCalls]).toEqual([12, 500, 30]);
  });
});

describe('natural palette', () => {
  it('terrain colours stay under the saturation bound', () => {
    for (const [kind, s] of Object.entries(PALETTE_3D))
      expect(saturationOf(s.base), kind).toBeLessThanOrEqual(MAX_SAT);
  });
  it('natural() lowers saturation and never brightens', () => {
    for (const c of [0xff7a1c, 0x2f7d32, 0x4f6f8f, 0xb4513a]) {
      expect(saturationOf(natural(c))).toBeLessThan(saturationOf(c));
      expect(
        new THREE.Color(natural(c)).getHSL({ h: 0, s: 0, l: 0 }, THREE.SRGBColorSpace).l,
      ).toBeLessThanOrEqual(
        new THREE.Color(c).getHSL({ h: 0, s: 0, l: 0 }, THREE.SRGBColorSpace).l,
      );
    }
  });
  it('water is a deeper teal than the 2D blue', () => {
    const c = new THREE.Color(PALETTE_3D.water!.base);
    expect(c.g).toBeGreaterThan(c.r);
    expect(c.b).toBeGreaterThan(c.r);
    expect(c.b).toBeLessThan(0.3);
  });
});

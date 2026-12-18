import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { createWorld3d, type RendererLike } from './world3d';
import { planShadows, SHADOW_SIZE_DESKTOP, SHADOW_SIZE_TOUCH } from './lighting3d';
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
  it('figures, monsters, trees, buildings cast; ground, buildings, facilities receive', () => {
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
    for (const m of meshesOf(b)) expect([m.castShadow, m.receiveShadow]).toEqual([true, true]);
    expect(b.matrixAutoUpdate).toBe(false);
    const inst = meshesOf(w.scene).filter((m) => (m as THREE.InstancedMesh).isInstancedMesh);
    expect(inst.length).toBeGreaterThan(0);
    for (const m of inst) expect(m.castShadow).toBe(true);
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

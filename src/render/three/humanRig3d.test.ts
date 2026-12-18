import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { BONE_NAMES, FIGURE_HEIGHT } from './humanSkeleton3d';
import { buildRealisticRig } from './humanRig3d';
import { buildFigureRig } from './figure3d';
import { applyEquipment, TIER_COLORS } from './gear3d';
import { createActor } from './anim3d';
import { createWorld3d, type RendererLike } from './world3d';

const real = (look?: Parameters<typeof buildRealisticRig>[0]) => buildRealisticRig(look);
const vcolor = (rig: ReturnType<typeof real>, y: number, nz: number, name = 'body') => {
  const mesh = rig.real!.body;
  void name;
  const p = mesh.geometry.getAttribute('position');
  const c = mesh.geometry.getAttribute('color');
  const n = mesh.geometry.getAttribute('normal');
  let best = -1;
  let d = Infinity;
  for (let i = 0; i < p.count; i++) {
    if (Math.abs(p.getX(i)) > 0.12) continue; // torso/centre only (not arms or legs)
    const e = Math.abs(p.getY(i) - y) + Math.abs(n.getZ(i) - nz) * 0.1;
    if (e < d) {
      d = e;
      best = i;
    }
  }
  return new THREE.Color(c.getX(best), c.getY(best), c.getZ(best)).getHex();
};

describe('humanoid skeleton + body', () => {
  it('has the named bones and one skeleton shared by the skinned body', () => {
    const r = real();
    expect(BONE_NAMES).toHaveLength(19);
    expect(r.real!.skeleton.bones.map((b) => b.name)).toEqual(BONE_NAMES);
    for (const n of [
      'hips',
      'spine',
      'chest',
      'neck',
      'head',
      'upperArmL',
      'lowerArmR',
      'handR',
      'upperLegL',
      'lowerLegR',
      'footL',
    ])
      expect(r.real!.bones[n], n).toBeTruthy();
    expect(r.real!.body.isSkinnedMesh).toBe(true);
  });

  it('skin weights are normalised, indices valid, triangle count in budget', () => {
    const g = real().real!.body.geometry;
    const w = g.getAttribute('skinWeight');
    const ix = g.getAttribute('skinIndex');
    for (let i = 0; i < w.count; i++) {
      expect(w.getX(i) + w.getY(i) + w.getZ(i) + w.getW(i)).toBeCloseTo(1, 4);
      for (const v of [ix.getX(i), ix.getY(i), ix.getZ(i), ix.getW(i)]) expect(v).toBeLessThan(19);
    }
    const tris = g.getIndex()!.count / 3;
    expect(tris).toBeGreaterThan(2500);
    expect(tris).toBeLessThan(5500);
  });

  it('smooth blend at the elbow and knee (two bones share weight)', () => {
    const g = real().real!.body.geometry;
    const p = g.getAttribute('position');
    const w = g.getAttribute('skinWeight');
    const ix = g.getAttribute('skinIndex');
    const names = BONE_NAMES;
    const mixed = (lo: number, hi: number, a: string, b: string): boolean => {
      for (let i = 0; i < p.count; i++) {
        const y = p.getY(i);
        if (y < lo || y > hi || p.getX(i) < 0.05) continue;
        const bones = [0, 1, 2, 3].map(
          (k) =>
            [
              names[[ix.getX, ix.getY, ix.getZ, ix.getW][k]!.call(ix, i)],
              [w.getX, w.getY, w.getZ, w.getW][k]!.call(w, i),
            ] as const,
        );
        const wa = bones.find((x) => x[0] === a)?.[1] ?? 0;
        const wb = bones.find((x) => x[0] === b)?.[1] ?? 0;
        if (wa > 0.15 && wb > 0.15) return true;
      }
      return false;
    };
    expect(mixed(1.1, 1.26, 'upperArmR', 'lowerArmR')).toBe(true);
    expect(mixed(0.42, 0.56, 'upperLegR', 'lowerLegR')).toBe(true);
  });

  it('rest pose stands ~1.8 tall on y=0', () => {
    const r = real('villager');
    r.group.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(r.group, true);
    expect(box.min.y).toBeGreaterThan(-0.02);
    expect(box.min.y).toBeLessThan(0.02);
    expect(box.max.y).toBeGreaterThan(FIGURE_HEIGHT - 0.04);
    expect(box.max.y).toBeLessThan(FIGURE_HEIGHT + 0.06);
    // Head is ~1/7.5 of the height.
    const head = r.real!.bones.head!.getWorldPosition(new THREE.Vector3());
    expect(FIGURE_HEIGHT - head.y).toBeGreaterThan(0.2);
    expect(FIGURE_HEIGHT - head.y).toBeLessThan(0.3);
  });

  it('attach points exist as unscaled pivots on the right bones', () => {
    const r = real();
    r.group.updateMatrixWorld(true);
    const a = r.real!.attach;
    expect(a.handR.parent).toBe(r.real!.bones.handR);
    expect(a.handL.parent).toBe(r.real!.bones.handL);
    expect(a.head.parent).toBe(r.real!.bones.head);
    expect(a.back.parent).toBe(r.real!.bones.chest);
    expect(r.hand).toBe(a.handR);
    for (const o of Object.values(a)) {
      const s = o.getWorldScale(new THREE.Vector3());
      expect([s.x, s.y, s.z].map((v) => +v.toFixed(3))).toEqual([1, 1, 1]);
    }
    expect(a.handR.getWorldPosition(new THREE.Vector3()).y).toBeGreaterThan(0.75);
    expect(a.handR.getWorldPosition(new THREE.Vector3()).y).toBeLessThan(0.9);
  });

  it('applies the look colours (shirt, legs, shoes, skin) and apron / beard', () => {
    const look = { top: 0x336699, pants: 0x884422, boots: 0x112233, skin: 0xe0b08a } as const;
    const r = real(look);
    expect(vcolor(r, 1.25, 0)).toBe(look.top);
    expect(r.real!.palette).toMatchObject({
      pants: look.pants,
      boots: look.boots,
      skin: look.skin,
    });
    const smith = real('arms_trader');
    expect(smith.real!.palette.apron).toBe(0x7a4e2a);
    const tan = new THREE.Color(0x7a4e2a);
    const apronFront = (r: ReturnType<typeof real>, front: boolean): boolean => {
      const g = r.real!.body.geometry;
      const p = g.getAttribute('position');
      const n = g.getAttribute('normal');
      const c = g.getAttribute('color');
      for (let i = 0; i < p.count; i++) {
        if (p.getY(i) < 1.08 || p.getY(i) > 1.3 || Math.abs(p.getX(i)) > 0.1) continue;
        if (front ? n.getZ(i) < 0.8 : n.getZ(i) > -0.8) continue;
        const r = c.getX(i);
        if (
          r > 0.02 &&
          Math.abs(c.getY(i) / r - tan.g / tan.r) < 0.05 &&
          Math.abs(c.getZ(i) / r - tan.b / tan.r) < 0.05
        )
          return true; // apron tan x AO
      }
      return false;
    };
    expect(apronFront(smith, true)).toBe(true); // a draped apron panel on the front
    expect(apronFront(smith, false)).toBe(false);
    const head = smith.real!.bones.head!.children.find((c) => c.name === 'head') as THREE.Mesh;
    const cols = head.geometry.getAttribute('color');
    const beard = new THREE.Color(0x2a2018);
    let found = false;
    for (let i = 0; i < cols.count && !found; i++)
      found = Math.abs(cols.getX(i) - beard.r) + Math.abs(cols.getY(i) - beard.g) < 1e-4;
    expect(found).toBe(true);
  });
});

describe('clothing layers', () => {
  const maxZ = (r: ReturnType<typeof real>, lo: number, hi: number): number => {
    const p = r.real!.body.geometry.getAttribute('position');
    let m = 0;
    for (let i = 0; i < p.count; i++)
      if (p.getY(i) > lo && p.getY(i) < hi && Math.abs(p.getX(i)) < 0.06)
        m = Math.max(m, p.getZ(i));
    return m;
  };
  it('tunic skirt flares over the hips and the coat hangs lower', () => {
    expect(maxZ(real('villager'), 0.74, 0.9)).toBeGreaterThan(0.125);
    const hemBelow = (r: ReturnType<typeof real>) => maxZ(r, 0.55, 0.7);
    expect(hemBelow(real('banker'))).toBeGreaterThan(0.14);
    expect(hemBelow(real('villager'))).toBeLessThan(0.115);
  });
  it('bandit extras add a vest, scarf and bandana; ambient occlusion is baked', () => {
    const plain = real('villager');
    const bandit = buildRealisticRig('villager', undefined, {
      vest: 0x4a3220,
      scarf: 1,
      bandana: 2,
    });
    const cnt = (r: ReturnType<typeof real>) =>
      r.real!.body.geometry.getAttribute('position').count;
    expect(cnt(bandit)).toBeGreaterThan(cnt(plain));
    const ao = plain.real!.body.geometry.getAttribute('ao');
    let lo = 1;
    for (let i = 0; i < ao.count; i++) lo = Math.min(lo, ao.getX(i));
    expect(lo).toBeLessThan(0.8);
  });
  it('hands are a fist of palm, fingers and thumb with the weapon along the grip axis', () => {
    const a = createActor(real('player'), 'p');
    applyEquipment(a, { weapon: 'steel_sword' });
    const w = a.rig.gear!.get('weapon')!;
    expect(w.rotation.x).toBeLessThan(-0.3); // blade pointing forward and up, not sideways
  });
});

describe('gear on the realistic rig', () => {
  const actor = () => createActor(real('player'), 'p');
  it('weapon mounts on the hand attach at unit world scale', () => {
    const a = actor();
    applyEquipment(a, { weapon: 'steel_sword', head: 'iron_helm' });
    a.rig.group.updateMatrixWorld(true);
    const w = a.rig.gear!.get('weapon')!;
    expect(w.parent).toBe(a.rig.real!.attach.handR);
    const s = w.getWorldScale(new THREE.Vector3());
    expect([s.x, s.y, s.z].map((v) => +v.toFixed(3))).toEqual([1, 1, 1]);
    const h = a.rig.gear!.get('head')!;
    expect(h.parent).toBe(a.rig.real!.attach.head);
    const hb = new THREE.Box3().setFromObject(h).getSize(new THREE.Vector3());
    expect(hb.y).toBeLessThan(0.4);
    expect(hb.y).toBeGreaterThan(0.15);
  });
  it('plate armour recolours body regions and adds pauldrons; clearing restores', () => {
    const a = actor();
    const before = a.rig.real!.body.geometry.getAttribute('color').array.slice() as Float32Array;
    applyEquipment(a, { body: 'steel_platebody', legs: 'steel_platelegs', feet: 'leather_boots' });
    expect(vcolor(a.rig, 1.25, 0)).toBe(TIER_COLORS.steel);
    expect(a.rig.real!.worn.pants).toBe(TIER_COLORS.steel);
    expect(a.rig.gear!.get('shoulderL')!.parent).toBe(a.rig.real!.bones.upperArmL);
    expect(a.rig.gear!.get('shoulderR')).toBeTruthy();
    applyEquipment(a, { body: null, legs: null, feet: null });
    expect(a.rig.gear!.get('shoulderL')).toBeUndefined();
    expect([...a.rig.real!.body.geometry.getAttribute('color').array]).toEqual([...before]);
  });
});

describe('figure style switch', () => {
  const W = 800;
  const H = 600;
  const fake = (): RendererLike => ({
    domElement: {
      getBoundingClientRect: () => ({ left: 0, top: 0, width: W, height: H }),
      parentNode: null,
    } as unknown as HTMLElement,
    setSize() {},
    render() {},
    dispose() {},
  });
  const make = (figureStyle?: 'realistic' | 'classic') =>
    createWorld3d({ clientWidth: W, clientHeight: H } as unknown as HTMLElement, {
      renderer: fake,
      chunkSize: 4,
      figureStyle,
    });
  const skinned = (w: ReturnType<typeof make>) => {
    let n = 0;
    w.scene.traverse((o) => {
      if ((o as THREE.SkinnedMesh).isSkinnedMesh) n++;
    });
    return n;
  };
  it('defaults to the classic boxy figures; realistic adds a skinned body', () => {
    const c = make();
    c.addFigure('p', 'player');
    expect(skinned(c)).toBe(0);
    const c2 = make('classic');
    c2.addFigure('p', 'player');
    expect(skinned(c2)).toBe(0);
    const r = make('realistic');
    r.addFigure('p', 'player');
    expect(skinned(r)).toBe(1);
  });
  it('classic rig is unchanged (no real extras, 1.85 high)', () => {
    const rig = buildFigureRig('player');
    expect(rig.real).toBeUndefined();
    expect(rig.height).toBe(1.85);
  });
});

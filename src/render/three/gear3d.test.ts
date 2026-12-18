import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { buildFigureRig } from './figure3d';
import { buildRealisticRig } from './humanRig3d';
import { parseGear as shared, TIER_COLORS as SHARED_COLORS } from '@render/gearParse';
import { createActor, setActorAnim, updateActor } from './anim3d';
import { applyEquipment, parseGear, TIER_COLORS } from './gear3d';

const Q = new THREE.Quaternion();
function actor() {
  const a = createActor(buildFigureRig('player'), 'p');
  return a;
}
const find = (a: ReturnType<typeof actor>, slot: string) => a.rig.gear?.get(slot);
const colorOf = (o: THREE.Object3D) =>
  ((o as THREE.Mesh).material as THREE.MeshLambertMaterial).color.getHex();

describe('worn gear', () => {
  it('weapon sits on the unscaled hand pivot with a sensible size', () => {
    const a = actor();
    applyEquipment(a, { weapon: 'steel_sword' });
    a.rig.group.updateMatrixWorld(true);
    const w = find(a, 'weapon')!;
    expect(w.parent).toBe(a.rig.hand);
    const s = w.getWorldScale(new THREE.Vector3());
    expect([s.x, s.y, s.z].map((v) => +v.toFixed(3))).toEqual([1, 1, 1]);
    const b = new THREE.Box3().setFromObject(w).getSize(new THREE.Vector3());
    expect(Math.max(b.x, b.y, b.z)).toBeGreaterThan(0.5);
    expect(Math.max(b.x, b.y, b.z)).toBeLessThan(1.2);
    const blade = w.children.find((c) => colorOf(c) === TIER_COLORS.steel);
    expect(blade).toBeTruthy();
  });

  it('applies tier colours and shares materials across figures', () => {
    const a = actor();
    const b = actor();
    applyEquipment(a, {
      weapon: 'bronze_mace',
      body: 'iron_platebody',
      legs: 'leather_chaps',
      feet: 'leather_boots',
    });
    applyEquipment(b, { weapon: 'bronze_mace' });
    expect(parseGear('bronze_mace')!.color).toBe(TIER_COLORS.bronze);
    const head = find(a, 'weapon')!.children[1] as THREE.Mesh;
    expect(colorOf(head)).toBe(TIER_COLORS.bronze);
    expect(head.material).toBe((find(b, 'weapon')!.children[1] as THREE.Mesh).material);
    expect(head.geometry).toBe((find(b, 'weapon')!.children[1] as THREE.Mesh).geometry);
    const tops = a.meshes.filter((m) => m.name === 'top');
    expect(colorOf(tops[0]!)).toBe(TIER_COLORS.iron);
    expect(
      a.meshes.filter((m) => m.name === 'pants').every((m) => colorOf(m) === TIER_COLORS.leather),
    ).toBe(true);
    expect(find(a, 'body')!.children.length).toBe(2); // pauldrons
    applyEquipment(a, { body: null, legs: null });
    expect(find(a, 'body')).toBeUndefined();
    expect(colorOf(a.meshes.find((m) => m.name === 'top')!)).not.toBe(TIER_COLORS.iron);
  });

  it('shield is on the left, helm on the head', () => {
    const a = actor();
    applyEquipment(a, { shield: 'iron_kiteshield', head: 'leather_hood' });
    a.rig.group.updateMatrixWorld(true);
    const c = new THREE.Box3().setFromObject(find(a, 'shield')!).getCenter(new THREE.Vector3());
    expect(c.x).toBeLessThan(-0.3);
    const h = new THREE.Box3().setFromObject(find(a, 'head')!).getCenter(new THREE.Vector3());
    expect(h.y).toBeGreaterThan(1.5);
  });

  it('ignores unknown ids and slot mismatches', () => {
    const a = actor();
    applyEquipment(a, { weapon: 'wooden_spoon', shield: 'iron_sword', head: 'gold_helm' });
    expect(a.rig.gear!.size).toBe(0);
  });

  it('weapon is hidden while chopping and returns after', () => {
    const a = actor();
    applyEquipment(a, { weapon: 'iron_battleaxe' });
    setActorAnim(a, 'chop');
    updateActor(a, 0.1, 'on', Q);
    expect(find(a, 'weapon')!.visible).toBe(false);
    expect(a.rig.tool!.axe.visible).toBe(true);
    setActorAnim(a, 'idle');
    updateActor(a, 0.1, 'on', Q);
    expect(find(a, 'weapon')!.visible).toBe(true);
    setActorAnim(a, 'attack');
    updateActor(a, 0.35, 'on', Q);
    expect(find(a, 'weapon')!.rotation.x).toBeGreaterThan(0.3);
  });

  it('arms_trader has an apron look', () => {
    const rig = buildFigureRig('arms_trader');
    expect(rig.body.children.some((c) => c.name === 'apron')).toBe(true);
  });
});

describe('shared parser + accessories on the realistic rig', () => {
  const real = () => createActor(buildRealisticRig('player'), 'r');
  it('3D gear uses the same parse result as 2D (incl. new tiers and fullhelm)', () => {
    expect(TIER_COLORS).toBe(SHARED_COLORS);
    for (const id of [
      'rune_fullhelm',
      'mithril_platebody',
      'adamant_kiteshield',
      'leather_hood',
      'bogus',
    ])
      expect(parseGear(id)).toEqual(shared(id));
    expect(parseGear('rune_fullhelm')!.slot).toBe('head');
  });
  it('cape/neck on the chest bone, ring on the hand bone, quiver on the back; removed on unequip', () => {
    const a = real();
    const r = a.rig.real!;
    applyEquipment(a, {
      cape: 'red_cape',
      neck: 'gold_amulet',
      ring: 'gold_ring',
      ammo: 'bronze_arrow',
    });
    expect(a.rig.gear!.get('cape')!.parent).toBe(r.bones.chest);
    expect(a.rig.gear!.get('neck')!.parent).toBe(r.bones.chest);
    expect(a.rig.gear!.get('ring')!.parent).toBe(r.bones.handL);
    expect(a.rig.gear!.get('ammo')!.parent).toBe(r.attach.back);
    expect(a.meshes.some((m) => m.parent === a.rig.gear!.get('cape'))).toBe(true);
    applyEquipment(a, { cape: null, neck: null, ring: null, ammo: null });
    for (const k of ['cape', 'neck', 'ring', 'ammo']) expect(a.rig.gear!.has(k)).toBe(false);
  });
  it('ammo that is not arrows shows no quiver; a rune full helm recolours the head piece', () => {
    const a = real();
    applyEquipment(a, { ammo: 'bronze_bolt', head: 'rune_fullhelm' });
    expect(a.rig.gear!.has('ammo')).toBe(false);
    expect(a.rig.gear!.get('head')).toBeTruthy();
  });
});

describe('plate armour structure (realistic rig)', () => {
  const real = () => createActor(buildRealisticRig('player'), 'r');
  const kids = (a: ReturnType<typeof real>, slot: string) => a.rig.gear!.get(slot)!.children;
  it('full helm has guard parts, med helm a nasal guard on a rim band', () => {
    const a = real();
    applyEquipment(a, { head: 'rune_fullhelm' });
    const full = kids(a, 'head').length;
    expect(full).toBeGreaterThanOrEqual(12); // skull, flare, cheeks, brow, slit, post, holes, crest
    applyEquipment(a, { head: 'steel_helm' });
    const med = kids(a, 'head').length;
    expect(med).toBeGreaterThanOrEqual(4);
    expect(full).toBeGreaterThan(med);
  });
  it('platebody has pauldrons + plate lines, platelegs have tassets; removed on unequip', () => {
    const a = real();
    applyEquipment(a, { body: 'adamant_platebody', legs: 'adamant_platelegs' });
    expect(a.rig.gear!.has('shoulderL') && a.rig.gear!.has('shoulderR')).toBe(true);
    expect(a.rig.gear!.has('tassetL') && a.rig.gear!.has('tassetR')).toBe(true);
    expect(kids(a, 'body').length).toBeGreaterThanOrEqual(5);
    const mesh = kids(a, 'body')[0] as THREE.Mesh;
    expect((mesh.material as THREE.MeshLambertMaterial).vertexColors).toBe(true);
    expect(mesh.geometry.getAttribute('color')).toBeTruthy();
    applyEquipment(a, { body: null, legs: null });
    for (const k of ['shoulderL', 'shoulderR', 'tassetL', 'tassetR', 'body'])
      expect(a.rig.gear!.has(k)).toBe(false);
  });
  it('tiers stay distinguishable and the kite shield has rim, field, stripe and boss', () => {
    const a = real();
    const cols = new Set<number>();
    for (const t of ['bronze', 'iron', 'steel', 'mithril', 'adamant', 'rune']) {
      applyEquipment(a, { body: `${t}_platebody` });
      cols.add(
        ((kids(a, 'body')[0] as THREE.Mesh).material as THREE.MeshLambertMaterial).color.getHex(),
      );
    }
    expect(cols.size).toBe(6);
    applyEquipment(a, { shield: 'iron_kiteshield' });
    expect(kids(a, 'shield').length).toBeGreaterThanOrEqual(7);
  });
});

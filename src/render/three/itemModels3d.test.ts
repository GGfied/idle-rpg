import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import {
  buildItemModel,
  frameIconCamera,
  iconTiltFor,
  hasItemModel,
  ICON_CAMERA,
  ITEM_MODEL_FALLBACK,
  itemMat,
} from './itemModels3d';

// Hardcoded: keep in sync with render/itemIcons.test.ts (render may not import features).
const T = ['bronze', 'iron', 'steel'];
const IDS = [
  ...['logs', 'oak_logs', 'bronze_axe', 'iron_axe', 'copper_ore', 'tin_ore', 'iron_ore', 'coal'],
  ...['bronze_pickaxe', 'iron_pickaxe', 'steel_pickaxe', 'small_fishing_net', 'fishing_rod'],
  ...['fishing_bait', 'tinderbox', 'ashes', 'hammer', 'burnt_fish', 'burnt_meat'],
  ...['raw_shrimp', 'raw_anchovies', 'raw_sardine', 'raw_herring', 'raw_trout', 'raw_mackerel'],
  ...['shrimps', 'anchovies', 'sardine', 'herring', 'trout', 'mackerel'],
  ...['raw_chicken', 'raw_beef', 'cooked_chicken', 'cooked_beef'],
  ...['bones', 'big_bones', 'wolf_bones', 'feather', 'cowhide', 'rat_tail', 'spider_silk'],
  ...['bat_wing', 'boar_tusk', 'wolf_pelt', 'bandit_bandana', 'bone_fragment', 'goblin_charm'],
  ...T.map((t) => `${t}_bar`),
  ...T.flatMap((t) =>
    ['dagger', 'sword', 'mace', 'battleaxe', 'helm', 'platebody', 'platelegs', 'kiteshield'].map(
      (p) => `${t}_${p}`,
    ),
  ),
  ...['hood', 'body', 'chaps', 'gloves', 'boots'].map((p) => `leather_${p}`),
];

const meshes = (g: THREE.Object3D): THREE.Mesh[] => {
  const out: THREE.Mesh[] = [];
  g.traverse((o) => (o as THREE.Mesh).isMesh && out.push(o as THREE.Mesh));
  return out;
};

describe('item models', () => {
  it('covers every item id or lists a reason', () => {
    for (const id of IDS) {
      const m = buildItemModel(id);
      if (!m) expect(ITEM_MODEL_FALLBACK[id], id).toBeTruthy();
    }
    expect(IDS.filter((i) => !hasItemModel(i))).toEqual([]);
  });
  it('unknown ids return null', () => {
    expect(buildItemModel('nope')).toBeNull();
    expect(buildItemModel('')).toBeNull();
    expect(buildItemModel('constructor')).toBeNull();
  });
  it('every model has meshes, a finite bbox and is centred', () => {
    for (const id of IDS) {
      const m = buildItemModel(id)!;
      expect(meshes(m).length, id).toBeGreaterThan(0);
      const box = new THREE.Box3().setFromObject(m);
      const size = box.getSize(new THREE.Vector3());
      const c = box.getCenter(new THREE.Vector3());
      for (const n of [size.x, size.y, size.z, c.x, c.y, c.z])
        expect(Number.isFinite(n), id).toBe(true);
      expect(Math.max(size.x, size.y, size.z), id).toBeGreaterThan(0.2);
      expect(Math.max(size.x, size.y, size.z), id).toBeLessThan(3);
      expect(c.length(), id).toBeLessThan(1e-6);
    }
  });
  it('same colour shares one material across models', () => {
    const a = meshes(buildItemModel('bronze_bar')!).map((x) => x.material);
    const b = meshes(buildItemModel('bronze_sword')!).map((x) => x.material);
    const c = meshes(buildItemModel('bronze_axe')!).map((x) => x.material);
    expect(b.every((x) => x === itemMat((x as THREE.MeshLambertMaterial).color.getHex()))).toBe(
      true,
    );
    expect(c.some((x) => a.includes(x))).toBe(true); // bronze bar and bronze axe share the bronze material
    expect(c.some((x) => b.includes(x))).toBe(true);
  });
  it('tiers differ in colour', () => {
    const col = (id: string) =>
      new Set(
        meshes(buildItemModel(id)!).map((m) =>
          (m.material as THREE.MeshLambertMaterial).color.getHex(),
        ),
      );
    expect(col('bronze_helm')).not.toEqual(col('steel_helm'));
  });
  it('icon camera frames every model inside the frustum at ~90% fill', () => {
    const v = new THREE.Vector3();
    for (const id of IDS) {
      const m = buildItemModel(id)!;
      const cam = frameIconCamera(m, iconTiltFor(id));
      cam.updateMatrixWorld(true);
      let max = 0;
      for (const mesh of meshes(m)) {
        const pos = mesh.geometry.getAttribute('position');
        for (let i = 0; i < pos.count; i++) {
          v.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld).project(cam);
          max = Math.max(max, Math.abs(v.x), Math.abs(v.y));
        }
      }
      expect(max, id).toBeGreaterThan(0.88);
      expect(max, id).toBeLessThanOrEqual(ICON_CAMERA.fill + 1e-6);
      expect(max, id).toBeGreaterThan(ICON_CAMERA.fill - 0.01);
    }
  });
});

import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { buildRealisticRig, RIG_EXTRAS } from './humanRig3d';
import { resolveLook } from './figure3d';
import { NPC_LOOKS } from '@render/figureLooks';
import { PROP_MOUNT, type PropId } from './humanProps3d';

const KEYS = ['village_guide', 'quarry_foreman', 'guild_clerk'] as const;
const EXPECT: Record<(typeof KEYS)[number], PropId[]> = {
  village_guide: ['staff', 'satchel'],
  quarry_foreman: ['hardcap', 'pickaxe'],
  guild_clerk: ['ledger', 'spectacles'],
};

describe('C2c realistic NPC looks + props', () => {
  it('look keys resolve to the 2D NPC looks and have rig extras', () => {
    for (const k of KEYS) {
      expect(resolveLook(k)).toBe(NPC_LOOKS[k]);
      expect(RIG_EXTRAS[k]!.props).toEqual(EXPECT[k]);
    }
  });

  it('every prop attaches to its mount bone / pivot and carries meshes', () => {
    for (const k of KEYS) {
      const rig = buildRealisticRig(k);
      for (const id of EXPECT[k]) {
        const g = rig.group.getObjectByName(`prop_${id}`)!;
        expect(g, `${k}/${id}`).toBeDefined();
        const mount = PROP_MOUNT[id];
        const parentBone = (o: THREE.Object3D): string => {
          for (let p = o.parent; p; p = p.parent) if (p instanceof THREE.Bone) return p.name;
          return '';
        };
        // attach pivots (attachHead / attachHandR) sit on the head / handR bones.
        expect(parentBone(g)).toBe(mount);
        let meshes = 0;
        g.traverse((o) => o instanceof THREE.Mesh && meshes++);
        expect(meshes).toBeGreaterThan(1);
      }
    }
  });

  it('staff reaches the floor and head height; hardcap sits on top of the head', () => {
    const rig = buildRealisticRig('village_guide');
    rig.group.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(rig.group.getObjectByName('prop_staff')!);
    expect(box.min.y).toBeLessThan(0.05);
    expect(box.max.y).toBeGreaterThan(1.7);
    const fore = buildRealisticRig('quarry_foreman');
    fore.group.updateMatrixWorld(true);
    const cap = new THREE.Box3().setFromObject(fore.group.getObjectByName('prop_hardcap')!);
    expect(cap.max.y).toBeGreaterThan(1.74);
    expect(cap.max.y).toBeLessThan(1.9);
  });

  it('a look without extras has no props', () => {
    expect(buildRealisticRig('banker').group.getObjectByName('prop_staff')).toBeUndefined();
  });
});

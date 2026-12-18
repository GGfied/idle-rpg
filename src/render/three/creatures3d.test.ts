import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { buildMonsterRig } from './monsters3d';
import { createActor, setActorAnim, updateActor, ONE_SHOT } from './anim3d';
import { CREATURES, signature } from './creatures3d';
import { cm } from './creatureMats3d';

const KINDS = [
  'chicken',
  'rat',
  'cow',
  'goblin',
  'giant_spider',
  'hill_boar',
  'cave_bat',
  'wolf',
  'bandit',
  'skeleton',
];
const Q = new THREE.Quaternion();

describe('creatures3d', () => {
  it('has one model per modelKey', () => {
    expect(Object.keys(CREATURES).sort()).toEqual([...KINDS].sort());
  });
  it('every kind has a distinct geometry signature within the triangle budget', () => {
    const sigs = KINDS.map((k) => signature(buildMonsterRig(k).group));
    expect(new Set(sigs.map((s) => `${s.tris}/${s.size}`)).size).toBe(KINDS.length);
    for (const s of sigs) {
      expect(s.tris).toBeGreaterThanOrEqual(300);
      expect(s.tris).toBeLessThanOrEqual(2500);
    }
  });
  it('textures are created once per kind and shared by instances', () => {
    for (const k of ['wolf', 'cow', 'skeleton', 'giant_spider']) {
      const maps = (r: ReturnType<typeof buildMonsterRig>) => {
        const out = new Set<THREE.Texture>();
        r.group.traverse((o) => {
          const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
          if (m?.map) out.add(m.map);
        });
        return out;
      };
      const a = maps(buildMonsterRig(k));
      const b = maps(buildMonsterRig(k));
      expect(a.size).toBeGreaterThan(0);
      expect([...a].every((t) => b.has(t))).toBe(true);
      for (const t of a) expect((t.image as { width: number }).width).toBeLessThanOrEqual(256);
    }
    expect(cm('wolf', 'fur')).toBe(cm('wolf', 'fur'));
    expect(cm('wolf', 'fur').map).not.toBe(cm('rat', 'fur').map);
  });
  it('scales by size and keeps the pick id', () => {
    const a = createActor(buildMonsterRig('cow', 2), 'm1');
    expect(a.rig.group.scale.x).toBe(2);
    expect(a.rig.group.userData.pickId).toBe('m1');
    expect(a.meshes.length).toBeGreaterThan(5);
  });
  it('maps every creature onto the plan pivots anim3d drives', () => {
    for (const k of KINDS) {
      const r = buildMonsterRig(k);
      if (r.plan === 'humanoid') {
        expect(r.arms).toHaveLength(2);
        expect(r.legs).toHaveLength(2);
        expect(r.gear?.get('weapon')).toBeTruthy();
      } else if (r.plan === 'bird') expect(r.wings).toHaveLength(2);
      else expect(r.legs.length).toBeGreaterThanOrEqual(4);
      expect(r.legPhase.length).toBe(r.legs.length);
      const a = createActor(r, k);
      const rest = r.body.rotation.clone();
      for (const st of ['walk', 'attack', 'hit', 'death'] as const) {
        setActorAnim(a, st);
        updateActor(a, ONE_SHOT[st] ? ONE_SHOT[st]! * 0.45 : 0.2, 'on', Q);
      }
      expect(r.body.rotation.z).toBeGreaterThan(0.2); // death toppled it
      expect(rest.z).toBe(0);
    }
  });
  it('spider legs lift on walk (8 yawed pivots)', () => {
    const r = buildMonsterRig('giant_spider');
    expect(r.legs).toHaveLength(8);
    const a = createActor(r, 's');
    setActorAnim(a, 'walk');
    updateActor(a, 0.17, 'on', Q);
    expect(Math.abs(r.legs[0]!.rotation.x)).toBeGreaterThan(0.1);
  });
});

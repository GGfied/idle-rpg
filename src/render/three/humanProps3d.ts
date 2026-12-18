import * as THREE from 'three';
import { BALL, BOX, LIMB, part, pivot, type V3 } from './figure3d';
import { BONE_DEFS } from './humanSkeleton3d';
import { trackShared } from './sharedResources3d';

/** Carried / worn props of NPC looks that the shared FigureLook has no field for. */
export type PropId = 'staff' | 'satchel' | 'hardcap' | 'pickaxe' | 'ledger' | 'spectacles';

/** Bone (or attach pivot) each prop mounts on. Props author in figure space; bone mounts are offset by the joint. */
export const PROP_MOUNT: Record<PropId, string> = {
  staff: 'handR',
  satchel: 'chest',
  hardcap: 'head',
  pickaxe: 'chest',
  ledger: 'lowerArmL',
  spectacles: 'head',
};

const RING = trackShared(new THREE.TorusGeometry(0.5, 0.075, 6, 14));
const CAP = trackShared(new THREE.SphereGeometry(0.5, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.42));

const WOOD = 0x6b4a2a;
const LEATHER = 0x7a4e2a;

/** Cylinder from point a to b (figure space). */
function rod(parent: THREE.Object3D, name: string, a: V3, b: V3, r: number, color: number): void {
  const va = new THREE.Vector3(...a);
  const d = new THREE.Vector3(...b).sub(va);
  const m = part(parent, name, LIMB, color, [r * 2, d.length(), r * 2], [0, 0, 0]);
  m.position.copy(va).addScaledVector(d, 0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
}

const joint = (name: string): V3 => BONE_DEFS.find((b) => b.name === name)!.at;

/** A pivot on `bone` whose origin is figure-space origin (the bone has identity rest rotation). */
function figureSpace(bone: THREE.Object3D, name: string): THREE.Group {
  const j = joint(bone.name);
  return pivot(bone, name, [-j[0], -j[1], -j[2]]);
}

/**
 * Build the props onto the rig. `bones` = skeleton bones, `attach` = head / handR pivots (see AttachPoints).
 * Each prop's root group is named `prop_<id>` and parented to PROP_MOUNT[id].
 */
export function addProps(
  ids: readonly PropId[],
  bones: Record<string, THREE.Bone>,
  attach: { head: THREE.Object3D; handR: THREE.Object3D },
): void {
  for (const id of ids) {
    const name = `prop_${id}`;
    const mount = PROP_MOUNT[id];
    switch (id) {
      case 'staff': {
        // Walking staff planted beside the right hand, floor to just above head height.
        const g = pivot(attach.handR, name, [0, 0, 0]);
        const handY = joint('handR')[1] - 0.05;
        const len = 1.75;
        rod(g, 'staffShaft', [0.0, -handY, 0.01], [0, len - handY, 0.01], 0.022, WOOD);
        part(g, 'staffKnob', BALL, 0x8a6a3a, [0.07, 0.07, 0.07], [0, len - handY + 0.02, 0.01]);
        break;
      }
      case 'satchel': {
        // Strap across the chest from the right shoulder to the left hip, pouch at the hip.
        const g = figureSpace(bones[mount]!, name);
        const strap = part(g, 'satchelStrap', BOX, 0x5a3a1e, [0.05, 0.62, 0.3], [0, 1.2, 0]);
        strap.rotation.z = -0.52;
        part(g, 'satchelBag', BOX, LEATHER, [0.1, 0.17, 0.22], [-0.2, 1.02, 0.01]);
        part(g, 'satchelFlap', BOX, 0x5a3a1e, [0.11, 0.06, 0.23], [-0.2, 1.1, 0.01]);
        break;
      }
      case 'hardcap': {
        const g = pivot(attach.head, name, [0, 0, 0]);
        part(g, 'capDome', CAP, 0xf2c21a, [0.25, 0.34, 0.29], [0, -0.012, -0.006]);
        part(g, 'capBrim', BOX, 0xe0b010, [0.2, 0.014, 0.1], [0, 0.058, 0.12]);
        break;
      }
      case 'pickaxe': {
        // Carried over the right shoulder: haft slants up behind the neck, head hangs behind the back.
        const g = figureSpace(bones[mount]!, name);
        const top: V3 = [0.17, 1.52, -0.2];
        rod(g, 'pickHaft', [0.2, 1.0, 0.1], top, 0.02, WOOD);
        part(g, 'pickHead', BOX, 0x8a929c, [0.42, 0.05, 0.05], [top[0], top[1], top[2]]);
        for (const s of [-1, 1])
          part(
            g,
            'pickTip',
            BOX,
            0x6a727c,
            [0.07, 0.035, 0.035],
            [top[0] + s * 0.23, top[1] - 0.02, top[2]],
          );
        break;
      }
      case 'ledger': {
        const g = figureSpace(bones[mount]!, name);
        part(g, 'ledgerBook', BOX, 0x5a1e24, [0.07, 0.24, 0.17], [-0.25, 1.12, 0.07]);
        part(g, 'ledgerPages', BOX, 0xeee6cc, [0.05, 0.22, 0.15], [-0.222, 1.12, 0.07]);
        break;
      }
      case 'spectacles': {
        const g = pivot(attach.head, name, [0, 0.012, 0.106]);
        for (const s of [-1, 1])
          part(g, 'lens', RING, 0xc9a24a, [0.044, 0.044, 0.044], [s * 0.032, 0, 0]);
        part(g, 'bridge', BOX, 0xc9a24a, [0.02, 0.006, 0.006], [0, 0.008, 0]);
        for (const s of [-1, 1])
          part(g, 'arm', BOX, 0xc9a24a, [0.005, 0.005, 0.1], [s * 0.062, 0, -0.05]);
        break;
      }
    }
  }
}

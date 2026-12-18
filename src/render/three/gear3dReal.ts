import * as THREE from 'three';
import { part, pivot, type Rig, type V3 } from './figure3d';
import type { Region } from './humanBody3d';
import { repaint } from './humanRig3d';
import type { GearSet, GearSlot } from './gear3d';
import { trackShared } from './sharedResources3d';

/**
 * Equipment on the realistic rig. Gear mounts on the rig's attach points / bones (all unscaled pivots, so models keep
 * world scale); armour recolours body regions and adds shoulder / chest meshes on the shoulder + chest bones.
 * gear3d injects its own tables (no import cycle).
 */
export interface GearDeps {
  parseGear(id: string): { slot: GearSlot; piece: string; color: number } | null;
  buildWeaponShapes(parent: THREE.Object3D, piece: string, color: number): void;
}

const SMOOTH = trackShared(new THREE.SphereGeometry(0.5, 14, 10));
const BOX = trackShared(new THREE.BoxGeometry(1, 1, 1));

/** Body regions each armour slot recolours. */
const SLOT_REGIONS: Partial<Record<GearSlot, Region[]>> = {
  body: ['top', 'sleeve', 'hem'],
  legs: ['pants'],
  hands: ['hand'],
  feet: ['boots'],
};

function mount(rig: Rig, slot: string, parent: THREE.Object3D, make: (g: THREE.Group) => void) {
  const g = pivot(parent, `gear_${slot}`, [0, 0, 0]);
  make(g);
  rig.gear!.set(slot, g);
}
const ball = (g: THREE.Object3D, c: number, size: V3, pos: V3) =>
  part(g, 'gear', SMOOTH, c, size, pos);
const box = (g: THREE.Object3D, c: number, size: V3, pos: V3) => part(g, 'gear', BOX, c, size, pos);

export function applyRealGear(rig: Rig, gear: GearSet, deps: GearDeps): void {
  const real = rig.real!;
  const { attach, bones } = real;
  rig.gear ??= new Map();
  for (const key of Object.keys(gear) as GearSlot[]) {
    const id = gear[key];
    const info = id ? deps.parseGear(id) : null;
    if (id && (!info || info.slot !== key)) continue;
    rig.gear.get(key)?.removeFromParent();
    rig.gear.delete(key);
    if (key === 'body') {
      for (const k of ['shoulderL', 'shoulderR']) {
        rig.gear.get(k)?.removeFromParent();
        rig.gear.delete(k);
      }
    }
    const c = info?.color;
    const piece = info?.piece;
    for (const r of SLOT_REGIONS[key] ?? []) {
      if (c === undefined) delete real.worn[r];
      else real.worn[r] = c;
    }
    if (!info) continue;
    switch (key) {
      case 'weapon':
        mount(rig, key, attach.handR, (g) => {
          // Grip axis = z through the closed fist; cock the wrist so the blade points forward and up.
          g.position.z = -0.02;
          g.rotation.x = -0.65;
          deps.buildWeaponShapes(g, piece!, c!);
        });
        rig.gear.get('weapon')!.visible = true;
        break;
      case 'shield':
        mount(rig, key, bones.lowerArmL!, (g) => {
          // Strapped on the forearm, face out; two leather straps wrap the arm.
          g.position.set(-0.07, -0.08, 0.01);
          box(g, c!, [0.025, 0.4, 0.28], [-0.01, 0.04, 0]);
          box(g, c!, [0.025, 0.2, 0.2], [-0.01, -0.2, 0]).rotation.x = Math.PI / 4;
          ball(g, 0xd8c070, [0.07, 0.09, 0.09], [-0.035, 0.04, 0]);
          for (const y of [0.1, -0.06]) box(g, 0x4a3020, [0.1, 0.035, 0.1], [0.04, y, 0]);
        });
        break;
      case 'head':
        mount(rig, key, attach.head, (g) => {
          if (piece === 'helm') {
            ball(g, c!, [0.205, 0.27, 0.245], [0, 0.015, -0.004]);
            box(g, c!, [0.022, 0.11, 0.016], [0, -0.03, 0.118]);
            box(g, c!, [0.02, 0.02, 0.24], [0, 0.14, 0]);
          } else {
            ball(g, c!, [0.21, 0.28, 0.25], [0, 0.015, -0.01]);
            box(g, c!, [0.17, 0.2, 0.05], [0, -0.1, -0.105]);
          }
        });
        break;
      case 'body':
        if (piece === 'platebody') {
          mount(rig, key, bones.chest!, (g) => ball(g, c!, [0.375, 0.34, 0.25], [0, 0.04, 0.0]));
          for (const s of ['L', 'R'] as const)
            mount(rig, `shoulder${s}`, bones[`upperArm${s}`]!, (g) => {
              g.position.y = 0.015;
              ball(g, c!, [0.15, 0.12, 0.15], [0, 0, 0]);
            });
        }
        break;
    }
  }
  repaint(real);
}

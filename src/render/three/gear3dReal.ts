import * as THREE from 'three';
import { part, pivot, type Rig, type V3 } from './figure3d';
import type { Region } from './humanBody3d';
import { repaint } from './humanRig3d';
import type { GearSet, GearSlot } from './gear3d';
import { trackShared } from './sharedResources3d';
import { SPECIAL_CAPES } from '@render/gearParse';
import {
  buildBreastplate,
  buildFullHelm,
  buildKiteShield,
  buildMedHelm,
  buildPauldron,
  buildTasset,
  plate,
  S_BOX,
  trimOf,
} from './gearPlate3d';

/**
 * Equipment on the realistic rig. Gear mounts on the rig's attach points / bones (all unscaled pivots, so models keep
 * world scale); armour recolours body regions and adds shoulder / chest meshes on the shoulder + chest bones.
 * gear3d injects its own tables (no import cycle).
 */
export interface GearDeps {
  parseGear(id: string): { slot: GearSlot; piece: string; color: number } | null;
  buildWeaponShapes(parent: THREE.Object3D, piece: string, color: number): void;
  tierColors: Record<string, number>;
}

const SMOOTH = trackShared(new THREE.SphereGeometry(0.5, 14, 10));
const BOX = trackShared(new THREE.BoxGeometry(1, 1, 1));
/** Open-bottomed dome (top 38% of a sphere): helmet / hood cap that leaves the face visible. */
const DOME = trackShared(new THREE.SphereGeometry(0.5, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.38));
const TUBE = trackShared(new THREE.CylinderGeometry(0.5, 0.5, 1, 10));
const BAND = trackShared(new THREE.TorusGeometry(0.5, 0.14, 6, 12));

const CAPE_DEFAULT = 0x9a2a2a;
const GOLD = 0xe0b84a;
const ACCESSORIES = new Set<GearSlot>(['neck', 'cape', 'ring', 'ammo']);
/** Colour from a tier prefix (`iron_cape`) else the fallback. */
function tinted(id: string, fallback: number, tiers: Record<string, number>): number {
  if (Object.hasOwn(SPECIAL_CAPES, id)) return SPECIAL_CAPES[id]!.color;
  const t = id.split('_')[0] ?? '';
  return Object.hasOwn(tiers, t) ? tiers[t]! : fallback;
}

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

/** Cape, amulet, ring, quiver: no slot recolour, mounted on bones / attach points. */
function buildAccessory(rig: Rig, key: GearSlot, id: string, tiers: Record<string, number>): void {
  const { attach, bones } = rig.real!;
  const c = tinted(id, key === 'cape' ? CAPE_DEFAULT : GOLD, tiers);
  switch (key) {
    case 'cape':
      // Hangs from the shoulder line, flaring away from the legs so a walking stride clears it.
      mount(rig, key, bones.chest!, (g) => {
        g.position.set(0, 0.23, -0.115);
        g.rotation.x = 0.06;
        plate(g, S_BOX, c, [0.3, 0.38, 0.03], [0, -0.19, -0.015]);
        for (const x of [-0.07, 0.06]) box(g, trimOf(c), [0.012, 0.36, 0.034], [x, -0.19, -0.016]); // folds
        const low = pivot(g, 'capeLow', [0, -0.38, 0]);
        low.rotation.x = 0.05;
        plate(low, S_BOX, c, [0.34, 0.3, 0.025], [0, -0.15, -0.01]);
        for (const x of [-0.09, 0.0, 0.09])
          box(low, trimOf(c), [0.012, 0.28, 0.029], [x, -0.15, -0.01]);
        const gold = Object.hasOwn(SPECIAL_CAPES, id) ? SPECIAL_CAPES[id]!.trim : null;
        box(g, gold ?? 0x3a2418, [0.34, 0.03, 0.04], [0, 0.0, 0.0]);
        if (gold !== null) box(low, gold, [0.345, 0.03, 0.03], [0, -0.3, -0.01]); // gold hem
      });
      break;
    case 'neck':
      mount(rig, key, bones.chest!, (g) => {
        ball(g, c, [0.055, 0.055, 0.03], [0, 0.17, 0.125]);
        for (const x of [-1, 1])
          box(g, 0x8a8a8a, [0.01, 0.11, 0.01], [x * 0.03, 0.215, 0.105]).rotation.z = x * 0.55;
      });
      break;
    case 'ring': {
      mount(rig, key, bones.handL!, (g) => {
        const b = part(g, 'gear', BAND, GOLD, [0.055, 0.055, 0.055], [0, -0.06, 0]);
        b.rotation.x = Math.PI / 2;
      });
      break;
    }
    case 'ammo':
      if (!id.includes('arrow')) break;
      mount(rig, key, attach.back, (g) => {
        g.rotation.z = 0.35;
        g.rotation.x = -0.1;
        part(g, 'gear', TUBE, 0x6b4a2a, [0.1, 0.4, 0.1], [0, 0.04, -0.06]);
        for (const x of [-0.025, 0.02]) box(g, 0xd8d0b0, [0.02, 0.1, 0.02], [x, 0.3, -0.06]);
      });
      break;
  }
}

export function applyRealGear(rig: Rig, gear: GearSet, deps: GearDeps): void {
  const real = rig.real!;
  const { attach, bones } = real;
  rig.gear ??= new Map();
  for (const key of Object.keys(gear) as GearSlot[]) {
    const id = gear[key];
    if (ACCESSORIES.has(key)) {
      rig.gear.get(key)?.removeFromParent();
      rig.gear.delete(key);
      if (id) buildAccessory(rig, key, id, deps.tierColors);
      continue;
    }
    const info = id ? deps.parseGear(id) : null;
    if (id && (!info || info.slot !== key)) continue;
    rig.gear.get(key)?.removeFromParent();
    rig.gear.delete(key);
    if (key === 'body' || key === 'legs') {
      for (const k of key === 'body' ? ['shoulderL', 'shoulderR'] : ['tassetL', 'tassetR']) {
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
          g.position.set(-0.07, -0.08, 0.05);
          g.rotation.y = 0.6;
          buildKiteShield(g, c!);
          for (const y of [0.1, -0.06]) box(g, 0x4a3020, [0.1, 0.035, 0.1], [0.04, y, 0]);
        });
        break;
      case 'head':
        mount(rig, key, attach.head, (g) => {
          if (piece === 'helm') buildMedHelm(g, c!);
          else if (piece === 'fullhelm') buildFullHelm(g, c!);
          else {
            // Hood: cap, back panel and a mantle that drapes over the shoulders.
            part(g, 'gear', DOME, c!, [0.24, 0.32, 0.285], [0, -0.016, -0.008]);
            box(g, c!, [0.19, 0.2, 0.05], [0, -0.07, -0.105]);
            ball(g, c!, [0.34, 0.09, 0.22], [0, -0.2, -0.025]);
            box(g, c!, [0.26, 0.14, 0.05], [0, -0.15, -0.11]);
          }
        });
        break;
      case 'body':
        if (piece === 'platebody') {
          mount(rig, key, bones.chest!, (g) => buildBreastplate(g, c!));
          for (const s of ['L', 'R'] as const)
            mount(rig, `shoulder${s}`, bones[`upperArm${s}`]!, (g) => {
              g.position.y = 0.015;
              buildPauldron(g, c!);
            });
        }
        break;
      case 'legs':
        if (piece === 'platelegs')
          for (const s of ['L', 'R'] as const)
            mount(rig, `tasset${s}`, bones[`upperLeg${s}`]!, (g) => buildTasset(g, c!));
        break;
    }
  }
  repaint(real);
}

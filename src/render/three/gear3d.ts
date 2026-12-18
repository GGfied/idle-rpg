import type * as THREE from 'three';
import { BALL, BOX, mat, part, pivot, type Rig, type V3 } from './figure3d';
import type { Actor } from './anim3d';
import { applyRealGear } from './gear3dReal';
import { parseGear, TIER_COLORS } from '@render/gearParse';
import type { GearSlot as ParsedGearSlot } from '@render/gearParse';

export type GearSlot = ParsedGearSlot | 'neck' | 'cape' | 'ring' | 'ammo';
export type GearSet = Partial<Record<GearSlot, string | null>>;
export { parseGear, TIER_COLORS };

const WOOD = 0x6b4a2a;

type Shape = [geo: THREE.BufferGeometry, metal: boolean, size: V3, pos: V3];
/** Weapons along +Z in the hand pivot (same frame as the tools). */
const WEAPONS: Record<string, Shape[]> = {
  dagger: [
    [BOX, false, [0.05, 0.05, 0.14], [0, 0, 0.15]],
    [BOX, true, [0.1, 0.03, 0.04], [0, 0, 0.23]],
    [BOX, true, [0.05, 0.015, 0.34], [0, 0, 0.42]],
  ],
  sword: [
    [BOX, false, [0.05, 0.05, 0.18], [0, 0, 0.12]],
    [BOX, true, [0.24, 0.04, 0.05], [0, 0, 0.23]],
    [BOX, true, [0.07, 0.02, 0.62], [0, 0, 0.56]],
  ],
  mace: [
    [BOX, false, [0.05, 0.05, 0.6], [0, 0, 0.2]],
    [BALL, true, [0.2, 0.2, 0.2], [0, 0, 0.55]],
  ],
  battleaxe: [
    [BOX, false, [0.05, 0.05, 0.7], [0, 0, 0.25]],
    [BOX, true, [0.05, 0.4, 0.18], [0, 0.12, 0.55]],
    [BOX, true, [0.05, 0.14, 0.1], [0, -0.14, 0.55]],
  ],
};

/** Weapon meshes along +Z for `piece` (dagger|sword|mace|battleaxe), reused by the item models. */
export function buildWeaponShapes(parent: THREE.Object3D, piece: string, color: number): void {
  build(parent, WEAPONS[piece]!, color);
}

function build(parent: THREE.Object3D, shapes: Shape[], color: number): void {
  for (const [geo, metal, size, pos] of shapes)
    part(parent, 'gear', geo, metal ? color : WOOD, size, pos);
}

function original(m: THREE.Mesh): THREE.Material {
  return (m.userData.baseMat ??= m.material) as THREE.Material;
}

/** Tint meshes named `name`, optionally only those under (or not under) an arm pivot. */
function tint(rig: Rig, name: string, color: number | null, hands?: boolean): void {
  rig.body.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || m.name !== name) return;
    const inArm = !!m.parent?.name.startsWith('arm');
    if (hands !== undefined && hands !== inArm) return;
    if (name === 'skin' && hands === false) return;
    const base = original(m);
    m.material = color === null ? base : mat(color);
  });
}

function mount(
  rig: Rig,
  slot: string,
  parent: THREE.Object3D,
  make: (g: THREE.Group) => void,
): void {
  const g = pivot(parent, `gear_${slot}`, [0, 0, 0]);
  make(g);
  rig.gear!.set(slot, g);
}

/** Attach/clear worn gear on a figure actor. Unknown ids and slot mismatches are ignored. */
export function applyEquipment(a: Actor, gear: GearSet): void {
  const rig = a.rig;
  if (rig.plan !== 'figure' || !rig.hand) return;
  rig.gear ??= new Map();
  if (rig.real) {
    applyRealGear(rig, gear, { parseGear, buildWeaponShapes, tierColors: TIER_COLORS });
    refreshMeshes(a);
    return;
  }
  for (const key of Object.keys(gear) as GearSlot[]) {
    const id = gear[key];
    const info = id ? parseGear(id) : null;
    if (id && (!info || info.slot !== key)) continue; // unknown id: keep what is worn
    const old = rig.gear.get(key);
    if (old) {
      old.removeFromParent();
      rig.gear.delete(key);
    }
    const c = info?.color ?? null;
    const piece = info?.piece;
    const arms = rig.arms;
    switch (key) {
      case 'weapon':
        if (info) {
          mount(rig, key, rig.hand, (g) => {
            g.position.z = 0.08;
            build(g, WEAPONS[piece!]!, c!);
          });
          g_weaponVisible(rig);
        }
        break;
      case 'shield':
        if (info)
          mount(rig, key, arms[0]!, (g) => {
            g.position.set(-0.12, -0.42, 0.05);
            part(g, 'gear', BOX, c!, [0.05, 0.4, 0.3], [0, 0.05, 0]);
            part(g, 'gear', BOX, c!, [0.05, 0.21, 0.21], [0, -0.2, 0]).rotation.x = Math.PI / 4;
            part(g, 'gear', BALL, 0xd8c070, [0.1, 0.1, 0.1], [-0.04, 0.05, 0]);
          });
        break;
      case 'head':
        if (info)
          mount(rig, key, rig.body, (g) => {
            if (piece === 'helm') {
              part(g, 'gear', BALL, c!, [0.44, 0.34, 0.44], [0, 1.62, 0]);
              part(g, 'gear', BOX, c!, [0.06, 0.2, 0.04], [0, 1.52, 0.2]);
            } else {
              part(g, 'gear', BALL, c!, [0.46, 0.34, 0.46], [0, 1.64, -0.01]);
              part(g, 'gear', BOX, c!, [0.38, 0.4, 0.12], [0, 1.5, -0.2]);
            }
          });
        break;
      case 'body':
        tint(rig, 'top', c);
        tint(rig, 'sleeve', c);
        if (info && piece === 'platebody')
          mount(rig, key, rig.body, (g) => {
            for (const sx of [-1, 1])
              part(g, 'gear', BALL, c!, [0.26, 0.2, 0.26], [sx * 0.37, 1.4, 0]);
          });
        break;
      case 'legs':
        tint(rig, 'pants', c);
        break;
      case 'hands':
        tint(rig, 'skin', c, true);
        break;
      case 'feet':
        tint(rig, 'boots', c);
        break;
    }
  }
  refreshMeshes(a);
}

function g_weaponVisible(rig: Rig): void {
  const w = rig.gear?.get('weapon');
  if (w) w.visible = true;
}

/** Re-collect meshes so the hit flash covers worn gear. */
function refreshMeshes(a: Actor): void {
  a.flashed = null;
  const meshes: THREE.Mesh[] = [];
  a.rig.body.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) meshes.push(o as THREE.Mesh);
  });
  a.meshes = meshes;
  a.origMats = meshes.map((m) => m.material as THREE.Material);
}

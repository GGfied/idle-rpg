import * as THREE from 'three';
import { NPC_LOOKS, PLAYER_LOOK, PLAYER_LOOKS } from '@render/figureLooks';
import type { FigureLook } from '@render/figureArt';
import type { RealRig } from './humanRig3d';
import { trackShared, onSharedReset, clearDisposableMap } from './sharedResources3d';

/**
 * A 2D figure look, a look id (player 'player'/'player_f' or NPC spriteKey 'banker', 'villager_f'...),
 * or a partial look. Unknown or missing fields fall back to the default player look.
 */
export type FigureLookLike = FigureLook | Partial<FigureLook> | string | undefined;

/** Pose handles shared by figures and monsters; `anim3d` drives them. */
export interface Rig {
  group: THREE.Group;
  /** Everything animated lives under body (death tilts it, idle breathes it). */
  body: THREE.Group;
  legs: THREE.Object3D[];
  /** Per-leg swing sign (diagonal pairs for quadrupeds). */
  legPhase: number[];
  arms: THREE.Object3D[];
  wings: THREE.Object3D[];
  tool: { axe: THREE.Object3D; pick: THREE.Object3D; rod: THREE.Object3D } | null;
  /** Unscaled right-hand pivot (weapons attach here, like tools). Figures only. */
  hand?: THREE.Object3D;
  /** Realistic-style extras (skeleton, attach points, palette); absent on classic figures. */
  real?: RealRig;
  /** Worn gear objects by slot, owned by gear3d. */
  gear?: Map<string, THREE.Object3D>;
  /** Top of the head in group units (HP bar height). */
  height: number;
  plan: 'figure' | 'quadruped' | 'humanoid' | 'blob' | 'bird';
  squash: boolean;
}

const mats = new Map<number, THREE.MeshLambertMaterial>();
onSharedReset(() => clearDisposableMap(mats));
export function mat(color: number): THREE.MeshLambertMaterial {
  let m = mats.get(color);
  if (!m) mats.set(color, (m = new THREE.MeshLambertMaterial({ color })));
  return m;
}
export const BOX = trackShared(new THREE.BoxGeometry(1, 1, 1));
export const LIMB = trackShared(new THREE.CylinderGeometry(0.5, 0.5, 1, 8));
export const BALL = trackShared(new THREE.SphereGeometry(0.5, 8, 6));
/** Flared robe: narrow at the waist (top), wide at the hem. */
const ROBE = trackShared(new THREE.CylinderGeometry(0.3, 0.5, 1, 10));

export type V3 = [number, number, number];

/** Add a coloured, scaled, positioned mesh. `name` is the look slot (skin, hair, top ...). */
export function part(
  parent: THREE.Object3D,
  name: string,
  geo: THREE.BufferGeometry,
  color: number,
  size: V3,
  pos: V3,
): THREE.Mesh {
  const m = new THREE.Mesh(geo, mat(color));
  m.name = name;
  m.scale.set(...size);
  m.position.set(...pos);
  parent.add(m);
  return m;
}

export function pivot(parent: THREE.Object3D, name: string, pos: V3): THREE.Group {
  const g = new THREE.Group();
  g.name = name;
  g.position.set(...pos);
  parent.add(g);
  return g;
}

/** 3D-only looks (no 2D NPC look yet). `apron` recolours the flared robe over a darker tunic. */
const LOOKS_3D: Record<string, { look: FigureLook; apron?: number }> = {
  arms_trader: {
    look: {
      ...PLAYER_LOOK,
      hairStyle: 'short',
      hair: 0x2a2018,
      outfit: 'coat',
      top: 0x2e2a28,
      shirt: 0x2e2a28,
      pants: 0x3a3430,
      boots: 0x2a2420,
      belt: 0x5a3a1e,
      beard: 0x2a2018,
    },
    apron: 0x7a4e2a,
  },
};

/** Leather apron colour of a 3D-only look id (arms_trader), else undefined. */
export function apronOf(look: FigureLookLike): number | undefined {
  return typeof look === 'string' && Object.hasOwn(LOOKS_3D, look)
    ? LOOKS_3D[look]!.apron
    : undefined;
}

export function resolveLook(look: FigureLookLike): FigureLook {
  if (typeof look === 'string' && Object.hasOwn(LOOKS_3D, look)) return LOOKS_3D[look]!.look;
  if (typeof look === 'string') {
    const found =
      (Object.hasOwn(NPC_LOOKS, look) && NPC_LOOKS[look as keyof typeof NPC_LOOKS]) ||
      (Object.hasOwn(PLAYER_LOOKS, look) && PLAYER_LOOKS[look as keyof typeof PLAYER_LOOKS]);
    return found || PLAYER_LOOK;
  }
  return look ? { ...PLAYER_LOOK, ...look } : PLAYER_LOOK;
}

/** Held tools, hidden until a gathering pose shows one. */
export function addTools(hand: THREE.Object3D): NonNullable<Rig['tool']> {
  const axe = pivot(hand, 'axe', [0, 0, 0.08]);
  part(axe, 'toolHandle', BOX, 0x6b4a2a, [0.05, 0.05, 0.6], [0, 0, 0.2]);
  part(axe, 'toolHead', BOX, 0xaab0b8, [0.05, 0.28, 0.16], [0, 0.1, 0.5]);
  const pick = pivot(hand, 'pick', [0, 0, 0.08]);
  part(pick, 'toolHandle', BOX, 0x6b4a2a, [0.05, 0.05, 0.6], [0, 0, 0.2]);
  part(pick, 'toolHead', BOX, 0x8a929c, [0.4, 0.06, 0.07], [0, 0, 0.5]);
  const rod = pivot(hand, 'rod', [0, 0, 0.08]);
  part(rod, 'toolHandle', BOX, 0x8a6a3a, [0.03, 0.03, 1.4], [0, 0.1, 0.65]);
  for (const t of [axe, pick, rod]) t.visible = false;
  return { axe, pick, rod };
}

/** Low-poly person ~1.7 units tall, feet at y=0, facing +Z at yaw 0. Colours from the 2D look. */
export function buildFigureRig(lookIn?: FigureLookLike, skinOverride?: number): Rig {
  const look = resolveLook(lookIn);
  const apron = typeof lookIn === 'string' ? LOOKS_3D[lookIn]?.apron : undefined;
  const skin = skinOverride ?? look.skin;
  const group = new THREE.Group();
  const body = pivot(group, 'body', [0, 0, 0]);
  const legs: THREE.Object3D[] = [];
  const arms: THREE.Object3D[] = [];
  for (const sx of [-1, 1]) {
    const leg = pivot(body, sx < 0 ? 'legL' : 'legR', [sx * 0.14, 0.75, 0]);
    part(leg, 'pants', LIMB, look.pants, [0.22, 0.75, 0.22], [0, -0.375, 0]);
    part(leg, 'boots', BOX, look.boots, [0.26, 0.15, 0.32], [0, -0.675, 0.03]);
    legs.push(leg);
  }
  part(body, 'top', BOX, look.top, [0.56, 0.62, 0.3], [0, 1.06, 0]);
  part(body, 'belt', BOX, look.belt ?? look.pants, [0.58, 0.07, 0.32], [0, 0.78, 0]);
  if (look.outfit === 'coat') {
    part(body, 'robe', ROBE, apron ?? look.top, [0.62, 0.55, 0.62], [0, 0.55, 0]);
    if (apron !== undefined) part(body, 'apron', BOX, apron, [0.4, 0.55, 0.03], [0, 1.0, 0.16]);
    if (look.shirt !== undefined)
      part(body, 'shirt', BOX, look.shirt, [0.14, 0.3, 0.02], [0, 1.2, 0.16]);
  }
  let tool: Rig['tool'] = null;
  let hand: THREE.Object3D | undefined;
  for (const sx of [-1, 1]) {
    const arm = pivot(body, sx < 0 ? 'armL' : 'armR', [sx * 0.38, 1.34, 0]);
    part(arm, 'sleeve', LIMB, look.top, [0.17, 0.6, 0.17], [0, -0.3, 0]);
    part(arm, 'skin', BOX, skin, [0.15, 0.15, 0.15], [0, -0.64, 0]);
    // Tools hang off an UNSCALED pivot: parenting under the scaled hand mesh shrank them to 0.15.
    if (sx > 0) {
      hand = pivot(arm, 'hand', [0, -0.64, 0]);
      tool = addTools(hand);
    }
    arms.push(arm);
  }
  part(body, 'skin', BOX, skin, [0.34, 0.34, 0.34], [0, 1.52, 0]);
  if (look.hairStyle !== 'bald') {
    part(body, 'hair', BOX, look.hair, [0.37, 0.14, 0.37], [0, 1.7, -0.01]);
    if (look.hairStyle === 'long')
      part(body, 'hair', BOX, look.hair, [0.37, 0.4, 0.1], [0, 1.52, -0.17]);
  }
  return {
    group,
    body,
    legs,
    legPhase: [1, -1],
    arms,
    wings: [],
    tool,
    hand,
    height: 1.85,
    plan: 'figure',
    squash: false,
  };
}

/** Back-compat: just the group. */
export function buildFigure(look?: FigureLookLike): THREE.Group {
  return buildFigureRig(look).group;
}

import * as THREE from 'three';
import { BALL, BOX, LIMB, buildFigureRig, part, pivot, type Rig } from './figure3d';
import { CREATURES } from './creatures3d';

export type BodyPlan = 'quadruped' | 'humanoid' | 'blob' | 'bird';

/** Keyword -> plan, first match wins; anything else is a quadruped. Data, not branches. */
const PLANS: readonly [RegExp, BodyPlan][] = [
  [/goblin|guard|bandit|skeleton|zombie|imp|knight|thief|man|woman/, 'humanoid'],
  [/slime|blob|ooze|jelly/, 'blob'],
  [/bird|bat|crow|raven|chicken|seagull|gull|eagle|owl/, 'bird'],
  [/rat|wolf|dog|boar|pig|cow|sheep|spider|bear/, 'quadruped'],
];

/** Body colour by keyword (humanoid: skin tint). */
const TINTS: readonly [RegExp, number][] = [
  [/goblin/, 0x6a9a3a],
  [/guard/, 0xd0a078],
  [/bandit|thief/, 0xa07858],
  [/skeleton/, 0xe0dcc8],
  [/zombie/, 0x7a9a7a],
  [/slime|ooze/, 0x4ac060],
  [/jelly/, 0x6a9ae0],
  [/rat/, 0x7a6a5a],
  [/wolf/, 0x808890],
  [/dog/, 0xb08a58],
  [/boar|pig/, 0x5a4030],
  [/bat/, 0x3a3040],
  [/bird|crow|raven/, 0x30303a],
  [/chicken|seagull|gull/, 0xe8e8e8],
];
const DEFAULT_TINT = 0x8a6a4a;

export function bodyPlanFor(kind: string): BodyPlan {
  const k = kind.toLowerCase();
  return PLANS.find(([re]) => re.test(k))?.[1] ?? 'quadruped';
}
export function tintFor(kind: string): number {
  const k = kind.toLowerCase();
  return TINTS.find(([re]) => re.test(k))?.[1] ?? DEFAULT_TINT;
}

function shade(c: number, f: number): number {
  const r = Math.min(255, Math.round(((c >> 16) & 255) * f));
  const g = Math.min(255, Math.round(((c >> 8) & 255) * f));
  const b = Math.min(255, Math.round((c & 255) * f));
  return (r << 16) | (g << 8) | b;
}

const EYE = 0x101010;

function quadruped(tint: number): Rig {
  const group = new THREE.Group();
  const body = pivot(group, 'body', [0, 0, 0]);
  const legs: THREE.Object3D[] = [];
  for (const [x, z] of [
    [-0.15, 0.3],
    [0.15, 0.3],
    [-0.15, -0.3],
    [0.15, -0.3],
  ] as const) {
    const leg = pivot(body, 'leg', [x, 0.3, z]);
    part(leg, 'leg', LIMB, shade(tint, 0.75), [0.12, 0.3, 0.12], [0, -0.15, 0]);
    legs.push(leg);
  }
  part(body, 'body', BOX, tint, [0.4, 0.3, 0.9], [0, 0.42, 0]);
  part(body, 'head', BOX, tint, [0.28, 0.26, 0.3], [0, 0.52, 0.55]);
  part(body, 'snout', BOX, shade(tint, 0.8), [0.14, 0.12, 0.16], [0, 0.48, 0.74]);
  part(body, 'ear', BOX, shade(tint, 0.7), [0.07, 0.12, 0.05], [-0.09, 0.69, 0.5]);
  part(body, 'ear', BOX, shade(tint, 0.7), [0.07, 0.12, 0.05], [0.09, 0.69, 0.5]);
  part(body, 'eye', BOX, EYE, [0.04, 0.04, 0.02], [-0.07, 0.57, 0.71]);
  part(body, 'eye', BOX, EYE, [0.04, 0.04, 0.02], [0.07, 0.57, 0.71]);
  part(body, 'tail', LIMB, shade(tint, 0.8), [0.05, 0.4, 0.05], [0, 0.5, -0.55]).rotation.x = -1.1;
  return {
    group,
    body,
    legs,
    legPhase: [1, -1, -1, 1],
    arms: [],
    wings: [],
    tool: null,
    height: 0.95,
    plan: 'quadruped',
    squash: false,
  };
}

function blob(tint: number): Rig {
  const group = new THREE.Group();
  const body = pivot(group, 'body', [0, 0, 0]);
  part(body, 'body', BALL, tint, [0.8, 0.6, 0.8], [0, 0.3, 0]);
  part(body, 'eye', BOX, EYE, [0.08, 0.1, 0.04], [-0.14, 0.38, 0.36]);
  part(body, 'eye', BOX, EYE, [0.08, 0.1, 0.04], [0.14, 0.38, 0.36]);
  return {
    group,
    body,
    legs: [],
    legPhase: [],
    arms: [],
    wings: [],
    tool: null,
    height: 0.8,
    plan: 'blob',
    squash: true,
  };
}

function bird(tint: number): Rig {
  const group = new THREE.Group();
  const body = pivot(group, 'body', [0, 0, 0]);
  part(body, 'body', BALL, tint, [0.3, 0.26, 0.5], [0, 0.9, 0]);
  part(body, 'head', BALL, tint, [0.2, 0.2, 0.2], [0, 1.0, 0.25]);
  part(body, 'beak', BOX, 0xe0a030, [0.05, 0.05, 0.12], [0, 0.98, 0.38]);
  part(body, 'eye', BOX, EYE, [0.03, 0.03, 0.02], [-0.06, 1.04, 0.33]);
  part(body, 'eye', BOX, EYE, [0.03, 0.03, 0.02], [0.06, 1.04, 0.33]);
  part(body, 'tail', BOX, shade(tint, 0.8), [0.12, 0.03, 0.2], [0, 0.9, -0.33]);
  const wings: THREE.Object3D[] = [];
  for (const side of [-1, 1]) {
    const w = pivot(body, 'wing', [side * 0.12, 0.93, 0]);
    w.userData.side = side;
    part(w, 'wing', BOX, shade(tint, 0.85), [0.5, 0.03, 0.3], [side * 0.25, 0, 0]);
    wings.push(w);
  }
  return {
    group,
    body,
    legs: [],
    legPhase: [],
    arms: [],
    wings,
    tool: null,
    height: 1.25,
    plan: 'bird',
    squash: false,
  };
}

/** Build a monster rig from a kind keyword. Known modelKeys get their own textured creature; others a generic plan. */
export function buildMonsterRig(kind: string, size = 1): Rig {
  const own = Object.hasOwn(CREATURES, kind) ? CREATURES[kind] : undefined;
  if (own) {
    const rig = own();
    rig.group.scale.setScalar(size);
    return rig;
  }
  const plan = bodyPlanFor(kind);
  const tint = tintFor(kind);
  const rig =
    plan === 'humanoid'
      ? buildFigureRig(
          { top: shade(tint, 0.6), pants: shade(tint, 0.45), boots: 0x2a2018, hairStyle: 'bald' },
          tint,
        )
      : plan === 'blob'
        ? blob(tint)
        : plan === 'bird'
          ? bird(tint)
          : quadruped(tint);
  rig.plan = plan;
  rig.group.scale.setScalar(size);
  return rig;
}

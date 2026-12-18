import * as THREE from 'three';
import type { Rig } from './figure3d';
import {
  REAL_ONE_SHOT,
  createRealAnimator,
  playReal,
  setRealLevel,
  updateReal,
  type RealAnimator,
} from './humanAnimPlayer3d';
import { trackShared } from './sharedResources3d';

export type AnimState3d =
  'idle' | 'walk' | 'run' | 'chop' | 'mine' | 'fish' | 'cook' | 'attack' | 'hit' | 'death';
export type MotionLevel3d = 'on' | 'reduced' | 'off';

/** One-shot durations in seconds (at speed 1). Holds in app/scenes3d/oneShot3d.ts must be >= these + ~60 ms. */
export const ONE_SHOT: Partial<Record<AnimState3d, number>> = { attack: 0.7, hit: 0.4, death: 0.8 };
/** Attack timeline as fractions of ONE_SHOT.attack: wind-up ends (~0.2 s), strike peaks, then recovery. */
export const ATTACK_WINDUP_END = 0.29;
export const ATTACK_STRIKE_PEAK = 0.46;
const BAR_W = 0.8;
const BAR_H = 0.09;
const BAR_BACK = trackShared(new THREE.MeshBasicMaterial({ color: 0x1a1a1a, depthTest: false }));
const BAR_GOOD = trackShared(new THREE.MeshBasicMaterial({ color: 0x4ac04a, depthTest: false }));
const BAR_LOW = trackShared(new THREE.MeshBasicMaterial({ color: 0xd04030, depthTest: false }));
const BAR_GEO = trackShared(new THREE.PlaneGeometry(1, 1));
const BAR_FILL_GEO = trackShared(new THREE.PlaneGeometry(1, 1).translate(0.5, 0, 0));
const FLASH = trackShared(new THREE.MeshBasicMaterial({ color: 0xff2a2a }));
const POP = trackShared(new THREE.MeshBasicMaterial({ color: 0xffffff }));
/** Hit flash: white pop first, then red, as fractions of the hit one-shot. */
const POP_END = 0.18;
const FLASH_END = 0.7;
const noRaycast = () => {};

export interface Actor {
  rig: Rig;
  state: AnimState3d;
  speed: number;
  /** Seconds in the current state (scaled by speed). */
  t: number;
  /** One-shot progress 0..1. */
  prog: number;
  bar: THREE.Group | null;
  barFill: THREE.Mesh | null;
  flashed: THREE.Material | null;
  /** Original materials for the hit flash. */
  meshes: THREE.Mesh[];
  origMats: THREE.Material[];
  /** Mixer-driven clips (realistic rigs only); classic figures and monsters use pose(). */
  real: RealAnimator | null;
}

export function createActor(rig: Rig, id: string): Actor {
  rig.group.userData.pickId = id;
  const meshes: THREE.Mesh[] = [];
  rig.body.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) meshes.push(o as THREE.Mesh);
  });
  return {
    rig,
    state: 'idle',
    speed: 1,
    t: 0,
    prog: 0,
    bar: null,
    barFill: null,
    flashed: null,
    meshes,
    origMats: meshes.map((m) => m.material as THREE.Material),
    real: rig.real ? createRealAnimator(rig) : null,
  };
}

export function setActorAnim(a: Actor, state: AnimState3d, speed = 1): void {
  const shot = (a.real ? REAL_ONE_SHOT : ONE_SHOT)[state] !== undefined;
  if (a.state === state && !shot && a.speed === speed) return;
  if (a.state === 'death' && state === 'death') return;
  a.state = state;
  a.speed = speed;
  a.t = 0;
  a.prog = 0;
  if (a.real) playReal(a.real, state, speed);
}

/** HP bar: frac in 0..1, or null to hide. */
export function setActorHealth(a: Actor, frac: number | null): void {
  if (frac === null || !Number.isFinite(frac)) {
    if (a.bar) a.bar.visible = false;
    return;
  }
  if (!a.bar) {
    const bar = new THREE.Group();
    bar.position.y = a.rig.height + 0.25;
    bar.scale.setScalar(1 / (a.rig.group.scale.x || 1));
    const back = new THREE.Mesh(BAR_GEO, BAR_BACK);
    back.scale.set(BAR_W + 0.04, BAR_H + 0.04, 1);
    const fill = new THREE.Mesh(BAR_FILL_GEO, BAR_GOOD);
    fill.position.set(-BAR_W / 2, 0, 0.001);
    for (const m of [back, fill]) {
      m.renderOrder = 10;
      m.raycast = noRaycast;
      bar.add(m);
    }
    a.bar = bar;
    a.barFill = fill;
    a.rig.group.add(bar);
  }
  const f = Math.min(1, Math.max(0, frac));
  a.barFill!.scale.set(BAR_W * f, BAR_H, 1);
  a.barFill!.material = f > 0.35 ? BAR_GOOD : BAR_LOW;
  a.bar.visible = true;
}

const tmpQ = new THREE.Quaternion();

function reset(r: Rig): void {
  for (const o of r.legs) o.rotation.set(0, 0, 0);
  for (const o of r.arms) o.rotation.set(0, 0, 0);
  for (const w of r.wings) w.rotation.set(0, 0, 0);
  r.body.rotation.set(0, 0, 0);
  r.body.position.set(0, 0, 0);
  r.body.scale.set(1, 1, 1);
  if (r.tool) r.tool.axe.visible = r.tool.pick.visible = r.tool.rod.visible = false;
  const w = r.gear?.get('weapon');
  if (w) {
    w.visible = true;
    w.rotation.x = 0;
  }
}

/** Held weapon hides while a skilling tool is shown. */
function hideWeapon(r: Rig): void {
  const w = r.gear?.get('weapon');
  if (w) w.visible = false;
}

function setFlash(a: Actor, m: THREE.Material | null): void {
  if (a.flashed === m) return;
  a.flashed = m;
  for (let i = 0; i < a.meshes.length; i++) a.meshes[i]!.material = m ?? a.origMats[i]!;
}

const sstep = (x: number, a: number, b: number) => {
  const k = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return k * k * (3 - 2 * k);
};
/** Wind-up envelope (0 -> 1 by ATTACK_WINDUP_END, 0 again by the strike peak) and strike envelope. */
const windEnv = (p: number) =>
  sstep(p, 0, ATTACK_WINDUP_END) * (1 - sstep(p, ATTACK_WINDUP_END, ATTACK_STRIKE_PEAK));
const strikeEnv = (p: number) =>
  sstep(p, ATTACK_WINDUP_END, ATTACK_STRIKE_PEAK) * (1 - sstep(p, ATTACK_STRIKE_PEAK, 1));

/** Attack pose per body plan; w/k = wind-up/strike envelopes already scaled by amp. */
function attackPose(r: Rig, w: number, k: number, amp: number): void {
  const b = r.body;
  const right = r.arms[1];
  const left = r.arms[0];
  if (r.plan === 'blob') {
    // Squash down, then stretch tall and lunge.
    b.scale.y = 1 - 0.4 * w + 0.35 * k;
    b.scale.x = b.scale.z = 1 + 0.3 * w - 0.2 * k;
    b.position.z = 0.45 * k;
    b.position.y = 0.15 * k;
  } else if (r.plan === 'bird') {
    // Wings flare back, then a peck with a flap.
    for (const wing of r.wings)
      wing.rotation.z = (wing.userData.side as number) * (1.0 * w - 0.7 * k);
    b.rotation.x = -0.3 * w + 0.8 * k;
    b.position.z = 0.4 * k - 0.1 * w;
    b.position.y = 0.1 * w;
  } else if (r.arms.length === 0) {
    // Quadruped / insect: rear up, then lunge with a head dip.
    b.rotation.x = -0.55 * w + 0.4 * k;
    b.position.y = 0.12 * w;
    b.position.z = -0.12 * w + 0.45 * k;
    for (let i = 0; i < r.legs.length; i++) r.legs[i]!.rotation.x = (r.legPhase[i] ?? 1) * 0.6 * k;
  } else {
    const weapon = r.gear?.get('weapon');
    const armed = !!weapon && weapon.visible;
    b.rotation.y = 0.4 * w - 0.35 * k;
    b.rotation.x = -0.15 * w + 0.35 * k;
    b.position.z = -0.08 * w + 0.45 * k;
    if (right) right.rotation.x = 1.0 * w - (armed ? 2.4 : 2.7) * k;
    if (left) left.rotation.x = -0.4 * w - 0.8 * k;
    // Armed: blade raised back, then arcs down through the strike.
    if (weapon) weapon.rotation.x = -0.8 * w * (amp > 0 ? 1 : 0) + 1.4 * k;
  }
}

/** Deterministic pose for (state, t, prog); amp scales the looping motion (1 on, 0.5 reduced, 0 off). */
function pose(a: Actor, amp: number): void {
  const r = a.rig;
  const { t, prog } = a;
  reset(r);
  const swing = (freq: number, mag: number) => {
    for (let i = 0; i < r.legs.length; i++)
      r.legs[i]!.rotation.x = (r.legPhase[i] ?? 1) * Math.sin(t * freq) * mag * amp;
    for (let i = 0; i < r.arms.length; i++)
      r.arms[i]!.rotation.x = -(r.legPhase[i] ?? 1) * Math.sin(t * freq) * mag * 0.7 * amp;
    r.body.position.y = Math.abs(Math.sin(t * freq)) * 0.03 * amp;
    for (const w of r.wings)
      w.rotation.z = (w.userData.side as number) * Math.sin(t * freq * 1.6) * 0.8 * amp;
    if (r.squash) {
      const hop = Math.abs(Math.sin(t * freq * 0.5));
      r.body.position.y = hop * 0.25 * amp;
      r.body.scale.y = 1 + (0.15 - hop * 0.25) * amp;
    }
  };
  const right = r.arms[1];
  const left = r.arms[0];
  switch (a.state) {
    case 'idle':
      r.body.scale.y = 1 + Math.sin(t * 2) * 0.015 * amp;
      for (const w of r.wings)
        w.rotation.z = (w.userData.side as number) * Math.sin(t * 6) * 0.35 * amp;
      if (r.squash) r.body.scale.y = 1 + Math.sin(t * 2.5) * 0.06 * amp;
      break;
    case 'walk':
      swing(9, 0.7);
      break;
    case 'run':
      swing(13, 1.0);
      break;
    case 'chop':
    case 'mine': {
      const f = a.state === 'chop' ? 7 : 5;
      if (r.tool) (a.state === 'chop' ? r.tool.axe : r.tool.pick).visible = true;
      hideWeapon(r);
      if (right) right.rotation.x = -1.6 + Math.sin(t * f) * 0.9 * amp;
      if (left) left.rotation.x = -0.5;
      r.body.rotation.x = 0.1 + Math.sin(t * f) * 0.08 * amp;
      break;
    }
    case 'fish':
      if (r.tool) r.tool.rod.visible = true;
      hideWeapon(r);
      if (right) right.rotation.x = -1.2 + Math.sin(t * 2) * 0.06 * amp;
      if (left) left.rotation.x = -0.4;
      break;
    case 'cook':
      if (right) right.rotation.x = -1.25 + Math.sin(t * 8) * 0.15 * amp;
      if (left) left.rotation.x = -1.25 - Math.sin(t * 8) * 0.15 * amp;
      break;
    case 'attack':
      if (amp > 0) attackPose(r, windEnv(prog) * amp, strikeEnv(prog) * amp, amp);
      break;
    case 'hit': {
      const s = amp > 0 ? Math.sin(prog * Math.PI) * amp : 0;
      r.body.position.z = -0.3 * s;
      r.body.rotation.x = -0.5 * s;
      break;
    }
    case 'death': {
      // Stagger back, topple sideways with a small overshoot, then hold.
      const e = amp > 0 ? 1 - Math.pow(1 - prog, 3) : 1;
      const bounce = amp > 0 ? Math.sin(prog * Math.PI) * 0.12 : 0;
      r.body.rotation.z = (Math.PI / 2) * (e + bounce);
      r.body.rotation.x = -0.25 * Math.sin(Math.min(1, prog * 2) * Math.PI) * amp;
      r.body.position.y = 0.15 * e;
      r.body.position.z = -0.2 * e * amp;
      break;
    }
  }
}

export function updateActor(
  a: Actor,
  dt: number,
  level: MotionLevel3d,
  camQuat: THREE.Quaternion,
): void {
  const amp = level === 'on' ? 1 : level === 'reduced' ? 0.5 : 0;
  a.t += dt * a.speed;
  if (a.real) setRealLevel(a.real, level);
  const dur = (a.real ? REAL_ONE_SHOT : ONE_SHOT)[a.state];
  if (dur !== undefined) {
    a.prog = Math.min(1, a.prog + (dt * a.speed) / dur);
    if (a.prog >= 1 && a.state !== 'death') {
      a.state = 'idle';
      a.t = 0;
      a.prog = 0;
      if (a.real) playReal(a.real, 'idle', 1);
    }
  }
  if (level === 'off' && a.state === 'death') a.prog = 1;
  if (a.real) updateReal(a.real, dt);
  else pose(a, amp);
  setFlash(
    a,
    a.state === 'hit' && level !== 'off' && a.prog < FLASH_END
      ? a.prog < POP_END
        ? POP
        : FLASH
      : null,
  );
  if (a.bar?.visible && a.rig.group.parent) {
    // Face the camera regardless of the actor's yaw.
    a.bar.quaternion.copy(camQuat);
    tmpQ.copy(a.rig.group.quaternion).invert();
    a.bar.quaternion.premultiply(tmpQ);
  }
}

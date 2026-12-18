import * as THREE from 'three';
import { mat, type Rig } from './figure3d';

export type AnimState3d =
  'idle' | 'walk' | 'run' | 'chop' | 'mine' | 'fish' | 'cook' | 'attack' | 'hit' | 'death';
export type MotionLevel3d = 'on' | 'reduced' | 'off';

/** One-shot durations in seconds (at speed 1). */
const ONE_SHOT: Partial<Record<AnimState3d, number>> = { attack: 0.5, hit: 0.35, death: 0.9 };
const BAR_W = 0.8;
const BAR_H = 0.09;
const BAR_BACK = new THREE.MeshBasicMaterial({ color: 0x1a1a1a, depthTest: false });
const BAR_GOOD = new THREE.MeshBasicMaterial({ color: 0x4ac04a, depthTest: false });
const BAR_LOW = new THREE.MeshBasicMaterial({ color: 0xd04030, depthTest: false });
const BAR_GEO = new THREE.PlaneGeometry(1, 1);
const BAR_FILL_GEO = new THREE.PlaneGeometry(1, 1).translate(0.5, 0, 0);
const FLASH = mat(0xe03030);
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
  flashed: boolean;
  /** Original materials for the hit flash. */
  meshes: THREE.Mesh[];
  origMats: THREE.Material[];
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
    flashed: false,
    meshes,
    origMats: meshes.map((m) => m.material as THREE.Material),
  };
}

export function setActorAnim(a: Actor, state: AnimState3d, speed = 1): void {
  const shot = ONE_SHOT[state] !== undefined;
  if (a.state === state && !shot && a.speed === speed) return;
  if (a.state === 'death' && state === 'death') return;
  a.state = state;
  a.speed = speed;
  a.t = 0;
  a.prog = 0;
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

function setFlash(a: Actor, on: boolean): void {
  if (a.flashed === on) return;
  a.flashed = on;
  for (let i = 0; i < a.meshes.length; i++) a.meshes[i]!.material = on ? FLASH : a.origMats[i]!;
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
    case 'attack': {
      const s = amp > 0 ? Math.sin(prog * Math.PI) : 0;
      const armed = !!r.gear?.get('weapon');
      if (right) right.rotation.x = (armed ? -1.7 : -2.2) * s;
      // Armed: the blade points forward and chops down through the swing.
      if (armed) r.gear!.get('weapon')!.rotation.x = 0.9 * s;
      r.body.position.z = 0.25 * s;
      r.body.rotation.x = 0.2 * s;
      break;
    }
    case 'hit': {
      const s = amp > 0 ? Math.sin(prog * Math.PI) : 0;
      r.body.position.z = -0.15 * s;
      r.body.rotation.x = -0.3 * s;
      break;
    }
    case 'death': {
      const e = amp > 0 ? 1 - (1 - prog) * (1 - prog) : 1;
      r.body.rotation.z = (Math.PI / 2) * e;
      r.body.position.y = 0.15 * e;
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
  const dur = ONE_SHOT[a.state];
  if (dur !== undefined) {
    a.prog = Math.min(1, a.prog + (dt * a.speed) / dur);
    if (a.prog >= 1 && a.state !== 'death') {
      a.state = 'idle';
      a.t = 0;
      a.prog = 0;
    }
  }
  if (level === 'off' && a.state === 'death') a.prog = 1;
  pose(a, amp);
  setFlash(a, a.state === 'hit' && level !== 'off');
  if (a.bar?.visible && a.rig.group.parent) {
    // Face the camera regardless of the actor's yaw.
    a.bar.quaternion.copy(camQuat);
    tmpQ.copy(a.rig.group.quaternion).invert();
    a.bar.quaternion.premultiply(tmpQ);
  }
}

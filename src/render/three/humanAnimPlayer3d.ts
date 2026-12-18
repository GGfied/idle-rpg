import * as THREE from 'three';
import type { Rig } from './figure3d';
import { makeClip } from './humanAnim3d';
import { gaitPose, idlePose, RUN, WALK, gaitSpeed } from './humanGait3d';
import { attackPose, cookPose, deathPose, fishPose, hitPose, swingPose } from './humanActs3d';
import { REST_HIPS_Y } from './humanAnim3d';

export type RealState =
  'idle' | 'walk' | 'run' | 'chop' | 'mine' | 'fish' | 'cook' | 'attack' | 'hit' | 'death';
export type RealMotion = 'on' | 'reduced' | 'off';
type ClipName = RealState | 'attackUnarmed';

/** One-shot lengths (s at speed 1) of the realistic rig; integrator holds must be >= these + ~60 ms. */
export const REAL_ONE_SHOT: Partial<Record<RealState, number>> = {
  attack: 0.8,
  hit: 0.45,
  death: 1.4,
};
/** Cross-fade seconds into a state (one-shots snap in faster). */
export const FADE: Record<ClipName, number> = {
  idle: 0.25,
  walk: 0.18,
  run: 0.18,
  chop: 0.2,
  mine: 0.2,
  fish: 0.25,
  cook: 0.25,
  attack: 0.12,
  attackUnarmed: 0.12,
  hit: 0.08,
  death: 0.15,
};
export { WALK as WALK_GAIT, RUN as RUN_GAIT, gaitSpeed };
/** Playback speed for walk / run so feet match `groundSpeed` (world units per second). */
export const walkPlayback = (groundSpeed: number): number => gaitSpeed(WALK, groundSpeed);
export const runPlayback = (groundSpeed: number): number => gaitSpeed(RUN, groundSpeed);

const loops: Partial<Record<ClipName, boolean>> = {
  idle: true,
  walk: true,
  run: true,
  chop: true,
  mine: true,
  fish: true,
  cook: true,
};
const SPECS: Record<ClipName, { dur: number; frames: number; fn: ReturnType<typeof gaitPose> }> = {
  idle: { dur: 5, frames: 40, fn: idlePose },
  walk: { dur: WALK.dur, frames: 32, fn: gaitPose(WALK) },
  run: { dur: RUN.dur, frames: 28, fn: gaitPose(RUN) },
  chop: { dur: 1.3, frames: 26, fn: swingPose(false) },
  mine: { dur: 1.6, frames: 32, fn: swingPose(true) },
  fish: { dur: 4, frames: 40, fn: fishPose },
  cook: { dur: 1.6, frames: 24, fn: cookPose },
  attack: { dur: REAL_ONE_SHOT.attack!, frames: 24, fn: attackPose(true) },
  attackUnarmed: { dur: REAL_ONE_SHOT.attack!, frames: 24, fn: attackPose(false) },
  hit: { dur: REAL_ONE_SHOT.hit!, frames: 12, fn: hitPose },
  death: { dur: REAL_ONE_SHOT.death!, frames: 28, fn: deathPose },
};
export const CLIP_NAMES = Object.keys(SPECS) as ClipName[];

const cache = new Map<number, Record<ClipName, THREE.AnimationClip>>();
/** Shared clips for an amplitude (1 on, 0.5 reduced). */
export function clipsFor(amp: number): Record<ClipName, THREE.AnimationClip> {
  let c = cache.get(amp);
  if (!c) {
    c = {} as Record<ClipName, THREE.AnimationClip>;
    for (const n of CLIP_NAMES) {
      const s = SPECS[n];
      c[n] = makeClip(n, s.dur, s.frames, !!loops[n], amp, s.fn);
    }
    cache.set(amp, c);
  }
  return c;
}

export interface RealAnimator {
  mixer: THREE.AnimationMixer;
  rig: Rig;
  level: RealMotion;
  actions: Partial<Record<ClipName, THREE.AnimationAction>>;
  cur: ClipName;
  state: RealState;
  speed: number;
}

export function createRealAnimator(rig: Rig): RealAnimator {
  return {
    mixer: new THREE.AnimationMixer(rig.body),
    rig,
    level: 'on',
    actions: {},
    cur: 'idle',
    state: 'idle',
    speed: 1,
  };
}

const clipOf = (an: RealAnimator, state: RealState): ClipName =>
  state === 'attack' && !an.rig.gear?.get('weapon') ? 'attackUnarmed' : state;

function applyProps(an: RealAnimator, state: RealState): void {
  const r = an.rig;
  const t = r.tool;
  if (t) {
    t.axe.visible = state === 'chop';
    t.pick.visible = state === 'mine';
    t.rod.visible = state === 'fish';
  }
  const w = r.gear?.get('weapon');
  if (w) w.visible = !(state === 'chop' || state === 'mine' || state === 'fish');
}

function resetBones(an: RealAnimator): void {
  for (const b of an.rig.real!.skeleton.bones) b.quaternion.identity();
  an.rig.real!.bones.hips!.position.y = REST_HIPS_Y;
  an.rig.real!.bones.hips!.position.x = 0;
  an.rig.real!.bones.hips!.position.z = 0;
}

function actionFor(an: RealAnimator, n: ClipName): THREE.AnimationAction {
  let a = an.actions[n];
  if (!a) {
    const amp = an.level === 'reduced' ? 0.5 : 1;
    a = an.mixer.clipAction(clipsFor(amp)[n]);
    if (!loops[n]) {
      a.setLoop(THREE.LoopOnce, 1);
      a.clampWhenFinished = true;
    }
    an.actions[n] = a;
  }
  return a;
}

/** Start `state`, cross-fading from the current clip. A repeated one-shot restarts. */
export function playReal(an: RealAnimator, state: RealState, speed = 1): void {
  const n = clipOf(an, state);
  const shot = REAL_ONE_SHOT[state] !== undefined;
  an.state = state;
  an.speed = speed;
  applyProps(an, state);
  if (an.level === 'off') {
    // Static base pose; a dead figure holds the final frame of the death clip.
    an.mixer.stopAllAction();
    an.cur = n;
    if (state === 'death') {
      const d = actionFor(an, n);
      d.reset().play();
      d.time = d.getClip().duration;
      d.paused = true;
      an.mixer.update(0);
    }
    return;
  }
  const next = actionFor(an, n);
  if (n === an.cur && !shot && next.isRunning()) {
    next.setEffectiveTimeScale(speed);
    return;
  }
  const prev = an.actions[an.cur];
  next.reset().setEffectiveTimeScale(speed).setEffectiveWeight(1);
  if (prev && prev !== next && prev.isRunning()) next.crossFadeFrom(prev, FADE[n], false);
  else next.fadeIn(FADE[n]);
  next.play();
  an.cur = n;
}

export function setRealLevel(an: RealAnimator, level: RealMotion): void {
  if (an.level === level) return;
  an.level = level;
  an.mixer.stopAllAction();
  an.mixer.uncacheRoot(an.rig.body);
  an.actions = {};
  resetBones(an);
  playReal(an, an.state, an.speed);
}

/** Advance; returns false when the animator is static (motion off). */
export function updateReal(an: RealAnimator, dt: number): void {
  if (an.level === 'off') return;
  an.mixer.update(dt);
}

import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { buildRealisticRig } from './humanRig3d';
import { applyEquipment } from './gear3d';
import { createActor, setActorAnim, updateActor, type MotionLevel3d } from './anim3d';
import { BONE_NAMES } from './humanSkeleton3d';
import {
  CLIP_NAMES,
  REAL_ONE_SHOT,
  WALK_GAIT,
  clipsFor,
  runPlayback,
  walkPlayback,
} from './humanAnimPlayer3d';

const Q = new THREE.Quaternion();
const make = () => createActor(buildRealisticRig('player'), 'p');
const run = (
  a: ReturnType<typeof make>,
  secs: number,
  level: MotionLevel3d = 'on',
  dt = 1 / 60,
) => {
  for (let t = 0; t < secs - 1e-9; t += dt) updateActor(a, dt, level, Q);
};
const foot = (a: ReturnType<typeof make>, s: 'L' | 'R') => {
  a.rig.group.updateMatrixWorld(true);
  return new THREE.Vector3().setFromMatrixPosition(a.rig.real!.bones[`foot${s}`]!.matrixWorld);
};

describe('realistic rig clips', () => {
  it('every state has a clip driving all 19 bones plus the hips position', () => {
    const clips = clipsFor(1);
    for (const n of CLIP_NAMES) {
      const names = clips[n].tracks.map((t) => t.name);
      for (const b of BONE_NAMES) expect(names).toContain(`${b}.quaternion`);
      expect(names).toContain('hips.position');
      expect(clips[n].duration).toBeGreaterThan(0.3);
    }
    for (const s of [
      'idle',
      'walk',
      'run',
      'chop',
      'mine',
      'fish',
      'cook',
      'attack',
      'hit',
      'death',
    ])
      expect(CLIP_NAMES).toContain(s);
  });

  it('cross-fades with weights summing to 1 mid-blend, then settles on the new clip', () => {
    const a = make();
    setActorAnim(a, 'walk');
    run(a, 0.5);
    setActorAnim(a, 'run');
    run(a, 0.09);
    const w = Object.values(a.real!.actions).map((x) => x!.getEffectiveWeight());
    const active = w.filter((x) => x > 0.01);
    expect(active.length).toBe(2);
    expect(active[0]! + active[1]!).toBeCloseTo(1, 1);
    expect(Math.max(...w)).toBeLessThan(0.95);
    run(a, 0.3);
    expect(a.real!.actions.run!.getEffectiveWeight()).toBeCloseTo(1, 2);
    expect(a.real!.actions.walk!.getEffectiveWeight()).toBeLessThan(0.02);
  });

  it('walk: feet alternate and the planted foot stays put at the stated stride', () => {
    const a = make();
    setActorAnim(a, 'walk');
    run(a, 0.6); // past the fade
    const v = WALK_GAIT.dist / WALK_GAIT.dur;
    const act = a.real!.actions.walk!;
    const dt = 1 / 60;
    const samples: { ph: number; t: number; l: number; r: number }[] = [];
    for (let i = 0; i < 110; i++) {
      run(a, dt);
      samples.push({
        ph: (act.time / WALK_GAIT.dur) % 1,
        t: (i + 1) * dt,
        l: foot(a, 'L').z,
        r: foot(a, 'R').z,
      });
    }
    // Left ankle in ground space (body z + travel) through ONE stance window (phase 0.05..0.55).
    const first = samples.findIndex((s) => s.ph > 0.05 && s.ph < 0.55);
    const ground: number[] = [];
    for (let i = first; i < samples.length && samples[i]!.ph < 0.55 && samples[i]!.ph > 0.04; i++)
      ground.push(samples[i]!.l + v * samples[i]!.t);
    expect(ground.length).toBeGreaterThan(20);
    expect(Math.max(...ground) - Math.min(...ground)).toBeLessThan(0.08);
    const at0 = samples.reduce((b, s) => (s.ph < b.ph ? s : b));
    const at5 = samples.reduce((b, s) => (Math.abs(s.ph - 0.5) < Math.abs(b.ph - 0.5) ? s : b));
    expect(at0.l).toBeGreaterThan(at0.r + 0.2);
    expect(at5.r).toBeGreaterThan(at5.l + 0.2);
  });

  it('exposes playback speeds that match ground speed', () => {
    expect(walkPlayback(WALK_GAIT.dist / WALK_GAIT.dur)).toBeCloseTo(1, 6);
    expect(runPlayback(2.4 / 0.7)).toBeCloseTo(1, 6);
    expect(runPlayback(3.4)).toBeLessThan(walkPlayback(3.4));
  });

  it('one-shots last their exported length, then return to idle (death holds)', () => {
    expect(REAL_ONE_SHOT).toEqual({ attack: 0.8, hit: 0.45, death: 1.4 });
    const a = make();
    setActorAnim(a, 'attack');
    run(a, 0.75);
    expect(a.state).toBe('attack');
    run(a, 0.1);
    expect(a.state).toBe('idle');
    setActorAnim(a, 'death');
    run(a, 3);
    expect(a.state).toBe('death');
    expect(a.rig.real!.bones.hips!.position.y).toBeLessThan(0.3);
  });

  it('reduced halves the amplitude and off leaves the static base pose', () => {
    const peak = (level: MotionLevel3d) => {
      const a = make();
      setActorAnim(a, 'chop');
      let best = 0;
      for (let i = 0; i < 90; i++) {
        updateActor(a, 1 / 60, level, Q);
        best = Math.max(best, Math.abs(a.rig.real!.bones.upperArmR!.rotation.x));
      }
      return best;
    };
    const on = peak('on');
    const red = peak('reduced');
    expect(on).toBeGreaterThan(1.5);
    expect(red / on).toBeGreaterThan(0.4);
    expect(red / on).toBeLessThan(0.65);
    expect(peak('off')).toBeLessThan(1e-6);
    const d = make();
    setActorAnim(d, 'death');
    run(d, 0.1, 'off');
    expect(d.rig.real!.bones.hips!.position.y).toBeLessThan(0.3);
  });

  it('tools show per state and the weapon stays on the hand bone', () => {
    const a = make();
    applyEquipment(a, { weapon: 'steel_sword' });
    const w = a.rig.gear!.get('weapon')!;
    expect(w.parent).toBe(a.rig.hand);
    setActorAnim(a, 'chop');
    expect(a.rig.tool!.axe.visible).toBe(true);
    expect(w.visible).toBe(false);
    setActorAnim(a, 'mine');
    expect(a.rig.tool!.pick.visible && !a.rig.tool!.axe.visible).toBe(true);
    setActorAnim(a, 'fish');
    expect(a.rig.tool!.rod.visible).toBe(true);
    setActorAnim(a, 'idle');
    expect(w.visible).toBe(true);
    expect(a.rig.tool!.rod.visible).toBe(false);
  });
});

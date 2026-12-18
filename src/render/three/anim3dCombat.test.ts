import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { buildFigureRig } from './figure3d';
import { buildMonsterRig } from './monsters3d';
import { applyEquipment } from './gear3d';
import {
  ATTACK_STRIKE_PEAK,
  ATTACK_WINDUP_END,
  ONE_SHOT,
  createActor,
  setActorAnim,
  updateActor,
  type MotionLevel3d,
} from './anim3d';

const Q = new THREE.Quaternion();
const rigs: Record<string, () => ReturnType<typeof buildFigureRig>> = {
  humanoid: () => buildFigureRig('player'),
  quadruped: () => buildMonsterRig('wolf'),
  bird: () => buildMonsterRig('chicken'),
  blob: () => buildMonsterRig('green_slime'),
};

/** Max displacement of body pose from rest while attacking (position, rotation, scale, arms, wings). */
function peak(make: () => ReturnType<typeof buildFigureRig>, level: MotionLevel3d, armed = false) {
  const a = createActor(make(), 'x');
  if (armed) applyEquipment(a, { weapon: 'steel_sword' });
  setActorAnim(a, 'attack');
  let best = 0;
  const dt = 0.02;
  for (let t = 0; t < ONE_SHOT.attack!; t += dt) {
    updateActor(a, dt, level, Q);
    const b = a.rig.body;
    const m = Math.max(
      Math.abs(b.position.z) / 0.45,
      Math.abs(b.rotation.x) / 0.3,
      Math.abs(b.scale.y - 1) / 0.3,
      ...a.rig.arms.map((r) => Math.abs(r.rotation.x) / 1.5),
      ...a.rig.wings.map((w) => Math.abs(w.rotation.z) / 0.7),
    );
    best = Math.max(best, m);
  }
  return best;
}

describe('combat poses', () => {
  it('exports the lengths integrator holds against', () => {
    expect(ONE_SHOT.attack).toBeGreaterThanOrEqual(0.7);
    expect(ONE_SHOT.hit).toBeGreaterThan(0.3);
    expect(ONE_SHOT.death).toBeGreaterThanOrEqual(0.8);
  });

  for (const [plan, make] of Object.entries(rigs)) {
    it(`${plan}: attack is clearly visible, half at reduced, static when off`, () => {
      const on = peak(make, 'on');
      expect(on).toBeGreaterThan(0.9);
      const red = peak(make, 'reduced');
      expect(red).toBeLessThan(on * 0.65);
      expect(red).toBeGreaterThan(0.3);
      expect(peak(make, 'off')).toBe(0);
    });
  }

  it('humanoid arm winds back before it strikes forward; weapon too', () => {
    const a = createActor(buildFigureRig('player'), 'x');
    applyEquipment(a, { weapon: 'steel_sword' });
    const arm = a.rig.arms[1]!;
    const weapon = a.rig.gear!.get('weapon')!;
    const at = (p: number) => {
      setActorAnim(a, 'attack');
      updateActor(a, ONE_SHOT.attack! * p, 'on', Q);
      return { arm: arm.rotation.x, weapon: weapon.rotation.x, z: a.rig.body.position.z };
    };
    const wind = at(ATTACK_WINDUP_END);
    const strike = at(ATTACK_STRIKE_PEAK);
    expect(wind.arm).toBeGreaterThan(0.5);
    expect(wind.weapon).toBeLessThan(-0.5);
    expect(strike.arm).toBeLessThan(-1.8);
    expect(strike.weapon).toBeGreaterThan(1);
    expect(strike.z).toBeGreaterThan(0.4);
    expect(wind.z).toBeLessThan(0.05);
    expect(ATTACK_WINDUP_END * ONE_SHOT.attack!).toBeGreaterThan(0.15);
  });

  it('unarmed punch reaches further than armed arm', () => {
    const a = createActor(buildFigureRig('player'), 'x');
    setActorAnim(a, 'attack');
    updateActor(a, ONE_SHOT.attack! * ATTACK_STRIKE_PEAK, 'on', Q);
    expect(a.rig.arms[1]!.rotation.x).toBeLessThan(-2.4);
  });

  it('hit recoils and flashes, then returns to idle at the exported length', () => {
    const a = createActor(buildMonsterRig('wolf'), 'x');
    setActorAnim(a, 'hit');
    updateActor(a, ONE_SHOT.hit! * 0.5, 'on', Q);
    expect(a.rig.body.position.z).toBeLessThan(-0.25);
    expect(a.rig.body.rotation.x).toBeLessThan(-0.4);
    expect(a.flashed).not.toBeNull();
    updateActor(a, ONE_SHOT.hit! * 0.6, 'on', Q);
    expect(a.state).toBe('idle');
    expect(a.flashed).toBeNull();
  });

  it('attack ends exactly at ONE_SHOT.attack', () => {
    const a = createActor(buildFigureRig('player'), 'x');
    setActorAnim(a, 'attack');
    updateActor(a, ONE_SHOT.attack! - 0.02, 'on', Q);
    expect(a.state).toBe('attack');
    updateActor(a, 0.03, 'on', Q);
    expect(a.state).toBe('idle');
  });

  it('death topples over its length then holds', () => {
    const a = createActor(buildMonsterRig('wolf'), 'x');
    setActorAnim(a, 'death');
    updateActor(a, ONE_SHOT.death! * 0.4, 'on', Q);
    const mid = a.rig.body.rotation.z;
    expect(mid).toBeGreaterThan(0.5);
    updateActor(a, ONE_SHOT.death!, 'on', Q);
    updateActor(a, 1, 'on', Q);
    expect(a.state).toBe('death');
    expect(a.rig.body.rotation.z).toBeCloseTo(Math.PI / 2, 1);
  });
});

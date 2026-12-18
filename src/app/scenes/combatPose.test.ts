import { describe, expect, it, vi } from 'vitest';
import { ATTACK_ANIM_MS, HIT_ANIM_MS } from '@render/animation';
import { createCombatPose, makeTargetResolver, markMonsterTap, poseOptions } from './combatPose';

const ME = { kind: 'player' } as const;
const G = { kind: 'monster', id: 'm1' } as const;

describe('combat pose', () => {
  it('a player swing holds attack for ATTACK_ANIM_MS and faces the target', () => {
    let t = 0;
    const p = createCombatPose(() => t);
    expect(p.current()).toBeNull();
    p.onEvents([{ type: 'missed', attacker: ME, defender: G }]);
    expect(p.current()).toEqual({ toolKind: 'attack', faceMonster: 'm1' });
    t = ATTACK_ANIM_MS - 1;
    expect(p.current()?.toolKind).toBe('attack');
    t = ATTACK_ANIM_MS;
    expect(p.current()).toBeNull();
  });
  it('damage taken holds hit for HIT_ANIM_MS; a zero hit does not', () => {
    let t = 0;
    const p = createCombatPose(() => t);
    p.onEvents([{ type: 'hitLanded', attacker: G, defender: ME, damage: 0 }]);
    expect(p.current()).toBeNull();
    p.onEvents([{ type: 'hitLanded', attacker: G, defender: ME, damage: 3 }]);
    expect(p.current()).toEqual({ toolKind: 'hit' });
    t = HIT_ANIM_MS;
    expect(p.current()).toBeNull();
  });
  it('weapon id or unarmed flag go to the animator', () => {
    expect(poseOptions('bronze_sword')).toEqual({ toolItemId: 'bronze_sword', unarmed: false });
    expect(poseOptions(null)).toEqual({ toolItemId: undefined, unarmed: true });
  });
  it('resolver gives player and monster feet, null when no view', () => {
    const r = makeTargetResolver(
      () => ({ x: 1, y: 2 }),
      (id) => (id === 'm1' ? { x: 5, y: 6 } : null),
    );
    expect(r(ME)).toEqual({ x: 1, y: 2 });
    expect(r(G)).toEqual({ x: 5, y: 6 });
    expect(r({ kind: 'monster', id: 'x' })).toBeNull();
  });
  it('tapping a monster drops the attack marker', () => {
    const vfx = { clickMarker: vi.fn() };
    markMonsterTap(vfx, { x: 3, y: 4 });
    expect(vfx.clickMarker).toHaveBeenCalledWith(3, 4, 'attack');
  });
});

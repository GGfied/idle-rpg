/**
 * The player's combat pose in the 2D scene: a swing holds toolKind 'attack' for ATTACK_ANIM_MS after the player
 * attacks (hitLanded/missed with the player as attacker), a flinch holds 'hit' for HIT_ANIM_MS after the player
 * takes a hit. Player swings are >= 1.2 s apart (weapon speed >= 2 ticks), so a one-shot never needs restarting
 * mid-play. The newest cue wins; walking still overrides in nextAnimState.
 */
import { ATTACK_ANIM_MS, HIT_ANIM_MS } from '@render/animation';

interface CombatEventLike {
  type: string;
  attacker?: { kind: string; id?: string };
  defender?: { kind: string; id?: string };
  damage?: number;
}

export interface CombatPose {
  /** Feed every tick's events. */
  onEvents(events: readonly CombatEventLike[]): void;
  /** The pose cue now, with the monster instance id to face while attacking. */
  current(): { toolKind: 'attack' | 'hit'; faceMonster?: string } | null;
}

export function createCombatPose(now: () => number): CombatPose {
  let attackUntil = 0;
  let hitUntil = 0;
  let attackStart = 0;
  let hitStart = 0;
  let target: string | undefined;
  return {
    onEvents(events) {
      for (const e of events) {
        if (e.type !== 'hitLanded' && e.type !== 'missed') continue;
        if (e.attacker?.kind === 'player') {
          attackStart = now();
          attackUntil = attackStart + ATTACK_ANIM_MS;
          target = e.defender?.kind === 'monster' ? e.defender.id : undefined;
        } else if (e.defender?.kind === 'player' && e.type === 'hitLanded' && (e.damage ?? 0) > 0) {
          hitStart = now();
          hitUntil = hitStart + HIT_ANIM_MS;
        }
      }
    },
    current() {
      const t = now();
      const attacking = t < attackUntil;
      const hurt = t < hitUntil;
      if (hurt && (!attacking || hitStart > attackStart)) return { toolKind: 'hit' };
      if (attacking) return { toolKind: 'attack', faceMonster: target };
      return null;
    },
  };
}

/** vfx target resolver: the player's feet, or the monster view's feet (null when it has no live view). */
export function makeTargetResolver(
  playerFeet: () => { x: number; y: number },
  monsterFeet: (id: string) => { x: number; y: number } | null | undefined,
): (ref: { kind: string; id?: string }) => { x: number; y: number } | null {
  return (ref) => (ref.kind === 'player' ? playerFeet() : (monsterFeet(ref.id ?? '') ?? null));
}

/** Animator options while a combat cue plays: the wielded weapon (or bare fists). */
export function poseOptions(weapon: string | null | undefined): {
  toolItemId: string | undefined;
  unarmed: boolean;
} {
  return { toolItemId: weapon ?? undefined, unarmed: !weapon };
}

/** Tapping a monster drops the red attack marker on its tile. */
export function markMonsterTap(
  vfx: { clickMarker(x: number, y: number, kind: 'attack'): void } | undefined,
  at: { x: number; y: number },
): void {
  vfx?.clickMarker(at.x, at.y, 'attack');
}

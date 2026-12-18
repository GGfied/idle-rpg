import type { AnimState3d } from '@render/three';
import { REAL_ONE_SHOT } from '@render/three';

/**
 * How long the scene keeps its hands off a figure after starting a one-shot. Slightly above the render side's
 * one-shot length (classic rigs: attack 0.7 s, hit 0.4 s in render/three/anim3d.ts ONE_SHOT; hardcoded, render/three is graphics'):
 * a shorter hold reasserts the base pose mid-swing and cuts the animation off. Monsters and classic figures use this.
 */
export const ONE_SHOT_HOLD_MS: Partial<Record<AnimState3d, number>> = { attack: 780, hit: 470 };

const HOLD_MARGIN_MS = 80;
const real = (s: 'attack' | 'hit'): number => Math.round(REAL_ONE_SHOT[s]! * 1000) + HOLD_MARGIN_MS;
/** Realistic human rigs (player, NPCs): holds derived from REAL_ONE_SHOT plus a margin. */
export const REAL_HOLD_MS: Partial<Record<AnimState3d, number>> = {
  attack: real('attack'),
  hit: real('hit'),
};

/** The hold table for a figure kind. */
export const holdsFor = (realistic: boolean): Partial<Record<AnimState3d, number>> =>
  realistic ? REAL_HOLD_MS : ONE_SHOT_HOLD_MS;

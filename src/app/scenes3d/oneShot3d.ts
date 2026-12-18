import type { AnimState3d } from '@render/three';

/**
 * How long the scene keeps its hands off a figure after starting a one-shot. Slightly above the render side's
 * one-shot length (attack 0.7 s, hit 0.4 s, death 0.8 s in render/three/anim3d.ts ONE_SHOT; hardcoded, render/three is graphics'): a shorter hold reasserts the base pose
 * mid-swing and cuts the animation off.
 */
export const ONE_SHOT_HOLD_MS: Partial<Record<AnimState3d, number>> = { attack: 780, hit: 470 };

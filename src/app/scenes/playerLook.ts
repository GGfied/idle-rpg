import { asPlayerLookId, lookWithGear, PLAYER_LOOKS, type PlayerLookId } from '@render/index';
import type { FigureLook, WornGear } from '@render/index';

/** What a look switch touches: the body view and the overlay rig (recreated, as it caches the look). */
export interface LookTargets {
  view: { setLook?(look: FigureLook): void };
  /** Destroys the old rig and builds a new one for `look`. */
  rebuildAnimator(look: FigureLook): void;
}

/** The look id a stored pref means (unknown or missing falls back to male). */
export function lookIdFromPrefs(prefs: { playerLook?: unknown }): PlayerLookId {
  return asPlayerLookId(prefs.playerLook);
}

/**
 * Switches the live player to the pref's look when it differs from `current`.
 * Returns the id now shown, so the caller keeps it as `current`.
 */
export function applyPlayerLook(
  prefs: { playerLook?: unknown },
  current: PlayerLookId,
  targets: LookTargets,
): PlayerLookId {
  const next = lookIdFromPrefs(prefs);
  if (next === current) return current;
  const look = PLAYER_LOOKS[next];
  targets.view.setLook?.(look);
  targets.rebuildAnimator(look);
  return next;
}

/** The look on screen: the base id plus the derived (geared) look object. */
export interface ShownLook {
  id: PlayerLookId;
  look: FigureLook;
}

/** The look for an id and worn gear (same inputs give the same object). */
export function shownLookFor(id: PlayerLookId, worn: WornGear): ShownLook {
  return { id, look: lookWithGear(PLAYER_LOOKS[id], worn) };
}

/**
 * Brings the shown look in line with the pref id and the worn gear. The body and rig are rebuilt
 * only when the derived look object actually changed (identity), so ticks cost nothing.
 */
export function syncPlayerLook(
  prefs: { playerLook?: unknown },
  worn: WornGear,
  shown: ShownLook,
  targets: LookTargets,
): ShownLook {
  const next = shownLookFor(lookIdFromPrefs(prefs), worn);
  if (next.look === shown.look) return next;
  targets.view.setLook?.(next.look);
  targets.rebuildAnimator(next.look);
  return next;
}

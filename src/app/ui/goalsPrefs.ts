/** Goals-card prefs. TODO(persistence): add `hud.goalsCard` (default true) and `hud.goalsMinimized` (default false). */
type GoalsHud = { goalsCard?: boolean; goalsMinimized?: boolean };
export const goalsShown = (hud: object): boolean => (hud as GoalsHud).goalsCard !== false;
export const goalsMinimized = (hud: object): boolean => (hud as GoalsHud).goalsMinimized === true;

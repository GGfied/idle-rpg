/** Wires the 3D world's feedback API (nameplates, click markers, floating text, bursts) to game events and prefs. */
import { getNpcDef } from '@features/npc';
import { skillColor } from '@core/progression';
import type { Preferences } from '@core/persistence';
import type { World3d } from '@render/three';
import { CONTENT } from '@app/registry';
import type { SceneDeps } from '@app/scenes/WorldScene';
import { NPC_PREFIX } from './npcs3d';
import { PLAYER_FIGURE } from './player3d';

type Feedback3dWorld = Pick<World3d, 'setLabel' | 'showClickMarker' | 'floatText' | 'burst'>;

export const LEVEL_UP_COLOR = 0xffe14d;
export const HIT_COLOR = '#ff4040';

/** Nameplates follow "Show HUD" (the only on-screen label toggle). Same text/colour as 2D: 'You' + NPC names, white. */
export const nameplatesOn = (p: Preferences): boolean => !p.hud.hidden;
/** Same gate as 2D vfx: 'off' plays nothing. */
/** XP can be fractional (hitpoints 1.33): show at most one decimal, never a long float. */
export const xpText = (amount: number): string =>
  `+${Number.isInteger(amount) ? amount : Math.max(0.1, Math.round(amount * 10) / 10)}`;
export const vfxOn = (p: Preferences): boolean => p.visuals.vfx !== 'off';

export interface Feedback3dWiring {
  /** Ring on the tapped tile: yellow for a walk, red when the tap did something. */
  marker(x: number, y: number, kind: 'walk' | 'action'): void;
  destroy(): void;
}

export function createFeedbackWiring(world: Feedback3dWorld, deps: SceneDeps): Feedback3dWiring {
  const prefs = (): Preferences => deps.store.getState().prefs;
  const plates: [string, string][] = [[PLAYER_FIGURE, 'You']];
  for (const n of CONTENT.npcs.values()) {
    const name = getNpcDef(n.npcId)?.name;
    if (name) plates.push([NPC_PREFIX + n.spawnId, name]);
  }
  let shown: boolean | null = null;
  const syncLabels = (): void => {
    const on = nameplatesOn(prefs());
    if (on === shown) return;
    shown = on;
    for (const [id, text] of plates) world.setLabel(id, on ? text : null, { color: '#ffffff' });
  };
  syncLabels();
  const unsub = deps.store.subscribe(syncLabels);

  let lastHp: number | null = null;
  const offEvents = deps.onEvents((events) => {
    const p = prefs();
    for (const e of events) {
      if (e.type === 'hpChanged') {
        const hp = (e as { current: number }).current;
        if (lastHp !== null && hp < lastHp && vfxOn(p))
          world.floatText(PLAYER_FIGURE, String(lastHp - hp), HIT_COLOR, { splat: 'hit' });
        lastHp = hp;
      } else if (!vfxOn(p)) continue;
      else if (e.type === 'xpGained' && p.notifications.xpDrops) {
        const x = e as { skill: string; amount: number };
        world.floatText(PLAYER_FIGURE, xpText(x.amount), skillColor(x.skill));
      } else if (e.type === 'levelUp') world.burst(PLAYER_FIGURE, LEVEL_UP_COLOR);
    }
  });

  return {
    marker(x, y, kind) {
      if (vfxOn(prefs())) world.showClickMarker(x, y, kind);
    },
    destroy() {
      unsub();
      offEvents();
      for (const [id] of plates) world.setLabel(id, null);
    },
  };
}

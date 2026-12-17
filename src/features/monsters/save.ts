import type { MonstersSave, MonstersState } from './types';
import { emptyMonstersState } from './logic';

/** Save slice key: `monsters`. */
export const MONSTERS_SAVE_KEY = 'monsters';
export const MONSTERS_SAVE_VERSION = 1;

export const defaultMonstersSave = (): MonstersSave => ({ v: 1, dead: {} });

/** Only dead slots persist (ticks until respawn); alive monsters respawn fresh in their zones. */
export function serializeMonsters(state: MonstersState, tick: number): MonstersSave {
  const dead: Record<string, number> = { ...state.pendingDead };
  for (const inst of Object.values(state.instances)) {
    if (inst.mode !== 'dead') continue;
    dead[inst.id] = inst.respawnAt === null ? 1 : Math.max(1, inst.respawnAt - tick);
  }
  return { v: 1, dead };
}

/** Untrusted input: anything malformed falls back to "all alive". */
export function deserializeMonsters(raw: unknown): MonstersState {
  const state = emptyMonstersState();
  if (typeof raw !== 'object' || raw === null) return state;
  const rec = raw as { v?: unknown; dead?: unknown };
  if (rec.v !== 1 || typeof rec.dead !== 'object' || rec.dead === null) return state;
  const pendingDead: Record<string, number> = {};
  for (const [id, left] of Object.entries(rec.dead)) {
    if (typeof left === 'number' && Number.isFinite(left) && left >= 1 && left <= 1_000_000) {
      pendingDead[id] = Math.floor(left);
    }
  }
  return { ...state, pendingDead };
}

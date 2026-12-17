import type { CombatProfile, Point, TargetSource } from '@core/contracts';
import { MONSTER_BY_ID } from './data';
import type { MonstersState } from './types';

/** Where the app keeps the monsters state (e.g. its store). */
export interface MonstersStore {
  get(): MonstersState;
  set(state: MonstersState): void;
}

/** `TargetSource` over live monsters; hand this to combat. Damage wakes idle monsters into combat. */
export function createMonsterTargets(store: MonstersStore): TargetSource {
  const alive = (id: string) => {
    const inst = store.get().instances[id];
    return inst && inst.mode !== 'dead' ? inst : undefined;
  };
  return {
    getProfile(id): CombatProfile | undefined {
      const inst = store.get().instances[id];
      return inst ? MONSTER_BY_ID.get(inst.defId)?.profile : undefined;
    },
    getHp: (id) => alive(id)?.hp,
    applyDamage(id, n) {
      const state = store.get();
      const inst = alive(id);
      if (!inst) return { dead: false };
      const hp = Math.max(0, inst.hp - Math.max(0, n));
      const dead = hp === 0;
      const wakes = inst.mode === 'idle' || inst.mode === 'wander' || inst.mode === 'aggro';
      const next = dead
        ? { ...inst, hp, mode: 'dead' as const, respawnAt: null, dest: null }
        : { ...inst, hp, mode: wakes ? ('combat' as const) : inst.mode, dest: null };
      store.set({ ...state, instances: { ...state.instances, [id]: next } });
      return { dead };
    },
    positionOf: (id): Point | undefined => alive(id)?.pos,
    isAttackable: (id) => alive(id) !== undefined,
  };
}

/** MonsterHooks backed by the store: instances, defs, attack/examine intents (shared bits in game/monsterSnaps). */
import { monsterMenuFor, selectMonsterSnaps } from '@app/game/monsterSnaps';
import type { AppStore } from '@app/store';
import type { MonsterHooks } from './monsters3d';

export { levelColor } from '@app/game/monsterSnaps';

export function createMonsterHooks(store: AppStore): MonsterHooks {
  return {
    select: selectMonsterSnaps,
    attack: (id) => store.getState().attackMonster(id),
    menu: (id) => monsterMenuFor(store, id),
  };
}

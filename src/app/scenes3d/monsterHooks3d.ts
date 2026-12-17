/** MonsterHooks backed by the store: instances, defs, attack/examine intents. */
import { combatLevel } from '@core/progression';
import { MONSTER_BY_ID } from '@features/monsters';
import type { AppStore } from '@app/store';
import type { MonsterHooks, MonsterSnap } from './monsters3d';

/** OSRS-like: green when the monster is weaker than you, yellow when close, red when stronger. */
export function levelColor(monsterLevel: number, playerLevel: number): string {
  const d = monsterLevel - playerLevel;
  if (d <= -3) return '#40ff40';
  if (d >= 3) return '#ff4040';
  return '#ffff40';
}

export function createMonsterHooks(store: AppStore): MonsterHooks {
  return {
    select(game) {
      const out: MonsterSnap[] = [];
      const me = combatLevel(game.progression);
      for (const inst of Object.values(game.monsters.instances)) {
        const def = MONSTER_BY_ID.get(inst.defId);
        if (!def) continue;
        out.push({
          id: inst.id,
          kind: def.modelKey,
          x: inst.pos.x,
          y: inst.pos.y,
          size: def.size,
          hp: inst.hp,
          maxHp: def.profile.maxHp,
          inCombat: game.combat.target === inst.id || inst.id in game.combat.engaged,
          dead: inst.mode === 'dead',
          label: `${def.name} (level ${def.combatLevel})`,
          labelColor: levelColor(def.combatLevel, me),
        });
      }
      return out;
    },
    attack: (id) => store.getState().attackMonster(id),
    menu(id) {
      const st = store.getState();
      const def = MONSTER_BY_ID.get(st.game.monsters.instances[id]?.defId ?? '');
      const name = def?.name ?? 'Monster';
      return {
        title: name,
        options: [
          { label: `Attack ${name}`, onSelect: () => st.attackMonster(id) },
          { label: `Examine ${name}`, onSelect: () => st.examineMonster(id) },
        ],
      };
    },
  };
}

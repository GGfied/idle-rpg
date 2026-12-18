/** Monster state as the scenes need it, shared by 2D and 3D: snapshots, level colour, tap/long-press menu. */
import { combatLevel } from '@core/progression';
import { MONSTER_BY_ID } from '@features/monsters';
import type { AppStore, MenuOption } from '@app/store';
import type { GameState } from '@app/game/types';

/** One monster instance as the scene needs it (dead ones stay listed until the death anim ends). */
export interface MonsterSnap {
  id: string;
  /** Monster model key / def id: the renderer picks the body plan from it. */
  kind: string;
  x: number;
  y: number;
  size?: number;
  hp: number;
  maxHp: number;
  inCombat: boolean;
  dead?: boolean;
  /** Nameplate text and colour (level difference vs the player). */
  label?: string;
  labelColor?: string;
}

/** OSRS-like: green when the monster is weaker than you, yellow when close, red when stronger. */
export function levelColor(monsterLevel: number, playerLevel: number): string {
  const d = monsterLevel - playerLevel;
  if (d <= -3) return '#40ff40';
  if (d >= 3) return '#ff4040';
  return '#ffff40';
}

export function selectMonsterSnaps(game: GameState): MonsterSnap[] {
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
}

export function monsterMenuFor(
  store: AppStore,
  id: string,
): { title: string; options: MenuOption[] } {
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
}

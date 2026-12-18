/** Player combat intents: attack a monster, bury bones. Pure state changes; the tick does the rest. */
import { createRng } from '@core/engine';
import { startAttack } from '@features/combat';
import { MONSTER_BY_ID } from '@features/monsters';
import { buryBones } from '@features/skills/prayer';
import { cancelActions } from '@app/game/cancel';
import { addChat, addCombatChat, addImportantChat } from '@app/game/chat';
import { approach, monsterName } from '@app/game/combatSystems';
import { grantXp } from '@app/game/systems';
import type { AppEvent, Content } from '@app/registry';
import type { GameState } from '@app/game/types';

/** Walk up to a monster and fight it (the combat system swings once adjacent). */
export function attackMonster(state: GameState, content: Content, id: string): GameState {
  const inst = state.monsters.instances[id];
  if (!inst || inst.mode === 'dead') return addChat(state, "You can't attack that.");
  if (state.combat.target === id) return state;
  const s = cancelActions(state);
  const combat = startAttack(s.combat, id).session;
  const said = addCombatChat(s, `You attack the ${monsterName(s, id)}.`);
  return approach({ ...said, combat }, content, inst.pos);
}

/** Chat text for examining a monster. */
export function examineMonster(state: GameState, id: string): GameState {
  const def = MONSTER_BY_ID.get(state.monsters.instances[id]?.defId ?? '');
  return def ? addChat(state, def.examine) : state;
}

/** Bury one bone from the bag: removes it and grants Prayer xp. */
export function buryItem(
  state: GameState,
  content: Content,
  itemId: string,
  out: AppEvent[] = [],
): GameState {
  const r = buryBones(state.inventory, state.bury, itemId, {
    tick: state.tick,
    rng: createRng(state.tick),
  });
  if (!r.ok) {
    if (r.error === 'tooSoon') return state;
    return addImportantChat(state, 'Nothing interesting happens.');
  }
  let s: GameState = { ...state, inventory: r.value.inventory, bury: r.value.bury };
  for (const e of r.value.events) {
    out.push(e as AppEvent);
    if (e.type !== 'xpGranted') continue;
    s = grantXp(s, e.skill, e.amount, out);
  }
  const name = (content.items.get(itemId)?.name ?? itemId).toLowerCase();
  return addChat(s, `You bury the ${name}.`);
}

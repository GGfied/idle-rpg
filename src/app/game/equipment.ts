/**
 * Equipment intents and the HUD view. Glue only: the rules live in `@core/equipment`.
 *
 * Swing timing: equipping or removing gear never touches the combat session. The next swing is
 * already scheduled (`playerNextAttack`); the new weapon's speed applies from the swing after it
 * (the combat tick reads `playerCombatProfile` fresh each tick). This matches OSRS, where
 * switching weapon does not reset the attack timer.
 */
import type { CombatBonuses } from '@core/contracts';
import { COMBAT_GEAR, equip, totalBonuses, unequip, weaponSpeed } from '@core/equipment';
import type { EquipError, EquipmentSlot, UnequipError } from '@core/equipment';
import { SKILL_IDS, getLevel } from '@core/progression';
import { evaluateRequirement } from '@core/contracts';
import { addChat, addImportantChat } from '@app/game/chat';
import { requirementContext } from '@app/game/requirements';
import type { Content } from '@app/registry';
import type { GameState } from '@app/game/types';

/** What the HUD reads: the worn item per slot, summed bonuses and the weapon's attack speed. */
export interface EquipmentView {
  slots: GameState['equipment'];
  bonuses: CombatBonuses;
  attackSpeedTicks: number;
}

export const equipmentView = (g: Pick<GameState, 'equipment'>): EquipmentView => ({
  slots: g.equipment,
  bonuses: totalBonuses(g.equipment, COMBAT_GEAR),
  attackSpeedTicks: weaponSpeed(g.equipment, COMBAT_GEAR),
});

/** Item-menu entries for an item: "Wield" for weapons, "Wear" for other gear, none otherwise. */
export function equipOptions(itemId: string): readonly ('Wield' | 'Wear')[] {
  const def = COMBAT_GEAR.get(itemId);
  if (!def) return [];
  return [def.slot === 'weapon' ? 'Wield' : 'Wear'];
}

const nameOf = (content: Content, id: string): string =>
  content.items.get(id)?.name.toLowerCase() ?? id;

const EQUIP_ERRORS: Record<Exclude<EquipError, 'requirementNotMet'>, string> = {
  notEquippable: "You can't wear that.",
  inventoryFull: 'You have no room in your bag to swap that.',
  notInInventory: "You aren't carrying that.",
};

const UNEQUIP_ERRORS: Record<UnequipError, string> = {
  emptySlot: 'Nothing is worn there.',
  inventoryFull: 'You have no room in your bag for that.',
};

/** Wield or wear an inventory item. Displaced gear goes back to the bag; failures say why in chat. */
export function equipItem(g: GameState, content: Content, itemId: string): GameState {
  const levels = Object.fromEntries(SKILL_IDS.map((s) => [s, getLevel(g.progression, s)]));
  const qp = g.quests.questPoints;
  const r = equip(g.equipment, g.inventory, itemId, levels, COMBAT_GEAR, content.items, qp);
  if (!r.ok) {
    if (r.error !== 'requirementNotMet') return addImportantChat(g, EQUIP_ERRORS[r.error]);
    const ctx = requirementContext(g, content.items);
    const unmet = COMBAT_GEAR.get(itemId)?.requirements.map((q) => evaluateRequirement(q, ctx));
    const text = unmet?.find((u) => !u.met)?.text ?? 'You cannot use that yet.';
    return addImportantChat(g, `You can't use that yet. ${text}.`);
  }
  const verb = COMBAT_GEAR.get(itemId)?.slot === 'weapon' ? 'wield' : 'wear';
  return addChat(
    { ...g, equipment: r.value.state, inventory: r.value.inventory },
    `You ${verb} the ${nameOf(content, itemId)}.`,
  );
}

/** Take off whatever is in a slot and put it in the bag. */
export function unequipSlot(g: GameState, content: Content, slot: EquipmentSlot): GameState {
  const id = g.equipment[slot];
  const r = unequip(g.equipment, g.inventory, slot, content.items);
  if (!r.ok) return addImportantChat(g, UNEQUIP_ERRORS[r.error]);
  return addChat(
    { ...g, equipment: r.value.state, inventory: r.value.inventory },
    `You remove the ${id ? nameOf(content, id) : 'item'}.`,
  );
}

import { describe, expect, it } from 'vitest';
import { createSaveManager, createMemoryStorage } from '@core/persistence';
import { addItem, countItem } from '@core/inventory';
import { CONTENT, SAVE_SCHEMA } from '@app/registry';
import { playerCombatProfile } from '@app/game/combatSystems';
import { equipItem, equipOptions, equipmentView, unequipSlot } from '@app/game/equipment';
import { fromSave, newGame } from '@app/game/newGame';
import type { GameState } from '@app/game/types';
import { attackRoll, maxHit } from '@features/combat';

const give = (g: GameState, id: string): GameState => {
  const r = addItem(g.inventory, CONTENT.items, id, 1);
  if (!r.ok) throw new Error('no room');
  return { ...g, inventory: r.value };
};

describe('equipment intents', () => {
  it('wielding a bronze sword raises max hit and accuracy, and moves it out of the bag', () => {
    const base = give(newGame(CONTENT), 'bronze_sword');
    const worn = equipItem(base, CONTENT, 'bronze_sword');
    expect(worn.equipment.weapon).toBe('bronze_sword');
    expect(countItem(worn.inventory, 'bronze_sword')).toBe(0);
    const before = playerCombatProfile(base);
    const after = playerCombatProfile(worn);
    expect(after.bonuses.meleeStrength).toBeGreaterThan(before.bonuses.meleeStrength);
    // A +4 bronze strength bonus is under one point of max hit at level 1: never lower.
    expect(maxHit(after.levels, after.bonuses)).toBeGreaterThanOrEqual(
      maxHit(before.levels, before.bonuses),
    );
    expect(attackRoll(after.levels, after.bonuses)).toBeGreaterThan(
      attackRoll(before.levels, before.bonuses),
    );
    expect(equipmentView(worn).attackSpeedTicks).toBe(4);
  });

  it('a failed requirement keeps the item in the bag and says why', () => {
    const base = give(newGame(CONTENT), 'iron_sword');
    const r = equipItem(base, CONTENT, 'iron_sword');
    expect(r.equipment.weapon).toBeNull();
    expect(countItem(r.inventory, 'iron_sword')).toBe(1);
    expect(r.chat.at(-1)?.text).toContain('Requires Attack 5 (you: 1)');
    expect(r.chat.at(-1)?.important).toBe(true);
  });

  it('unequip returns the item to the bag', () => {
    const worn = equipItem(give(newGame(CONTENT), 'bronze_sword'), CONTENT, 'bronze_sword');
    const off = unequipSlot(worn, CONTENT, 'weapon');
    expect(off.equipment.weapon).toBeNull();
    expect(countItem(off.inventory, 'bronze_sword')).toBe(1);
    expect(unequipSlot(off, CONTENT, 'weapon').chat.at(-1)?.text).toBe('Nothing is worn there.');
  });

  it('worn gear survives a save round-trip', () => {
    const worn = equipItem(give(newGame(CONTENT), 'bronze_sword'), CONTENT, 'bronze_sword');
    const storage = createMemoryStorage();
    const save = (now: number) =>
      createSaveManager({ schema: SAVE_SCHEMA, storage, now: () => now });
    const first = save(1);
    first.load();
    const saved = first.save(worn);
    expect(saved.ok, JSON.stringify(saved)).toBe(true);
    const loaded = save(2).load();
    if (!loaded.ok || !loaded.value) throw new Error(`did not load: ${JSON.stringify(loaded)}`);
    expect(fromSave(loaded.value, CONTENT).equipment.weapon).toBe('bronze_sword');
  });

  it('equipOptions: Wield weapons, Wear armour, nothing else', () => {
    expect(equipOptions('bronze_sword')).toEqual(['Wield']);
    expect(equipOptions('bronze_platebody')).toEqual(['Wear']);
    expect(equipOptions('logs')).toEqual([]);
  });
});

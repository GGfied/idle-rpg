import { describe, expect, it } from 'vitest';
import { addItem, countItem } from '@core/inventory';
import { scriptedRng } from '@test-utils/index';
import { CONTENT } from '@app/registry';
import { interactFacility, walkTo } from '@app/game/actions';
import { newGame } from '@app/game/newGame';
import { playerAction } from '@app/game/playerAction';
import { smith, smithingPickerView } from '@app/game/smithing';
import { step } from '@app/game/step';
import type { GameState } from '@app/game/types';

function give(s: GameState, itemId: string, qty = 1): GameState {
  const r = addItem(s.inventory, CONTENT.items, itemId, qty);
  if (!r.ok) throw new Error('full');
  return { ...s, inventory: r.value };
}

function run(state: GameState, ticks: number, from = 1): GameState {
  let s = state;
  for (let t = from; t < from + ticks; t++) s = step(s, { tick: t, rng: scriptedRng([0]) }).state;
  return s;
}

const texts = (s: GameState): string[] => s.chat.map((l) => l.text);

/** Walk to the object and let the arrival run the option. */
function atObject(objectId: string, g: GameState = newGame(CONTENT)): GameState {
  return run(interactFacility(g, CONTENT, objectId), 60);
}

describe('smithing wiring', () => {
  it('Smelt on the furnace opens the picker beside it', () => {
    const s = atObject('village_furnace');
    expect(s.smithingPicker).toEqual({ objectId: 'village_furnace', group: 'furnace' });
  });

  it('smelting copper + tin makes a bronze bar and grants Smithing XP', () => {
    let s = atObject('village_furnace');
    s = give(give(s, 'copper_ore'), 'tin_ore');
    s = smith(s, CONTENT, 'smelt_bronze_bar', 1);
    expect(s.smithingPicker).toBeNull();
    expect(playerAction(s)).toBe('smelting');
    s = run(s, 12, 100);
    expect(countItem(s.inventory, 'bronze_bar')).toBe(1);
    expect(countItem(s.inventory, 'copper_ore')).toBe(0);
    expect(s.progression.xp.smithing).toBeGreaterThan(0);
  });

  it('the anvil without a hammer stops with a chat line', () => {
    let s = atObject('village_anvil');
    expect(s.smithingPicker?.group).toBe('anvil');
    s = give(s, 'bronze_bar', 2);
    s = smith(s, CONTENT, 'smith_bronze_dagger', 1);
    expect(s.smithing.session).toBeNull();
    expect(texts(s).some((t) => /hammer/i.test(t))).toBe(true);
  });

  it('the picker view says why a recipe cannot be made', () => {
    const s = atObject('village_anvil');
    const view = smithingPickerView(s, 'anvil', CONTENT);
    expect(view.length).toBeGreaterThan(0);
    expect(view.every((r) => !r.canMake && r.reasons.length > 0)).toBe(true);
  });

  it('walking away closes the picker', () => {
    const s = atObject('village_furnace');
    const away = walkTo(s, CONTENT, { x: s.movement.position.x, y: s.movement.position.y + 3 });
    expect(away.smithingPicker).toBeNull();
  });

  it('make-all stops when out of materials', () => {
    let s = atObject('village_furnace');
    s = give(give(s, 'copper_ore', 2), 'tin_ore', 2);
    s = smith(s, CONTENT, 'smelt_bronze_bar', null);
    s = run(s, 40, 100);
    expect(countItem(s.inventory, 'bronze_bar')).toBe(2);
    expect(s.smithing.session).toBeNull();
    expect(texts(s).some((t) => /run out/i.test(t))).toBe(true);
  });
});

describe('smithing strikes', () => {
  it('emits one swingImpact(smithing) per smithing action', () => {
    let s = atObject('village_furnace');
    s = give(give(s, 'copper_ore'), 'tin_ore');
    s = smith(s, CONTENT, 'smelt_bronze_bar', 1);
    let strikes = 0;
    for (let t = 100; t < 112; t++) {
      const r = step(s, { tick: t, rng: scriptedRng([0]) });
      s = r.state;
      strikes += r.events.filter(
        (e) => e.type === 'swingImpact' && (e as { skill?: string }).skill === 'smithing',
      ).length;
    }
    expect(strikes).toBe(1);
  });
});

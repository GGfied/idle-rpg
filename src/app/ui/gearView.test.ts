import { describe, expect, it } from 'vitest';
import { COMBAT_GEAR } from '@core/equipment';
import type { RequirementContext } from '@core/contracts';
import { equipMenuOptions, gearLockText, layoutCoversEverySlot, speedText } from './gearView';
import { itemMenuOptions } from './itemMenu';
import { slotTap } from './slotDrag';

const ctx = (attack: number): RequirementContext => ({
  skillLevel: () => attack,
  itemCount: () => 0,
  questDone: () => false,
  flag: () => false,
  name: (_k, id) => id.charAt(0).toUpperCase() + id.slice(1),
});

describe('gear UI helpers', () => {
  it('has the fixtures it relies on', () => {
    expect(COMBAT_GEAR.has('bronze_sword')).toBe(true);
    expect(COMBAT_GEAR.has('iron_sword')).toBe(true);
  });
  it('lays out every equipment slot', () => expect(layoutCoversEverySlot()).toBe(true));
  it('speed text names fists or the weapon', () => {
    expect(speedText(4, null)).toBe('Speed: 4 ticks (fists)');
    expect(speedText(5, 'Iron sword')).toBe('Speed: 5 ticks (Iron sword)');
  });
  it('lock text is core requirement text, null when met', () => {
    expect(gearLockText('iron_sword', ctx(1))).toBe('Requires Attack 5 (you: 1)');
    expect(gearLockText('iron_sword', ctx(5))).toBeNull();
    expect(gearLockText('logs', ctx(1))).toBeNull();
  });
  it('Wield is first in the item menu and one tap equips gear', () => {
    const extra = equipMenuOptions('bronze_sword', null, () => undefined);
    const menu = itemMenuOptions({ drop: () => undefined, examine: () => undefined, extra }, false);
    expect(menu[0]?.label).toBe('Wield');
    expect(menu[0]?.locked).toBeUndefined();
    expect(equipMenuOptions('bronze_platebody', null, () => undefined)[0]?.label).toBe('Wear');
    expect(slotTap(null, 0, 'bronze_sword')).toBe('equip');
    expect(slotTap(null, 0, 'logs')).toBeNull();
    expect(slotTap(2, 0, 'bronze_sword')).toBe('useOn');
  });
  it('an unmet requirement greys the option with the reason and does not hide it', () => {
    const picked: string[] = [];
    const [o] = equipMenuOptions('iron_sword', 'Requires Attack 5 (you: 1)', () =>
      picked.push('wear'),
    );
    expect(o?.label).toBe('Wield');
    expect(o?.locked).toBe('Requires Attack 5 (you: 1)');
  });
});

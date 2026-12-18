import { COMBAT_GEAR, EQUIPMENT_SLOTS } from '@core/equipment';
import type { EquipmentSlot } from '@core/equipment';
import type { CombatBonuses } from '@core/contracts';
import { equipOptions } from '@app/game/equipment';
import type { ItemMenuOption } from '@app/ui/itemMenu';
import { evaluateRequirement } from '@core/contracts';
import type { RequirementContext } from '@core/contracts';

/** Body-shaped rows of the equipment panel; null = a gap. */
export const SLOT_LAYOUT: readonly (readonly (EquipmentSlot | null)[])[] = [
  [null, 'head', null],
  ['cape', 'neck', 'ammo'],
  ['weapon', 'body', 'shield'],
  ['hands', 'legs', 'ring'],
  [null, 'feet', null],
];

export const SLOT_LABELS: Record<EquipmentSlot, string> = {
  weapon: 'Weapon',
  shield: 'Shield',
  head: 'Head',
  body: 'Body',
  legs: 'Legs',
  hands: 'Hands',
  feet: 'Feet',
  neck: 'Neck',
  ring: 'Ring',
  cape: 'Cape',
  ammo: 'Ammo',
};

export const layoutCoversEverySlot = (): boolean =>
  EQUIPMENT_SLOTS.every((s) => SLOT_LAYOUT.some((r) => r.includes(s)));

export function bonusRows(b: CombatBonuses): { label: string; value: string }[] {
  const sign = (n: number): string => (n > 0 ? `+${n}` : String(n));
  return [
    { label: 'Attack', value: sign(b.attack) },
    { label: 'Defence', value: sign(b.defence) },
    { label: 'Strength', value: sign(b.meleeStrength) },
  ];
}

/** "Speed: 4 ticks (fists)" / "Speed: 5 ticks (Bronze sword)". */
export function speedText(ticks: number, weaponName: string | null): string {
  return `Speed: ${ticks} ${ticks === 1 ? 'tick' : 'ticks'} (${weaponName ?? 'fists'})`;
}

/** The first unmet gear requirement as core text ("Requires Attack 5 (you: 1)"), or null when wearable. */
export function gearLockText(itemId: string, ctx: RequirementContext): string | null {
  const unmet = COMBAT_GEAR.get(itemId)
    ?.requirements.map((r) => evaluateRequirement(r, ctx))
    .find((r) => !r.met);
  return unmet ? unmet.text : null;
}

/** Wield / Wear menu entry for gear (empty for other items); greyed with the reason while locked. */
export function equipMenuOptions(
  itemId: string,
  lock: string | null,
  onWear: () => void,
): ItemMenuOption[] {
  return equipOptions(itemId).map((label) => ({
    label,
    locked: lock ?? undefined,
    onSelect: onWear,
  }));
}

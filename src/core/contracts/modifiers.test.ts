import { describe, expect, it } from 'vitest';
import { combineModifiers, type CombatModifier, type CombinedModifiers } from './modifiers';

const base = {
  attackMult: 1,
  strengthMult: 1,
  defenceMult: 1,
  hpRegenEveryTicks: undefined,
  protectItems: 0,
};

describe('combineModifiers', () => {
  const cases: [string, CombatModifier[], Partial<CombinedModifiers>][] = [
    ['empty', [], {}],
    ['single attack', [{ id: 'a', attackMult: 1.05 }], { attackMult: 1.05 }],
    [
      'highest wins, no stacking',
      [
        { id: 'a', strengthMult: 1.05 },
        { id: 'b', strengthMult: 1.1 },
      ],
      { strengthMult: 1.1 },
    ],
    [
      'different stats combine',
      [
        { id: 'a', attackMult: 1.1 },
        { id: 'b', defenceMult: 1.2 },
      ],
      { attackMult: 1.1, defenceMult: 1.2 },
    ],
    ['debuff below 1 ignored', [{ id: 'a', defenceMult: 0.9 }], {}],
    [
      'shortest regen wins',
      [
        { id: 'a', hpRegenEveryTicks: 50 },
        { id: 'b', hpRegenEveryTicks: 25 },
      ],
      { hpRegenEveryTicks: 25 },
    ],
    [
      'largest protect wins',
      [
        { id: 'a', protectItems: 1 },
        { id: 'b', protectItems: 3 },
      ],
      { protectItems: 3 },
    ],
  ];
  it.each(cases)('%s', (_n, mods, expected) => {
    expect(combineModifiers(mods)).toEqual({ ...base, ...expected });
  });
});

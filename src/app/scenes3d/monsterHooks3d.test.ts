import { describe, expect, it } from 'vitest';
import { MONSTERS } from '@features/monsters';
import { seededRng } from '@test-utils/index';
import { CONTENT } from '@app/registry';
import { step } from '@app/game/step';
import { createAppStore } from '@app/store';
import { newGame } from '@app/game/newGame';
import { createMonsterHooks, levelColor } from './monsterHooks3d';

describe('monsterHooks3d', () => {
  const store = createAppStore(step(newGame(CONTENT), { tick: 1, rng: seededRng(1) }).state);
  const hooks = createMonsterHooks(store);
  const first = (): string => Object.keys(store.getState().game.monsters.instances)[0]!;

  it('lists instances with model key, size, plate and colour', () => {
    const id = first();
    const snap = hooks.select(store.getState().game).find((m) => m.id === id)!;
    const def = MONSTERS.find((d) => d.id === store.getState().game.monsters.instances[id]!.defId)!;
    expect(snap.kind).toBe(def.modelKey);
    expect(snap.size).toBe(def.size);
    expect(snap.label).toBe(`${def.name} (level ${def.combatLevel})`);
    expect(snap.dead).toBe(false);
  });

  it('attack targets the instance; the menu offers Attack and Examine', () => {
    const id = first();
    hooks.attack(id);
    expect(store.getState().game.combat.target).toBe(id);
    expect(hooks.menu(id).options.map((o) => o.label.split(' ')[0])).toEqual(['Attack', 'Examine']);
  });

  it('colours by level difference', () => {
    expect(levelColor(2, 20)).toBe('#40ff40');
    expect(levelColor(20, 20)).toBe('#ffff40');
    expect(levelColor(30, 20)).toBe('#ff4040');
  });
});

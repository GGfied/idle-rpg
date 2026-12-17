import { describe, expect, it } from 'vitest';
import { addItem, countItem } from '@core/inventory';
import { getLevel } from '@core/progression';
import { seededRng } from '@test-utils/index';
import { MONSTER_BY_ID, MONSTERS } from '@features/monsters';
import { BONE_XP } from '@features/skills/prayer';
import { RESPAWN_POINT } from '@features/world';
import { CONTENT } from '@app/registry';
import type { AppEvent } from '@app/registry';
import { attackMonster, buryItem } from '@app/game/combatActions';
import { newGame } from '@app/game/newGame';
import { step } from '@app/game/step';
import type { GameState } from '@app/game/types';

const rng = seededRng(3);
const ids = (): string[] => CONTENT.items.all().map((d) => d.id);

/** Run one tick so the zones fill, then put one monster of `defId` on `pos` (full or 1 hp). */
function withMonster(g: GameState, defId: string, pos: { x: number; y: number }, hp?: number) {
  const warm = step(g, { tick: 1, rng }).state;
  const inst = Object.values(warm.monsters.instances).find((m) => m.defId === defId)!;
  const placed = { ...inst, pos, home: pos, hp: hp ?? inst.hp, mode: 'idle' as const };
  const monsters = {
    ...warm.monsters,
    instances: { ...warm.monsters.instances, [inst.id]: placed },
  };
  return { game: { ...warm, monsters }, id: inst.id };
}

const run = (g: GameState, until: (s: GameState) => boolean, from = 2): GameState => {
  let s = g;
  for (let t = from; t < from + 400 && !until(s); t++) s = step(s, { tick: t, rng }).state;
  return s;
};

describe('monster and bone item refs', () => {
  it('every bone and monster drop id is a registered item', () => {
    const drops = MONSTERS.flatMap((m) => [
      ...m.alwaysDrops.flatMap((d) => ('itemId' in d ? [d.itemId] : [])),
      ...m.dropTable.flatMap((e) => ('itemId' in e.value ? [e.value.itemId] : [])),
    ]);
    const known = new Set(ids());
    expect([...Object.keys(BONE_XP), ...drops].filter((i) => !known.has(i))).toEqual([]);
  });
});

describe('melee combat through the real tick', () => {
  it('attack -> kill -> bones on the ground, coins in the wallet, xp granted', () => {
    const start = newGame(CONTENT);
    const here = start.movement.position;
    const { game, id } = withMonster(start, 'goblin', { x: here.x + 1, y: here.y }, 1);
    let s = attackMonster(game, CONTENT, id);
    s = run(s, (x) => x.chat.some((l) => l.text.startsWith('You defeated')));
    expect(s.chat.some((l) => l.text === 'You defeated the goblin.')).toBe(true);
    expect(s.ground.items.some((i) => i.itemId === 'bones')).toBe(true);
    expect(s.wallet.coins).toBeGreaterThan(0);
    expect(getLevel(s.progression, 'strength') + s.progression.xp.strength).toBeGreaterThan(1);
    expect(s.progression.xp.hitpoints).toBeGreaterThan(start.progression.xp.hitpoints);
    expect(s.combat.target).toBeNull();
    expect(s.monsters.instances[id]?.mode).toBe('dead');
  });

  it('a strong monster kills the player: respawn at the save point, full hp, items kept', () => {
    const base = newGame(CONTENT);
    const far = { x: RESPAWN_POINT.x + 3, y: RESPAWN_POINT.y };
    const hurt = {
      ...base,
      movement: { ...base.movement, position: far },
      hp: { ...base.hp, current: 1 },
    };
    const { game, id } = withMonster(hurt, 'skeleton', { x: far.x + 1, y: far.y });
    const def = MONSTER_BY_ID.get('skeleton')!;
    const engaged = { ...game.combat, engaged: { [id]: 0 } };
    const monsters = {
      ...game.monsters,
      instances: {
        ...game.monsters.instances,
        [id]: { ...game.monsters.instances[id]!, mode: 'combat' as const },
      },
    };
    let s: GameState = { ...game, combat: engaged, monsters, hp: { ...game.hp, current: 1 } };
    // Monster swings land often; keep ticking until the death message.
    s = run(s, (x) => x.chat.some((l) => l.text.includes('you are dead')), 3);
    expect(def.profile.attackSpeedTicks).toBeGreaterThan(0);
    expect(s.movement.position).toEqual(RESPAWN_POINT);
    expect(s.hp.current).toBe(getLevel(s.progression, 'hitpoints'));
    expect(s.inventory).toEqual(base.inventory);
    expect(s.combat.target).toBeNull();
  });

  it('burying bones takes one bone and grants Prayer xp', () => {
    const g = newGame(CONTENT);
    const bag = addItem(g.inventory, CONTENT.items, 'bones', 2);
    if (!bag.ok) throw new Error('bag');
    const out: AppEvent[] = [];
    const s = buryItem({ ...g, inventory: bag.value }, CONTENT, 'bones', out);
    expect(out).toContainEqual({
      type: 'xpGranted',
      skill: 'prayer',
      amount: BONE_XP.bones,
      source: expect.anything(),
    });
    expect(countItem(s.inventory, 'bones')).toBe(1);
    expect(s.progression.xp.prayer).toBe(BONE_XP.bones);
  });
});

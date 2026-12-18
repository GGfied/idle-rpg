import { describe, expect, it } from 'vitest';
import { decodeSave } from '@core/persistence';
import { SAVE_SCHEMA } from '@app/registry';

const fixtures = import.meta.glob('/src/core/persistence/fixtures/save-v5.json', {
  eager: true,
  query: '?raw',
  import: 'default',
}) as Record<string, string>;
const fixtureV5 = fixtures['/src/core/persistence/fixtures/save-v5.json'] ?? '';

/** The user's v5 envelope through the REAL app schema: migrate to v6, every slice deserializes. */
describe('v5 save fixture through SAVE_SCHEMA', () => {
  const r = decodeSave(SAVE_SCHEMA, fixtureV5);
  const old = (JSON.parse(fixtureV5) as { data: Record<string, unknown> }).data;

  it('decodes ok', () => {
    expect(r.ok).toBe(true);
  });

  it('adds empty quests and keeps the other slices', () => {
    if (!r.ok) throw new Error(String(r.error));
    expect(r.value.quests).toEqual({ quests: {}, questPoints: 0 });
    expect(r.value.combat).toEqual({ target: null, playerNextAttack: 0, engaged: {} });
    expect(r.value.shops.stock).toBeDefined();
    expect(r.value.equipment).toMatchObject({ ammo: null, ammoCount: 0 });
    expect(r.value.inventory.slots.length).toBeGreaterThan(0);
    expect(r.value.meta.playTimeMs).toBe((old.meta as { playTimeMs: number }).playTimeMs);
    expect(r.value.movement.position).toBeDefined();
  });
});

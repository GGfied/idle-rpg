import type { DropResult, Rng } from '@core/contracts';
import { resolveDrop } from '@core/contracts';
import { rollTable } from '@core/utils';
import type { MonsterDef } from './types';

/** Everything a kill yields: the always-drops plus one weighted roll. Items go to the ground, coins to the wallet. */
export function rollMonsterDrops(
  rng: Rng,
  def: Pick<MonsterDef, 'dropTable' | 'alwaysDrops'>,
): DropResult[] {
  const values = [...def.alwaysDrops, rollTable(rng, def.dropTable)];
  return values.flatMap((v) => {
    const r = resolveDrop(rng, v);
    return r ? [r] : [];
  });
}

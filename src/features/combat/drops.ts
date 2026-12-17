import type { DropResult, DropTable, DropValue, Rng } from '@core/contracts';
import { resolveDrop } from '@core/contracts';
import { rollTable } from '@core/utils';

/** A monster's drops: `always` entries (bones) every kill, plus one weighted roll. */
export interface MonsterDrops {
  readonly always?: readonly DropValue[];
  readonly table?: DropTable;
}

/** Always-drops first, then one weighted roll. `nothing` results are omitted. */
export function rollDrops(rng: Rng, drops: MonsterDrops): DropResult[] {
  const out: DropResult[] = [];
  for (const v of drops.always ?? []) {
    const r = resolveDrop(rng, v);
    if (r) out.push(r);
  }
  if (drops.table && drops.table.length > 0) {
    const r = resolveDrop(rng, rollTable(rng, drops.table));
    if (r) out.push(r);
  }
  return out;
}

import { err, ok } from '@core/utils';
import type { Result } from '@core/utils';
import { createEquipment } from './gear';
import { EQUIPMENT_SLOTS, type EquipmentState, type EquipmentTable } from './gearTypes';

/** Save slice `equipment`: `{ [slot]: itemId | null, ammoCount }`; old saves lack ammo/ammoCount and load empty. Default: createEquipment(). */
export function serializeEquipment(state: EquipmentState): unknown {
  return { ...state };
}

/** Validates untrusted data. Unknown ids or ids worn in the wrong slot are dropped (slot -> null). */
export function deserializeEquipment(
  data: unknown,
  defs: EquipmentTable,
): Result<EquipmentState, string> {
  if (typeof data !== 'object' || data === null || Array.isArray(data)) {
    return err('equipment: expected an object');
  }
  const out = createEquipment();
  for (const slot of EQUIPMENT_SLOTS) {
    if (!Object.hasOwn(data, slot)) continue;
    const v = (data as Record<string, unknown>)[slot];
    if (typeof v === 'string' && defs.get(v)?.slot === slot) out[slot] = v;
  }
  const n = (data as Record<string, unknown>).ammoCount;
  if (out.ammo && typeof n === 'number' && Number.isInteger(n) && n > 0) out.ammoCount = n;
  else out.ammo = null;
  return ok(out);
}

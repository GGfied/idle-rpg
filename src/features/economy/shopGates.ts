import { evaluateRequirement } from '@core/contracts';
import type { RequirementContext, RequirementResult } from '@core/contracts';
import type { ShopDef, ShopStockDef } from './shopTypes';

const OPEN: RequirementResult = { met: true, text: '' };

/** Shop-level gate. `met: false` carries the exact requirement text (shop stays visible). */
export const canTrade = (def: ShopDef, ctx: RequirementContext): RequirementResult =>
  def.requires ? evaluateRequirement(def.requires, ctx) : OPEN;

/** Per-item gate; undefined when the item has no requirement. */
export const stockLocked = (
  item: ShopStockDef,
  ctx: RequirementContext,
): RequirementResult | undefined => {
  if (!item.requires) return undefined;
  const r = evaluateRequirement(item.requires, ctx);
  return !r.met && item.requiresLabel ? { ...r, text: item.requiresLabel } : r;
};

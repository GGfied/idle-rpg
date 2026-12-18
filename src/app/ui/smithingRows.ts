import type { SmithingRecipeView } from '@app/game/smithing';

export interface SmithingSection {
  /** Heading text, or null for an ungrouped list (furnace). */
  heading: string | null;
  recipes: SmithingRecipeView[];
}

export const QUANTITY_CHOICES = [
  { label: '1', value: 1 },
  { label: '5', value: 5 },
  { label: '10', value: 10 },
  { label: 'All', value: null },
] as const;

const TIER_RE = /^smith_([a-z]+)_/;
const cap = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

/** Anvil recipes (`smith_<tier>_<piece>`) group by tier in first-seen order; the furnace stays flat. */
export function smithingSections(
  recipes: readonly SmithingRecipeView[],
  group: 'furnace' | 'anvil',
): SmithingSection[] {
  if (group === 'furnace') return [{ heading: null, recipes: [...recipes] }];
  const out: SmithingSection[] = [];
  for (const r of recipes) {
    const tier = TIER_RE.exec(r.id)?.[1];
    const heading = tier ? cap(tier) : 'Other';
    const sec = out.find((s) => s.heading === heading);
    if (sec) sec.recipes.push(r);
    else out.push({ heading, recipes: [r] });
  }
  return out;
}

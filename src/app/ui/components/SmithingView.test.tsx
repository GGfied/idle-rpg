import type { ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { SmithingBody, type SmithingBodyProps } from './SmithingView';
import type { SmithingRecipeView } from '@app/game/smithing';

const rec = (
  id: string,
  level: number,
  canMake = true,
  reasons: string[] = [],
): SmithingRecipeView => ({
  id,
  name: `N ${id}`,
  outputItemId: id,
  outputQuantity: 1,
  inputs: [{ itemId: 'bronze_bar', quantity: 5 }],
  level,
  xp: 1,
  canMake,
  reasons,
});
const furnace = [
  rec('smelt_bronze_bar', 1),
  rec('smelt_iron_bar', 15, false, ['Requires Smithing 15 (you: 1)']),
  rec('smelt_steel_bar', 30, false, ['Requires Smithing 30 (you: 1)']),
];
const anvil = ['bronze', 'iron', 'steel'].flatMap((t) =>
  Array.from({ length: 8 }, (_, i) => rec(`smith_${t}_p${i}`, i + 1)),
);
const mk = (p: Partial<SmithingBodyProps>): SmithingBodyProps => ({
  group: 'furnace',
  recipes: furnace,
  nameOf: (id) => `I:${id}`,
  onSmith: vi.fn(),
  onBlocked: vi.fn(),
  onClose: vi.fn(),
  qty: 1,
  onQty: vi.fn(),
  ...p,
});
const html = (p: SmithingBodyProps) =>
  renderToStaticMarkup(<SmithingBody {...p} />).replace(/<!-- -->/g, '');

/** Expand function components until host elements, collecting nodes with a given prop. */
function find(
  node: unknown,
  pred: (props: Record<string, unknown>) => boolean,
  out: ReactElement<Record<string, unknown>>[] = [],
) {
  if (!node || typeof node !== 'object') return out;
  const el = node as ReactElement<Record<string, unknown>>;
  if (Array.isArray(node)) {
    node.forEach((n) => find(n, pred, out));
    return out;
  }
  if (!el.props) return out;
  if (pred(el.props)) out.push(el);
  find(el.props.children, pred, out);
  return out;
}

describe('SmithingBody', () => {
  it('furnace: title Smelt, 3 bars with levels', () => {
    const h = html(mk({}));
    expect(h).toContain('aria-label="Smelt"');
    expect(h.match(/class="smith-cell"/g)).toHaveLength(3);
    expect(h).toContain('Level 1');
    expect(h).toContain('Level 15');
    expect(h).toContain('Level 30');
    expect(h).toContain('5× I:bronze_bar');
  });
  it('anvil: tier headings and 24 entries', () => {
    const h = html(mk({ group: 'anvil', recipes: anvil }));
    expect(h).toContain('aria-label="Smith"');
    for (const t of ['Bronze', 'Iron', 'Steel']) expect(h).toContain(`>${t}</h3>`);
    expect(h.match(/class="smith-cell"/g)).toHaveLength(24);
  });
  it('locked entry is greyed with its reason and does not smith', () => {
    const p = mk({});
    const h = html(p);
    expect(h).toContain('data-locked="true"');
    expect(h).toContain('Requires Smithing 15 (you: 1)');
    const cells = find(SmithingBody(p), (x) => x['data-locked'] === true);
    (cells[0]!.props.onClick as () => void)();
    expect(p.onSmith).not.toHaveBeenCalled();
    expect(p.onBlocked).toHaveBeenCalledWith('Requires Smithing 15 (you: 1)');
  });
  it('tap with qty 5 smiths 5; All smiths null', () => {
    const p5 = mk({ qty: 5 });
    const cell = (p: SmithingBodyProps) =>
      find(SmithingBody(p), (x) => x['aria-label'] === 'N smelt_bronze_bar, level 1')[0];
    (cell(p5)!.props.onClick as () => void)();
    expect(p5.onSmith).toHaveBeenCalledWith('smelt_bronze_bar', 5);
    const pAll = mk({ qty: null });
    (cell(pAll)!.props.onClick as () => void)();
    expect(pAll.onSmith).toHaveBeenCalledWith('smelt_bronze_bar', null);
  });
  it('quantity buttons offer 1 / 5 / 10 / All', () => {
    const h = html(mk({ qty: 5 }));
    for (const l of ['>1<', '>5<', '>10<', '>All<']) expect(h).toContain(l);
    expect(h).toMatch(/aria-pressed="true"[^>]*>5</);
  });
  it('Close calls onClose', () => {
    const p = mk({});
    const [b] = find(SmithingBody(p), (x) => x.children === 'Close');
    (b!.props.onClick as () => void)();
    expect(p.onClose).toHaveBeenCalled();
  });
});

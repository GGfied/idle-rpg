import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { itemIconIds, itemIconSrcSet } from '@render/index';
import { ItemSlot } from './ItemSlot';

describe('ItemSlot icon', () => {
  it('renders the 1x/2x srcset for an id with a baked PNG', () => {
    const id = itemIconIds().find((i) => itemIconSrcSet(i) !== undefined);
    expect(id).toBeDefined();
    const out = renderToStaticMarkup(<ItemSlot itemId={id} name="Thing" />);
    expect(out).toContain(`srcSet="${itemIconSrcSet(id!)}"`);
    expect(out).toContain('decoding="async"');
  });
});

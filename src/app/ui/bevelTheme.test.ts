import { describe, expect, it } from 'vitest';

describe('bevel theme contract', () => {
  it('shared Panel and ItemSlot keep the class names the bevel CSS targets', async () => {
    const { renderToStaticMarkup } = await import('react-dom/server');
    const { createElement } = await import('react');
    const { Panel } = await import('@app/ui/components/Panel');
    const { ItemSlot } = await import('@app/ui/components/ItemSlot');
    const panel = renderToStaticMarkup(createElement(Panel, { title: 'T', children: 'x' }));
    expect(panel).toContain('class="panel"');
    expect(panel).toContain('class="panel-title"');
    const slot = renderToStaticMarkup(
      createElement(ItemSlot, { name: 'Axe', itemId: 'bronze_axe' }),
    );
    expect(slot).toContain('slot slot-full');
  });
});

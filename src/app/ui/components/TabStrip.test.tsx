import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { TabButtons, TABS, tabTitle } from '@app/ui/components/TabStrip';

const html = renderToStaticMarkup(
  <TabButtons active="skills" onSelect={() => undefined} />,
).replace(/<!-- -->/g, '');

describe('TabStrip', () => {
  it('renders an icon and aria-label for every tab', () => {
    for (const t of TABS) expect(html).toContain(`aria-label="${t.label}"`);
    expect(html.match(/class="tab-icon"/g)).toHaveLength(TABS.length);
  });
  it('keeps the text label for desktop', () => {
    for (const t of TABS) expect(html).toContain(`<span class="tab-label">${t.label}</span>`);
  });
  it('marks only the active tab selected', () => {
    expect(html.match(/aria-selected="true"/g)).toHaveLength(1);
  });
  it('names the panel after the active tab or Settings', () => {
    expect(tabTitle('quests', false)).toBe('Quests');
    expect(tabTitle('quests', true)).toBe('Settings');
  });
});

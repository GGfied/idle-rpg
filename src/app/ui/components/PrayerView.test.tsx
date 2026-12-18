import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { PRAYERS } from '@features/skills/prayer';
import { PrayerView } from '@app/ui/components/PrayerView';
import { prayerRows, quickPrayerTap } from '@app/ui/prayerView';
import type { ReactElement } from 'react';
import minimapSrc from '@app/ui/panels/Minimap.tsx?raw';

const txt = (n: ReactElement) => renderToStaticMarkup(n).replace(/<!-- -->/g, '');
const view = (level: number, active: string[], onTap = vi.fn(), flash = '') =>
  PrayerView({
    rows: prayerRows(PRAYERS, level, active),
    points: 3,
    max: level,
    focusId: null,
    flash,
    onTap,
    onFocus: () => {},
  });

describe('PrayerView', () => {
  it('renders every prayer with locked requirement text and points', () => {
    const html = txt(view(3, []));
    expect(html.match(/class="prayer-btn"/g)).toHaveLength(PRAYERS.length);
    expect(html).toContain('Prayer points: 3/3');
    expect(html).toContain('Locked');
    expect(html).toContain('Requires Prayer');
    expect(html).toContain('(you: 3)');
  });
  it('highlights active prayers', () => {
    const id = PRAYERS[0]!.id;
    const html = txt(view(99, [id]));
    expect(html.match(/data-active="true"/g)).toHaveLength(1);
    expect(html).not.toContain('data-locked="true"');
  });
  it('shows flash text over the detail line', () => {
    expect(txt(view(99, [], vi.fn(), 'You have no prayer points'))).toContain('no prayer points');
  });
  it('tap calls onTap with the id', () => {
    const onTap = vi.fn();
    const root = view(99, [], onTap) as ReactElement<{ children: ReactElement[] }>;
    const grid = root.props.children[1] as ReactElement<{
      children: ReactElement<{ onClick(): void }>[];
    }>;
    grid.props.children[2]!.props.onClick();
    expect(onTap).toHaveBeenCalledWith(PRAYERS[2]!.id);
  });
});

describe('quickPrayerTap', () => {
  it('turns active off and remembers them', () => {
    expect(quickPrayerTap(['a', 'b'], [])).toEqual({ kind: 'off', remembered: ['a', 'b'] });
  });
  it('restores the remembered set when nothing is active', () => {
    expect(quickPrayerTap([], ['a'])).toEqual({ kind: 'restore', ids: ['a'], remembered: ['a'] });
  });
  it('opens the panel with no history', () => {
    expect(quickPrayerTap([], []).kind).toBe('openPanel');
  });
});

describe('prayer orb', () => {
  it('glows and is pressed when any prayer is active, and uses the quick toggle', () => {
    expect(minimapSrc).toContain('glow={activePrayers.length > 0}');
    expect(minimapSrc).toContain('quickPrayerTap(activePrayers, lastSet.current)');
  });
});

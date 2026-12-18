import type { ReactNode } from 'react';
import type { TabId } from '@app/store';

export const TABS: { id: TabId; label: string }[] = [
  { id: 'inventory', label: 'Inventory' },
  { id: 'equipment', label: 'Equipment' },
  { id: 'skills', label: 'Skills' },
  { id: 'quests', label: 'Quests' },
  { id: 'prayer', label: 'Prayer' },
];

const STROKE = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinejoin: 'round' as const,
  strokeLinecap: 'round' as const,
};

/** Original 24x24 line icons, one per tab (bag, helmet, bar chart, scroll, praying star). */
const TAB_ICONS: Record<TabId, ReactNode> = {
  inventory: (
    <>
      <path {...STROKE} d="M7 9h10l2 11H5z" />
      <path {...STROKE} d="M9 9V7a3 3 0 0 1 6 0v2" />
    </>
  ),
  equipment: (
    <>
      <path {...STROKE} d="M5 15v-3a7 7 0 0 1 14 0v3z" />
      <path {...STROKE} d="M5 15h14v3H5zM12 5v5" />
    </>
  ),
  skills: <path {...STROKE} d="M4 20V4M4 20h16M8 17v-5M12 17V8M16 17v-8" />,
  quests: (
    <>
      <path {...STROKE} d="M7 4h11v13a3 3 0 0 1-3 3H6a3 3 0 0 0 3-3V6a2 2 0 0 0-2-2z" />
      <path {...STROKE} d="M11 9h4M11 13h4" />
    </>
  ),
  prayer: <path {...STROKE} d="M12 3v18M6 9h12M12 3l-2 3M12 3l2 3" />,
};

export function TabIcon({ id }: { id: TabId }) {
  return (
    <svg className="tab-icon" viewBox="0 0 24 24" width={22} height={22} aria-hidden="true">
      {TAB_ICONS[id]}
    </svg>
  );
}

export function tabTitle(tab: TabId, settings: boolean): string {
  return settings ? 'Settings' : (TABS.find((t) => t.id === tab)?.label ?? '');
}

export interface TabButtonsProps {
  active: TabId | null;
  onSelect(id: TabId): void;
}

/**
 * The tab buttons. Both the icon and the text label are always rendered with an aria-label;
 * CSS shows the icon only below 768px (phone) and the text only above it.
 */
export function TabButtons({ active, onSelect }: TabButtonsProps) {
  return (
    <>
      {TABS.map((t) => (
        <button
          key={t.id}
          type="button"
          role="tab"
          aria-label={t.label}
          aria-selected={active === t.id}
          onClick={() => onSelect(t.id)}
        >
          <TabIcon id={t.id} />
          <span className="tab-label">{t.label}</span>
        </button>
      ))}
    </>
  );
}

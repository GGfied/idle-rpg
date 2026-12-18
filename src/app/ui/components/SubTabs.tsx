export type QuestSubTab = 'quests' | 'achievements';
export const SUB_TABS: { id: QuestSubTab; label: string }[] = [
  { id: 'quests', label: 'Quests' },
  { id: 'achievements', label: 'Achievements' },
];

/** "Quests | Achievements" switch at the top of the Quests tab (keeps the main tab strip at 5 tabs). */
export function SubTabs({
  active,
  onSelect,
}: {
  active: QuestSubTab;
  onSelect(id: QuestSubTab): void;
}) {
  return (
    <div className="sub-tabs" role="tablist" aria-label="Quests sections">
      {SUB_TABS.map((t) => (
        <button
          key={t.id}
          type="button"
          role="tab"
          className="sub-tab"
          aria-selected={active === t.id}
          onClick={() => onSelect(t.id)}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}

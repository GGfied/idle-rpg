import { achievementRewardLines, type AchievementNotice } from '@app/ui/achievementView';

export interface AchievementToastViewProps {
  notice: AchievementNotice;
  /** Further toasts waiting behind this one. */
  waiting: number;
  itemName(id: string): string;
  onDismiss(): void;
}

/** Small "Achievement unlocked: X" card with reward lines (solid background, no blur). */
export function AchievementToastView({
  notice,
  waiting,
  itemName,
  onDismiss,
}: AchievementToastViewProps) {
  const lines = achievementRewardLines(notice.reward, itemName);
  return (
    <div className="ach-toast" role="status" aria-label="Achievement unlocked">
      <strong>Achievement unlocked: {notice.name}</strong>
      {lines.map((l) => (
        <span key={l} className="ach-toast-line">
          {l}
        </span>
      ))}
      <button type="button" className="ach-toast-ok" onClick={onDismiss}>
        {waiting > 0 ? `OK (${waiting} more)` : 'OK'}
      </button>
    </div>
  );
}

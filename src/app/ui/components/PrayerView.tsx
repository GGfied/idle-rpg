import { prayerIconSource } from '@render/index';
import type { PrayerRow } from '@app/ui/prayerView';

export interface PrayerViewProps {
  rows: PrayerRow[];
  points: number;
  max: number;
  /** Prayer shown in the detail line (tap or long-press); null = hint. */
  focusId: string | null;
  /** Inline failure text from the last toggle, if any. */
  flash: string;
  onTap: (id: string) => void;
  onFocus: (id: string) => void;
}

/** Shared icon: ONE source per prayer id from @render (also used by the 3D world). */
export function PrayerIcon({
  id,
  locked,
  size = 32,
}: {
  id: string;
  locked?: boolean;
  size?: number;
}) {
  const src = prayerIconSource(id);
  if (!src) return null;
  return (
    <img
      className="prayer-icon"
      src={locked ? src.lockedUrl : src.url}
      width={size}
      height={size}
      alt=""
      draggable={false}
    />
  );
}

export function PrayerView({ rows, points, max, focusId, flash, onTap, onFocus }: PrayerViewProps) {
  const focus = rows.find((r) => r.id === focusId);
  return (
    <div className="prayer-panel">
      <div className="prayer-points" aria-label={`Prayer points ${Math.floor(points)} of ${max}`}>
        Prayer points: {Math.floor(points)}/{max}
      </div>
      <div className="prayer-grid">
        {rows.map((r) => (
          <button
            key={r.id}
            type="button"
            className="prayer-btn"
            data-active={r.active}
            data-locked={r.locked}
            aria-pressed={r.active}
            aria-label={r.locked ? `${r.name}, locked. ${r.requirement}` : r.name}
            title={r.description}
            onClick={() => onTap(r.id)}
            onContextMenu={(e) => {
              e.preventDefault();
              onFocus(r.id);
            }}
          >
            <PrayerIcon id={r.id} locked={r.locked} />
            <span className="prayer-name">{r.name}</span>
            {r.locked ? <span className="prayer-lock">Locked</span> : null}
          </button>
        ))}
      </div>
      <div className="prayer-detail" role="status">
        {flash ? (
          <span className="prayer-flash">{flash}</span>
        ) : focus ? (
          <>
            <strong>{focus.name}</strong>: {focus.description}
            {focus.locked ? <span className="prayer-req"> {focus.requirement}</span> : null}
          </>
        ) : (
          'Tap a prayer to turn it on or off. Long-press for details.'
        )}
      </div>
    </div>
  );
}

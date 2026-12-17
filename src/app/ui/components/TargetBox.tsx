import { useEffect, useState } from 'react';
import { MONSTER_BY_ID } from '@features/monsters';
import { useApp } from '@app/ui/context';
import { ProgressBar } from '@app/ui/components/ProgressBar';
import { TARGET_LINGER_MS, targetView, type TargetView } from '@app/ui/combatHud';

/** Presentational opponent box: name, level, HP bar and "hp / max". Display only. */
export function TargetBoxView({ view }: { view: TargetView }) {
  return (
    <div className="target-box" role="status" aria-live="off">
      <div className="target-box-name">
        {view.name} <span className="target-box-level">(level {view.level})</span>
      </div>
      <ProgressBar value={view.hp} max={view.maxHp} label="Opponent hitpoints" color="#c0392b" />
      <div className="target-box-hp">
        {view.hp} / {view.maxHp}
      </div>
    </div>
  );
}

/** Shows the current opponent; lingers a few seconds after it dies or the target clears. */
export function TargetBox() {
  const live = useApp((s) => {
    const t = s.game.combat.target;
    const v = targetView(t, s.game.monsters.instances, MONSTER_BY_ID);
    return v ? `${v.id}|${v.name}|${v.level}|${v.hp}|${v.maxHp}` : null;
  });
  const [shown, setShown] = useState<TargetView | null>(null);
  useEffect(() => {
    if (live) {
      const [id, name, level, hp, maxHp] = live.split('|');
      setShown({
        id: id!,
        name: name!,
        level: Number(level),
        hp: Number(hp),
        maxHp: Number(maxHp),
      });
      return;
    }
    const t = setTimeout(() => setShown(null), TARGET_LINGER_MS);
    return () => clearTimeout(t);
  }, [live]);
  return shown ? <TargetBoxView view={shown} /> : null;
}

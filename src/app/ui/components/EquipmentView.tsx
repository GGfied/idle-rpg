import type { MouseEvent } from 'react';
import type { CombatBonuses } from '@core/contracts';
import type { EquipmentSlot } from '@core/equipment';
import { ItemSlot } from '@app/ui/components/ItemSlot';
import { Panel } from '@app/ui/components/Panel';
import { SLOT_LABELS, SLOT_LAYOUT, bonusRows, speedText } from '@app/ui/gearView';

export interface EquipmentViewProps {
  slots: Record<EquipmentSlot, string | null>;
  /** Stack size of the ammo slot (0 when empty). */
  ammoCount?: number;
  bonuses: CombatBonuses;
  attackSpeedTicks: number;
  nameOf: (id: string) => string;
  /** Tap on a worn item. */
  onRemove: (slot: EquipmentSlot, e: MouseEvent) => void;
}

/** Presentational equipment panel: body-shaped slot grid plus a bonuses block. */
export function EquipmentView(p: EquipmentViewProps) {
  const weaponId = p.slots.weapon;
  return (
    <Panel title="Equipment">
      <div className="eq-body">
        {SLOT_LAYOUT.flat().map((slot, i) => {
          if (!slot) return <span key={i} className="eq-gap" aria-hidden="true" />;
          const id = p.slots[slot];
          return (
            <div key={slot} className="eq-cell" data-slot={slot}>
              <ItemSlot
                itemId={id ?? undefined}
                name={id ? p.nameOf(id) : undefined}
                quantity={slot === 'ammo' ? p.ammoCount : undefined}
                onActivate={(e) => p.onRemove(slot, e)}
              />
              <span className="eq-label">{id ? 'Remove' : SLOT_LABELS[slot]}</span>
            </div>
          );
        })}
      </div>
      <dl className="eq-stats" aria-label="Bonuses">
        {bonusRows(p.bonuses).map((r) => (
          <div key={r.label} className="eq-stat">
            <dt>{r.label}</dt>
            <dd>{r.value}</dd>
          </div>
        ))}
      </dl>
      <p className="eq-speed">
        {speedText(p.attackSpeedTicks, weaponId ? p.nameOf(weaponId) : null)}
      </p>
    </Panel>
  );
}

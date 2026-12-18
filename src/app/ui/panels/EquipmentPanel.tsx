import { CONTENT } from '@app/registry';
import { equipmentView } from '@app/game/equipment';
import { useApp } from '@app/ui/context';
import { EquipmentView } from '@app/ui/components/EquipmentView';

const nameOf = (id: string): string => CONTENT.items.get(id)?.name ?? id;

export function EquipmentPanel() {
  const equipment = useApp((s) => s.game.equipment);
  const unequip = useApp((s) => s.unequipSlot);
  const view = equipmentView({ equipment });
  return (
    <EquipmentView
      slots={view.slots}
      ammoCount={view.slots.ammoCount}
      bonuses={view.bonuses}
      attackSpeedTicks={view.attackSpeedTicks}
      nameOf={nameOf}
      onRemove={(slot) => unequip(slot)}
    />
  );
}

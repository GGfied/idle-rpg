import { useMemo } from 'react';
import { CONTENT } from '@app/registry';
import { smithingPickerView } from '@app/game/smithing';
import { useApp, useRuntime } from '@app/ui/context';
import { SmithingView } from '@app/ui/components/SmithingView';

const nameOf = (id: string): string => CONTENT.items.get(id)?.name ?? id;

/** Mounted only while `game.smithingPicker` is set. */
export function SmithingPanel() {
  const group = useApp((s) => s.game.smithingPicker?.group ?? null);
  return group ? <OpenPicker group={group} /> : null;
}

function OpenPicker({ group }: { group: 'furnace' | 'anvil' }) {
  const { audio, store } = useRuntime();
  const slots = useApp((s) => s.game.inventory.slots);
  const progression = useApp((s) => s.game.progression);
  const smith = useApp((s) => s.smith);
  const close = useApp((s) => s.closeSmithingPicker);
  const say = useApp((s) => s.say);
  const recipes = useMemo(
    () => smithingPickerView(store.getState().game, group, CONTENT),
    // inventory/levels change what can be made; the store read is the same snapshot.
    [store, group, slots, progression],
  );
  return (
    <SmithingView
      group={group}
      recipes={recipes}
      nameOf={nameOf}
      onSmith={smith}
      onBlocked={(t) => say(t)}
      onClose={() => {
        audio.play('uiClick');
        close();
      }}
    />
  );
}

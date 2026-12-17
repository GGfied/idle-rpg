/** Menus for facilities, fires and ground piles: shared by the 2D and 3D scenes. */
import { facilityMenu } from '@app/game/menus';
import type { AppState, MenuOption } from '@app/store';

const CANCEL: MenuOption = { label: 'Cancel', onSelect: () => undefined };

type Store = Pick<
  AppState,
  | 'interactFacility'
  | 'examineFacility'
  | 'cookOnFire'
  | 'examineFire'
  | 'takeGroundItem'
  | 'walkTo'
>;

/** Long-press menu of a facility (its options, Examine, Cancel). */
export function facilityOptions(
  store: Store,
  obj: { objectId: string; kind: string },
): { title: string; options: MenuOption[] } {
  const m = facilityMenu(obj.kind);
  return {
    title: m.title,
    options: [
      ...m.entries.map((e) => ({
        label: e.label,
        onSelect: () =>
          e.optionId
            ? store.interactFacility(obj.objectId, e.optionId)
            : store.examineFacility(obj.objectId),
      })),
      CANCEL,
    ],
  };
}

/** Long-press menu of a fire (cook on it, Examine, Cancel). */
export function fireOptions(
  store: Store,
  fireId: string,
): { title: string; options: MenuOption[] } {
  const m = facilityMenu('fire');
  return {
    title: m.title,
    options: [
      ...m.entries.map((e) => ({
        label: e.label,
        onSelect: () => (e.optionId ? store.cookOnFire(fireId) : store.examineFire()),
      })),
      CANCEL,
    ],
  };
}

/** Long-press menu of a ground pile: Take, Walk here, Cancel. */
export function groundOptions(
  store: Store,
  item: { id: string; x: number; y: number },
  name: string,
): { title: string; options: MenuOption[] } {
  return {
    title: name,
    options: [
      { label: `Take ${name}`, onSelect: () => store.takeGroundItem(item.id) },
      { label: 'Walk here', onSelect: () => store.walkTo({ x: item.x, y: item.y }) },
      CANCEL,
    ],
  };
}

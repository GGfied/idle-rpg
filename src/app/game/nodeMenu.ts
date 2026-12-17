/** Tap and long-press menu for the skilling nodes (tree, rock, fishing spot): shared by the 2D and 3D scenes. */
import type { FishingSpotSpawn, RockSpawn, TreeSpawn } from '@features/world';
import type { Content } from '@app/registry';
import { lockableOption, lockedReason } from '@app/game/menuLock';
import type { AppState, MenuOption } from '@app/store';

export type NodeRef = { tree: TreeSpawn } | { rock: RockSpawn } | { spot: FishingSpotSpawn };

const treeTitle = (t: TreeSpawn): string => (t.defId === 'oak_tree' ? 'Oak tree' : 'Tree');
const rockTitle = (r: RockSpawn): string =>
  r.defId.replace('_rock', '').replace(/^./, (c) => c.toUpperCase()) + ' rock';
const spotVerb = (s: FishingSpotSpawn): string =>
  s.defId === 'bait_spot' ? 'Bait Fishing spot' : 'Net Fishing spot';

/** The id the store's intents take for this node. */
export function nodeId(ref: NodeRef): string {
  return 'tree' in ref ? ref.tree.nodeId : 'rock' in ref ? ref.rock.nodeId : ref.spot.spotId;
}

/** A left tap on a node: use the selected item on it, else gather / fish. */
export function tapNode(store: AppState, ref: NodeRef): void {
  const id = nodeId(ref);
  if (store.useSelection !== null) store.useItemOn({ kind: 'object', id });
  else if ('spot' in ref) store.interactSpot(id);
  else store.interactTree(id);
}

/** The context menu for a node (locked options show their reason; Cancel is last). */
export function nodeMenu(
  store: AppState,
  content: Content,
  ref: NodeRef,
): { title: string; options: MenuOption[] } {
  const id = nodeId(ref);
  let title: string;
  let options: MenuOption[];
  if ('spot' in ref) {
    title = 'Fishing spot';
    options = [
      lockableOption(
        { label: spotVerb(ref.spot), onSelect: () => store.interactSpot(id) },
        lockedReason(store.game, content, { kind: 'spot', defId: ref.spot.defId }),
        store.say,
      ),
      { label: 'Examine Fishing spot', onSelect: () => store.examineSpot(id) },
    ];
  } else {
    const rock = 'rock' in ref;
    const defId = rock ? ref.rock.defId : ref.tree.defId;
    title = rock ? rockTitle(ref.rock) : treeTitle(ref.tree);
    options = [
      lockableOption(
        {
          label: rock ? 'Mine Rock' : 'Chop down Tree',
          onSelect: () => store.interactTree(id),
        },
        lockedReason(store.game, content, { kind: 'node', defId }),
        store.say,
      ),
      { label: rock ? 'Examine Rock' : 'Examine Tree', onSelect: () => store.examineTree(id) },
    ];
  }
  options.push({ label: 'Cancel', onSelect: () => undefined });
  return { title, options };
}

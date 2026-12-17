/** Skilling nodes in the 3D world: add them from the same spawn data as 2D, keep state in sync, route taps. */
import { isDepleted } from '@core/skills';
import type { World3d } from '@render/three';
import { CONTENT } from '@app/registry';
import { spotTile } from '@app/game/fishingSpots';
import { startedLine } from '@app/game/gatherMessages';
import { nodeMenu, tapNode } from '@app/game/nodeMenu';
import type { NodeRef } from '@app/game/nodeMenu';
import { attemptLanded, swingImpactEvent } from '@app/scenes/swingClock';
import type { SessionSnap } from '@app/scenes/swingClock';
import type { SceneDeps } from '@app/scenes/WorldScene';
import type { AppEvent } from '@app/registry';

type Nodes3dWorld = Pick<World3d, 'addNode' | 'setNodeState' | 'removeNode'>;

export interface Nodes3d {
  /** Tap on a picked id: true when it was a node (the action ran). */
  tap(id: string): boolean;
  /** Long-press on a picked id: true when it was a node (its menu opened at x,y). */
  menu(id: string, x: number, y: number): boolean;
  destroy(): void;
}

export function createNodes3d(world: Nodes3dWorld, deps: SceneDeps): Nodes3d {
  const refs = new Map<string, NodeRef>();
  const spotAt = new Map<string, number>();
  const initial = deps.store.getState().game;
  for (const t of CONTENT.trees.values()) {
    refs.set(t.nodeId, { tree: t });
    world.addNode(t.nodeId, 'tree', t.x, t.y, t.defId);
  }
  for (const r of CONTENT.rocks.values()) {
    refs.set(r.nodeId, { rock: r });
    world.addNode(r.nodeId, 'rock', r.x, r.y, r.defId);
  }
  for (const f of CONTENT.fishingSpots.values()) {
    refs.set(f.spotId, { spot: f });
    const t = spotTile(f, initial.fishing);
    spotAt.set(f.spotId, initial.fishing.spots[f.spotId]?.tile ?? 0);
    world.addNode(f.spotId, 'fishingSpot', t.x, t.y, f.defId);
  }

  const shown = new Map<string, boolean>();
  const sync = (): void => {
    const game = deps.store.getState().game;
    for (const [id, ref] of refs) {
      if ('spot' in ref) {
        const idx = game.fishing.spots[id]?.tile ?? 0;
        if (idx !== spotAt.get(id)) {
          spotAt.set(id, idx);
          const t = spotTile(ref.spot, game.fishing);
          world.removeNode(id);
          world.addNode(id, 'fishingSpot', t.x, t.y, ref.spot.defId);
        }
        continue;
      }
      const node = game.gathering.nodes[id];
      const depleted = node !== undefined && isDepleted(node);
      if (shown.get(id) !== depleted) {
        // The first pass only needs to touch nodes that start depleted.
        if (shown.has(id) || depleted) world.setNodeState(id, depleted ? 'depleted' : 'idle');
        shown.set(id, depleted);
      }
    }
  };
  sync();
  const unsub = deps.store.subscribe(sync);

  // One swing line + sound per gather attempt, read off the tick (no animator in 3D).
  let prev: SessionSnap | null = null;
  const offEvents = deps.onEvents((events: AppEvent[]) => {
    const g = deps.store.getState();
    const post = g.game.gathering.session;
    const before = prev;
    prev = post;
    const snap = post ?? before;
    if (!snap || !attemptLanded(before, post, events)) return;
    deps.audio.handleEvent(swingImpactEvent(CONTENT.gatherDefs.get(snap.defId)?.skill));
    const line = startedLine(snap.defId);
    if (line) g.say(line);
  });

  return {
    tap(id) {
      const ref = refs.get(id);
      if (!ref) return false;
      const store = deps.store.getState();
      store.closeMenu();
      tapNode(store, ref);
      return true;
    },
    menu(id, x, y) {
      const ref = refs.get(id);
      if (!ref) return false;
      const store = deps.store.getState();
      store.openMenu({ x, y, ...nodeMenu(store, CONTENT, ref) });
      return true;
    },
    destroy() {
      unsub();
      offEvents();
      for (const id of refs.keys()) world.removeNode(id);
      refs.clear();
    },
  };
}

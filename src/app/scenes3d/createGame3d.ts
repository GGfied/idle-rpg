import * as THREE from 'three';
import { CHUNK_SIZE } from '@features/world';
import { createWorld3d } from '@render/three';
import type { World3d } from '@render/three';
import { createGestureInput } from '@platform/input';
import type { GestureInput } from '@platform/input';
import type { Tile } from '@core/contracts';
import type { GameHandle } from '@app/scenes/createGame';
import type { SceneDeps } from '@app/scenes/WorldScene';
import { createMover, frameClock, isMoving, yawToward } from './motion3d';
import { advanceTrail, renderPosition, startTrail } from '@app/scenes/renderTrail';
import { WORLD_TILE_SOURCE } from '@app/scenes/worldTileSource';
import { createMinimap3d } from '@app/minimap3d';
import { CONTENT } from '@app/registry';
import { skillTarget } from '@app/game/skillFacing';
import { createNodes3d } from './nodes3d';
import { createProps3d } from './props3d';
import { createNpcs3d } from './npcs3d';
import { createMonsters3d } from './monsters3d';
import { createMonsterHooks } from './monsterHooks3d';
import type { MonsterHooks } from './monsters3d';
import { PLAYER_FIGURE, createPlayer3d } from './player3d';
import { createFeedbackWiring } from './feedback3d';

export { PLAYER_FIGURE };

const DRAG_YAW = 0.008;
const DRAG_PITCH = 0.005;
const KEY_YAW = 0.12;

/** Overridable pieces, for tests. */
export interface Game3dOptions {
  createWorld?: (parent: HTMLElement) => World3d;
  createNodes?: typeof createNodes3d;
  createProps?: typeof createProps3d;
  createNpcs?: typeof createNpcs3d;
  createMonsters?: typeof createMonsters3d;
  createPlayer?: typeof createPlayer3d;
  createFeedback?: typeof createFeedbackWiring;
  monsterHooks?: MonsterHooks;
  createInput?: (target: HTMLElement) => GestureInput;
}

/** DEV/QA handles for the 3D view. */
export interface Debug3d {
  playerTile(): Tile;
  /** Client point of a tile centre, or null when it is off screen. */
  tileToClient(tile: Tile, height?: number): { x: number; y: number } | null;
  /** What a tap at a client point would pick (node id, figure id, ...), or null. */
  pick(x: number, y: number): string | null;
  /** Tree nodes (id + tile), for QA scripts. */
  trees(): { id: string; x: number; y: number }[];
  /** Sum of all descendant rotations and body offsets of a figure (id as given to addFigure/addMonster), or null. */
  pose(id: string): number | null;
  /** Records every world.floatText call (target id, text, colour); returns the live log. */
  spyFloats(): { id: string; text: string; color?: string }[];
  /** Feedback sprites now: float stats plus each visible sprite's client position and CSS px height. */
  sprites(): { stats: unknown; list: { x: number; y: number; hPx: number; visible: boolean }[] };
}

/** Same contract as createGame: mounts the 3D world in `parent`. */
export function createGame3d(
  parent: HTMLElement,
  deps: SceneDeps,
  opts: Game3dOptions = {},
): GameHandle {
  const world = (
    opts.createWorld ??
    ((p) => createWorld3d(p, { chunkSize: CHUNK_SIZE, figureStyle: 'realistic' }))
  )(parent);
  world.setGround(WORLD_TILE_SOURCE);
  const player = (opts.createPlayer ?? createPlayer3d)(world, deps);
  parent.style.touchAction = 'none';
  const nodes = (opts.createNodes ?? createNodes3d)(world, deps);

  const props = (opts.createProps ?? createProps3d)(world, deps);
  const npcs = (opts.createNpcs ?? createNpcs3d)(world, deps);
  const monsters = (opts.createMonsters ?? createMonsters3d)(
    world,
    deps,
    opts.monsterHooks ?? createMonsterHooks(deps.store),
  );

  const feedback = (opts.createFeedback ?? createFeedbackWiring)(world, deps);
  const start = deps.store.getState().game.movement.position;
  let trail = startTrail(start, deps.tick());
  let facing = 0;
  const mover = createMover(start);
  const dtSeconds = frameClock(() => performance.now());

  const input = (opts.createInput ?? ((t) => createGestureInput(t)))(parent);
  input.on('tap', ({ x, y }) => {
    // The player figure stands in front of what is behind it: pick past it, then fall through to
    // tapNear / walk like any other tap (a tap on your own tile just walks to it).
    const picked = world.pickObject(x, y, { skip: [PLAYER_FIGURE] });
    if (
      picked &&
      (monsters.tap(picked) || npcs.tap(picked) || nodes.tap(picked) || props.tap(picked))
    ) {
      const at = world.pickTile(x, y);
      if (at) feedback.marker(at.x, at.y, 'action');
      return;
    }
    const tile = world.pickTile(x, y);
    if (!tile) return;
    // Monsters are small and move: a mesh miss on or beside one still attacks it.
    if (monsters.tapNear(tile)) {
      feedback.marker(tile.x, tile.y, 'action');
      return;
    }
    const store = deps.store.getState();
    store.closeMenu();
    store.cancelUse();
    feedback.marker(tile.x, tile.y, 'walk');
    store.walkTo(tile);
    deps.audio.play('walkClick');
  });
  input.on('longPress', ({ x, y }) => {
    const picked = world.pickObject(x, y, { skip: [PLAYER_FIGURE] });
    if (!picked) return;
    if (monsters.menu(picked, x, y) || npcs.menu(picked, x, y)) return;
    if (!nodes.menu(picked, x, y)) props.menu(picked, x, y);
  });
  input.on('drag', ({ dx, dy }) => {
    world.rotate(dx * DRAG_YAW);
    world.rig.tilt(dy * DRAG_PITCH);
  });
  input.on('pinch', ({ scale }) => world.zoomBy(scale));

  const onKey = (e: KeyboardEvent): void => {
    const t = e.target as HTMLElement | null;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
    if (e.key === 'ArrowLeft') world.rotate(-KEY_YAW);
    else if (e.key === 'ArrowRight') world.rotate(KEY_YAW);
  };
  window.addEventListener('keydown', onKey);

  const frame = (): void => {
    const pos = deps.store.getState().game.movement.position;
    const before = trail;
    trail = advanceTrail(trail, pos, deps.tick());
    const sx = trail.to.x - trail.from.x;
    const sy = trail.to.y - trail.from.y;
    if (trail !== before && (sx !== 0 || sy !== 0)) facing = Math.atan2(sx, sy);
    const g = deps.store.getState().game;
    const foe = g.combat.target ? g.monsters.instances[g.combat.target] : undefined;
    const prev = mover.state();
    // In combat the player faces the target (also standing still, or when it is 2 tiles away).
    const toFoe = foe && foe.mode !== 'dead' && !isMoving(prev) ? yawToward(prev, foe.pos) : null;
    // Skilling: face the tree, rock, spot, fire or furnace until the action ends or the player walks off.
    const node = skillTarget(g, CONTENT);
    const toNode = node && !isMoving(prev) ? yawToward(prev, node) : null;
    const at = mover.update(
      renderPosition(trail, deps.alpha()),
      toFoe ?? toNode ?? facing,
      dtSeconds(),
    );
    world.moveFigure(PLAYER_FIGURE, at.x, at.y, at.yaw);
    world.setFollow(at.x, at.y);
    player.frame(isMoving(at), at.speed * 0.6);
    monsters.frame();
    world.render();
  };
  frame();
  let raf = requestAnimationFrame(function loop() {
    frame();
    raf = requestAnimationFrame(loop);
  });

  const resize = (): void => world.resize();
  const observer = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(resize);
  observer?.observe(parent);
  window.addEventListener('resize', resize);

  const debug3d: Debug3d = {
    playerTile: () => ({ ...deps.store.getState().game.movement.position }),
    pick: (x, y) => world.pickObject(x, y),
    pose(id) {
      const o = world.scene.getObjectByName(id);
      if (!o) return null;
      let sum = 0;
      o.traverse((c) => {
        if (c !== o)
          sum += c.rotation.x + c.rotation.y + c.rotation.z + c.position.y + c.position.z;
      });
      return sum;
    },
    spyFloats() {
      const log: { id: string; text: string; color?: string }[] = [];
      const orig = world.floatText.bind(world);
      world.floatText = (at, text, color, opts) => {
        log.push({ id: typeof at === 'string' ? at : JSON.stringify(at), text, color });
        orig(at, text, color, opts);
      };
      return log;
    },
    sprites() {
      const list: { x: number; y: number; hPx: number; visible: boolean }[] = [];
      const r = parent.querySelector('canvas')?.getBoundingClientRect();
      world.scene.traverse((o) => {
        const sp = o as THREE.Sprite;
        if (!sp.isSprite || !r) return;
        const v = sp.position.clone().project(world.rig.camera);
        const p11 = world.rig.camera.projectionMatrix.elements[5] || 1;
        list.push({
          x: r.left + ((v.x + 1) / 2) * r.width,
          y: r.top + ((1 - v.y) / 2) * r.height,
          hPx: (sp.scale.y * p11 * r.height) / 2,
          visible: sp.visible,
        });
      });
      return { stats: world.feedback.stats(), list };
    },
    trees: () => [...CONTENT.trees.values()].map((t) => ({ id: t.nodeId, x: t.x, y: t.y })),
    tileToClient(tile, height = 0) {
      const canvas = parent.querySelector('canvas');
      if (!canvas) return null;
      const r = canvas.getBoundingClientRect();
      const v = new THREE.Vector3(tile.x + 0.5, height, tile.y + 0.5).project(world.rig.camera);
      if (v.z > 1 || Math.abs(v.x) > 1 || Math.abs(v.y) > 1) return null;
      return { x: r.left + ((v.x + 1) / 2) * r.width, y: r.top + ((1 - v.y) / 2) * r.height };
    },
  };

  return {
    destroy: () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', resize);
      observer?.disconnect();
      // Dispose first: figures must still be in the scene so its traverse frees them. The part
      // destroys below then only hit empty maps (removals are no-ops after dispose).
      world.dispose();
      input.destroy();
      nodes.destroy();
      props.destroy();
      npcs.destroy();
      monsters.destroy();
      player.destroy();
      feedback.destroy();
    },
    debug3d,
    minimap3d: createMinimap3d(world),
  };
}

import * as THREE from 'three';
import { disposeSharedResources } from './sharedResources3d';
import type { Tile } from '@core/contracts';
import type { TileSource } from '@render/tilemap';
import type { TilePalette } from '@render/palette';
import { CameraRig, type Bounds } from './cameraRig';
import { buildGround, type Ground3d } from './ground3d';
import { MAX_PILE } from '@render/groundItemModel';
import { applyEquipment, type GearSet } from './gear3d';
import { buildFigureRig, type FigureLookLike } from './figure3d';
import { buildRealisticRig, type FigureStyle } from './humanRig3d';
import { buildMonsterRig } from './monsters3d';
import {
  createActor,
  setActorAnim,
  setActorHealth,
  updateActor,
  type Actor,
  type AnimState3d,
  type MotionLevel3d,
} from './anim3d';
import {
  animateSpot,
  applyNodeState,
  buildNode,
  disposeNode,
  vertexMat,
  type NodeHandle3d,
  type NodeKind3d,
  type NodeState3d,
} from './nodes3d';
import {
  buildBuilding,
  disposeBuilding,
  fadeRoof,
  type BuildingHandle3d,
  type BuildingLike,
} from './buildings3d';
import { animateFire, buildFire, createFireLights, type FireHandle3d } from './fire3d';
import { prayerIconSource } from '@render/prayerIcons';
import { createPrayerFx3d, type IconTexture } from './prayerFx3d';
import { createNpcMarkerFx3d, type MarkerTexture } from './npcMarkerFx3d';
import type { NpcMarkerKind } from '@render/npcMarkerIcons';
import { createFeedback3d, type Feedback3d, type SplatKind, type TextTexture } from './feedback3d';
import {
  createMinimapPass,
  type MinimapCanvas,
  type MinimapOptions,
  type MinimapRenderer,
} from './minimap3d';
import { InstancePool, freezeStatic } from './instancing3d';
import { createTufts } from './tufts3d';
import { AMBIENT_MAX_DT, tickAmbient } from './ambient3d';
import { setTextureQuality } from './texture3d';
import { ShadowGovernor } from './shadowGovernor3d';
import {
  configureRenderer,
  createLighting,
  isLowEnd,
  markShadows,
  MONSTER_SHADOW_PARTS,
  planShadows,
  type LightingRenderer,
  type ShadowMode,
} from './lighting3d';
import { SKY_HORIZON } from './palette3d';
import {
  buildBridges,
  buildWallBlocks,
  buildFacility,
  buildPile,
  type GroundItem3d,
} from './props3d';

/** The slice of WebGLRenderer the world uses; tests inject a fake. */
export interface RendererLike extends LightingRenderer {
  domElement: HTMLElement;
  setSize(w: number, h: number, updateStyle?: boolean): void;
  setPixelRatio?(r: number): void;
  render(scene: THREE.Scene, camera: THREE.Camera): void;
  dispose(): void;
  forceContextLoss?(): void;
  /** Present on a real WebGLRenderer; needed by renderMinimap. */
  setRenderTarget?(t: THREE.WebGLRenderTarget | null): void;
  readRenderTargetPixels?: MinimapRenderer['readRenderTargetPixels'];
  /** Real WebGLRenderer stats (absent on fakes). */
  info?: { render: { calls: number; triangles: number }; autoReset?: boolean; reset?(): void };
}

/** Pixel ratio cap: 1.5 on touch devices (fill-rate bound phones), 2 on desktop. */
export function pickPixelRatio(devicePixelRatio: number, touch: boolean): number {
  return Math.max(1, Math.min(touch ? 1.5 : 2, devicePixelRatio || 1));
}

export function isTouchDevice(): boolean {
  const g = globalThis as {
    matchMedia?: (q: string) => { matches: boolean };
    navigator?: Navigator;
  };
  return !!g.matchMedia?.('(pointer: coarse)').matches || (g.navigator?.maxTouchPoints ?? 0) > 0;
}

export interface World3dStats {
  /** Renderer-reported calls when available, else counted from visible meshes. */
  drawCalls: number;
  triangles: number;
  /** Visible mesh objects (an InstancedMesh counts once). */
  meshes: number;
  /** Instances drawn through InstancedMesh. */
  instanced: number;
  /** Draw calls the sun shadow pass added to the last main frame (already excluded from drawCalls). */
  shadowDrawCalls: number;
  /** Sun shadows currently on, and why ('auto' on touch measures then may switch off for the session). */
  shadows: 'on' | 'off';
  shadowGovernor: 'measuring' | 'kept' | 'off' | 'fixed';
}

export interface World3dOptions {
  /** Tiles per chunk side (pass features/world CHUNK_SIZE = 32). */
  chunkSize?: number;
  palette?: TilePalette;
  /** Inject a renderer (tests/headless). Default creates a WebGLRenderer. */
  renderer?: (parent: HTMLElement) => RendererLike;
  sky?: number;
  /** Inject text textures (tests/headless; default draws on a canvas). */
  textTexture?: TextTexture;
  /** Test hook: builds the texture of a prayer icon id (default paints the shared icon source). */
  prayerTexture?: IconTexture;
  /** Test hook: texture factory for overhead NPC markers (default paints the shared icon source). */
  markerTexture?: MarkerTexture;
  /** Override detection (tests): touch/coarse-pointer device, and window.devicePixelRatio. */
  touch?: boolean;
  devicePixelRatio?: number;
  /** Figure rig: 'classic' boxy figures (default until R2 animates the skinned rig) or 'realistic' skinned bodies. */
  figureStyle?: FigureStyle;
  /** Sun shadows: 'auto' (desktop 1024, touch 512, off on low-end touch), 'on', 'off'. */
  shadows?: ShadowMode;
  /** Override low-end detection (tests). */
  lowEnd?: boolean;
}

export interface World3d {
  readonly scene: THREE.Scene;
  readonly rig: CameraRig;
  readonly ground: Ground3d | null;
  setGround(source: TileSource, bounds?: Bounds): void;
  setFollow(x: number, y: number): void;
  rotate(dYawRad: number): void;
  zoomBy(factor: number): void;
  pickTile(clientX: number, clientY: number): Tile | null;
  resize(): void;
  /** Advance the follow lerp by dtSec (default one 60 fps frame) and draw. */
  render(dtSec?: number): void;
  /** look: 2D FigureLook, or a look id ('player', 'player_f', NPC spriteKey 'banker'...). Unknown = default. */
  addFigure(id: string, look?: FigureLookLike): void;
  moveFigure(id: string, x: number, y: number, facingRad: number): void;
  /**
   * Show worn gear on a figure. Item ids `{bronze|iron|steel}_{dagger|sword|mace|battleaxe|helm|platebody|platelegs|kiteshield}`
   * and `leather_{hood|body|chaps|gloves|boots}`; null clears a slot, unknown ids are ignored. Only slots given change.
   */
  setEquipment(id: string, gear: GearSet): void;
  removeFigure(id: string): void;
  /** kind keyword picks the body plan: rat/wolf/dog/boar quadruped, goblin/guard/bandit humanoid, slime blob, bird/bat winged. */
  addMonster(id: string, kind: string, x: number, y: number, size?: number): void;
  moveMonster(id: string, x: number, y: number, facingRad: number): void;
  removeMonster(id: string): void;
  /** Procedural pose for a figure or monster; one-shots (attack, hit) return to idle, death holds. */
  setAnim(id: string, state: AnimState3d, speed?: number): void;
  /** Global motion pref: 'reduced' = half amplitude, 'off' = static poses. */
  setMotionLevel(level: MotionLevel3d): void;
  /** Overhead HP bar for a figure or monster: fraction 0..1, or null to hide. */
  setHealth(id: string, frac: number | null): void;
  /** Add a skilling node at tile (x, y). look = the 2D kind id (tree, oak_tree, copper_rock, net_spot...). */
  addNode(id: string, kind: NodeKind3d, x: number, y: number, look?: string): void;
  setNodeState(id: string, state: NodeState3d): void;
  removeNode(id: string): void;
  /** Nearest node or figure id under the pointer, else null. */
  /** Nearest pickable id; ids in `opts.skip` are ignored and the ray continues past them. */
  pickObject(clientX: number, clientY: number, opts?: { skip?: readonly string[] }): string | null;
  /** Replace all buildings (walls with door gaps, floor, pitched roof that fades while the follow target is inside). */
  setBuildings(buildings: readonly BuildingLike[]): void;
  /** kind: bank_chest, bank_booth, deposit_chest, furnace, range, anvil, altar; anything else is a crate. */
  addFacility(id: string, kind: string, x: number, y: number): void;
  removeFacility(id: string): void;
  addFire(id: string, x: number, y: number): void;
  removeFire(id: string): void;
  /** Replace all ground items (up to 3 piles drawn per tile). Picking a pile returns the item's `id`. */
  setGroundItems(items: readonly GroundItem3d[]): void;
  /** Nameplate above a figure/monster/node/facility/fire id; null removes it. Colour is a CSS string. */
  setLabel(id: string, text: string | null, opts?: { color?: string }): void;
  /** Ground ring at tile (x, y): yellow walk, red action; fades in ~0.6 s. */
  showClickMarker(x: number, y: number, kind: 'walk' | 'action'): void;
  /** XP drop / hit splat that rises and fades (~1.2 s) over an id or a tile; stacks without overlap. */
  floatText(
    at: string | { x: number; y: number },
    text: string,
    color?: string,
    opts?: { splat?: SplatKind },
  ): void;
  /** Level-up particle ring around an id (hex colour); skipped when motion is 'off'. */
  burst(id: string, color: number): void;
  /**
   * Active prayers on a figure: overhead icons (side by side above the nameplate), a soft additive aura on the
   * ground and a short flash when one switches on. Ids = prayer ids (`prayerIconSource` has art for them);
   * unknown ids are ignored, [] clears.
   */
  setPrayers(id: string, ids: readonly string[]): void;
  /**
   * Overhead quest marker on an NPC figure: bobbing icon above the nameplate (motion pref respected). Only
   * 'questAvailable' / 'questHandIn' float; 'shop' / 'bank' and null draw nothing overhead (null removes).
   */
  setNpcMarker(id: string, kind: NpcMarkerKind | null): void;
  readonly feedback: Feedback3d;
  /**
   * Live top-down snapshot of the 3D world (trees, roofs, water) into a 2D canvas: orthographic camera over the
   * follow target covering `radiusTiles`, rotated by the camera yaw when `rotateWithCamera`. Labels, HP bars,
   * float text, markers and figures are hidden for the pass; roofs stay solid. Callers throttle to ~250 ms.
   * Returns the yaw applied (also `minimapYaw()`).
   */
  renderMinimap(target: MinimapCanvas, opts: MinimapOptions): number;
  /** Yaw (rad) of the last snapshot: rotate the overlay dots/arrow by the same amount. 0 = north up. */
  minimapYaw(): number;
  /** Draw calls, triangles, meshes and instanced count of what the last frame would draw. */
  stats(): World3dStats;
  /** Releases GPU resources and the WebGL context; the world is unusable afterwards. */
  dispose(): void;
}

const SKY = SKY_HORIZON;

/** Hide nodes/props/figures farther than this from the follow target (fog far is 70). */
export const CULL_RADIUS = 72;
/** Re-run the distance cull once the follow target moved this many tiles. */
const CULL_RECHECK = 3;

function defaultRenderer(parent: HTMLElement, touch: boolean): RendererLike {
  const r = new THREE.WebGLRenderer({ antialias: !touch });
  parent.appendChild(r.domElement);
  return r;
}

export function createWorld3d(parent: HTMLElement, opts: World3dOptions = {}): World3d {
  const touch = opts.touch ?? isTouchDevice();
  setTextureQuality(touch);
  const renderer = opts.renderer ? opts.renderer(parent) : defaultRenderer(parent, touch);
  renderer.setPixelRatio?.(
    pickPixelRatio(opts.devicePixelRatio ?? globalThis.devicePixelRatio, touch),
  );
  const sky = opts.sky ?? SKY;
  const scene = new THREE.Scene();
  const plan = planShadows(opts.shadows ?? 'auto', touch, opts.lowEnd ?? isLowEnd());
  configureRenderer(renderer, plan);
  const lighting = createLighting(scene, plan);
  // 'auto' on a touch device that passed the core-count check starts with shadows and measures (once).
  const governor =
    (opts.shadows ?? 'auto') === 'auto' && touch && plan.enabled ? new ShadowGovernor() : null;
  const nowMs = () => globalThis.performance?.now() ?? Date.now();
  let lastFrameAt = 0;
  // Count main-pass vs shadow-pass work: reset once per main frame, wrap the shadow map render.
  const info = renderer.info;
  if (info) info.autoReset = false;
  const frame = { calls: 0, tris: 0, shadowCalls: 0, valid: false };
  let shadowCalls0 = 0;
  let shadowTris0 = 0;
  const sm = renderer.shadowMap as
    (LightingRenderer['shadowMap'] & { render?: (...a: unknown[]) => void }) | undefined;
  if (info && sm?.render) {
    const orig = sm.render.bind(sm);
    sm.render = (...a: unknown[]) => {
      const c0 = info.render.calls;
      const t0 = info.render.triangles;
      orig(...a);
      shadowCalls0 += info.render.calls - c0;
      shadowTris0 += info.render.triangles - t0;
    };
  }
  if (opts.sky !== undefined) {
    scene.background = new THREE.Color(sky);
    scene.fog = new THREE.Fog(sky, 30, 70);
  }

  const rig = new CameraRig();
  const minimap = createMinimapPass();
  let minimapYawValue = 0;
  const figures = new Map<string, Actor>();
  let motion: MotionLevel3d = 'on';
  const nodes = new Map<string, NodeHandle3d>();
  /** Trees and rocks: one InstancedMesh per look; fishing spots stay individual groups. */
  const tufts = createTufts(touch);
  scene.add(tufts.mesh);
  const pool = new InstancePool(vertexMat());
  scene.add(pool.group);
  const culled = new Set<string>();
  let cullDirty = true;
  let cullAt = { x: Infinity, y: Infinity };
  const far = (o: THREE.Object3D) => {
    const dx = o.position.x - follow.x - 0.5;
    const dz = o.position.z - follow.y - 0.5;
    return dx * dx + dz * dz > CULL_RADIUS * CULL_RADIUS;
  };
  const spotVisible = (n: NodeHandle3d, id: string) => {
    n.group.visible = n.state !== 'depleted' && !culled.has(id);
  };
  const cullIfNeeded = () => {
    const moved = Math.hypot(follow.x - cullAt.x, follow.y - cullAt.y) >= CULL_RECHECK;
    if (!cullDirty && !moved) return;
    cullDirty = false;
    cullAt = { ...follow };
    for (const [id, n] of nodes) {
      const f = far(n.group);
      if (f === culled.has(id)) continue;
      if (f) culled.add(id);
      else culled.delete(id);
      if (n.kind === 'fishingSpot') spotVisible(n, id);
      else pool.setVisible(id, !f);
    }
    for (const a of figures.values()) a.rig.group.visible = !far(a.rig.group);
    for (const g of facilities.values()) g.visible = !far(g);
    for (const g of piles.values()) g.visible = !far(g);
    for (const f of fires.values()) f.group.visible = !far(f.group);
    pool.flush();
  };
  const raycaster = new THREE.Raycaster();
  let clock = 0;
  let follow = { x: 0, y: 0 };
  const buildings = new Map<string, BuildingHandle3d>();
  const facilities = new Map<string, THREE.Group>();
  const fires = new Map<string, FireHandle3d>();
  const piles = new Map<string, THREE.Group>();
  const fireLights = createFireLights(scene);
  let bridges: THREE.Mesh | null = null;
  let wallBlocks: THREE.Mesh | null = null;
  const dropBridges = () => {
    if (!bridges) return;
    scene.remove(bridges);
    bridges.geometry.dispose();
    bridges = null;
    if (wallBlocks) {
      scene.remove(wallBlocks);
      wallBlocks.geometry.dispose();
      wallBlocks = null;
    }
  };
  const anchorOf = (id: string, out: THREE.Vector3): boolean => {
    const a = figures.get(id);
    if (a) {
      out.copy(a.rig.group.position);
      out.y += a.rig.height * (a.rig.group.scale.y || 1);
      return true;
    }
    const o = nodes.get(id)?.group ?? facilities.get(id) ?? fires.get(id)?.group;
    if (!o) return false;
    out.copy(o.position);
    out.y += nodes.has(id) ? 1.8 : fires.has(id) ? 0.9 : 1.4;
    return true;
  };
  const feedback = createFeedback3d(scene, anchorOf, opts.textTexture, opts.textTexture);
  const prayerFx = createPrayerFx3d(scene, anchorOf, opts.prayerTexture);
  const markerFx = createNpcMarkerFx3d(scene, anchorOf, opts.markerTexture);
  let ground: Ground3d | null = null;
  let bounds: Bounds = { width: 0, height: 0 };

  const size = () => ({
    w: Math.max(1, parent.clientWidth || 1),
    h: Math.max(1, parent.clientHeight || 1),
  });
  const resize = () => {
    const { w, h } = size();
    renderer.setSize(w, h, true);
    rig.setAspect(w / h);
  };
  resize();

  const world: World3d = {
    scene,
    rig,
    get ground() {
      return ground;
    },
    setGround(source, b) {
      if (ground) {
        scene.remove(ground.group);
        ground.dispose();
      }
      bounds = b ?? { width: source.width, height: source.height };
      ground = buildGround(source, { chunkSize: opts.chunkSize ?? 32, palette: opts.palette });
      markShadows(ground.group, false, true);
      scene.add(ground.group);
      tufts.setSource(source);
      dropBridges();
      freezeStatic(ground.group);
      wallBlocks = buildWallBlocks(source);
      if (wallBlocks) {
        freezeStatic(wallBlocks);
        markShadows(wallBlocks, true, true);
        scene.add(wallBlocks);
      }
      bridges = buildBridges(source);
      if (bridges) {
        freezeStatic(bridges);
        markShadows(bridges, false, true);
        scene.add(bridges);
      }
    },
    setFollow: (x, y) => {
      follow = { x, y };
      rig.follow(x, y);
    },
    rotate: (d) => rig.rotate(d),
    zoomBy: (f) => rig.zoomBy(f),
    pickTile(clientX, clientY) {
      const r = renderer.domElement.getBoundingClientRect();
      if (!(r.width > 0) || !(r.height > 0)) return null;
      const nx = ((clientX - r.left) / r.width) * 2 - 1;
      const ny = -(((clientY - r.top) / r.height) * 2 - 1);
      if (nx < -1 || nx > 1 || ny < -1 || ny > 1) return null;
      return rig.pickNdc(nx, ny, bounds);
    },
    resize,
    render(dt = 1 / 60) {
      const t0 = nowMs();
      const interval = lastFrameAt ? t0 - lastFrameAt : 0;
      lastFrameAt = t0;
      rig.update(dt);
      clock += dt;
      // Real elapsed time (not the fixed 1/60 default) so ambient motion runs at the same speed on a 30 fps phone.
      tickAmbient(interval > 0 ? Math.min(interval / 1000, AMBIENT_MAX_DT) : dt, motion);
      cullIfNeeded();
      pool.flush();
      tufts.update(follow.x, follow.y);
      for (const n of nodes.values()) {
        if (n.rings.length && n.group.visible)
          animateSpot(n.rings, n.group.userData.phase as number, clock);
      }
      for (const a of figures.values()) updateActor(a, dt, motion, rig.camera.quaternion);
      for (const b of buildings.values()) fadeRoof(b, follow.x, follow.y, dt);
      for (const f of fires.values()) animateFire(f, clock);
      fireLights.update(fires.values(), follow.x + 0.5, follow.y + 0.5, clock);
      feedback.update(dt, motion, rig.camera, size().h, size().w);
      prayerFx.update(dt, motion, rig.camera, size().h, size().w);
      markerFx.update(dt, motion, rig.camera, size().h, size().w);
      lighting.update(follow.x + 0.5, follow.y + 0.5, rig.camera);
      info?.reset?.();
      shadowCalls0 = 0;
      shadowTris0 = 0;
      renderer.render(scene, rig.camera);
      if (info) {
        frame.shadowCalls = shadowCalls0;
        frame.calls = info.render.calls - shadowCalls0;
        frame.tris = info.render.triangles - shadowTris0;
        frame.valid = true;
      }
      if (governor && governor.sample(nowMs() - t0, interval) === 'off') {
        lighting.disableShadows();
        if (renderer.shadowMap) renderer.shadowMap.enabled = false;
      }
    },
    addFigure(id, look) {
      if (figures.has(id)) return;
      const a = createActor(
        opts.figureStyle === 'realistic' ? buildRealisticRig(look) : buildFigureRig(look),
        id,
      );
      a.rig.group.name = id;
      figures.set(id, a);
      markShadows(a.rig.group, true, false);
      scene.add(a.rig.group);
      cullDirty = true;
    },
    setEquipment(id, gear) {
      const a = figures.get(id);
      if (a) {
        applyEquipment(a, gear);
        markShadows(a.rig.group, true, false);
      }
    },
    moveFigure(id, x, y, facingRad) {
      const f = figures.get(id)?.rig.group;
      if (!f) return;
      f.position.set(x + 0.5, 0, y + 0.5);
      f.rotation.y = facingRad;
    },
    removeFigure(id) {
      const f = figures.get(id);
      if (!f) return;
      prayerFx.clear(id);
      markerFx.clear(id);
      scene.remove(f.rig.group);
      figures.delete(id);
    },
    addMonster(id, kind, x, y, size = 1) {
      world.removeFigure(id);
      const a = createActor(buildMonsterRig(kind, size), id);
      a.rig.group.position.set(x + 0.5, 0, y + 0.5);
      a.rig.group.name = id;
      figures.set(id, a);
      markShadows(a.rig.group, true, false, MONSTER_SHADOW_PARTS);
      scene.add(a.rig.group);
      cullDirty = true;
    },
    moveMonster: (id, x, y, f) => world.moveFigure(id, x, y, f),
    removeMonster: (id) => world.removeFigure(id),
    setAnim(id, state, speed = 1) {
      const a = figures.get(id);
      if (a) setActorAnim(a, state, speed);
    },
    setMotionLevel(level) {
      motion = level;
    },
    setHealth(id, frac) {
      const a = figures.get(id);
      if (a) setActorHealth(a, frac);
    },
    addNode(id, kind, x, y, look) {
      if (nodes.has(id)) world.removeNode(id);
      const n = buildNode(id, kind, look);
      n.group.position.set(x + 0.5, 0, y + 0.5);
      n.group.updateMatrix();
      nodes.set(id, n);
      if (n.kind === 'fishingSpot') {
        n.group.matrixAutoUpdate = false;
        scene.add(n.group);
      } else pool.add(id, (n.group.children[0] as THREE.Mesh).geometry, n.group.matrix);
      cullDirty = true;
    },
    setNodeState(id, state) {
      const n = nodes.get(id);
      if (!n || n.state === state) return;
      applyNodeState(n, state);
      if (n.kind === 'fishingSpot') spotVisible(n, id);
      else pool.setGeometry(id, (n.group.children[0] as THREE.Mesh).geometry);
    },
    removeNode(id) {
      const n = nodes.get(id);
      if (!n) return;
      if (n.kind === 'fishingSpot') scene.remove(n.group);
      else pool.remove(id);
      culled.delete(id);
      disposeNode(n);
      nodes.delete(id);
    },
    pickObject(clientX, clientY, opts) {
      const r = renderer.domElement.getBoundingClientRect();
      if (!(r.width > 0) || !(r.height > 0)) return null;
      const nx = ((clientX - r.left) / r.width) * 2 - 1;
      const ny = -(((clientY - r.top) / r.height) * 2 - 1);
      if (nx < -1 || nx > 1 || ny < -1 || ny > 1) return null;
      cullIfNeeded();
      pool.flush();
      scene.updateMatrixWorld(true);
      raycaster.setFromCamera(new THREE.Vector2(nx, ny), rig.camera);
      const roots: THREE.Object3D[] = [];
      for (const n of nodes.values()) if (n.group.visible) roots.push(n.group);
      roots.push(pool.group);
      for (const a of figures.values()) if (a.rig.group.visible) roots.push(a.rig.group);
      for (const m of [facilities, piles]) for (const o of m.values()) if (o.visible) roots.push(o);
      for (const f of fires.values()) if (f.group.visible) roots.push(f.group);
      const skip = opts?.skip;
      for (const hit of raycaster.intersectObjects(roots, true)) {
        const inst = pool.idAt(hit.object, hit.instanceId);
        if (inst !== null) {
          if (!skip?.includes(inst)) return inst;
          continue;
        }
        let o: THREE.Object3D | null = hit.object;
        while (o && o.userData.pickId === undefined) o = o.parent;
        if (!o) continue;
        const id = o.userData.pickId as string;
        if (!skip?.includes(id)) return id;
      }
      return null;
    },
    setBuildings(list) {
      for (const b of buildings.values()) {
        scene.remove(b.group);
        disposeBuilding(b);
      }
      buildings.clear();
      tufts.setBlockers(list.map((b) => b.rect));
      for (const src of list) {
        const b = buildBuilding(src);
        freezeStatic(b.group);
        markShadows(b.group, false, true);
        buildings.set(src.id, b);
        scene.add(b.group);
      }
    },
    addFacility(id, kind, x, y) {
      world.removeFacility(id);
      const g = buildFacility(id, kind);
      g.position.set(x + 0.5, 0, y + 0.5);
      freezeStatic(g);
      markShadows(g, false, true);
      facilities.set(id, g);
      scene.add(g);
      cullDirty = true;
    },
    removeFacility(id) {
      const g = facilities.get(id);
      if (!g) return;
      scene.remove(g);
      facilities.delete(id);
    },
    addFire(id, x, y) {
      world.removeFire(id);
      const f = buildFire(id);
      f.group.position.set(x + 0.5, 0, y + 0.5);
      freezeStatic(f.group, false);
      fires.set(id, f);
      scene.add(f.group);
      cullDirty = true;
    },
    removeFire(id) {
      const f = fires.get(id);
      if (!f) return;
      scene.remove(f.group);
      fires.delete(id);
    },
    setGroundItems(items) {
      const perTile = new Map<number, GroundItem3d[]>();
      for (const it of items) {
        const k = it.x * 65536 + it.y;
        const l = perTile.get(k);
        if (l) l.push(it);
        else perTile.set(k, [it]);
      }
      const keep = new Set<string>();
      for (const list of perTile.values()) {
        list.sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true }));
        for (let slot = 0; slot < Math.min(MAX_PILE, list.length); slot++) {
          const it = list[slot]!;
          keep.add(it.id);
          const key = `${it.itemId}|${it.x}|${it.y}|${slot}|${it.count}`;
          const old = piles.get(it.id);
          if (old && old.userData.key === key) continue;
          if (old) scene.remove(old);
          const g = buildPile(it, slot);
          freezeStatic(g);
          markShadows(g, false, true);
          piles.set(it.id, g);
          scene.add(g);
          cullDirty = true;
        }
      }
      for (const [id, g] of piles)
        if (!keep.has(id)) {
          scene.remove(g);
          piles.delete(id);
        }
    },
    setLabel: (id, text, o) => feedback.setLabel(id, text, o),
    showClickMarker: (x, y, k) => feedback.showClickMarker(x, y, k),
    floatText: (at, text, color, opts) => feedback.floatText(at, text, color, opts),
    burst(id, color) {
      if (motion !== 'off') feedback.burst(id, color);
    },
    setPrayers(id, ids) {
      const added = prayerFx.set(id, ids, figures.get(id)?.rig.group ?? null);
      if (added.length && motion !== 'off') feedback.burst(id, prayerIconSource(added[0]!)!.color);
    },
    setNpcMarker(id, kind) {
      markerFx.set(id, figures.has(id) ? kind : null);
    },
    feedback,
    renderMinimap(target, o) {
      minimapYawValue = minimap.render(
        target,
        {
          renderer: renderer as MinimapRenderer,
          scene,
          hide: [...figures.values()].map((a) => a.rig.group),
          roofMats: [...buildings.values()].map((b) => b.roofMat),
          follow,
          cameraYaw: rig.yaw,
        },
        o,
      );
      return minimapYawValue;
    },
    minimapYaw: () => minimapYawValue,
    stats() {
      cullIfNeeded();
      pool.flush();
      let meshes = 0;
      let triangles = 0;
      let instanced = 0;
      const visible = (o: THREE.Object3D): boolean => {
        for (let p: THREE.Object3D | null = o; p; p = p.parent) if (!p.visible) return false;
        return true;
      };
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        if (!(m.isMesh || (o as THREE.Sprite).isSprite) || !visible(o)) return;
        if ((m.material as THREE.Material | undefined)?.visible === false) return;
        const im = o as THREE.InstancedMesh;
        const n = im.isInstancedMesh ? im.count : 1;
        if (n === 0) return;
        meshes++;
        if (im.isInstancedMesh && o !== tufts.mesh) instanced += n; // nodes only, not grass tufts
        const g = m.geometry as THREE.BufferGeometry | undefined;
        const verts = g ? (g.index?.count ?? g.getAttribute('position')?.count ?? 0) : 4;
        triangles += (verts / 3) * n;
      });
      const real = frame.valid;
      return {
        drawCalls: real ? frame.calls : meshes,
        triangles: real ? frame.tris : triangles,
        meshes,
        instanced,
        shadowDrawCalls: frame.shadowCalls,
        shadows: lighting.plan.enabled ? 'on' : 'off',
        shadowGovernor: governor ? governor.state : 'fixed',
      };
    },
    dispose() {
      // Free GPU buffers of everything still in the scene before it is taken apart.
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose();
        const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
        for (const mat of mats) {
          for (const v of Object.values(mat))
            if ((v as THREE.Texture)?.isTexture) (v as THREE.Texture).dispose();
          mat.dispose();
        }
      });
      feedback.dispose();
      prayerFx.dispose();
      markerFx.dispose();
      minimap.dispose();
      lighting.dispose();
      for (const id of [...nodes.keys()]) world.removeNode(id);
      for (const id of [...figures.keys()]) world.removeFigure(id);
      world.setBuildings([]);
      world.setGroundItems([]);
      for (const id of [...facilities.keys()]) world.removeFacility(id);
      for (const id of [...fires.keys()]) world.removeFire(id);
      dropBridges();
      if (ground) {
        scene.remove(ground.group);
        ground.dispose();
        ground = null;
      }
      tufts.dispose();
      scene.remove(tufts.mesh);
      pool.dispose();
      scene.remove(pool.group);
      disposeSharedResources();
      scene.clear();
      renderer.dispose();
      renderer.forceContextLoss?.();
      renderer.domElement.parentNode?.removeChild(renderer.domElement);
    },
  };
  return world;
}

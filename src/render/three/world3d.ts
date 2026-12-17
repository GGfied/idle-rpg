import * as THREE from 'three';
import type { Tile } from '@core/contracts';
import type { TileSource } from '@render/tilemap';
import type { TilePalette } from '@render/palette';
import { CameraRig, type Bounds } from './cameraRig';
import { buildGround, type Ground3d } from './ground3d';
import { MAX_PILE } from '@render/groundItemModel';
import { buildFigureRig, type FigureLookLike } from './figure3d';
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
import { createFeedback3d, type Feedback3d, type TextTexture } from './feedback3d';
import { buildBridges, buildFacility, buildPile, type GroundItem3d } from './props3d';

/** The slice of WebGLRenderer the world uses; tests inject a fake. */
export interface RendererLike {
  domElement: HTMLElement;
  setSize(w: number, h: number, updateStyle?: boolean): void;
  setPixelRatio?(r: number): void;
  render(scene: THREE.Scene, camera: THREE.Camera): void;
  dispose(): void;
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
  floatText(at: string | { x: number; y: number }, text: string, color?: string): void;
  /** Level-up particle ring around an id (hex colour); skipped when motion is 'off'. */
  burst(id: string, color: number): void;
  readonly feedback: Feedback3d;
  dispose(): void;
}

const SKY = 0x9cc7e8;

function defaultRenderer(parent: HTMLElement): RendererLike {
  const r = new THREE.WebGLRenderer({ antialias: true });
  // Vertex colours are the same sRGB hex values the 2D map uses: skip the output conversion.
  r.outputColorSpace = THREE.LinearSRGBColorSpace;
  r.setPixelRatio(Math.min(2, globalThis.devicePixelRatio || 1));
  parent.appendChild(r.domElement);
  return r;
}

export function createWorld3d(parent: HTMLElement, opts: World3dOptions = {}): World3d {
  const renderer = (opts.renderer ?? defaultRenderer)(parent);
  const sky = opts.sky ?? SKY;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(sky);
  scene.fog = new THREE.Fog(sky, 30, 70);
  scene.add(new THREE.HemisphereLight(0xdfefff, 0x6b5a3c, 1.1));
  const sun = new THREE.DirectionalLight(0xfff2d6, 1.4);
  sun.position.set(-20, 30, 12);
  scene.add(sun);

  const rig = new CameraRig();
  const figures = new Map<string, Actor>();
  let motion: MotionLevel3d = 'on';
  const nodes = new Map<string, NodeHandle3d>();
  const raycaster = new THREE.Raycaster();
  let clock = 0;
  let follow = { x: 0, y: 0 };
  const buildings = new Map<string, BuildingHandle3d>();
  const facilities = new Map<string, THREE.Group>();
  const fires = new Map<string, FireHandle3d>();
  const piles = new Map<string, THREE.Group>();
  const fireLights = createFireLights(scene);
  let bridges: THREE.Mesh | null = null;
  const dropBridges = () => {
    if (!bridges) return;
    scene.remove(bridges);
    bridges.geometry.dispose();
    bridges = null;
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
      scene.add(ground.group);
      dropBridges();
      bridges = buildBridges(source);
      if (bridges) scene.add(bridges);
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
      rig.update(dt);
      clock += dt;
      for (const n of nodes.values()) {
        if (n.rings.length && n.group.visible)
          animateSpot(n.rings, n.group.userData.phase as number, clock);
      }
      for (const a of figures.values()) updateActor(a, dt, motion, rig.camera.quaternion);
      for (const b of buildings.values()) fadeRoof(b, follow.x, follow.y, dt);
      for (const f of fires.values()) animateFire(f, clock);
      fireLights.update(fires.values(), follow.x + 0.5, follow.y + 0.5, clock);
      feedback.update(dt, motion, rig.camera, size().h);
      renderer.render(scene, rig.camera);
    },
    addFigure(id, look) {
      if (figures.has(id)) return;
      const a = createActor(buildFigureRig(look), id);
      figures.set(id, a);
      scene.add(a.rig.group);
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
      scene.remove(f.rig.group);
      figures.delete(id);
    },
    addMonster(id, kind, x, y, size = 1) {
      world.removeFigure(id);
      const a = createActor(buildMonsterRig(kind, size), id);
      a.rig.group.position.set(x + 0.5, 0, y + 0.5);
      figures.set(id, a);
      scene.add(a.rig.group);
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
      nodes.set(id, n);
      scene.add(n.group);
    },
    setNodeState(id, state) {
      const n = nodes.get(id);
      if (n && n.state !== state) applyNodeState(n, state);
    },
    removeNode(id) {
      const n = nodes.get(id);
      if (!n) return;
      scene.remove(n.group);
      disposeNode(n);
      nodes.delete(id);
    },
    pickObject(clientX, clientY, opts) {
      const r = renderer.domElement.getBoundingClientRect();
      if (!(r.width > 0) || !(r.height > 0)) return null;
      const nx = ((clientX - r.left) / r.width) * 2 - 1;
      const ny = -(((clientY - r.top) / r.height) * 2 - 1);
      if (nx < -1 || nx > 1 || ny < -1 || ny > 1) return null;
      scene.updateMatrixWorld(true);
      raycaster.setFromCamera(new THREE.Vector2(nx, ny), rig.camera);
      const roots: THREE.Object3D[] = [];
      for (const n of nodes.values()) if (n.group.visible) roots.push(n.group);
      for (const a of figures.values()) roots.push(a.rig.group);
      for (const m of [facilities, piles]) for (const o of m.values()) roots.push(o);
      for (const f of fires.values()) roots.push(f.group);
      const skip = opts?.skip;
      for (const hit of raycaster.intersectObjects(roots, true)) {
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
      for (const src of list) {
        const b = buildBuilding(src);
        buildings.set(src.id, b);
        scene.add(b.group);
      }
    },
    addFacility(id, kind, x, y) {
      world.removeFacility(id);
      const g = buildFacility(id, kind);
      g.position.set(x + 0.5, 0, y + 0.5);
      facilities.set(id, g);
      scene.add(g);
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
      fires.set(id, f);
      scene.add(f.group);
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
          const key = `${it.itemId}|${it.x}|${it.y}|${slot}|${it.count > 1}`;
          const old = piles.get(it.id);
          if (old && old.userData.key === key) continue;
          if (old) scene.remove(old);
          const g = buildPile(it, slot);
          piles.set(it.id, g);
          scene.add(g);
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
    floatText: (at, text, color) => feedback.floatText(at, text, color),
    burst(id, color) {
      if (motion !== 'off') feedback.burst(id, color);
    },
    feedback,
    dispose() {
      feedback.dispose();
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
      renderer.dispose();
      renderer.domElement.parentNode?.removeChild(renderer.domElement);
    },
  };
  return world;
}

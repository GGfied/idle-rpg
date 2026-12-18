import * as THREE from 'three';
import { addTools, apronOf, pivot, resolveLook, type FigureLookLike, type Rig } from './figure3d';
import { buildBodyGeometry, paintBody, type Palette, type Region } from './humanBody3d';
import { HEAD_BONE_Y, buildHeadGeometry } from './humanHead3d';
import { createHumanSkeleton, FIGURE_HEIGHT } from './humanSkeleton3d';
import { addProps, type PropId } from './humanProps3d';
import { onSharedReset } from './sharedResources3d';

/** World style of figures: 'classic' = the boxy low-poly rig, 'realistic' = skinned smooth body. */
export type FigureStyle = 'realistic' | 'classic';

/** Where gear and tools mount on the realistic rig. All pivots are unscaled Groups (world scale 1). */
export interface AttachPoints {
  handR: THREE.Object3D;
  handL: THREE.Object3D;
  head: THREE.Object3D;
  back: THREE.Object3D;
  chest: THREE.Object3D;
}

export interface RealRig {
  skeleton: THREE.Skeleton;
  bones: Record<string, THREE.Bone>;
  attach: AttachPoints;
  body: THREE.SkinnedMesh;
  /** Look palette, and the overrides gear wears over it. */
  palette: Palette;
  worn: Partial<Record<Region, number>>;
}

let bodyMat: THREE.MeshLambertMaterial | null = null;
onSharedReset(() => {
  bodyMat?.dispose();
  bodyMat = null;
});
const vertexMat = (): THREE.MeshLambertMaterial =>
  (bodyMat ??= new THREE.MeshLambertMaterial({ vertexColors: true }));

/** Re-apply look palette + worn overrides to the body vertex colours. */
export function repaint(real: RealRig): void {
  paintBody(real.body.geometry, { ...real.palette, ...real.worn });
}

/** Skinned ~1.8 unit person, feet at y=0, facing +Z at yaw 0. Same Rig contract as the classic figure. */
/** Optional outfit pieces that the shared FigureLook has no field for (bandit gear), by 3D look id. */
export interface RigExtras {
  vest?: number;
  scarf?: number;
  bandana?: number;
  /** Carried / worn props (staff, satchel, hardcap, pickaxe, ledger, spectacles). */
  props?: PropId[];
}
export const RIG_EXTRAS: Record<string, RigExtras> = {
  bandit: { vest: 0x4a3220, scarf: 0x8a2a24, bandana: 0x8a2a24 },
  village_guide: { props: ['staff', 'satchel'] },
  quarry_foreman: { props: ['hardcap', 'pickaxe'] },
  guild_clerk: { props: ['ledger', 'spectacles'] },
};

const scale = (hex: number, k: number): number => {
  const c = new THREE.Color(hex).multiplyScalar(k);
  return c.getHex();
};

export function buildRealisticRig(
  lookIn?: FigureLookLike,
  skinOverride?: number,
  extrasIn?: RigExtras,
): Rig {
  const extras = extrasIn ?? (typeof lookIn === 'string' ? RIG_EXTRAS[lookIn] : undefined) ?? {};
  const look = resolveLook(lookIn);
  const apron = look.apron ?? apronOf(lookIn);
  const skin = skinOverride ?? look.skin;
  const group = new THREE.Group();
  const body = pivot(group, 'body', [0, 0, 0]);
  const { root, skeleton, bones } = createHumanSkeleton();
  const palette: Palette = {
    skin,
    top: look.top,
    sleeve: look.top,
    belt: look.belt ?? look.pants,
    pants: look.pants,
    boots: look.boots,
    apron: apron ?? look.top,
    shirt: look.shirt ?? look.top,
    hand: skin,
    hem: look.trim ?? scale(look.top, 0.78),
    trim: look.trim ?? scale(look.top, 1.25),
    metal: look.metal ?? 0xc8b060,
    sole: scale(look.boots, 0.55),
    vest: extras.vest ?? look.top,
    scarf: extras.scarf ?? look.top,
  };
  const geo = buildBodyGeometry({
    outfit: look.outfit,
    apron: apron !== undefined,
    shirt: look.outfit === 'coat' && look.shirt !== undefined,
    vest: extras.vest !== undefined,
    scarf: extras.scarf !== undefined,
  });
  paintBody(geo, palette);
  const mesh = new THREE.SkinnedMesh(geo, vertexMat());
  mesh.name = 'body';
  mesh.add(root);
  body.add(mesh);
  body.updateMatrixWorld(true);
  mesh.bind(skeleton);
  mesh.frustumCulled = false;

  // Head (rigid on the head bone) in head-bone local space.
  const headGeo = buildHeadGeometry(
    { skin, hair: look.hair, beard: look.beard ?? undefined, bandana: extras.bandana },
    look.hairStyle,
  );
  headGeo.translate(0, -HEAD_BONE_Y, 0);
  const headMesh = new THREE.Mesh(headGeo, vertexMat());
  headMesh.name = 'head';
  bones.head!.add(headMesh);

  const at = (bone: THREE.Bone, name: string, pos: [number, number, number]) =>
    pivot(bone, name, pos);
  const attach: AttachPoints = {
    handR: at(bones.handR!, 'attachHandR', [0, -0.05, 0]),
    handL: at(bones.handL!, 'attachHandL', [0, -0.05, 0]),
    head: at(bones.head!, 'attachHead', [0, 0.115, 0]),
    back: at(bones.chest!, 'attachBack', [0, 0.06, -0.125]),
    chest: at(bones.chest!, 'attachChest', [0, 0.08, 0.12]),
  };
  if (extras.props) addProps(extras.props, bones, attach);
  const tool = addTools(attach.handR);
  const real: RealRig = { skeleton, bones, attach, body: mesh, palette, worn: {} };
  return {
    group,
    body,
    legs: [bones.upperLegL!, bones.upperLegR!],
    legPhase: [1, -1],
    arms: [bones.upperArmL!, bones.upperArmR!],
    wings: [],
    tool,
    hand: attach.handR,
    real,
    height: FIGURE_HEIGHT + 0.05,
    plan: 'figure',
    squash: false,
  };
}

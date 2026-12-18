import * as THREE from 'three';
import { buildRealisticRig, RIG_EXTRAS } from './humanRig3d';
import { buildFigureRig, type FigureLookLike } from './figure3d';
import { applyEquipment, type GearSet } from './gear3d';
import { createActor, setActorAnim, updateActor } from './anim3d';

// Dev-only page: bake/turnaround.mjs opens it and calls window.renderTurnaround(). Columns = people, rows = views.
const LOOKS: { name: string; look: FigureLookLike; gear?: GearSet; extras?: string }[] = [
  { name: 'player', look: 'player' },
  { name: 'villager', look: 'villager' },
  { name: 'banker', look: 'banker' },
  { name: 'arms_trader', look: 'arms_trader' },
  {
    name: 'bandit',
    look: {
      skin: 0xc89870,
      hair: 0x1c1410,
      hairStyle: 'short',
      outfit: 'tunic',
      top: 0x5a2a22,
      pants: 0x3a2e24,
      boots: 0x2a1e16,
      belt: 0x1c1410,
    },
    gear: { weapon: 'iron_dagger', legs: 'leather_chaps' },
    extras: 'bandit',
  },
  { name: 'banker_f', look: 'banker_f' },
  { name: 'village_guide', look: 'village_guide', extras: 'village_guide' },
  { name: 'quarry_foreman', look: 'quarry_foreman', extras: 'quarry_foreman' },
  { name: 'guild_clerk', look: 'guild_clerk', extras: 'guild_clerk' },
  { name: 'naked', look: 'player', gear: {} },
  {
    name: 'bronze',
    look: 'player',
    gear: {
      head: 'bronze_helm',
      body: 'bronze_platebody',
      legs: 'bronze_platelegs',
      hands: 'leather_gloves',
      feet: 'leather_boots',
      weapon: 'bronze_sword',
      shield: 'bronze_kiteshield',
    },
  },
  {
    name: 'rune',
    look: 'player',
    gear: {
      head: 'rune_fullhelm',
      body: 'rune_platebody',
      legs: 'rune_platelegs',
      weapon: 'rune_battleaxe',
      shield: 'rune_kiteshield',
      cape: 'red_cape',
      neck: 'gold_amulet',
      ring: 'gold_ring',
      ammo: 'bronze_arrow',
    },
  },
  {
    name: 'leather',
    look: 'player',
    gear: {
      head: 'leather_hood',
      body: 'leather_body',
      legs: 'leather_chaps',
      hands: 'leather_gloves',
      feet: 'leather_boots',
      weapon: 'iron_dagger',
      cape: 'iron_cape',
    },
  },
];
// Rows: yaw + camera centre/half-height. Full body (front, 3/4, side, back), head close-ups, hands, in-game scale.
type View = { yaw: number; cy: number; half: number; anim?: string; t?: number };
const VIEWS: View[] = [
  { yaw: 0, cy: 0.9, half: 1.0 },
  { yaw: Math.PI / 4, cy: 0.9, half: 1.0 },
  { yaw: Math.PI / 2, cy: 0.9, half: 1.0 },
  { yaw: Math.PI, cy: 0.9, half: 1.0 },
  { yaw: 0, cy: 1.64, half: 0.2 },
  { yaw: Math.PI / 4, cy: 1.64, half: 0.2 },
  { yaw: Math.PI / 3, cy: 0.93, half: 0.3 },
  { yaw: Math.PI / 4, cy: 0.9, half: 4.5 }, // ~80 px tall: the game camera distance
  { yaw: Math.PI / 2, cy: 0.9, half: 1.0, anim: 'walk', t: 0.45 },
  { yaw: Math.PI, cy: 0.9, half: 1.0, anim: 'walk', t: 0.45 },
  { yaw: Math.PI / 3, cy: 0.9, half: 1.0, anim: 'attack', t: 0.3 },
];

function render(
  style: 'realistic' | 'classic',
  _cy = 0.9,
  _half = 1.0,
  cw = 240,
  ch = 400,
): string {
  const canvas = document.createElement('canvas');
  canvas.width = cw * LOOKS.length;
  canvas.height = ch * VIEWS.length;
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  r.setScissorTest(true);
  r.setClearColor(0x6a7a68);
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xdfefff, 0x6b5a3c, 1.1));
  const sun = new THREE.DirectionalLight(0xfff2d6, 1.4);
  sun.position.set(-20, 30, 12);
  scene.add(sun);
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(40, 40),
    new THREE.MeshLambertMaterial({ color: 0x5a6a48 }),
  );
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 50);
  const actors: ReturnType<typeof createActor>[] = [];
  const figs = LOOKS.map((l) => {
    const rig =
      style === 'realistic'
        ? buildRealisticRig(l.look, undefined, l.extras ? RIG_EXTRAS[l.extras] : undefined)
        : buildFigureRig(l.look);
    scene.add(rig.group);
    const actor = createActor(rig, l.name);
    if (l.gear) applyEquipment(actor, l.gear);
    actors.push(actor);
    return rig;
  });
  for (const g of figs) g.group.visible = false;
  for (let row = 0; row < VIEWS.length; row++)
    for (let col = 0; col < LOOKS.length; col++) {
      const rig = figs[col]!;
      rig.group.visible = true;
      const v = VIEWS[row]!;
      const act = actors[col]!;
      setActorAnim(act, (v.anim ?? 'idle') as 'idle');
      for (let i = 0; i < 6; i++) updateActor(act, (v.t ?? 0.1) / 6, 'on', new THREE.Quaternion());
      cam.left = -0.6 * v.half;
      cam.right = 0.6 * v.half;
      cam.top = v.half;
      cam.bottom = -v.half;
      cam.updateProjectionMatrix();
      cam.position.set(0, v.cy, 10);
      cam.lookAt(0, v.cy, 0);
      rig.group.rotation.y = v.yaw;
      const x = col * cw;
      const y = (VIEWS.length - 1 - row) * ch;
      r.setViewport(x, y, cw, ch);
      r.setScissor(x, y, cw, ch);
      r.render(scene, cam);
      rig.group.visible = false;
    }
  const url = canvas.toDataURL('image/png');
  r.dispose();
  return url;
}
(window as unknown as { renderTurnaround: typeof render }).renderTurnaround = render;
(window as unknown as { turnReady: boolean }).turnReady = true;

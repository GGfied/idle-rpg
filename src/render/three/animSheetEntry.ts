import * as THREE from 'three';
import { buildRealisticRig } from './humanRig3d';
import { applyEquipment } from './gear3d';
import { createActor, setActorAnim, updateActor } from './anim3d';
import { CLIP_NAMES, WALK_GAIT, RUN_GAIT } from './humanAnimPlayer3d';

// Dev-only: bake/animSheet.mjs opens it. Rows = poses (state, time sample), side view; used to eyeball the clips.
type Row = {
  state: string;
  times: number[];
  gear?: Parameters<typeof applyEquipment>[1];
  yaw?: number;
  speed?: number;
};
const W = 8;
const ROWS: Row[] = [
  { state: 'walk', times: Array.from({ length: W }, (_, i) => (i / W) * WALK_GAIT.dur) },
  { state: 'run', times: Array.from({ length: W }, (_, i) => (i / W) * RUN_GAIT.dur) },
  { state: 'chop', times: [0, 0.2, 0.4, 0.5, 0.65, 0.8, 1.0, 1.2] },
  { state: 'mine', times: [0, 0.3, 0.55, 0.7, 0.9, 1.0, 1.2, 1.5] },
  {
    state: 'attack',
    gear: { weapon: 'steel_sword', shield: 'steel_kiteshield' },
    times: [0, 0.1, 0.2, 0.28, 0.36, 0.45, 0.6, 0.78],
  },
  { state: 'attack', times: [0, 0.1, 0.2, 0.28, 0.36, 0.45, 0.6, 0.78] },
  { state: 'death', times: [0, 0.15, 0.3, 0.45, 0.6, 0.75, 1.0, 1.39] },
  { state: 'fish', times: [0, 0.2, 0.4, 0.6, 1, 1.5, 2, 3] },
  { state: 'cook', times: [0, 0.2, 0.4, 0.6, 0.8, 1.0, 1.2, 1.4] },
  { state: 'hit', times: [0, 0.05, 0.1, 0.15, 0.2, 0.28, 0.36, 0.44] },
  { state: 'idle', times: [0, 0.6, 1.2, 1.8, 2.5, 3, 3.6, 4.4] },
];
void CLIP_NAMES;
function render(rowsSel = '', cw = 150, ch = 220, yaw = Math.PI / 2): string {
  const rows = rowsSel ? ROWS.filter((_, i) => rowsSel.split(',').includes(String(i))) : ROWS;
  const canvas = document.createElement('canvas');
  canvas.width = cw * W;
  canvas.height = ch * rows.length;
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
  const grid = new THREE.GridHelper(40, 80, 0x333333, 0x445544);
  scene.add(grid);
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 50);
  const Q = new THREE.Quaternion();
  rows.forEach((row, ri) => {
    const rig = buildRealisticRig('player');
    scene.add(rig.group);
    const a = createActor(rig, 'x');
    if (row.gear) applyEquipment(a, row.gear);
    const v =
      row.state === 'walk'
        ? WALK_GAIT.dist / WALK_GAIT.dur
        : row.state === 'run'
          ? RUN_GAIT.dist / RUN_GAIT.dur
          : 0;
    row.times.forEach((t, col) => {
      setActorAnim(a, row.state as never, 1);
      let tt = 0;
      const step = 1 / 60;
      while (tt < t - 1e-6) {
        const d = Math.min(step, t - tt);
        updateActor(a, d, 'on', Q);
        tt += d;
      }
      // Walk/run: body travels, so show the figure at its world offset relative to start (feet should stay put).
      rig.group.position.set(0, 0, 0);
      rig.group.rotation.y = row.state === 'walk' || row.state === 'run' ? yaw : yaw;
      cam.left = -0.75 * 1;
      cam.right = 0.75 * 1;
      cam.top = 1.0;
      cam.bottom = -1.0;
      cam.updateProjectionMatrix();
      cam.position.set(Math.sin(0) * 10 + v * t * 0 + 0, 0.95, 10);
      cam.lookAt(0, 0.95, 0);
      const x = col * cw;
      const y = (rows.length - 1 - ri) * ch;
      r.setViewport(x, y, cw, ch);
      r.setScissor(x, y, cw, ch);
      r.render(scene, cam);
    });
    scene.remove(rig.group);
  });
  const url = canvas.toDataURL('image/png');
  r.dispose();
  return url;
}
(window as unknown as { renderAnims: typeof render }).renderAnims = render;
(window as unknown as { turnReady: boolean }).turnReady = true;

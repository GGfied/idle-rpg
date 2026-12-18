import * as THREE from 'three';
import { buildMonsterRig } from './monsters3d';
import { createActor, setActorAnim, updateActor, type AnimState3d } from './anim3d';
import { CREATURES, signature } from './creatures3d';

// Dev-only page: bake/creatures.mjs opens it and calls window.renderCreatures(). Row per state, column per creature.
const SIZES: Record<string, number> = { cow: 2, hill_boar: 2 };
function render(states: AnimState3d[], t: number, cw = 300, ch = 300): string {
  const kinds = Object.keys(CREATURES);
  const canvas = document.createElement('canvas');
  canvas.width = cw * kinds.length;
  canvas.height = ch * states.length;
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  r.setScissorTest(true);
  r.setClearColor(0x6a7a68);
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xdfefff, 0x6b5a3c, 1.1));
  const sun = new THREE.DirectionalLight(0xfff2d6, 2.2);
  sun.position.set(6, 10, 8);
  scene.add(sun);
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(40, 40),
    new THREE.MeshLambertMaterial({ color: 0x5a6a48 }),
  );
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);
  const rigs = kinds.map((k) => {
    const rig = buildMonsterRig(k, SIZES[k] ?? 1);
    rig.group.visible = false;
    scene.add(rig.group);
    return createActor(rig, k);
  });
  const stats: Record<string, unknown> = {};
  kinds.forEach((k, i) => (stats[k] = signature(rigs[i]!.rig.group)));
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 60);
  states.forEach((st, row) =>
    kinds.forEach((_k, col) => {
      const a = rigs[col]!;
      setActorAnim(a, st);
      updateActor(a, t, 'on', cam.quaternion);
      a.rig.group.rotation.y = 1.0;
      a.rig.group.visible = true;
      a.rig.group.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(a.rig.group);
      const c = box.getCenter(new THREE.Vector3());
      const half = Math.max(...box.getSize(new THREE.Vector3()).toArray()) * 0.62;
      cam.left = -half;
      cam.right = half;
      cam.top = half;
      cam.bottom = -half;
      cam.updateProjectionMatrix();
      cam.position.set(c.x + 6, c.y + 4.5, c.z + 8);
      cam.lookAt(c);
      const x = col * cw;
      const y = (states.length - 1 - row) * ch;
      r.setViewport(x, y, cw, ch);
      r.setScissor(x, y, cw, ch);
      r.render(scene, cam);
      a.rig.group.visible = false;
    }),
  );
  (window as unknown as { creatureStats: unknown }).creatureStats = stats;
  const url = canvas.toDataURL('image/png');
  r.dispose();
  return url;
}
(window as unknown as { renderCreatures: typeof render }).renderCreatures = render;
(window as unknown as { turnReady: boolean }).turnReady = true;

import * as THREE from 'three';
import { DEFAULT_PALETTE, type TilePalette } from '@render/palette';
import { createWorld3d } from './world3d';

// Dev-only page: bake/scene.mjs opens it and calls window.renderScene(look, w, h, view). look 'before' approximates
// the pre-R5 setup (flat bright palette, linear output, no tone mapping, no shadows, old lights).
const W = 48;
const H = 36;
const kindAt = (x: number, y: number): string => {
  const d = Math.hypot(x - 35, y - 10);
  if (d < 4.6) return 'water';
  if (d < 6) return 'sand';
  if (y >= 17 && y <= 18 && x < 30) return 'path';
  if (x >= 14 && x <= 15 && y > 10 && y < 26) return 'path';
  return 'grass';
};
const VIEWS = [
  { x: 14, y: 18, yaw: 0.5 },
  { x: 31, y: 24, yaw: 0.9 },
  { x: 33, y: 13, yaw: 0.6 },
];
/** Hex -> hex whose linear value equals hex/255 (what the old raw vertex colours looked like). */
function legacyHex(c: number): number {
  const enc = (v: number) => {
    const l = v / 255;
    const s = l <= 0.0031308 ? l * 12.92 : 1.055 * Math.pow(l, 1 / 2.4) - 0.055;
    return Math.round(s * 255);
  };
  return (enc((c >> 16) & 255) << 16) | (enc((c >> 8) & 255) << 8) | enc(c & 255);
}
function legacyPalette(): TilePalette {
  const p: TilePalette = {};
  for (const [k, v] of Object.entries(DEFAULT_PALETTE)) p[k] = { ...v, base: legacyHex(v.base) };
  return p;
}

function render(look: string, w: number, h: number, view: number, touch: boolean, gap = 0): string {
  const before = look === 'before';
  const parent = document.createElement('div');
  parent.style.cssText = `width:${w}px;height:${h}px;position:absolute;left:0;top:0`;
  document.body.appendChild(parent);
  const world = createWorld3d(parent, {
    chunkSize: 16,
    touch,
    devicePixelRatio: 1,
    figureStyle: 'realistic',
    shadows: before ? 'off' : 'auto',
    lowEnd: false,
    palette: before ? legacyPalette() : undefined,
    sky: before ? 0x9cc7e8 : undefined,
  });
  const r = (world as unknown as { scene: THREE.Scene }).scene;
  if (before) {
    const rend = parent.querySelector('canvas');
    void rend;
    for (const o of [...r.children])
      if ((o as THREE.Light).isLight || o.name === 'sky') r.remove(o);
    r.add(new THREE.HemisphereLight(0xdfefff, 0x6b5a3c, 1.1));
    const sun = new THREE.DirectionalLight(0xfff2d6, 1.4);
    sun.position.set(-20, 30, 12);
    r.add(sun);
  }
  world.setGround({ width: W, height: H, kindAt }, { width: W, height: H });
  world.setBuildings([
    { id: 'a', rect: { x: 9, y: 11, w: 6, h: 5 }, doors: [{ x: 11, y: 15 }], roof: 'slate' },
    { id: 'b', rect: { x: 17, y: 12, w: 5, h: 5 }, doors: [{ x: 18, y: 16 }], roof: 'thatch' },
    { id: 'c', rect: { x: 9, y: 20, w: 5, h: 5 }, doors: [{ x: 11, y: 20 }], roof: 'tile' },
    {
      id: 'd',
      rect: { x: 17, y: 20, w: 6, h: 4 },
      doors: [{ x: 19, y: 20 }],
      roof: 'slate',
      style: 'bank',
    },
  ]);
  const fac = ['furnace', 'anvil', 'bank_booth', 'altar'];
  fac.forEach((k, i) => world.addFacility(`f${i}`, k, 15 + i * 2, 18));
  const looks = ['tree', 'oak_tree', 'pine_tree', 'willow_tree'];
  let n = 0;
  for (let y = 19; y < 34; y += 2)
    for (let x = 28; x < 46; x += 2) {
      const j = (x * 7 + y * 13) % 5;
      if (Math.hypot(x - 35, y - 10) < 7) continue;
      world.addNode(`t${n++}`, 'tree', x + (j % 2) * 0.4, y + (j % 3) * 0.3, looks[(x + y) % 4]);
    }
  for (let i = 0; i < 4; i++) world.addNode(`r${i}`, 'rock', 28 + i * 2, 17, 'copper_rock');
  world.addNode('fs', 'fishingSpot', 31, 9);
  world.addFigure('player', 'player');
  const v = VIEWS[view]!;
  world.moveFigure('player', v.x, v.y, 0.8);
  world.addMonster('g', 'goblin', v.x + 2, v.y + 1);
  world.addMonster('c', 'cow', v.x - 2, v.y + 2, 2);
  world.setFollow(v.x, v.y);
  world.rig.rotate(v.yaw - world.rig.yaw);
  for (let i = 0; i < 40; i++) world.render(0.1);
  const t0 = performance.now();
  const N = 8;
  const gl = parent.querySelector('canvas')!.getContext('webgl2') as WebGL2RenderingContext;
  for (let i = 0; i < N; i++) {
    world.render(0.016);
    gl.finish();
  }
  (window as unknown as { frameMs: number }).frameMs = (performance.now() - t0) / N;
  const url = parent.querySelector('canvas')!.toDataURL('image/png');
  const win = window as unknown as { shot2?: string; drawStats?: unknown };
  win.drawStats = world.stats();
  if (gap > 0) {
    for (let i = 0; i < Math.round(gap / 0.1); i++) world.render(0.1);
    win.shot2 = parent.querySelector('canvas')!.toDataURL('image/png');
  }
  world.dispose();
  parent.remove();
  return url;
}
(window as unknown as { renderScene: typeof render }).renderScene = render;
(window as unknown as { sceneReady: boolean }).sceneReady = true;

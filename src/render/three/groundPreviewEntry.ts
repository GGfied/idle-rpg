import { createWorld3d } from './world3d';
import { itemIconSource } from '@render/itemIcons';

// Dev-only page for bake/groundPreview.mjs: a phone-sized scene with dropped items + the inventory icons beside it.
const IDS = ['logs', 'bronze_axe', 'raw_shrimp', 'bones', 'copper_ore', 'bronze_bar'];
async function run(w: number, h: number): Promise<string> {
  const parent = document.createElement('div');
  parent.style.cssText = `width:${w}px;height:${h}px;position:absolute;left:0;top:0`;
  document.body.appendChild(parent);
  const world = createWorld3d(parent, { chunkSize: 16, touch: true, devicePixelRatio: 1 });
  world.setGround({ width: 30, height: 30, kindAt: () => 'grass' });
  world.setFollow(12, 12);
  world.addFigure('player', 'player');
  world.moveFigure('player', 12, 12, 0.8);
  world.setGroundItems(
    IDS.map((itemId, i) => ({
      id: `g${i}`,
      itemId,
      x: 9 + (i % 3) * 2,
      y: 11 + Math.floor(i / 3) * 2,
      count: i === 0 ? 14 : i === 3 ? 2 : 1,
    })),
  );
  world.rig.rotate(0.5 - world.rig.yaw);
  await new Promise((r) => setTimeout(r, 1500));
  for (let i = 0; i < 20; i++) world.render(0.1);
  const url = parent.querySelector('canvas')!.toDataURL('image/png');
  world.dispose();
  parent.remove();
  return url;
}
(window as unknown as { shot: typeof run }).shot = run;
(window as unknown as { iconUrls: () => (string | undefined)[] }).iconUrls = () =>
  IDS.map((i) => itemIconSource(i)?.url);
(window as unknown as { sceneReady: boolean }).sceneReady = true;

import { createWorld3d } from './world3d';

// Dev-only page: bake/prayerPreview.mjs opens it and calls window.renderPrayers(w, h). Three players: 0, 1 and 3 prayers.
async function render(w: number, h: number): Promise<string> {
  const parent = document.createElement('div');
  parent.style.cssText = `width:${w}px;height:${h}px;position:absolute;left:0;top:0`;
  document.body.appendChild(parent);
  const world = createWorld3d(parent, {
    chunkSize: 16,
    touch: w < 768,
    devicePixelRatio: 1,
    figureStyle: 'realistic',
    shadows: 'off',
  });
  world.setGround({ width: 24, height: 24, kindAt: () => 'grass' }, { width: 24, height: 24 });
  const names = ['Bare', 'One', 'Three'];
  const sets = [[], ['iron_ward'], ['ironbark_arm', 'razor_edge', 'quick_mend']];
  names.forEach((n, i) => {
    world.addFigure(n, 'player');
    world.moveFigure(n, 10 + i * 2, 12, 0.4);
    world.setLabel(n, n, { color: '#ffffff' });
    world.setHealth(n, 1);
    world.setPrayers(n, sets[i]!);
  });
  world.setFollow(12, 12);
  world.rig.update(10);
  for (let i = 0; i < 6; i++) world.render(0.1);
  await new Promise((r) => setTimeout(r, 600));
  world.render(0.1);
  const url = (parent.querySelector('canvas') as HTMLCanvasElement).toDataURL('image/png');
  return url;
}
(window as unknown as { renderPrayers: typeof render }).renderPrayers = render;
(window as unknown as { prayerReady: boolean }).prayerReady = true;

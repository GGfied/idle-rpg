/* global console, fetch */
// Bakes every item 3D model to assets/sprites/items3d/<id>.png (64x64) and <id>@2x.png (128x128).
// Run: node src/render/three/bake/bakeItemIcons.mjs   (core should add "bake:icons" to package.json)
// Starts its own frozen vite on a free port (own cacheDir) + headless Chrome (SwiftShader WebGL), kills both.
import { readdirSync, writeFileSync, mkdirSync } from 'node:fs';
import { createServer } from 'node:net';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import process from 'node:process';
import { Buffer } from 'node:buffer';
import { launchChrome, killChild, spawnTracked, sleep } from '../../../../tests/e2e/cdp.mjs';

const ROOT = resolve(fileURLToPath(import.meta.url), '../../../../..');
const OUT = resolve(ROOT, 'src/assets/sprites/items3d');
const ids = process.argv.slice(2).length
  ? process.argv.slice(2)
  : readdirSync(resolve(ROOT, 'src/assets/sprites/items'))
      .filter((f) => f.endsWith('.svg'))
      .map((f) => f.slice(0, -4))
      .sort();

const port = await new Promise((res) => {
  const s = createServer().listen(0, '127.0.0.1', () => {
    const p = s.address().port;
    s.close(() => res(p));
  });
});
const vite = spawnTracked(
  resolve(ROOT, 'node_modules/.bin/vite'),
  [
    '--config',
    resolve(ROOT, 'tests/e2e/vite.frozen.config.mjs'),
    '--port',
    String(port),
    '--strictPort',
    '--host',
    '127.0.0.1',
  ],
  { cwd: ROOT, stdio: 'ignore' },
);
let chrome;
try {
  const url = `http://127.0.0.1:${port}/src/render/three/bake/bake.html`;
  for (let i = 0; i < 300; i++) {
    try {
      if ((await fetch(url)).ok) break;
    } catch {
      /* not up */
    }
    await sleep(200);
  }
  chrome = await launchChrome({ width: 256, height: 256 });
  await chrome.send('Page.enable');
  await chrome.send('Page.navigate', { url });
  for (
    let i = 0;
    i < 300 && !(await chrome.eval('window.bakeReady === true').catch(() => false));
    i++
  )
    await sleep(200);
  mkdirSync(OUT, { recursive: true });
  const missing = [];
  for (const id of ids) {
    for (const [size, suffix] of [
      [64, ''],
      [128, '@2x'],
    ]) {
      const data = await chrome.eval(`window.bakeIcon(${JSON.stringify(id)}, ${size})`, {
        timeoutMs: 60e3,
      });
      if (!data) {
        missing.push(id);
        break;
      }
      writeFileSync(resolve(OUT, `${id}${suffix}.png`), Buffer.from(data.split(',')[1], 'base64'));
    }
  }
  console.log(`baked ${ids.length - missing.length}/${ids.length} icons to ${OUT}`);
  if (missing.length) console.log('no model (keep SVG):', missing.join(', '));
} finally {
  await chrome?.close();
  killChild(vite);
}
process.exit(0);

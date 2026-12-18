/* global console, fetch */
// Renders the realistic-rig two frames 1 s apart (ambient motion) on a phone viewport. Run: E2E_CPU_SHARE=8 E2E_NO_SPLIT=1 node src/render/three/bake/ambient.mjs [outdir]
import { writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import process from 'node:process';
import { Buffer } from 'node:buffer';
import { launchChrome, killChild, spawnTracked, sleep } from '../../../../tests/e2e/cdp.mjs';

const ROOT = resolve(fileURLToPath(import.meta.url), '../../../../..');
const out = process.argv[2] ?? '/tmp/shots';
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
  const url = `http://127.0.0.1:${port}/src/render/three/bake/scene.html`;
  for (let i = 0; i < 300; i++) {
    try {
      if ((await fetch(url)).ok) break;
    } catch {
      /* not up */
    }
    await sleep(200);
  }
  chrome = await launchChrome({ width: 1300, height: 900 });
  await chrome.send('Page.enable');
  await chrome.send('Page.navigate', { url });
  for (
    let i = 0;
    i < 300 && !(await chrome.eval('window.sceneReady === true').catch(() => false));
    i++
  )
    await sleep(200);
  for (const v of [1, 2]) {
    const a = await chrome.eval(`window.renderScene('after', 390, 844, ${v}, true, 1)`, {
      timeoutMs: 180e3,
    });
    const b = await chrome.eval('window.shot2');
    console.log('stats', JSON.stringify(await chrome.eval('window.drawStats')));
    writeFileSync(`${out}/ambient-${v}-a.png`, Buffer.from(a.split(',')[1], 'base64'));
    writeFileSync(`${out}/ambient-${v}-b.png`, Buffer.from(b.split(',')[1], 'base64'));
  }
} finally {
  await chrome?.close();
  killChild(vite);
}
process.exit(0);

/* global console, fetch */
// Renders the realistic-rig turnaround sheet. Run: E2E_CPU_SHARE=8 E2E_NO_SPLIT=1 node src/render/three/bake/turnaround.mjs [out.png] [classic]
import { writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import process from 'node:process';
import { Buffer } from 'node:buffer';
import { launchChrome, killChild, spawnTracked, sleep } from '../../../../tests/e2e/cdp.mjs';

const ROOT = resolve(fileURLToPath(import.meta.url), '../../../../..');
const out = process.argv[2] ?? '/tmp/shots/creatures3d.png';
const states = process.argv[3] ?? 'idle,attack';
const tt = Number(process.argv[4] ?? 0.32);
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
  const url = `http://127.0.0.1:${port}/src/render/three/bake/creatures.html`;
  for (let i = 0; i < 300; i++) {
    try {
      if ((await fetch(url)).ok) break;
    } catch {
      /* not up */
    }
    await sleep(200);
  }
  chrome = await launchChrome({ width: 400, height: 300 });
  await chrome.send('Page.enable');
  await chrome.send('Page.navigate', { url });
  for (
    let i = 0;
    i < 300 && !(await chrome.eval('window.turnReady === true').catch(() => false));
    i++
  )
    await sleep(200);
  const data = await chrome.eval(
    `window.renderCreatures(${JSON.stringify(states.split(','))}, ${tt})`,
    { timeoutMs: 120e3 },
  );
  console.log(JSON.stringify(await chrome.eval('window.creatureStats')));
  writeFileSync(out, Buffer.from(data.split(',')[1], 'base64'));
  console.log('wrote', out);
} finally {
  await chrome?.close();
  killChild(vite);
}
process.exit(0);

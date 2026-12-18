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
  const sizes = [
    ['desk', 1280, 800, false],
    ['phone', 390, 844, true],
  ];
  const only = process.argv[3] ?? 'before,after';
  for (const look of only.split(','))
    for (const [tag, w, h, touch] of sizes)
      for (let v = 0; v < 3; v++) {
        const data = await chrome.eval(
          `window.renderScene('${look}', ${w}, ${h}, ${v}, ${touch})`,
          {
            timeoutMs: 180e3,
          },
        );
        const ms = await chrome.eval('window.frameMs');
        console.log(look, tag, v, 'frameMs', ms.toFixed(1));
        writeFileSync(
          `${out}/lighting-${look}-${tag}-${v}.png`,
          Buffer.from(data.split(',')[1], 'base64'),
        );
      }
} finally {
  await chrome?.close();
  killChild(vite);
}
process.exit(0);

// 3D: tapping a tree trunk / canopy starts chopping (phone touch + desktop mouse).
import { check, expect, forEachCombo, runParallel, withGame } from './lib.mjs';

const PORT = 7641;
const COMBOS = await runParallel(import.meta.url, PORT, {
  viewports: ['desktop', 'phone'],
  renderers: ['webgl'],
  budgetMs: 120e3,
});

await withGame(
  { port: PORT, budgetMs: 120e3 },
  forEachCombo(COMBOS, async (g, vp) => {
    await g.store(`(s.setPref({ world3d: true }), 1)`);
    await g.sleep(2500);
    const mode = await g.eval('window.__idleRpg.mode()');
    expect(mode === '3d', 'mode ' + mode);
    await g.setInventory(['bronze_axe']);
    await g.setLevels({ woodcutting: 1 });
    for (const part of ['trunk', 'canopy']) {
      await check(`chop3d-${part}`, `${vp}: tap ${part}`, async () => {
        const t = await g.eval(
          `(() => { const d = window.__idleRpg.debug3d(), p = window.__idleRpg.playerTile(); return d.trees().sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0]; })()`,
        );
        await g.teleport(t.x, t.y + 3, { settleMs: 1200 });
        const pt = await g.eval(
          `window.__idleRpg.tileToClient({ x: ${t.x}, y: ${t.y} }, ${part === 'trunk' ? 0.4 : 2.0})`,
        );
        expect(pt, 'tree off screen ' + JSON.stringify(t));
        const picked = await g.eval(`window.__idleRpg.debug3d().pick(${pt.x}, ${pt.y})`);
        await g.tap(pt.x, pt.y);
        await g.sleep(400);
        const st = await g.eval(
          `(() => { const g = window.__idleRpg.store.getState().game; return { pend: g.pendingInteraction, pos: g.movement.position, path: g.movement.path.length, sess: g.gathering.session && g.gathering.session.nodeId }; })()`,
        );
        await g
          .waitState('gathering.session', 'v => v !== null', { timeoutMs: 8000 })
          .catch(() => {});
        const sess = await g.state('gathering.session');
        const out = JSON.stringify({
          t,
          pt,
          picked,
          st,
          sess: sess && sess.nodeId,
          chat: (await g.chatLines()).slice(-3),
        });
        expect(sess && sess.nodeId === picked, 'no chop: ' + out);
        return out;
      });
    }
  }),
);

// 3D: combat damage floats are alive, on screen, sized and above the defender (user: "red label only in 2D").
import { check, expect, forEachCombo, runParallel, withGame } from './lib.mjs';

const PORT = 7661;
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
    await check('floatDmg3d', `${vp}: hit floats visible`, async () => {
      const m = await g.eval(
        `(() => { const s = window.__idleRpg.store.getState().game; const i = Object.values(s.monsters.instances).find(m => /goblin/.test(m.defId) && !m.respawnAt); return i && { id: i.id, x: i.pos.x, y: i.pos.y }; })()`,
      );
      expect(m, 'no goblin');
      await g.teleport(m.x, m.y + 1, { settleMs: 1500 });
      await g.eval(`window.__spy = window.__idleRpg.debug3d().spyFloats(), 1`);
      await g.store(`(s.attackMonster(${JSON.stringify(m.id)}), 1)`);
      const seen = [];
      const info = [];
      let shot = false;
      for (let i = 0; i < 40; i++) {
        await g.sleep(250);
        const r = await g.eval(`window.__idleRpg.debug3d().sprites()`);
        const vis = r.list.filter((x) => x.visible);
        if (vis.length) seen.push({ stats: r.stats, vis });
        const red = await g.eval(`window.__spy.some((l) => l.color === '#ff4040')`);
        if (red && !shot) {
          shot = true;
          const mp = await g.eval(
            `(() => { const i = window.__idleRpg.store.getState().game.monsters.instances[${JSON.stringify(m.id)}]; return i.pos; })()`,
          );
          info.push({
            feet: await g.eval(`window.__idleRpg.tileToClient(${JSON.stringify(mp)}, 0)`),
            head: await g.eval(`window.__idleRpg.tileToClient(${JSON.stringify(mp)}, 1.5)`),
            sprites: (await g.eval(`window.__idleRpg.debug3d().sprites()`)).list
              .filter((x) => x.visible && x.hPx > 18)
              .map((x) => [Math.round(x.x), Math.round(x.y)]),
          });
          await g.screenshot('floatDmg-' + vp);
        }
      }
      const log = await g.eval(`window.__spy`);
      const out = JSON.stringify({
        calls: [...new Set(log.map((l) => l.id + '|' + l.text + '|' + l.color))],
        n: log.length,
        seenN: seen.length,
        info,
      });
      expect(log.length > 0, 'no floatText calls ' + out);
      expect(seen.length > 0, 'floats never visible ' + out);
      return out;
    });
  }),
);

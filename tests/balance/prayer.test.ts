import { it } from 'vitest';
import { xpForLevel } from '@core/progression';
import { maxHit } from '@features/combat';
import { PRAYERS, BONE_XP } from '@features/skills/prayer';

// OSRS drain: 1 point per (2*bonus+60)/effect ticks. effect: 1 (L1-7 tier), 6 (L10-16), 2 (Rapid Heal, Protect Item)
const OSRS: Record<string, number> = {
  stone_ward: 1,
  oak_arm: 1,
  keen_edge: 1,
  iron_ward: 6,
  ironbark_arm: 6,
  razor_edge: 6,
  quick_mend: 2,
  keepsake: 2,
};
const bx = (id: string): number => BONE_XP[id] ?? 1;
it('prayer balance', () => {
  const out: string[] = [];
  out.push(
    'id L cur/s(pts/tick) | secs at prayer lvl 1/10/25/43 | OSRS pts/tick, secs at 1/10/25/43',
  );
  for (const p of PRAYERS) {
    const o = (OSRS[p.id] ?? 1) / 60;
    const f = (d: number) => [1, 10, 25, 43].map((l) => Math.round((l / d) * 0.6)).join('/');
    out.push(
      `${p.id} L${p.level} ${p.drainPerTick} | ${f(p.drainPerTick)} | ${o.toFixed(4)} | ${f(o)}`,
    );
  }
  out.push('bones to reach level (from previous level start, from 0 xp)');
  for (const l of [4, 7, 10, 16, 22, 25, 43]) {
    const xp = xpForLevel(l);
    out.push(
      `L${l} xp ${xp}: bones ${Math.ceil(xp / bx('bones'))} wolf ${Math.ceil(xp / bx('wolf_bones'))} big ${Math.ceil(xp / bx('big_bones'))}`,
    );
  }
  out.push('maxHit str 1/10/30, bonus 0/10/30: base, +5%, +10%');
  for (const s of [1, 10, 30])
    for (const b of [0, 10, 30]) {
      const lv = { attack: 1, strength: s, defence: 1, hitpoints: 10 } as never;
      const bo = { attack: 0, meleeStrength: b, defence: 0 } as never;
      out.push(
        `str ${s} bonus ${b}: ${maxHit(lv, bo)} / ${maxHit(lv, bo, 1.05)} / ${maxHit(lv, bo, 1.1)}`,
      );
    }
  console.log(out.join('\n'));
});

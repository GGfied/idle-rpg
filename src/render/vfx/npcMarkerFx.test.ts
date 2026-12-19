/* eslint-disable @typescript-eslint/no-explicit-any -- hand-rolled Phaser fakes */
import { describe, expect, it, vi } from 'vitest';
import { bobAmplitude, createNpcMarkerFx } from './npcMarkerFx';
import { LIMITS_DESKTOP, LIMITS_MOBILE } from './data';
import type { VfxMode } from './types';

function make(mode: VfxMode = 'on') {
  const objs: any[] = [];
  const tweens: any[] = [];
  const mk = (kind: string) => {
    const o: any = { kind, visible: true, destroyed: false, text: '', y: 0 };
    for (const m of ['setOrigin', 'setFontSize', 'setPosition', 'setDisplaySize']) o[m] = () => o;
    o.setTexture = (k: string) => ((o.texture = k), o);
    o.setVisible = (v: boolean) => ((o.visible = v), o);
    o.setText = (t: string) => ((o.text = t), o);
    o.destroy = () => (o.destroyed = true);
    objs.push(o);
    return o;
  };
  const have = new Set<string>();
  const waiting = new Map<string, () => void>();
  const pending: (() => void)[] = [];
  const scene: any = {
    cameras: { main: { zoom: 1 } },
    events: { on: vi.fn(), off: vi.fn() },
    textures: {
      exists: (k: string) => have.has(k),
      once: (e: string, cb: () => void) => waiting.set(e.replace('addtexture-', ''), cb),
      addBase64: (k: string) => pending.push(() => (have.add(k), waiting.get(k)?.())),
    },
    add: { image: () => mk('image') },
    tweens: {
      add: (cfg: any) => {
        const t = { cfg, remove: vi.fn() };
        tweens.push(t);
        return t;
      },
    },
  };
  const state = { mode };
  const fx = createNpcMarkerFx(scene, { iconPx: 22, mode: () => state.mode });
  const handlers: Record<string, () => void> = {};
  const container: any = {
    add: vi.fn(),
    once: (e: string, cb: () => void) => (handlers[e] = cb),
  };
  const flush = () => pending.splice(0).forEach((f) => f());
  return { flush, fx, objs, tweens, container, handlers, state };
}

describe('npc marker', () => {
  it('bob amplitude: full on, half reduced, none off', () => {
    expect([bobAmplitude('on', 4), bobAmplitude('reduced', 4), bobAmplitude('off', 4)]).toEqual([
      4, 2, 0,
    ]);
  });
  it('size is 22 desktop / 20 phone', () => {
    expect([LIMITS_DESKTOP.npcMarkerPx, LIMITS_MOBILE.npcMarkerPx]).toEqual([22, 20]);
  });
  it('sets, swaps and clears', () => {
    const m = make();
    const t = { container: m.container };
    m.fx.set(t, 'questAvailable');
    expect(m.objs).toHaveLength(1);
    expect(m.objs[0].visible).toBe(false); // texture still decoding
    m.flush();
    expect(m.objs[0].visible).toBe(true);
    expect(m.objs[0].texture).toBe('npcmarker_questAvailable');
    m.fx.set(t, 'questAvailable'); // same kind: no churn
    expect(m.objs).toHaveLength(1);
    m.fx.set(t, 'questHandIn');
    expect(m.objs[0].destroyed).toBe(true);
    m.flush();
    expect(m.objs[1].texture).toBe('npcmarker_questHandIn');
    m.fx.set(t, null);
    expect(m.objs[1].destroyed).toBe(true);
    m.fx.set(t, null); // clearing nothing is fine
  });
  it('bob follows the motion mode and refresh', () => {
    const m = make('on');
    m.fx.set({ container: m.container }, 'questAvailable');
    m.flush();
    expect(m.tweens).toHaveLength(1);
    const full = m.tweens[0].cfg.y;
    m.state.mode = 'reduced';
    m.fx.refresh();
    expect(m.tweens[0].remove).toHaveBeenCalled();
    expect(m.tweens[1].cfg.y).toBeGreaterThan(full); // smaller swing (y is negative)
    m.state.mode = 'off';
    m.fx.refresh();
    expect(m.tweens).toHaveLength(2); // static, still visible
    expect(m.objs[0].visible).toBe(true);
  });
  it('cleans up when the container is destroyed and on destroy()', () => {
    const m = make();
    m.fx.set({ container: m.container }, 'questHandIn');
    m.flush();
    m.handlers.destroy!();
    expect(m.tweens[0].remove).toHaveBeenCalled();
    const m2 = make();
    m2.fx.set({ container: m2.container }, 'questHandIn');
    m2.fx.destroy();
    expect(m2.objs[0].destroyed).toBe(true);
  });
});

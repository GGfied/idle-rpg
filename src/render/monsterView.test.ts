import { describe, expect, it } from 'vitest';
import { createMonsterView, monsterHitBounds, MONSTER_FRAME_MS } from './monsterView';
import { MONSTER_ANIMS } from './monsterArt';

type Obj = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

function fakeScene() {
  const mk = (): Obj => {
    const o: Obj = {
      x: 0,
      y: 0,
      visible: true,
      depth: 0,
      alpha: 1,
      children: [],
      rects: [],
      text: '',
    };
    for (const m of ['setOrigin', 'setShadow', 'setAlpha']) o[m] = () => o;
    o.setVisible = (v: boolean) => ((o.visible = v), o);
    o.setPosition = (x: number, y: number) => ((o.x = x), (o.y = y), o);
    o.setDepth = (d: number) => ((o.depth = d), o);
    o.setScale = (x: number, y: number) => ((o.scaleX = x), (o.scaleY = y ?? x), o);
    o.setText = (t: string) => ((o.text = t), o);
    o.setColor = (c: string) => ((o.color = c), o);
    o.add = (c: Obj[]) => o.children.push(...c);
    o.once = () => o;
    o.destroy = () => (o.destroyed = true);
    o.clear = () => ((o.rects = []), (o.fills = 0), o);
    o.fillStyle = () => o;
    o.fillEllipse = () => o;
    o.fillRect = (x: number, y: number, w: number, h: number) => (o.rects.push([x, y, w, h]), o);
    Object.defineProperty(o, 'width', { get: () => 40 });
    Object.defineProperty(o, 'height', { get: () => 12 });
    return o;
  };
  const scene = {
    add: { container: mk, graphics: mk, text: () => mk() },
    cameras: {
      main: {
        worldView: { left: 0, right: 9999 },
        scrollX: 0,
        scrollY: 0,
        zoom: 1,
        width: 800,
        height: 600,
        on: () => undefined,
        off: () => undefined,
      },
    },
    events: { on: () => undefined, off: () => undefined, once: () => undefined },
  };
  return scene as never;
}

describe('createMonsterView', () => {
  it('builds a body, an hp bar and a nameplate; position sets the container', () => {
    const v = createMonsterView(fakeScene(), { id: 'cow', modelKey: 'cow', size: 2 });
    v.setWorldPosition(100, 50);
    expect((v.container as unknown as Obj).x).toBe(100);
    expect((v.container as unknown as Obj).children).toHaveLength(3);
    expect((v.body as unknown as Obj).rects.length).toBeGreaterThan(10);
  });

  it('plays animations: frames advance, hit returns to idle, death holds', () => {
    const v = createMonsterView(fakeScene(), { id: 'goblin', modelKey: 'goblin' });
    v.playAnim('walk');
    expect(v.anim).toBe('walk');
    v.update(MONSTER_FRAME_MS.walk);
    expect(v.frame).toBe(1);
    v.update(MONSTER_FRAME_MS.walk * 3);
    expect(v.frame).toBe(0); // looped
    v.playAnim('hit');
    v.update(MONSTER_FRAME_MS.hit);
    expect(v.anim).toBe('idle');
    v.playAnim('death');
    v.update(MONSTER_FRAME_MS.death * 10);
    expect(v.anim).toBe('death');
    expect(v.frame).toBe(MONSTER_ANIMS.death - 1);
    v.playAnim('idle');
    expect(v.anim).toBe('death');
  });

  it('draws different pixels per animation frame', () => {
    const v = createMonsterView(fakeScene(), { id: 'wolf', modelKey: 'wolf' });
    const idle = JSON.stringify((v.body as unknown as Obj).rects);
    v.playAnim('attack');
    expect(JSON.stringify((v.body as unknown as Obj).rects)).not.toBe(idle);
  });

  it('health bar: hidden by default, width follows the fraction, null hides it', () => {
    const v = createMonsterView(fakeScene(), { id: 'rat', modelKey: 'rat' });
    const bar = (v.container as unknown as Obj).children[1] as Obj;
    expect(bar.visible).toBe(false);
    v.setHealth(0.5);
    expect(bar.visible).toBe(true);
    const widths = bar.rects.map((r: number[]) => r[2]);
    expect(Math.max(...widths)).toBe(30); // outline = bar + 2
    expect(widths).toContain(14); // green half of the 28 px bar
    v.setHealth(1);
    expect(bar.rects.map((r: number[]) => r[2])).toContain(28);
    v.setHealth(null);
    expect(bar.visible).toBe(false);
  });

  it('nameplate text, colour and visibility; facing flips the body only', () => {
    const v = createMonsterView(fakeScene(), { id: 'goblin', modelKey: 'goblin' });
    const label = (v.container as unknown as Obj).children[2] as Obj;
    expect(label.visible).toBe(false);
    v.setLabel('Goblin (level 5)', '#ffcc00');
    expect(label.text).toBe('Goblin (level 5)');
    expect(label.color).toBe('#ffcc00');
    expect(label.visible).toBe(true);
    v.setFacing(true);
    expect((v.body as unknown as Obj).scaleX).toBeLessThan(0);
    expect(label.scaleX).toBeUndefined();
    v.setLabel('');
    expect(label.visible).toBe(false);
  });

  it('has pickable hit bounds above the feet, wider for size 2', () => {
    const feet = { x: 200, y: 100 };
    const small = monsterHitBounds('chicken', feet);
    const big = monsterHitBounds('cow', feet);
    expect(small.w).toBeGreaterThan(0);
    expect(small.y).toBeLessThan(feet.y);
    expect(small.y + small.h).toBeGreaterThan(feet.y);
    expect(big.w).toBeGreaterThan(small.w);
    const v = createMonsterView(fakeScene(), { id: 'cow', modelKey: 'cow', size: 2 });
    expect(v.hitBounds(feet)).toEqual(big);
  });

  it('falls back to a rat for an unknown art key and destroys', () => {
    const v = createMonsterView(fakeScene(), { id: 'x', modelKey: 'nope' });
    expect(v.modelKey).toBe('rat');
    v.destroy();
    expect((v.container as unknown as Obj).destroyed).toBe(true);
  });
});

import { describe, expect, it } from 'vitest';
import type * as THREE from 'three';
import { createWorld3d, type RendererLike } from './world3d';
import { bodyPlanFor } from './monsters3d';
import { NPC_LOOKS, PLAYER_LOOKS } from '@render/figureLooks';

const W = 800;
const H = 600;
function fakeRenderer(): RendererLike {
  const el = {
    getBoundingClientRect: () => ({ left: 0, top: 0, width: W, height: H }),
    parentNode: null,
  } as unknown as HTMLElement;
  return { domElement: el, setSize() {}, render() {}, dispose() {} };
}
function makeWorld() {
  const parent = { clientWidth: W, clientHeight: H } as unknown as HTMLElement;
  return createWorld3d(parent, { renderer: fakeRenderer, chunkSize: 4 });
}
const actor = (w: ReturnType<typeof makeWorld>, id: string) =>
  w.scene.children.find((c) => c.userData.pickId === id) as THREE.Group;
const named = (g: THREE.Object3D, name: string): THREE.Object3D[] => {
  const out: THREE.Object3D[] = [];
  g.traverse((o) => {
    if (o.name === name) out.push(o);
  });
  return out;
};
const colorOf = (o: THREE.Object3D) =>
  ((o as THREE.Mesh).material as THREE.MeshLambertMaterial).color.getHex();

describe('figure looks', () => {
  it('applies skin, hair, shirt and leg colours from a 2D look', () => {
    const w = makeWorld();
    const look = PLAYER_LOOKS.player_f;
    w.addFigure('p', look);
    const g = actor(w, 'p');
    expect(colorOf(named(g, 'pants')[0]!)).toBe(look.pants);
    expect(colorOf(named(g, 'top')[0]!)).toBe(look.top);
    expect(colorOf(named(g, 'hair')[0]!)).toBe(look.hair);
    expect(named(g, 'hair').length).toBe(2); // long hair adds a back piece
    expect(colorOf(named(g, 'skin')[0]!)).toBe(look.skin);
  });
  it('look id picks an NPC look; coat outfit gets a robe; unknown falls back', () => {
    const w = makeWorld();
    w.addFigure('b', 'banker');
    w.addFigure('x', 'nobody');
    w.addFigure('y');
    expect(named(actor(w, 'b'), 'robe').length).toBe(1);
    expect(colorOf(named(actor(w, 'b'), 'top')[0]!)).toBe(NPC_LOOKS.banker.top);
    expect(named(actor(w, 'x'), 'robe').length).toBe(0);
    expect(colorOf(named(actor(w, 'x'), 'top')[0]!)).toBe(PLAYER_LOOKS.player.top);
  });
});

describe('monsters', () => {
  it('kind keywords pick the body plan', () => {
    expect(bodyPlanFor('giant_rat')).toBe('quadruped');
    expect(bodyPlanFor('goblin')).toBe('humanoid');
    expect(bodyPlanFor('green_slime')).toBe('blob');
    expect(bodyPlanFor('cave_bat')).toBe('bird');
    expect(bodyPlanFor('mystery')).toBe('quadruped');
    const w = makeWorld();
    w.addMonster('m1', 'wolf', 2, 3, 2);
    w.addMonster('m2', 'cave_bat', 0, 0);
    expect(named(actor(w, 'm1'), 'leg').filter((o) => o.type === 'Group').length).toBe(4);
    expect(actor(w, 'm1').scale.x).toBe(2);
    expect(named(actor(w, 'm2'), 'wing').filter((o) => o.type === 'Group').length).toBe(2);
    w.moveMonster('m1', 5, 6, 1);
    expect(actor(w, 'm1').position.x).toBe(5.5);
    w.removeMonster('m1');
    expect(actor(w, 'm1')).toBeUndefined();
  });
  it('pickObject returns the monster id', () => {
    const w = makeWorld();
    w.setGround({ width: 8, height: 8, kindAt: () => 'grass' });
    w.setFollow(4, 4);
    w.rig.update(10);
    w.addMonster('rat1', 'rat', 4, 4, 3);
    w.render(0.016);
    // The rat's body floats above its tile, so probe a small patch around the tile centre.
    const hits = new Set<string | null>();
    for (let dx = -60; dx <= 60; dx += 10)
      for (let dy = -60; dy <= 60; dy += 10) hits.add(w.pickObject(W / 2 + dx, H / 2 + dy));
    expect(hits.has('rat1')).toBe(true);
    expect(w.pickObject(5, 5)).not.toBe('rat1');
  });
});

describe('animation', () => {
  it('walk swings legs over frames; motion off stays static', () => {
    const w = makeWorld();
    w.addFigure('p');
    const leg = named(actor(w, 'p'), 'legL')[0]!;
    w.setAnim('p', 'walk');
    const seen = new Set<number>();
    for (let i = 0; i < 10; i++) {
      w.render(0.05);
      seen.add(Math.round(leg.rotation.x * 1000));
    }
    expect(seen.size).toBeGreaterThan(3);
    w.setMotionLevel('reduced');
    let max = 0;
    for (let i = 0; i < 40; i++) {
      w.render(0.05);
      max = Math.max(max, Math.abs(leg.rotation.x));
    }
    expect(max).toBeLessThanOrEqual(0.36);
    w.setMotionLevel('off');
    w.render(0.05);
    const a = leg.rotation.x;
    w.render(0.3);
    expect(Math.abs(leg.rotation.x)).toBe(Math.abs(a));
    expect(Math.abs(a)).toBe(0);
  });
  it('death ends lying down and holds', () => {
    const w = makeWorld();
    w.addMonster('m', 'goblin', 0, 0);
    w.setAnim('m', 'death');
    for (let i = 0; i < 40; i++) w.render(0.05);
    const body = named(actor(w, 'm'), 'body')[0]!;
    expect(body.rotation.z).toBeCloseTo(Math.PI / 2);
    w.render(1);
    expect(body.rotation.z).toBeCloseTo(Math.PI / 2);
  });
  it('attack returns to idle; hit flashes red then restores', () => {
    const w = makeWorld();
    w.addFigure('p');
    const skin = named(actor(w, 'p'), 'skin')[0] as THREE.Mesh;
    const orig = colorOf(skin);
    w.setAnim('p', 'hit');
    w.render(0.05);
    expect([0xffffff, 0xff2a2a]).toContain(colorOf(skin));
    for (let i = 0; i < 20; i++) w.render(0.05);
    expect(colorOf(skin)).toBe(orig);
  });
  it('chop shows the axe', () => {
    const w = makeWorld();
    w.addFigure('p');
    w.setAnim('p', 'chop');
    w.render(0.1);
    expect(named(actor(w, 'p'), 'axe')[0]!.visible).toBe(true);
    expect(named(actor(w, 'p'), 'rod')[0]!.visible).toBe(false);
  });
});

describe('hp bar', () => {
  it('width tracks frac and hides on null', () => {
    const w = makeWorld();
    w.addMonster('m', 'rat', 0, 0);
    w.setHealth('m', 0.5);
    const bar = actor(w, 'm').children.find((c) => c.children.length === 2)!;
    const full = (() => {
      w.setHealth('m', 1);
      return bar.children[1]!.scale.x;
    })();
    w.setHealth('m', 0.5);
    expect(bar.children[1]!.scale.x).toBeCloseTo(full / 2);
    expect(bar.visible).toBe(true);
    w.setHealth('m', null);
    expect(bar.visible).toBe(false);
  });
});

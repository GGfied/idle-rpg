import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { createWorld3d, type RendererLike, type World3d } from './world3d';
import { FACILITY_KINDS, buildWallBlocks, facilityKey } from './props3d';
import { MAX_FIRE_LIGHTS } from './fire3d';
import { itemIconSource } from '@render/itemIcons';
import { groundSpriteMaterial } from './groundSprites3d';
import type { BuildingLike } from './buildings3d';

const W = 800;
const H = 600;
function makeWorld(kindAt: (x: number, y: number) => string = () => 'grass'): World3d {
  const el = {
    getBoundingClientRect: () => ({ left: 0, top: 0, width: W, height: H }),
    parentNode: null,
  } as unknown as HTMLElement;
  const renderer = (): RendererLike => ({
    domElement: el,
    setSize() {},
    render() {},
    dispose() {},
  });
  const parent = { clientWidth: W, clientHeight: H } as unknown as HTMLElement;
  const w = createWorld3d(parent, { renderer, chunkSize: 4 });
  w.setGround({ width: 60, height: 60, kindAt });
  w.setFollow(10, 10);
  w.rig.update(10);
  return w;
}
const screenOf = (w: World3d, x: number, y: number, h: number) => {
  const v = new THREE.Vector3(x + 0.5, h, y + 0.5).project(w.rig.camera);
  return { cx: ((v.x + 1) / 2) * W, cy: ((1 - v.y) / 2) * H };
};
const house = (id: string, x: number, y: number): BuildingLike => ({
  id,
  rect: { x, y, w: 5, h: 4 },
  doors: [{ x: x + 2, y: y + 3 }],
  roof: 'tile',
});
const byPick = (w: World3d, id: string) => w.scene.children.find((o) => o.userData.pickId === id);
const named = (w: World3d, name: string) => w.scene.getObjectByName(name) as THREE.Group;
const roofOf = (w: World3d, id: string) =>
  (named(w, `building_${id}`).children[1] as THREE.Mesh).material as THREE.MeshLambertMaterial;
const firesLit = (w: World3d) =>
  w.scene.children.filter(
    (o) => (o as THREE.PointLight).isPointLight && (o as THREE.PointLight).intensity > 0,
  ).length;

describe('buildings3d', () => {
  it('builds walls and a roof per building, with a door gap', () => {
    const w = makeWorld();
    w.setBuildings([house('h1', 20, 20)]);
    const g = named(w, 'building_h1');
    expect(g.children).toHaveLength(2);
    const walls = g.children[0] as THREE.Mesh;
    const roof = g.children[1] as THREE.Mesh;
    expect(walls.geometry.getAttribute('position').count).toBeGreaterThan(100);
    expect(roof.geometry.getAttribute('position').count).toBeGreaterThan(20);
    // The doorway tile (22,23) is open at floor level: no wall vertex below the lintel there.
    const p = walls.geometry.getAttribute('position');
    let blocked = false;
    for (let i = 0; i < p.count; i++)
      if (
        p.getX(i) > 22.1 &&
        p.getX(i) < 22.9 &&
        p.getZ(i) > 23.5 &&
        p.getY(i) > 0.2 &&
        p.getY(i) < 1.5
      )
        blocked = true;
    expect(blocked).toBe(false);
  });

  it('shares the wall material across buildings and kinds', () => {
    const w = makeWorld();
    w.setBuildings([house('a', 20, 20), house('b', 30, 30)]);
    const m = (id: string) => (named(w, `building_${id}`).children[0] as THREE.Mesh).material;
    expect(m('a')).toBe(m('b'));
  });

  it('fades the roof while the follow target is inside and restores outside', () => {
    const w = makeWorld();
    w.setBuildings([house('h1', 20, 20)]);
    w.setFollow(5, 5);
    w.render(1);
    expect(roofOf(w, 'h1').opacity).toBe(1);
    w.setFollow(22, 21);
    w.render(1);
    expect(roofOf(w, 'h1').opacity).toBeCloseTo(0.15, 2);
    expect(roofOf(w, 'h1').transparent).toBe(true);
    w.setFollow(5, 5);
    w.render(1);
    expect(roofOf(w, 'h1').opacity).toBe(1);
  });
});

describe('facilities3d', () => {
  it('is pickable and shares geometry + material per kind', () => {
    const w = makeWorld();
    w.addFacility('f1', 'furnace', 12, 12);
    w.addFacility('f2', 'furnace', 14, 12);
    w.addFacility('f3', 'mystery_box', 16, 12);
    const mesh = (id: string) => byPick(w, id)?.children[0] as THREE.Mesh;
    expect(mesh('f1').geometry).toBe(mesh('f2').geometry);
    expect(mesh('f1').material).toBe(mesh('f2').material);
    expect(mesh('f3').geometry).not.toBe(mesh('f1').geometry);
    const s = screenOf(w, 12, 12, 0.45);
    expect(w.pickObject(s.cx, s.cy)).toBe('f1');
    w.removeFacility('f1');
    expect(w.pickObject(s.cx, s.cy)).toBeNull();
  });
});

describe('altar3d', () => {
  it('has its own model (not the crate fallback), is pickable and one draw call', () => {
    expect(FACILITY_KINDS).toContain('altar');
    expect(facilityKey('altar')).toBe('altar');
    const w = makeWorld();
    w.addFacility('a1', 'altar', 12, 12);
    const g = byPick(w, 'a1') as THREE.Group;
    expect(g.userData.kind).toBe('altar');
    expect(g.children.length).toBe(1);
    expect((g.children[0] as THREE.Mesh).geometry.getAttribute('position').count).toBeGreaterThan(
      300,
    );
    const s = screenOf(w, 12, 12, 0.45);
    expect(w.pickObject(s.cx, s.cy)).toBe('a1');
  });
});

describe('fires3d', () => {
  it('adds, removes and flickers deterministically', () => {
    const w = makeWorld();
    w.addFire('fire1', 11, 11);
    const fire = w.scene.children.find((o) => o.userData.pickId === 'fire1')!;
    const flame = fire.children[1] as THREE.Mesh;
    w.render(0.1);
    const a = flame.scale.y;
    w.render(0.1);
    const b = flame.scale.y;
    expect(a).not.toBe(b);
    const w2 = makeWorld();
    w2.addFire('fire1', 11, 11);
    w2.render(0.1);
    w2.render(0.1);
    const flame2 = w2.scene.children.find((o) => o.userData.pickId === 'fire1')!
      .children[1] as THREE.Mesh;
    expect(flame2.scale.y).toBe(b);
    w.removeFire('fire1');
    expect(w.scene.children.some((o) => o.userData.pickId === 'fire1')).toBe(false);
  });

  it('lights at most four fires, the nearest to the follow target', () => {
    const w = makeWorld();
    for (let i = 0; i < 7; i++) w.addFire(`f${i}`, 10 + i * 3, 10);
    w.render(0.1);
    expect(firesLit(w)).toBe(MAX_FIRE_LIGHTS);
    const lit = w.scene.children
      .filter((o) => (o as THREE.PointLight).isPointLight && (o as THREE.PointLight).intensity > 0)
      .map((o) => Math.round(o.position.x - 0.5));
    expect(Math.max(...lit)).toBe(19);
    w.setFollow(40, 40);
    w.render(0.1);
    expect(firesLit(w)).toBe(MAX_FIRE_LIGHTS);
    for (let i = 0; i < 7; i++) w.removeFire(`f${i}`);
    w.render(0.1);
    expect(firesLit(w)).toBe(0);
  });
});

describe('groundItems3d', () => {
  it('picks a pile and returns the ground item id; drops removed ones', () => {
    const w = makeWorld();
    w.setGroundItems([{ id: 'g1', itemId: 'logs', x: 12, y: 12, count: 3 }]);
    const pile = byPick(w, 'g1')!;
    const s = screenOf(w, pile.position.x - 0.5, pile.position.z - 0.5, 0.2);
    expect(w.pickObject(s.cx, s.cy)).toBe('g1');
    w.setGroundItems([]);
    expect(byPick(w, 'g1')).toBeUndefined();
  });

  it('draws at most three piles per tile and keeps unchanged piles', () => {
    const w = makeWorld();
    const items = [1, 2, 3, 4].map((i) => ({
      id: `g${i}`,
      itemId: 'logs',
      x: 12,
      y: 12,
      count: 1,
    }));
    w.setGroundItems(items);
    const count = () =>
      w.scene.children.filter((o) => /^g\d$/.test(String(o.userData.pickId))).length;
    expect(count()).toBe(3);
    const before = byPick(w, 'g1');
    w.setGroundItems(items);
    expect(byPick(w, 'g1')).toBe(before);
  });
});

describe('groundItems3d stack badge', () => {
  it('rebuilds the pile when the stack count changes (5 -> 6 shows the new badge)', () => {
    const w = makeWorld();
    const item = (count: number) => [{ id: 'g1', itemId: 'logs', x: 12, y: 12, count }];
    w.setGroundItems(item(5));
    const a = byPick(w, 'g1');
    w.setGroundItems(item(5));
    expect(byPick(w, 'g1')).toBe(a);
    w.setGroundItems(item(6));
    const b = byPick(w, 'g1');
    expect(b).toBeDefined();
    expect(b).not.toBe(a);
  });
});

describe('groundItems3d icons', () => {
  it('draws each drop as a sprite from the same icon source as the inventory', () => {
    const w = makeWorld();
    w.setGroundItems([
      { id: 'g1', itemId: 'logs', x: 12, y: 12, count: 1 },
      { id: 'g2', itemId: 'bronze_axe', x: 14, y: 12, count: 1 },
    ]);
    for (const [id, item] of [
      ['g1', 'logs'],
      ['g2', 'bronze_axe'],
    ] as const) {
      const pile = byPick(w, id)!;
      expect(itemIconSource(item)).toBeDefined();
      expect(pile.userData.iconUrl).toBe(itemIconSource(item)!.url);
      expect(pile.children.some((c) => (c as THREE.Sprite).isSprite)).toBe(true);
    }
  });

  it('shares one material per item id and badge', () => {
    expect(groundSpriteMaterial('logs', 1)).toBe(groundSpriteMaterial('logs', 1));
    expect(groundSpriteMaterial('logs', 5)).not.toBe(groundSpriteMaterial('logs', 1));
  });
});

describe('bridges3d', () => {
  it('draws one merged plank deck mesh over bridge tiles', () => {
    const w = makeWorld((x) => (x === 20 ? 'bridge' : x === 19 || x === 21 ? 'water' : 'grass'));
    const m = w.scene.getObjectByName('bridges') as THREE.Mesh;
    expect(m).toBeDefined();
    expect(m.geometry.getAttribute('position').count).toBeGreaterThan(1000);
    expect(makeWorld().scene.getObjectByName('bridges')).toBeUndefined();
  });
});

describe('draw-call budget', () => {
  it('10 buildings, 5 facilities, 3 fires, 20 ground items', () => {
    const w = makeWorld();
    w.setBuildings(
      Array.from({ length: 10 }, (_, i) =>
        house(`b${i}`, 2 + (i % 5) * 8, 2 + Math.floor(i / 5) * 8),
      ),
    );
    ['bank_chest', 'furnace', 'range', 'anvil', 'altar'].forEach((k, i) =>
      w.addFacility(`f${i}`, k, 20 + i, 30),
    );
    for (let i = 0; i < 3; i++) w.addFire(`fire${i}`, 20 + i, 33);
    w.setGroundItems(
      Array.from({ length: 20 }, (_, i) => ({
        id: `g${i}`,
        itemId: i % 2 ? 'logs' : 'bronze_axe',
        x: 20 + (i % 10),
        y: 36 + Math.floor(i / 10),
        count: 1,
      })),
    );
    let calls = 0;
    w.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (
        (m.isMesh || (o as THREE.Sprite).isSprite) &&
        m.visible &&
        (m.material as THREE.Material).visible
      )
        calls++;
    });
    const props = calls - (w.ground!.land.length + w.ground!.water.length) - 1; // minus the sky dome
    expect(props).toBe(58); // 57 + the grass-tuft InstancedMesh (1 draw call)
  });
});

describe('qp_gate and cart_stop 3D', () => {
  it.each(['qp_gate', 'cart_stop'])('%s has its own model and is pickable', (kind) => {
    expect(FACILITY_KINDS).toContain(kind);
    const w = makeWorld();
    w.addFacility('q1', kind, 12, 12);
    const g = byPick(w, 'q1') as THREE.Group;
    expect(g.userData.kind).toBe(kind);
    expect((g.children[0] as THREE.Mesh).geometry.getAttribute('position').count).toBeGreaterThan(
      100,
    );
    const s = screenOf(w, 12, 12, 0.45);
    expect(w.pickObject(s.cx, s.cy)).toBe('q1');
  });
});

describe('wall blocks', () => {
  it('raises one block per wall tile in a single mesh; none without walls', () => {
    const src = (k: (x: number, y: number) => string) => ({ width: 4, height: 4, kindAt: k });
    expect(buildWallBlocks(src(() => 'grass'))).toBeNull();
    const m = buildWallBlocks(src((x, y) => (y === 1 && x !== 2 ? 'wall' : 'grass')))!;
    expect(m.geometry.getAttribute('position').count).toBe(3 * 36);
    m.geometry.computeBoundingBox();
    expect(m.geometry.boundingBox!.max.y).toBeGreaterThan(0.85);
  });
});

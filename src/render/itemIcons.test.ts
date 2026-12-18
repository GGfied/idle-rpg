import { describe, expect, it } from 'vitest';
import {
  itemIconSource,
  itemIconIds,
  itemIconUrl,
  itemSvgUrl,
  skillIconUrl,
  uiIconUrl,
} from './itemIcons';

// Ids hardcoded: render may not import features (dependency rules).
const WOODCUTTING_ITEM_IDS = [
  'logs',
  'oak_logs',
  'bronze_axe',
  'iron_axe',
  'copper_ore',
  'tin_ore',
  'iron_ore',
  'coal',
  'bronze_pickaxe',
  'iron_pickaxe',
  'steel_pickaxe',
  'raw_shrimp',
  'raw_anchovies',
  'raw_sardine',
  'raw_herring',
  'raw_trout',
  'raw_mackerel',
  'small_fishing_net',
  'fishing_rod',
  'fishing_bait',
  // firemaking + cooking
  'tinderbox',
  'ashes',
  'shrimps',
  'anchovies',
  'sardine',
  'herring',
  'trout',
  'mackerel',
  'burnt_fish',
  'raw_chicken',
  'raw_beef',
  'cooked_chicken',
  'cooked_beef',
  'burnt_meat',
  // monster drops
  'bones',
  'big_bones',
  'wolf_bones',
  'feather',
  'cowhide',
  'rat_tail',
  'spider_silk',
  'bat_wing',
  'boar_tusk',
  'wolf_pelt',
  'bandit_bandana',
  'bone_fragment',
  'goblin_charm',
  // smithing
  'bronze_bar',
  'iron_bar',
  'steel_bar',
  'hammer',
  // combat gear
  'bronze_dagger',
  'iron_dagger',
  'steel_dagger',
  'bronze_sword',
  'iron_sword',
  'steel_sword',
  'bronze_mace',
  'iron_mace',
  'steel_mace',
  'bronze_battleaxe',
  'iron_battleaxe',
  'steel_battleaxe',
  'bronze_helm',
  'iron_helm',
  'steel_helm',
  'bronze_platebody',
  'iron_platebody',
  'steel_platebody',
  'bronze_platelegs',
  'iron_platelegs',
  'steel_platelegs',
  'bronze_kiteshield',
  'iron_kiteshield',
  'steel_kiteshield',
  'leather_hood',
  'leather_body',
  'leather_chaps',
  'leather_gloves',
  'leather_boots',
  'wayfarers_cape',
];

describe('itemIconUrl', () => {
  it.each(WOODCUTTING_ITEM_IDS)('has an icon for %s', (id) => {
    expect(itemSvgUrl(id)).toMatch(/svg/);
  });
  it('returns distinct urls per id', () => {
    expect(new Set(WOODCUTTING_ITEM_IDS.map(itemIconUrl)).size).toBe(WOODCUTTING_ITEM_IDS.length);
  });
  it('returns undefined for unknown ids', () => {
    expect(itemIconUrl('nope')).toBeUndefined();
    expect(itemIconUrl('')).toBeUndefined();
  });
  it('has a bank ui icon and no unknown ui icon', () => {
    expect(uiIconUrl('bank')).toMatch(/svg/);
    expect(uiIconUrl('nope')).toBeUndefined();
  });
});

// Hardcoded: render may not import @core/progression data (keep in sync with SKILLS).
const SKILL_IDS = [
  'attack',
  'strength',
  'defence',
  'hitpoints',
  'ranged',
  'prayer',
  'magic',
  'cooking',
  'woodcutting',
  'fishing',
  'mining',
  'smithing',
  'crafting',
];

describe('skillIconUrl', () => {
  it.each(SKILL_IDS)('has an icon for %s', (id) => {
    expect(skillIconUrl(id)).toMatch(/svg/);
  });
  it('has a distinct url per skill', () => {
    expect(new Set(SKILL_IDS.map(skillIconUrl)).size).toBe(SKILL_IDS.length);
  });
  it('returns undefined for unknown ids', () => {
    expect(skillIconUrl('nope')).toBeUndefined();
    expect(skillIconUrl('')).toBeUndefined();
  });
});

// Discriminating checks: the URL for an id must lead to THAT id's own file, not just "some svg".
const rawFiles = (glob: Record<string, string>): Map<string, string> =>
  new Map(
    Object.entries(glob).map(([path, svg]) => [path.slice(path.lastIndexOf('/') + 1, -4), svg]),
  );
const ITEM_FILES = rawFiles(
  import.meta.glob('/src/assets/sprites/items/*.svg', {
    eager: true,
    query: '?raw',
    import: 'default',
  }) as Record<string, string>,
);
const SKILL_FILES = rawFiles(
  import.meta.glob('/src/assets/sprites/skills/*.svg', {
    eager: true,
    query: '?raw',
    import: 'default',
  }) as Record<string, string>,
);
const UI_FILES = rawFiles(
  import.meta.glob('/src/assets/sprites/ui/*.svg', {
    eager: true,
    query: '?raw',
    import: 'default',
  }) as Record<string, string>,
);

/** Each path's fill colour and shape: stable across Vite's data-URL minifying, quoting and encoding. */
const shapes = (svg: string): string[] =>
  [...svg.matchAll(/<path\b[^>]*>/g)].map((m) => {
    const tag = m[0];
    const attr = (name: string): string =>
      new RegExp(`\\s${name}=['"]([^'"]+)['"]`).exec(tag)?.[1] ?? '';
    return `${attr('fill').toLowerCase()}|${attr('d')}`;
  });

/** What the URL serves: the same drawing as the file for a data: URL, otherwise a link to that file. */
function leadsTo(url: string | undefined, id: string, svg: string): boolean {
  if (!url || shapes(svg).length === 0) return false;
  if (url.startsWith('data:')) {
    const body = url.slice(url.indexOf(',') + 1);
    const text = url.includes(';base64,') ? atob(body) : decodeURIComponent(body);
    return JSON.stringify(shapes(text)) === JSON.stringify(shapes(svg));
  }
  return url.endsWith(`/${id}.svg`) || url.includes(`/${id}.svg?`);
}

describe('icon urls lead to their own file', () => {
  it('the icon folders hold exactly the ids the tests know about', () => {
    expect([...ITEM_FILES.keys()].sort()).toEqual([...WOODCUTTING_ITEM_IDS].sort());
    expect([...SKILL_FILES.keys()].sort()).toEqual([...SKILL_IDS].sort());
    expect([...UI_FILES.keys()]).toEqual(['bank']);
  });
  it.each(WOODCUTTING_ITEM_IDS)('item %s', (id) => {
    expect(leadsTo(itemSvgUrl(id), id, ITEM_FILES.get(id) ?? '')).toBe(true);
  });
  it.each(SKILL_IDS)('skill %s', (id) => {
    expect(leadsTo(skillIconUrl(id), id, SKILL_FILES.get(id) ?? '')).toBe(true);
  });
  it('ui bank', () => {
    expect(leadsTo(uiIconUrl('bank'), 'bank', UI_FILES.get('bank') ?? '')).toBe(true);
  });
  it.each(['ban', 'ank', 'bank.svg', 'BANK', ' bank'])('ui name %j is not a partial match', (n) => {
    expect(uiIconUrl(n)).toBeUndefined();
  });
  it.each(['bronze', 'axe', 'LOGS', 'logs ', 'Logs'])(
    'item name %j is not a partial match',
    (n) => {
      expect(itemIconUrl(n)).toBeUndefined();
    },
  );
});

// Raw / cooked / burnt food must be told apart at a glance: each state is its own drawing.
const FOOD_STATES: Record<string, [string, string, string]> = {
  shrimp: ['raw_shrimp', 'shrimps', 'burnt_fish'],
  anchovies: ['raw_anchovies', 'anchovies', 'burnt_fish'],
  sardine: ['raw_sardine', 'sardine', 'burnt_fish'],
  herring: ['raw_herring', 'herring', 'burnt_fish'],
  trout: ['raw_trout', 'trout', 'burnt_fish'],
  mackerel: ['raw_mackerel', 'mackerel', 'burnt_fish'],
  chicken: ['raw_chicken', 'cooked_chicken', 'burnt_meat'],
  beef: ['raw_beef', 'cooked_beef', 'burnt_meat'],
};
/** Opaque pixels of an icon: sum of 'h<run>' widths over its path data. */
const opaquePixels = (svg: string): number =>
  [...svg.matchAll(/h(\d+)v1/g)].reduce((n, m) => n + Number(m[1]), 0);

describe('food states are visibly different icons', () => {
  it.each(Object.entries(FOOD_STATES))('%s: raw, cooked and burnt differ', (_food, ids) => {
    const drawn = ids.map((id) => JSON.stringify(shapes(ITEM_FILES.get(id) ?? '')));
    expect(new Set(drawn).size).toBe(3);
    expect(new Set(ids.map((id) => itemSvgUrl(id))).size).toBe(3);
  });
  it.each(Object.entries(FOOD_STATES))('%s: burnt is smaller than cooked', (_food, ids) => {
    const [, cooked, burnt] = ids.map((id) => opaquePixels(ITEM_FILES.get(id) ?? ''));
    expect(burnt).toBeLessThan(cooked ?? 0);
  });
});

// Baked 3D icons (render/three/bake/bakeItemIcons.mjs): PNG when present, SVG otherwise.
const PNG_FILES = import.meta.glob('/src/assets/sprites/items3d/*.png', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>;
const pngOf = (name: string) => Object.entries(PNG_FILES).find(([p]) => p.endsWith(`/${name}.png`));
// Inlined PNG (base64 data URL): IHDR width/height are bytes 16-23.
const INLINE = import.meta.glob('/src/assets/sprites/items3d/*.png', {
  eager: true,
  query: '?inline',
  import: 'default',
}) as Record<string, string>;
const dimsOf = (name: string) => {
  const url = Object.entries(INLINE).find(([p]) => p.endsWith(`/${name}.png`))?.[1] ?? '';
  const bin = atob(url.slice(url.indexOf(',') + 1));
  const u32 = (o: number) =>
    bin.charCodeAt(o) * 16777216 +
    (bin.charCodeAt(o + 1) << 16) +
    (bin.charCodeAt(o + 2) << 8) +
    bin.charCodeAt(o + 3);
  return [u32(16), u32(20)];
};

describe('baked 3D item icons', () => {
  it.each(itemIconIds())('%s has a 64px and 128px PNG, used as the icon url', (id) => {
    expect(pngOf(id), `${id}.png missing: run the bake (render/three/bake)`).toBeTruthy();
    expect(pngOf(`${id}@2x`), `${id}@2x.png missing`).toBeTruthy();
    expect(dimsOf(id)).toEqual([64, 64]);
    expect(dimsOf(`${id}@2x`)).toEqual([128, 128]);
    expect(itemIconUrl(id)).toBe(pngOf(id)![1]);
    expect(itemIconSource(id)?.url).toBe(itemIconUrl(id));
    expect(itemIconSource(id)?.srcSet).toBe(`${pngOf(id)![1]} 1x, ${pngOf(`${id}@2x`)![1]} 2x`);
  });
  it('falls back to the SVG when there is no PNG, and keeps the SVG for colour lookups', () => {
    expect(itemSvgUrl('logs')).toMatch(/svg/);
    expect(itemIconUrl('logs')).not.toBe(itemSvgUrl('logs'));
    expect(itemIconUrl('no_such_item')).toBeUndefined();
    expect(itemIconSource('no_such_item')).toBeUndefined();
  });
});

// Item icon lookup for the HUD. Pure Vite asset URLs: no Phaser import, safe to use from any layer.
const ICON_URLS = import.meta.glob('/src/assets/sprites/items/*.svg', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>;

const BY_ID = new Map<string, string>();
for (const [path, url] of Object.entries(ICON_URLS)) {
  const id = path.slice(path.lastIndexOf('/') + 1, -'.svg'.length);
  BY_ID.set(id, url);
}

// Baked 3D icons (render/three/bake/bakeItemIcons.mjs): <id>.png at 64 px and <id>@2x.png at 128 px.
const PNG_URLS = import.meta.glob('/src/assets/sprites/items3d/*.png', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>;

const PNG_BY_ID = new Map<string, { x1?: string; x2?: string }>();
for (const [path, url] of Object.entries(PNG_URLS)) {
  const file = path.slice(path.lastIndexOf('/') + 1, -'.png'.length);
  const x2 = file.endsWith('@2x');
  const id = x2 ? file.slice(0, -3) : file;
  const e = PNG_BY_ID.get(id) ?? {};
  if (x2) e.x2 = url;
  else e.x1 = url;
  PNG_BY_ID.set(id, e);
}

/** URL of the icon for an item id: the baked 3D PNG when it exists, else the SVG; undefined when there is none. */
export function itemIconUrl(id: string): string | undefined {
  return PNG_BY_ID.get(id)?.x1 ?? BY_ID.get(id);
}

/** `srcset` (1x/2x) for the baked PNG of an item, or undefined for SVG-only items. */
export function itemIconSrcSet(id: string): string | undefined {
  const e = PNG_BY_ID.get(id);
  return e?.x1 && e.x2 ? `${e.x1} 1x, ${e.x2} 2x` : undefined;
}

/** The legacy 2D SVG of an item (used to read a body colour for ground piles; PNGs are not inlined). */
export function itemSvgUrl(id: string): string | undefined {
  return BY_ID.get(id);
}

/** Where an item's picture comes from, shared by EVERY view (inventory, bank, shop via ItemSlot, drag ghost, ground). */
export interface ItemIconSource {
  /** Stable texture key for engines that need one (Phaser); derived only from the item id. */
  key: string;
  url: string;
  /** 1x/2x candidates when a baked PNG exists (use as <img srcSet>). */
  srcSet?: string;
}

/** The one icon source for an item id, or undefined when it has no art. Built on itemIconUrl: never a second drawing. */
export function itemIconSource(id: string): ItemIconSource | undefined {
  const url = itemIconUrl(id);
  if (url === undefined) return undefined;
  const srcSet = itemIconSrcSet(id);
  return srcSet === undefined
    ? { key: `item_icon_${id}`, url }
    : { key: `item_icon_${id}`, url, srcSet };
}

/** Every item id that has icon art (for tests and previews). */
export function itemIconIds(): string[] {
  return [...new Set([...BY_ID.keys(), ...PNG_BY_ID.keys()])].sort();
}

const UI_URLS = import.meta.glob('/src/assets/sprites/ui/*.svg', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>;

/** URL of a HUD icon by name (e.g. 'bank'), or undefined. */
export function uiIconUrl(name: string): string | undefined {
  const hit = Object.entries(UI_URLS).find(([p]) => p.endsWith(`/${name}.svg`));
  return hit?.[1];
}

const SKILL_URLS = import.meta.glob('/src/assets/sprites/skills/*.svg', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>;

const SKILL_BY_ID = new Map<string, string>();
for (const [path, url] of Object.entries(SKILL_URLS)) {
  SKILL_BY_ID.set(path.slice(path.lastIndexOf('/') + 1, -'.svg'.length), url);
}

/** URL of the icon for a skill id (attack, woodcutting, ...), or undefined when there is none. */
export function skillIconUrl(id: string): string | undefined {
  return SKILL_BY_ID.get(id);
}

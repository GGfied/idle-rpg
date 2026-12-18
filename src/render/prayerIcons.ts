// Prayer icons: ONE code-drawn picture per prayer id, used by the HUD Prayer panel and the 3D world overhead icons.
// Pure strings (no DOM, no Phaser): safe from any layer. Every caller gets the same memoised source object.

export interface PrayerArt {
  /** 0 = unique prayer, 1 = basic tier, 2 = advanced tier (shown as rim colour + pips). */
  tier: 0 | 1 | 2;
  /** Plate colour; also the aura / activation-flash colour in the world. */
  color: number;
  glyph: string;
}

const RIM = { 0: '#c08a5a', 1: '#c9ced6', 2: '#f2c94c' } as const;
const hex = (n: number) => `#${n.toString(16).padStart(6, '0')}`;

const SHIELD_SMALL = 'M16 7 L22.5 9 V15 C22.5 19 19.5 21.5 16 23 C12.5 21.5 9.5 19 9.5 15 V9 Z';
const SHIELD_BIG = 'M16 5 L25 7.5 V14.5 C25 19.5 21 22.5 16 24 C11 22.5 7 19.5 7 14.5 V7.5 Z';

const stoneShield = `<path d="${SHIELD_SMALL}" fill="#9a9a90" stroke="#3e3e38" stroke-width="1.3" stroke-linejoin="round"/><path d="M14 11 L16 14 L14.5 18" fill="none" stroke="#5c5c54" stroke-width="1"/>`;
const ironShield = `<path d="${SHIELD_BIG}" fill="#b4c0d2" stroke="#222c3c" stroke-width="1.4" stroke-linejoin="round"/><path d="M16 5.5 V23.5 M7.5 12 H24.5" stroke="#6c7a90" stroke-width="1.2"/><circle cx="16" cy="13" r="3.4" fill="#e8eef8" stroke="#222c3c" stroke-width="1"/><circle cx="10.5" cy="9.5" r="0.9" fill="#222c3c"/><circle cx="21.5" cy="9.5" r="0.9" fill="#222c3c"/>`;

const fist = (body: string, edge: string) =>
  `<path d="M9 17 C8 14 9.5 12 11 12.5 L12.5 14 L12.5 20.5 C10.5 20.5 9.5 19 9 17 Z" fill="${body}" stroke="${edge}" stroke-width="1"/><rect x="11.5" y="12" width="12" height="10" rx="3" fill="${body}" stroke="${edge}" stroke-width="1.2"/>` +
  [12.8, 15.9, 19, 22.1]
    .map(
      (x) =>
        `<circle cx="${x}" cy="12.3" r="1.9" fill="${body}" stroke="${edge}" stroke-width="1"/>`,
    )
    .join('') +
  `<path d="M12 16.5 H23" stroke="${edge}" stroke-width="0.9"/>`;
const oakFist = `<g transform="translate(16 15) scale(0.82) translate(-16 -15)">${fist('#c08a4c', '#4e3014')}</g><path d="M20 24 C22 21 25 21 26 23 C24 25 21 25 20 24 Z" fill="#5fae48" stroke="#2c5a22" stroke-width="0.8"/>`;
const barkFist = `${fist('#7a4e2a', '#2a160a')}<path d="M13 19 V21.5 M18 18.5 V21.5" stroke="#2a160a" stroke-width="1"/><path d="M6.5 22 C9 19 12 19 13 21 C10.5 23.5 7.5 23.5 6.5 22 Z M25.5 22 C23 19 20 19 19 21 C21.5 23.5 24.5 23.5 25.5 22 Z" fill="#4f9a40" stroke="#1f4418" stroke-width="0.8"/>`;

const dagger = `<g transform="rotate(35 16 15)"><path d="M16 7 L18.3 15 H13.7 Z" fill="#e6ecf4" stroke="#394452" stroke-width="1" stroke-linejoin="round"/><rect x="12" y="15" width="8" height="2" rx="0.6" fill="#8a6a2e" stroke="#3e2c10" stroke-width="0.8"/><rect x="15" y="17" width="2" height="4" fill="#5a3a1a"/><circle cx="16" cy="22" r="1.4" fill="#8a6a2e"/></g>`;
const sword = `<g transform="rotate(35 16 15)"><path d="M16 3.5 L19.2 18 H12.8 Z" fill="#f4f8fc" stroke="#2a3442" stroke-width="1.1" stroke-linejoin="round"/><path d="M16 6 V17.5" stroke="#8a98ac" stroke-width="1"/><rect x="8.5" y="18" width="15" height="2.4" rx="0.8" fill="#f2c94c" stroke="#5a4210" stroke-width="0.9"/><rect x="15" y="20.4" width="2" height="3.6" fill="#5a3a1a"/><circle cx="16" cy="25" r="1.6" fill="#f2c94c" stroke="#5a4210" stroke-width="0.7"/></g>`;

const heart = `<path d="M16 24 C7.5 18 7.5 9 12.8 9 C14.8 9 16 11 16 11 C16 11 17.2 9 19.2 9 C24.5 9 24.5 18 16 24 Z" fill="#e5594f" stroke="#7a1c18" stroke-width="1.2" stroke-linejoin="round"/><path d="M16 12.5 V19 M12.8 15.7 H19.2" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/>`;
const pouch = `<path d="M11 12 C7.5 17 9 24 16 24 C23 24 24.5 17 21 12 Z" fill="#9a7440" stroke="#3e2a10" stroke-width="1.2" stroke-linejoin="round"/><path d="M11.5 8.5 H20.5 L21 12 H11 Z" fill="#6e4e24" stroke="#3e2a10" stroke-width="1"/><path d="M11 12 H21" stroke="#f2c94c" stroke-width="1.4"/><circle cx="16" cy="18" r="2.8" fill="#f2c94c" stroke="#7a5a10" stroke-width="1"/><path d="M15 17.2 L16.6 16.8" stroke="#fff6c0" stroke-width="0.9"/>`;

// Hardcoded ids: render may not import features. A test pins this list against the prayer data via the app.
export const PRAYER_ART: Record<string, PrayerArt> = {
  stone_ward: { tier: 1, color: 0x3f6aa8, glyph: stoneShield },
  iron_ward: { tier: 2, color: 0x2f56a0, glyph: ironShield },
  oak_arm: { tier: 1, color: 0x9a4a2a, glyph: oakFist },
  ironbark_arm: { tier: 2, color: 0xa63a22, glyph: barkFist },
  keen_edge: { tier: 1, color: 0xa87a1c, glyph: dagger },
  razor_edge: { tier: 2, color: 0xc8921a, glyph: sword },
  quick_mend: { tier: 0, color: 0x2f8a46, glyph: heart },
  keepsake: { tier: 0, color: 0x6a40a0, glyph: pouch },
};

const pips = (tier: number) =>
  tier === 1
    ? '<circle cx="16" cy="27.4" r="1.5" fill="#fff"/>'
    : tier === 2
      ? '<circle cx="13.6" cy="27.4" r="1.5" fill="#ffe27a"/><circle cx="18.4" cy="27.4" r="1.5" fill="#ffe27a"/>'
      : '';

function buildSvg(art: PrayerArt, locked: boolean): string {
  const body =
    `<circle cx="16" cy="16" r="15" fill="${RIM[art.tier]}"/><circle cx="16" cy="16" r="13.2" fill="${hex(art.color)}"/>` +
    `<circle cx="16" cy="16" r="13.2" fill="none" stroke="#000" stroke-opacity="0.35" stroke-width="1"/>` +
    art.glyph +
    pips(art.tier);
  const inner = locked
    ? `<defs><filter id="g"><feColorMatrix type="saturate" values="0"/></filter></defs><g filter="url(#g)" opacity="0.5">${body}</g>`
    : body;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="64" height="64">${inner}</svg>`;
}
const dataUrl = (svg: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

/** Where a prayer's picture comes from, shared by the HUD panel and the 3D world. */
export interface PrayerIconSource {
  /** Stable texture key derived only from the prayer id. */
  key: string;
  /** Full-colour icon (data URL, 32x32 viewBox, crisp at any size). */
  url: string;
  /** Greyed, dimmed variant of the SAME drawing for locked prayers. */
  lockedUrl: string;
  /** Plate colour (0xRRGGBB): aura and flash colour in the world. */
  color: number;
  tier: 0 | 1 | 2;
}

const SOURCES = new Map<string, PrayerIconSource>();

/** The one icon source for a prayer id (same object every call), or undefined when it has no art. */
export function prayerIconSource(id: string): PrayerIconSource | undefined {
  const hit = SOURCES.get(id);
  if (hit) return hit;
  const art = PRAYER_ART[id];
  if (!art) return undefined;
  const s: PrayerIconSource = {
    key: `prayer_${id}`,
    url: dataUrl(buildSvg(art, false)),
    lockedUrl: dataUrl(buildSvg(art, true)),
    color: art.color,
    tier: art.tier,
  };
  SOURCES.set(id, s);
  return s;
}

/** The SVG text of a prayer icon (previews and tests). */
export function prayerIconSvg(id: string, locked = false): string | undefined {
  const art = PRAYER_ART[id];
  return art ? buildSvg(art, locked) : undefined;
}

export function prayerIconIds(): string[] {
  return Object.keys(PRAYER_ART);
}

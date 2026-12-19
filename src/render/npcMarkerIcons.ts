// NPC marker icons: ONE code-drawn picture per marker kind, shared by the 3D overhead markers, the 3D minimap and
// the HUD minimap legend. Pure strings (no DOM, no Phaser). Every caller gets the same memoised source object.

export type NpcMarkerKind = 'questAvailable' | 'questHandIn' | 'shop' | 'bank';

export interface NpcMarkerSource {
  /** Stable texture key derived only from the kind. */
  key: string;
  /** Data URL (32x32 viewBox, crisp at any size from 14 px up). */
  url: string;
  /** Main colour (0xRRGGBB). */
  color: number;
  /** True when the icon floats over the NPC in the 3D world (quest kinds only). */
  overhead: boolean;
}

export const NPC_MARKER_KINDS: readonly NpcMarkerKind[] = [
  'questAvailable',
  'questHandIn',
  'shop',
  'bank',
];

const DISC = `<circle cx="16" cy="16" r="15" fill="#1c1a24" stroke="#f2c94c" stroke-width="1.6"/>`;
const bang =
  `<rect x="13.4" y="6.5" width="5.2" height="12" rx="2.2" fill="#ffd93b" stroke="#6b4e00" stroke-width="0.9"/>` +
  `<circle cx="16" cy="23.6" r="2.9" fill="#ffd93b" stroke="#6b4e00" stroke-width="0.9"/>`;
const query =
  `<path d="M10.6 12 C10.6 7.8 13 6.4 16 6.4 C19.2 6.4 21.4 8.2 21.4 11.2 C21.4 14.4 17.8 15 17.8 18.2" fill="none" stroke="#6b4e00" stroke-width="6" stroke-linecap="round"/>` +
  `<path d="M10.6 12 C10.6 7.8 13 6.4 16 6.4 C19.2 6.4 21.4 8.2 21.4 11.2 C21.4 14.4 17.8 15 17.8 18.2" fill="none" stroke="#ffd93b" stroke-width="4" stroke-linecap="round"/>` +
  `<circle cx="17.6" cy="24" r="2.9" fill="#ffd93b" stroke="#6b4e00" stroke-width="0.9"/>`;
const coin =
  `<circle cx="16" cy="16" r="9.6" fill="#f2c94c" stroke="#6b4e00" stroke-width="1.4"/>` +
  `<circle cx="16" cy="16" r="6.6" fill="none" stroke="#b8871a" stroke-width="1.2"/>` +
  `<path d="M16 10.8 V21.2 M18.6 12.8 C17.8 11.8 13.4 11.8 13.4 14 C13.4 16.4 18.6 15.6 18.6 18 C18.6 20.2 14.2 20.2 13.4 19.2" fill="none" stroke="#8a6210" stroke-width="1.5" stroke-linecap="round"/>`;
const chest =
  `<path d="M6.5 15 C6.5 9.6 10.5 7.4 16 7.4 C21.5 7.4 25.5 9.6 25.5 15 Z" fill="#9a6a34" stroke="#3a2410" stroke-width="1.3" stroke-linejoin="round"/>` +
  `<rect x="6.5" y="15" width="19" height="9.6" rx="1" fill="#7c5226" stroke="#3a2410" stroke-width="1.3"/>` +
  `<rect x="6.5" y="13.6" width="19" height="2.6" fill="#c9ced6" stroke="#3a2410" stroke-width="0.9"/>` +
  `<rect x="13.8" y="14.2" width="4.4" height="6" rx="1" fill="#f2c94c" stroke="#6b4e00" stroke-width="0.9"/><circle cx="16" cy="17" r="0.9" fill="#3a2410"/>`;

const ART: Record<NpcMarkerKind, { color: number; glyph: string; overhead: boolean }> = {
  questAvailable: { color: 0xffd93b, glyph: bang, overhead: true },
  questHandIn: { color: 0xffd93b, glyph: query, overhead: true },
  shop: { color: 0xf2c94c, glyph: coin, overhead: false },
  bank: { color: 0xc9ced6, glyph: chest, overhead: false },
};

export function npcMarkerSvg(kind: NpcMarkerKind): string {
  const a = ART[kind];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="64" height="64">${DISC}${a.glyph}</svg>`;
}

const cache = new Map<NpcMarkerKind, NpcMarkerSource>();

/** The one icon source for a marker kind (memoised); undefined for an unknown kind. */
export function npcMarkerSource(kind: NpcMarkerKind): NpcMarkerSource | undefined {
  const a = ART[kind];
  if (!a) return undefined;
  let s = cache.get(kind);
  if (!s) {
    s = {
      key: `npcmarker_${kind}`,
      url: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(npcMarkerSvg(kind))}`,
      color: a.color,
      overhead: a.overhead,
    };
    cache.set(kind, s);
  }
  return s;
}

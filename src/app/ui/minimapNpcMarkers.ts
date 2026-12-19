import { minimapTileToPx, rotateAboutCentre } from '@render/index';
import type { MinimapView } from '@render/index';

export type NpcMarkerKind = 'questAvailable' | 'questHandIn' | 'shop' | 'bank';
export interface NpcMarker {
  x: number;
  y: number;
  kind: NpcMarkerKind;
}

/** Icon diameter in CSS px at the minimap's native size. */
export const NPC_ICON_CSS_PX = 13;

const GLYPH: Record<NpcMarkerKind, { text: string; fill: string }> = {
  questAvailable: { text: '!', fill: '#f1c40f' },
  questHandIn: { text: '?', fill: '#f1c40f' },
  shop: { text: '$', fill: '#d4a017' },
  bank: { text: 'B', fill: '#6aa84f' },
};

/** The subset of CanvasRenderingContext2D used here (mockable). */
export interface MarkerCtx {
  fillStyle: string | CanvasGradient | CanvasPattern;
  strokeStyle: string | CanvasGradient | CanvasPattern;
  lineWidth: number;
  font: string;
  textAlign: CanvasTextAlign;
  textBaseline: CanvasTextBaseline;
  save(): void;
  restore(): void;
  beginPath(): void;
  arc(x: number, y: number, r: number, s: number, e: number): void;
  clip(): void;
  fill(): void;
  stroke(): void;
  fillText(t: string, x: number, y: number): void;
}

/** Canvas px of a marker after the minimap's rotation about its centre (matches render's rotatedFrame). */
export function markerPx(
  m: { x: number; y: number },
  view: MinimapView,
  rotation = 0,
): { x: number; y: number } {
  const p = minimapTileToPx({ x: m.x, y: m.y }, view);
  const c = { x: view.radiusPx, y: view.radiusPx };
  return rotateAboutCentre(p, c, rotation);
}

/**
 * Draw NPC role icons (quest "!" / "?", shop, bank) over the minimap, clipped to the round map.
 * Icons stay upright; positions follow `rotation`. Markers beyond the rim are skipped.
 * TODO: swap the vector glyphs for graphics' npcMarkerSource(kind) once it is exported from @render.
 */
export function drawNpcMarkers(
  ctx: MarkerCtx,
  markers: readonly NpcMarker[],
  view: MinimapView,
  rotation = 0,
): number {
  if (markers.length === 0) return 0;
  const dpr = view.pixelRatio ?? 1;
  const r = (NPC_ICON_CSS_PX / 2) * dpr;
  let drawn = 0;
  ctx.save();
  ctx.beginPath();
  ctx.arc(view.radiusPx, view.radiusPx, view.radiusPx, 0, Math.PI * 2);
  ctx.clip();
  ctx.font = `bold ${Math.round(r * 1.4)}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const m of markers) {
    const p = markerPx(m, view, rotation);
    if (Math.hypot(p.x - view.radiusPx, p.y - view.radiusPx) > view.radiusPx + r) continue;
    const g = GLYPH[m.kind];
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fillStyle = '#1b1b1b';
    ctx.fill();
    ctx.lineWidth = Math.max(1, dpr);
    ctx.strokeStyle = g.fill;
    ctx.stroke();
    ctx.fillStyle = g.fill;
    ctx.fillText(g.text, p.x, p.y + dpr * 0.5);
    drawn++;
  }
  ctx.restore();
  return drawn;
}

/** Store contract (integrator): `s.minimapMarkers`, absent until wired. */
export function readNpcMarkers(s: unknown): readonly NpcMarker[] {
  const v = (s as { minimapMarkers?: readonly NpcMarker[] }).minimapMarkers;
  return Array.isArray(v) ? v : [];
}

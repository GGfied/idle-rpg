/**
 * Nameplate style + collision layout (pure, no Phaser). Phones get a smaller, regular-weight, thin-outlined
 * plate; every plate is kept off the player's sprite and off every higher-priority plate (shift up, else hide).
 */

/** Viewports narrower than this (CSS px) are phones. */
export const PHONE_MAX_WIDTH = 767;

export interface NameplateStyle {
  fontSize: string;
  fontStyle: 'bold' | 'normal';
  strokeThickness: number;
}

/** World px for a nameplate at camera zoom 1 (= CSS px). */
export function nameplateStyle(viewWidthCss: number): NameplateStyle {
  return viewWidthCss <= PHONE_MAX_WIDTH
    ? { fontSize: '11px', fontStyle: 'normal', strokeThickness: 2 }
    : { fontSize: '13px', fontStyle: 'bold', strokeThickness: 3 };
}

export interface Rect {
  l: number;
  t: number;
  r: number;
  b: number;
}
export function rectsOverlap(a: Rect, b: Rect): boolean {
  return a.l < b.r && a.r > b.l && a.t < b.b && a.b > b.t;
}

export interface Plate {
  role: 'player' | 'npc';
  body: { x: number; y: number };
  label: {
    visible: boolean;
    x: number;
    y: number;
    width: number;
    height: number;
    alpha?: number;
  };
  /** Final world rect while shown (null when hidden/invisible). Written by resolvePlate. */
  rect: Rect | null;
}

/** Half width / height of the player's sprite in world px (figure grid x ART_SCALE). */
export const PLAYER_BODY_HALF_W = 15;
export const PLAYER_BODY_H = 60;
const GAP = 2;

const group = new Set<Plate>();
export function registerPlate(p: Plate): () => void {
  group.add(p);
  return () => group.delete(p);
}

/**
 * Called after the label's x/y are final for the frame (clamp + keep-out). NPC plates shift up (up to two
 * steps) to clear the player's sprite and earlier NPC plates, else hide; the player plate yields to any NPC
 * plate. Mutates label.y / label.alpha and self.rect.
 */
export function resolvePlate(self: Plate): void {
  const lb = self.label;
  if (!lb.visible) {
    self.rect = null;
    return;
  }
  const w = lb.width;
  const h = lb.height;
  const l = self.body.x + lb.x - w / 2;
  const bottom0 = self.body.y + lb.y;
  const at = (dy: number): Rect => ({ l, r: l + w, b: bottom0 + dy, t: bottom0 + dy - h });
  const obstacles: Rect[] = [];
  for (const p of group) {
    if (p === self) continue;
    if (self.role === 'player') {
      if (p.role === 'npc' && p.rect) obstacles.push(p.rect);
    } else if (p.role === 'player') {
      const x = p.body.x;
      obstacles.push({
        l: x - PLAYER_BODY_HALF_W,
        r: x + PLAYER_BODY_HALF_W,
        t: p.body.y - PLAYER_BODY_H,
        b: p.body.y,
      });
    } else if (p.rect && group.has(p) && earlier(p, self)) obstacles.push(p.rect);
  }
  const steps = self.role === 'npc' ? 3 : 1;
  for (let i = 0; i < steps; i++) {
    const dy = -i * (h + GAP);
    const r = at(dy);
    if (!obstacles.some((o) => rectsOverlap(r, o))) {
      lb.y += dy;
      lb.alpha = 1;
      self.rect = r;
      return;
    }
  }
  lb.alpha = 0;
  self.rect = null;
}

function earlier(a: Plate, b: Plate): boolean {
  for (const p of group) {
    if (p === a) return true;
    if (p === b) return false;
  }
  return false;
}

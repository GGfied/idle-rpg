import * as THREE from 'three';
import { itemIconSource } from '@render/itemIcons';
import { qtyBadge } from '@render/groundItemModel';
import { onSharedReset, clearDisposableMap } from './sharedResources3d';

/** Texture px; the sprite shows it at SPRITE_SIZE tiles (a 32 px icon on a 64 px tile = 0.5 tile). */
const TEX = 64;
export const SPRITE_SIZE = 0.95;

/** The one icon URL the ground sprite for `itemId` draws: the SAME source the inventory uses. */
export function groundIconUrl(itemId: string): string | undefined {
  return itemIconSource(itemId)?.url;
}

const textures = new Map<string, THREE.Texture>();
const materials = new Map<string, THREE.SpriteMaterial>();
onSharedReset(() => {
  clearDisposableMap(materials);
  clearDisposableMap(textures);
});

function canvas(): HTMLCanvasElement | null {
  return typeof document === 'undefined' ? null : document.createElement('canvas');
}

function paintBase(g: CanvasRenderingContext2D): void {
  const grad = g.createRadialGradient(32, 56, 2, 32, 56, 22);
  grad.addColorStop(0, 'rgba(0,0,0,0.5)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  g.save();
  g.translate(0, 56);
  g.scale(1, 0.32);
  g.translate(0, -56);
  g.fillStyle = grad;
  g.fillRect(0, 0, TEX, TEX * 2);
  g.restore();
}

/** Generic sack: what 2D shows for items without art and while an icon loads. */
function paintSack(g: CanvasRenderingContext2D): void {
  g.fillStyle = '#2a1c10';
  g.fillRect(20, 22, 24, 26);
  g.fillRect(24, 16, 16, 8);
  g.fillStyle = '#a07a45';
  g.fillRect(22, 24, 20, 22);
  g.fillRect(26, 18, 12, 6);
  g.fillStyle = '#c9a063';
  g.fillRect(25, 28, 7, 12);
}

function paintBadge(g: CanvasRenderingContext2D, text: string): void {
  if (!text) return;
  g.font = 'bold 18px sans-serif';
  g.textAlign = 'right';
  g.textBaseline = 'alphabetic';
  g.lineWidth = 4;
  g.strokeStyle = '#000';
  g.strokeText(text, TEX - 2, 14);
  g.fillStyle = '#ffe14d';
  g.fillText(text, TEX - 2, 14);
}

function build(itemId: string, badge: string): THREE.Texture {
  const cv = canvas();
  if (!cv) return new THREE.Texture(); // tests / no DOM: nothing to paint
  cv.width = cv.height = TEX;
  const g = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = false;
  tex.minFilter = tex.magFilter = THREE.LinearFilter;
  if (!g) return tex;
  g.imageSmoothingEnabled = false;
  const draw = (img: CanvasImageSource | null) => {
    g.clearRect(0, 0, TEX, TEX);
    paintBase(g);
    if (img) g.drawImage(img, 8, 6, 48, 48);
    else paintSack(g);
    paintBadge(g, badge);
    tex.needsUpdate = true;
  };
  draw(null);
  const url = groundIconUrl(itemId);
  if (url && typeof Image !== 'undefined') {
    const img = new Image();
    img.onload = () => draw(img);
    img.src = url;
  }
  return tex;
}

/** One shared SpriteMaterial (and texture) per item id + badge text. */
export function groundSpriteMaterial(itemId: string, count: number): THREE.SpriteMaterial {
  const badge = qtyBadge(count);
  const key = `${itemId}|${badge}`;
  let m = materials.get(key);
  if (!m) {
    let t = textures.get(key);
    if (!t) textures.set(key, (t = build(itemId, badge)));
    m = new THREE.SpriteMaterial({ map: t, transparent: true, alphaTest: 0.05, fog: true });
    materials.set(key, m);
  }
  return m;
}

/** A camera-facing icon sprite standing on the tile (anchored at its base). */
export function buildGroundSprite(itemId: string, count: number): THREE.Sprite {
  const s = new THREE.Sprite(groundSpriteMaterial(itemId, count));
  s.center.set(0.5, 0.08);
  s.scale.set(SPRITE_SIZE, SPRITE_SIZE, 1);
  s.position.y = 0.02;
  s.name = 'groundIcon';
  return s;
}

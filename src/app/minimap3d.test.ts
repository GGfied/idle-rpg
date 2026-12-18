import { describe, expect, it, vi } from 'vitest';
import { createMinimap3d } from './minimap3d';

describe('createMinimap3d', () => {
  it('delegates to world.renderMinimap with rotateWithCamera true and reads the yaw', () => {
    const world = { renderMinimap: vi.fn(() => 0.5), minimapYaw: vi.fn(() => 0.5) };
    const m = createMinimap3d(world);
    const canvas = { width: 1, height: 1, getContext: () => null };
    expect(m.render(canvas, { radiusTiles: 12, sizePx: 96 })).toBe(0.5);
    expect(world.renderMinimap).toHaveBeenCalledWith(canvas, {
      radiusTiles: 12,
      sizePx: 96,
      rotateWithCamera: true,
    });
    expect(m.yaw()).toBe(0.5);
  });
});

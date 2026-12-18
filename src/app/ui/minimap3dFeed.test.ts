import { describe, expect, it, vi } from 'vitest';
import type { Minimap3d } from '@app/minimap3d';
import { createMinimap3dFeed } from '@app/ui/minimap3dFeed';

function fake(initialYaw = 0) {
  let y = initialYaw;
  const render = vi.fn(() => y);
  const provider: Minimap3d = { render, yaw: () => y };
  return { provider, render, setYaw: (v: number) => (y = v) };
}
const canvas = { width: 0, height: 0, getContext: () => null } as never;

describe('createMinimap3dFeed', () => {
  it('renders with radius/size and returns the yaw', () => {
    const f = fake(0.5);
    const feed = createMinimap3dFeed({ provider: f.provider, canvas, radiusTiles: 20 });
    expect(feed.update(0, 320, true)).toBe(0.5);
    expect(f.render).toHaveBeenCalledWith(canvas, { radiusTiles: 20, sizePx: 320 });
  });
  it('throttles to 250 ms but re-renders at once when yaw moves', () => {
    const f = fake();
    const feed = createMinimap3dFeed({ provider: f.provider, canvas, radiusTiles: 20 });
    feed.update(0, 320, true);
    feed.update(100, 320, true);
    expect(f.render).toHaveBeenCalledTimes(1);
    f.setYaw(0.1);
    feed.update(110, 320, true);
    expect(f.render).toHaveBeenCalledTimes(2);
    feed.update(400, 320, true);
    expect(f.render).toHaveBeenCalledTimes(3);
  });
  it('does not render while hidden', () => {
    const f = fake();
    const feed = createMinimap3dFeed({ provider: f.provider, canvas, radiusTiles: 20 });
    feed.update(0, 320, false);
    expect(f.render).not.toHaveBeenCalled();
  });
});

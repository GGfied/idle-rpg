import { describe, expect, it } from 'vitest';
import { clearTargetCamera } from './targetCamera';

describe('clearTargetCamera', () => {
  it('drops the retained scene and render list', () => {
    const Graphics = { TargetCamera: { renderList: [{}], scene: { game: {} } } };
    clearTargetCamera(Graphics);
    expect(Graphics.TargetCamera.renderList).toEqual([]);
    expect(Graphics.TargetCamera.scene).toBeNull();
  });
  it('tolerates a missing camera', () => {
    expect(() => clearTargetCamera({})).not.toThrow();
  });
});

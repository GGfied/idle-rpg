import { describe, expect, it, vi } from 'vitest';
import { schedulePrewarm } from './prewarm';

describe('schedulePrewarm', () => {
  it('bakes once, only when the browser is idle, with the device class', () => {
    const prewarm = vi.fn();
    let run: () => void = () => {};
    schedulePrewarm({ prewarm, isTouch: () => true, idle: (cb) => (run = cb) });
    expect(prewarm).not.toHaveBeenCalled();
    run();
    expect(prewarm).toHaveBeenCalledTimes(1);
    expect(prewarm).toHaveBeenCalledWith(true);
  });
});

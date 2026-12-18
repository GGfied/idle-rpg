/**
 * Adaptive sun shadows for touch devices in 'auto' mode: start on, measure frame cost once the scene has
 * settled, and switch shadows off for the rest of the session when the device cannot afford them.
 * Decided exactly once (never flips back and forth).
 */
export interface GovernorConfig {
  /** Frames ignored after the first sample (scene still building, shaders compiling, atlas painting). */
  settleFrames: number;
  /** Frames averaged for the decision. */
  windowFrames: number;
  /** Off when the mean CPU time inside render() exceeds this (ms)... */
  maxCpuMs: number;
  /** ...or the mean gap between frames exceeds this (ms). */
  maxIntervalMs: number;
  /** A gap longer than this is a pause (hidden tab, idle), not a slow frame. */
  pauseMs: number;
}
export const GOVERNOR: GovernorConfig = {
  settleFrames: 60,
  windowFrames: 90,
  maxCpuMs: 14,
  maxIntervalMs: 22,
  pauseMs: 250,
};

export type GovernorState = 'measuring' | 'kept' | 'off';

export class ShadowGovernor {
  state: GovernorState = 'measuring';
  private seen = 0;
  private n = 0;
  private cpu = 0;
  private gap = 0;
  private gaps = 0;
  constructor(private readonly cfg: GovernorConfig = GOVERNOR) {}

  /** Feed one frame; returns the (possibly new) state. */
  sample(cpuMs: number, intervalMs: number): GovernorState {
    if (this.state !== 'measuring') return this.state;
    if (this.seen++ < this.cfg.settleFrames) return this.state;
    this.cpu += cpuMs;
    this.n++;
    if (intervalMs > 0 && intervalMs < this.cfg.pauseMs) {
      this.gap += intervalMs;
      this.gaps++;
    }
    if (this.n >= this.cfg.windowFrames) {
      const slow =
        this.cpu / this.n > this.cfg.maxCpuMs ||
        (this.gaps > 0 && this.gap / this.gaps > this.cfg.maxIntervalMs);
      this.state = slow ? 'off' : 'kept';
    }
    return this.state;
  }
}

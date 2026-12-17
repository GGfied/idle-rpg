/**
 * Phaser 3 adds a `visibilitychange` listener on `document` at start and never removes it, so each
 * destroyed game stays alive through it (~0.5 MB per 2D/3D toggle). Record the ones added while it
 * boots so destroy can remove them.
 */
export function captureVisibilityListeners(
  doc: Pick<Document, 'addEventListener' | 'removeEventListener'>,
): {
  stop(): void;
  release(): void;
} {
  const original = doc.addEventListener;
  const seen: EventListenerOrEventListenerObject[] = [];
  let active = true;
  doc.addEventListener = function (this: Document, type: string, fn: never, opts?: never) {
    if (type === 'visibilitychange' && fn) seen.push(fn);
    return (original as (...a: unknown[]) => void).call(this, type, fn, opts);
  } as typeof doc.addEventListener;
  return {
    stop() {
      if (!active) return;
      active = false;
      doc.addEventListener = original;
    },
    release() {
      for (const fn of seen.splice(0)) doc.removeEventListener('visibilitychange', fn);
    },
  };
}

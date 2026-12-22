import { useLayoutEffect, useRef } from 'react';

/**
 * FLIP layout animation for children tagged with [data-flip-id]. After each
 * render (when `deps` change) elements that moved are animated from their
 * previous position with the Web Animations API.
 */
export function useFlip(container: React.RefObject<HTMLElement>, deps: unknown[], opts: { duration?: number; skip?: string | null } = {}) {
  const rects = useRef(new Map<string, DOMRect>());
  useLayoutEffect(() => {
    const root = container.current;
    if (!root) return;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const next = new Map<string, DOMRect>();
    root.querySelectorAll<HTMLElement>('[data-flip-id]').forEach((el) => {
      const id = el.dataset.flipId!;
      const r = el.getBoundingClientRect();
      next.set(id, r);
      const prev = rects.current.get(id);
      if (!prev || reduced || id === opts.skip) return;
      const dx = prev.left - r.left, dy = prev.top - r.top;
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
      el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'translate(0, 0)' }],
        { duration: opts.duration ?? 200, easing: 'cubic-bezier(.2, .8, .2, 1)' });
    });
    rects.current = next;
  }, deps); // eslint-disable-line react-hooks/exhaustive-deps
}

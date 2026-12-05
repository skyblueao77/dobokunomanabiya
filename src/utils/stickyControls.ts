/**
 * Dynamically adjusts `--sticky-top` on `.simulator-controls` panels so that tall
 * control panels stick by their bottom edge when taller than the viewport,
 * eliminating nested internal vertical scrollbars.
 */
export function initStickyControls(root: HTMLElement): () => void {
  if (typeof window === 'undefined') return () => {};

  const tracked = new Set<HTMLElement>();
  const desktopMq =
    typeof window.matchMedia === 'function' ? window.matchMedia('(min-width: 1024px)') : null;
  let rafId = 0;

  const updateAll = () => {
    rafId = 0;
    if (tracked.size === 0) return;
    if (desktopMq && !desktopMq.matches) return;

    // Batch all DOM reads before any style writes to avoid forced reflows.
    const vh = window.innerHeight;
    const measurements: Array<{ el: HTMLElement; top: string }> = [];

    for (const el of tracked) {
      if (!el.isConnected) {
        tracked.delete(el);
        continue;
      }
      const topPx = Math.min(76, vh - el.offsetHeight - 16);
      measurements.push({ el, top: `${topPx}px` });
    }

    for (const { el, top } of measurements) {
      if (el.style.getPropertyValue('--sticky-top') !== top) {
        el.style.setProperty('--sticky-top', top);
      }
    }
  };

  const scheduleUpdate = () => {
    if (tracked.size === 0 || rafId !== 0) return;
    rafId = window.requestAnimationFrame(updateAll);
  };

  const resizeObserver =
    typeof ResizeObserver !== 'undefined'
      ? new ResizeObserver(() => {
          scheduleUpdate();
        })
      : null;

  const scanControls = () => {
    const nodes = root.querySelectorAll<HTMLElement>('.simulator-controls');
    const current = new Set<HTMLElement>();
    for (const el of nodes) {
      current.add(el);
      if (!tracked.has(el)) {
        tracked.add(el);
        resizeObserver?.observe(el);
      }
    }
    for (const el of tracked) {
      if (!current.has(el)) {
        tracked.delete(el);
        resizeObserver?.unobserve(el);
      }
    }
    scheduleUpdate();
  };

  const mutationObserver =
    typeof MutationObserver !== 'undefined'
      ? new MutationObserver(() => {
          scanControls();
        })
      : null;
  mutationObserver?.observe(root, { childList: true, subtree: true });

  window.addEventListener('resize', scheduleUpdate, { passive: true });
  scanControls();

  return () => {
    if (rafId !== 0) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
    window.removeEventListener('resize', scheduleUpdate);
    mutationObserver?.disconnect();
    resizeObserver?.disconnect();
    tracked.clear();
  };
}

/**
 * Dynamically adjusts `--sticky-top` on `.simulator-controls` panels so that tall
 * control panels stick by their bottom edge when taller than the viewport,
 * eliminating nested internal vertical scrollbars.
 */
export function initStickyControls(root: HTMLElement): () => void {
  if (typeof window === 'undefined') return () => {};

  const tracked = new Set<HTMLElement>();

  const updateAll = () => {
    const vh = window.innerHeight;
    for (const el of tracked) {
      if (!el.isConnected) {
        tracked.delete(el);
        continue;
      }
      const top = Math.min(76, vh - el.offsetHeight - 16);
      el.style.setProperty('--sticky-top', `${top}px`);
    }
  };

  const resizeObserver =
    typeof ResizeObserver !== 'undefined'
      ? new ResizeObserver(() => {
          updateAll();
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
    updateAll();
  };

  resizeObserver?.observe(root);
  const mutationObserver =
    typeof MutationObserver !== 'undefined'
      ? new MutationObserver(() => {
          scanControls();
        })
      : null;
  mutationObserver?.observe(root, { childList: true, subtree: true });

  window.addEventListener('resize', updateAll, { passive: true });
  scanControls();

  return () => {
    window.removeEventListener('resize', updateAll);
    mutationObserver?.disconnect();
    resizeObserver?.disconnect();
    tracked.clear();
  };
}

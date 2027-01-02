/**
 * Subscribe to MediaQueryList changes with Safari 15 (addListener/removeListener) fallback.
 */
export function subscribeMediaQuery(
  mq: MediaQueryList,
  onChange: () => void
): () => void {
  if (typeof mq.addEventListener === 'function') {
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }
  mq.addListener(onChange);
  return () => mq.removeListener(onChange);
}

/**
 * Scroll window to top while respecting prefers-reduced-motion.
 */
export function scrollToTopSafe(): void {
  if (typeof window === 'undefined') return;
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
}

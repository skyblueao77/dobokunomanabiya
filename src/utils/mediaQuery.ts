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

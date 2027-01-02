import { useEffect } from 'react';
import { buildUrlWithPreservedParams } from './exerciseUtils';
import { getSearchParamFromLocation, normalizePathname, replaceHistoryUrl } from './router';

export function readClampedSearchParam(
  params: URLSearchParams,
  key: string,
  fallback: number,
  min: number,
  max: number,
  options?: { emptyAsFallback?: boolean }
): number {
  const raw = params.get(key);
  if (raw === null) return fallback;
  if ((options?.emptyAsFallback ?? true) && raw.trim() === '') return fallback;
  const num = Number(raw);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, num));
}

export function readLocationClampedParam(
  key: string,
  fallback: number,
  min: number,
  max: number
): number {
  const raw = getSearchParamFromLocation(key);
  if (raw === null) return fallback;
  const params = new URLSearchParams();
  params.set(key, raw);
  return readClampedSearchParam(params, key, fallback, min, max);
}

/**
 * Sync unit-owned query parameters via buildUrlWithPreservedParams (preserving
 * safe exercise deep-link keys ex/gen/seed) and skipping no-op replaceState calls.
 * Passing null omits unit-owned keys (default state).
 * Lazy-only: do not import into Entry JS.
 */
export function useUnitQuerySync(
  unitPath: string,
  ownParams: Record<string, string | null> | null
): void {
  const serializedOwn = ownParams === null ? null : new URLSearchParams(
    Object.entries(ownParams).filter((entry): entry is [string, string] => entry[1] !== null)
  ).toString();

  useEffect(() => {
    try {
      if (normalizePathname(window.location.pathname) !== unitPath) {
        return;
      }
      const nextParams =
        serializedOwn && serializedOwn.length > 0 ? new URLSearchParams(serializedOwn) : null;
      const nextUrl = buildUrlWithPreservedParams(unitPath, nextParams);
      if (window.location.pathname + window.location.search !== nextUrl) {
        replaceHistoryUrl(nextUrl);
      }
    } catch {
      // ignore history errors
    }
  }, [unitPath, serializedOwn]);
}

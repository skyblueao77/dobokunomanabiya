import { createContext, useContext } from 'react';
import {
  parseSafeExerciseIdParam,
  parseSafeGenIdParam,
  parseSafeSeedParam,
  parseSafeTabParam,
  type SafeUnitTabParam,
} from './exerciseUtils';
import { getSearchParamFromLocation, replaceHistoryUrl } from './router';

export type UnitTabId = SafeUnitTabParam;

export interface ReturnExerciseTarget {
  exId: string;
  exNumber: number;
  exTitle: string;
}

export interface HighlightExerciseRequest {
  exId: string;
  seq: number;
}

export interface UnitTabsContextValue {
  activeTab: UnitTabId;
  setActiveTab: (tab: UnitTabId) => void;
  returnTarget: ReturnExerciseTarget | null;
  clearReturnTarget: () => void;
  openSimulatorFromExercise: (
    target: ReturnExerciseTarget,
    applyPreset: () => void
  ) => void;
  returnToExercise: () => void;
  highlightRequest: HighlightExerciseRequest | null;
}

export const UnitTabsContext = createContext<UnitTabsContextValue | null>(null);

export function useUnitTabs(): UnitTabsContextValue | null {
  return useContext(UnitTabsContext);
}

/**
 * Determine initial unit tab from URL query parameters:
 * 1) Explicit `?tab=sim|notes|exercise` wins.
 * 2) Exercise deep-link (`?ex=`, `?gen=`, `?seed=`) opens `exercise`.
 * 3) Default (including simulator condition share links) opens `sim`.
 */
export function resolveInitialUnitTab(search?: string): UnitTabId {
  try {
    const params =
      search !== undefined
        ? new URLSearchParams(search)
        : typeof window !== 'undefined'
          ? new URLSearchParams(window.location.search)
          : new URLSearchParams();

    const explicitTab = parseSafeTabParam(params.get('tab'));
    if (explicitTab) return explicitTab;

    if (
      parseSafeExerciseIdParam(params.get('ex')) ||
      parseSafeGenIdParam(params.get('gen')) ||
      parseSafeSeedParam(params.get('seed')) !== null
    ) {
      return 'exercise';
    }
    return 'sim';
  } catch {
    return 'sim';
  }
}

export function resolveInitialUnitTabFromLocation(): UnitTabId {
  try {
    const tabParam = getSearchParamFromLocation('tab');
    const explicitTab = parseSafeTabParam(tabParam);
    if (explicitTab) return explicitTab;

    if (
      parseSafeExerciseIdParam(getSearchParamFromLocation('ex')) ||
      parseSafeGenIdParam(getSearchParamFromLocation('gen')) ||
      parseSafeSeedParam(getSearchParamFromLocation('seed')) !== null
    ) {
      return 'exercise';
    }
    return 'sim';
  } catch {
    return 'sim';
  }
}

/**
 * Replace only the `tab` query parameter on the current URL (omitting `tab` for default `sim`),
 * leaving all simulator condition params and deep-link params intact.
 */
export function syncUnitTabInUrl(tab: UnitTabId): void {
  if (typeof window === 'undefined') return;
  try {
    const params = new URLSearchParams(window.location.search);
    if (tab === 'sim') {
      params.delete('tab');
    } else {
      params.set('tab', tab);
    }
    const qs = params.toString();
    const nextUrl = qs ? `${window.location.pathname}?${qs}` : window.location.pathname;
    if (window.location.pathname + window.location.search !== nextUrl) {
      replaceHistoryUrl(nextUrl);
    }
  } catch {
    // ignore history errors
  }
}

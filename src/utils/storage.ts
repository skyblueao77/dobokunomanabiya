import {
  LEARNING_UNITS,
  UNIT_EXERCISE_IDS,
  normalizeExerciseIdForStorage,
  type UnitId,
} from '../data/curriculum';

const PROGRESS_KEY_V2 = 'dobokunomanabiya-progress-v2';
const PROGRESS_KEY_V1 = 'dobokunomanabiya-progress-v1';
const VALID_UNIT_IDS = new Set<string>(LEARNING_UNITS.map((u) => u.id));

const EXERCISE_ID_TO_UNIT = new Map<string, UnitId>();
for (const [unitId, exerciseIds] of Object.entries(UNIT_EXERCISE_IDS) as [
  UnitId,
  readonly string[],
][]) {
  for (const exId of exerciseIds) {
    EXERCISE_ID_TO_UNIT.set(exId, unitId);
  }
}

export interface StudyProgress {
  completedUnits: UnitId[];
  completedExercisesByUnit: Partial<Record<UnitId, string[]>>;
  lastVisitedUnit: UnitId | null;
}

export const DEFAULT_PROGRESS: StudyProgress = {
  completedUnits: [],
  completedExercisesByUnit: {},
  lastVisitedUnit: null,
};

function sanitizeStringArray(val: unknown): string[] {
  if (!Array.isArray(val)) return [];
  const unique = new Set<string>();
  for (const item of val) {
    if (typeof item === 'string' && item.trim().length > 0 && item.length <= 64) {
      unique.add(item.trim());
    }
  }
  return Array.from(unique);
}

function sanitizeNumberArray(val: unknown): number[] {
  if (!Array.isArray(val)) return [];
  const unique = new Set<number>();
  for (const item of val) {
    if (typeof item === 'number' && Number.isInteger(item) && item >= 0 && item <= 10_000) {
      unique.add(item);
    }
  }
  return Array.from(unique);
}

function addExerciseToMap(
  map: Map<UnitId, Set<string>>,
  unitId: UnitId,
  exerciseId: string
): void {
  const normalized = normalizeExerciseIdForStorage(unitId, exerciseId.trim());
  if (!normalized) return;
  let set = map.get(unitId);
  if (!set) {
    set = new Set<string>();
    map.set(unitId, set);
  }
  set.add(normalized);
}

/**
 * 単元単位で演習完了状態を切り替える（v2 宣言型スキーマ）。
 */
export function applyExerciseProgressUpdate(
  current: StudyProgress,
  unitId: UnitId,
  exerciseId: string,
  mode: 'toggle' | 'mark'
): StudyProgress {
  const normalizedId = normalizeExerciseIdForStorage(unitId, exerciseId.trim());
  if (!normalizedId) return current;

  const list = current.completedExercisesByUnit[unitId] ?? [];
  const exists = list.includes(normalizedId);
  if (mode === 'mark' && exists) return current;

  const nextList = exists
    ? list.filter((id) => id !== normalizedId)
    : [...list, normalizedId];

  const nextByUnit = { ...current.completedExercisesByUnit };
  if (nextList.length === 0) {
    delete nextByUnit[unitId];
  } else {
    nextByUnit[unitId] = nextList;
  }

  return {
    ...current,
    completedExercisesByUnit: nextByUnit,
  };
}

export function validateAndNormalizeProgress(raw: unknown): StudyProgress | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return null;
  }
  const obj = raw as Record<string, unknown>;
  const hasKnownKey =
    'completedUnits' in obj ||
    'completedExercisesByUnit' in obj ||
    'completedProblemIds' in obj ||
    'completedContinuumExerciseIds' in obj ||
    'completedMathProgExerciseIds' in obj ||
    'completedBasicExerciseIds' in obj ||
    'lastVisitedUnit' in obj;
  if (!hasKnownKey) {
    return null;
  }

  const completedUnits = sanitizeStringArray(obj.completedUnits).filter((id): id is UnitId =>
    VALID_UNIT_IDS.has(id)
  );
  const lastVisitedUnit =
    typeof obj.lastVisitedUnit === 'string' && VALID_UNIT_IDS.has(obj.lastVisitedUnit)
      ? (obj.lastVisitedUnit as UnitId)
      : null;

  const byUnitMap = new Map<UnitId, Set<string>>();

  // v2 schema: completedExercisesByUnit
  if (
    obj.completedExercisesByUnit &&
    typeof obj.completedExercisesByUnit === 'object' &&
    !Array.isArray(obj.completedExercisesByUnit)
  ) {
    for (const [unitKey, rawList] of Object.entries(
      obj.completedExercisesByUnit as Record<string, unknown>
    )) {
      if (!VALID_UNIT_IDS.has(unitKey)) continue;
      const unitId = unitKey as UnitId;
      for (const exId of sanitizeStringArray(rawList)) {
        addExerciseToMap(byUnitMap, unitId, exId);
      }
    }
  }

  // Legacy v1 schema migration
  for (const numId of sanitizeNumberArray(obj.completedProblemIds)) {
    addExerciseToMap(byUnitMap, 'mohr-circle', `mohr-q${numId}`);
  }
  const legacyBuckets = [
    obj.completedContinuumExerciseIds,
    obj.completedMathProgExerciseIds,
    obj.completedBasicExerciseIds,
  ];
  for (const bucket of legacyBuckets) {
    for (const rawId of sanitizeStringArray(bucket)) {
      const resolvedUnit =
        EXERCISE_ID_TO_UNIT.get(rawId) ??
        (/^\d+$/.test(rawId) ? ('mohr-circle' as UnitId) : undefined);
      if (resolvedUnit) {
        addExerciseToMap(byUnitMap, resolvedUnit, rawId);
      }
    }
  }

  const completedExercisesByUnit: Partial<Record<UnitId, string[]>> = {};
  for (const [unitId, set] of byUnitMap.entries()) {
    if (set.size > 0) {
      completedExercisesByUnit[unitId] = Array.from(set);
    }
  }

  return {
    completedUnits,
    completedExercisesByUnit,
    lastVisitedUnit,
  };
}

export function loadStudyProgress(): StudyProgress {
  try {
    const rawV2 = window.localStorage.getItem(PROGRESS_KEY_V2);
    if (rawV2) {
      const parsed: unknown = JSON.parse(rawV2);
      const normalized = validateAndNormalizeProgress(parsed);
      if (normalized) return normalized;
    }
    const rawV1 = window.localStorage.getItem(PROGRESS_KEY_V1);
    if (rawV1) {
      const parsed: unknown = JSON.parse(rawV1);
      const migrated = validateAndNormalizeProgress(parsed);
      if (migrated) return migrated;
    }
    return DEFAULT_PROGRESS;
  } catch {
    return DEFAULT_PROGRESS;
  }
}

export function saveStudyProgress(progress: StudyProgress): void {
  try {
    window.localStorage.setItem(PROGRESS_KEY_V2, JSON.stringify(progress));
  } catch {
    // Graceful no-op when storage is unavailable
  }
}

export function resetStudyProgress(): void {
  try {
    window.localStorage.removeItem(PROGRESS_KEY_V2);
    window.localStorage.removeItem(PROGRESS_KEY_V1);
  } catch {
    // Graceful no-op when storage is unavailable
  }
}

export function exportProgressJson(progress: StudyProgress): string {
  return JSON.stringify(
    {
      schema: 'dobokunomanabiya-progress-v2',
      exportedAt: new Date().toISOString(),
      ...progress,
    },
    null,
    2
  );
}

export type ThemePreference = 'system' | 'light' | 'dark';

export function getThemePreference(): ThemePreference {
  try {
    const val = window.localStorage.getItem('color-scheme');
    if (val === 'light' || val === 'dark') return val;
    return 'system';
  } catch {
    return 'system';
  }
}

export function applyThemePreference(pref: ThemePreference): void {
  const meta = document.querySelector('meta[name="color-scheme"]');
  const content = pref === 'system' ? 'light dark' : pref;
  if (meta) {
    meta.setAttribute('content', content);
  }
  try {
    if (pref === 'system') {
      window.localStorage.removeItem('color-scheme');
    } else {
      window.localStorage.setItem('color-scheme', pref);
    }
  } catch {
    // Ignore storage restriction
  }
}

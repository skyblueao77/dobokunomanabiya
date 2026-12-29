import {
  LEARNING_UNITS,
  UNIT_EXERCISE_IDS,
  normalizeExerciseIdForStorage,
  type UnitId,
} from '../data/curriculum';

export const PROGRESS_KEY_V2 = 'dobokunomanabiya-progress-v2';
export const PROGRESS_KEY_V1 = 'dobokunomanabiya-progress-v1';
export const PROGRESS_SYNC_EVENT = 'dobokunomanabiya:progress-sync';
const VALID_UNIT_IDS = new Set<string>(LEARNING_UNITS.map((u) => u.id));

const EXERCISE_ID_TO_UNIT = new Map<string, UnitId>();
const VALID_EXERCISE_IDS_BY_UNIT = new Map<UnitId, Set<string>>();
for (const [unitId, exerciseIds] of Object.entries(UNIT_EXERCISE_IDS) as [
  UnitId,
  readonly string[],
][]) {
  const normalizedIds = new Set<string>();
  for (const exId of exerciseIds) {
    const normalizedId = normalizeExerciseIdForStorage(unitId, exId);
    EXERCISE_ID_TO_UNIT.set(exId, unitId);
    EXERCISE_ID_TO_UNIT.set(normalizedId, unitId);
    normalizedIds.add(normalizedId);
  }
  VALID_EXERCISE_IDS_BY_UNIT.set(unitId, normalizedIds);
}

export interface StudyProgress {
  completedUnits: UnitId[];
  completedExercisesByUnit: Partial<Record<UnitId, string[]>>;
  missedExercisesByUnit?: Partial<Record<UnitId, string[]>>;
  lastVisitedUnit: UnitId | null;
}

export const DEFAULT_PROGRESS: StudyProgress = {
  completedUnits: [],
  completedExercisesByUnit: {},
  lastVisitedUnit: null,
};

export function resolveUnitIdByExerciseId(exerciseId: string): UnitId | undefined {
  const trimmed = exerciseId.trim();
  if (!trimmed) return undefined;
  return EXERCISE_ID_TO_UNIT.get(trimmed);
}

export function notifyProgressSync(): void {
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
    try {
      window.dispatchEvent(new CustomEvent(PROGRESS_SYNC_EVENT));
    } catch {
      // Ignore environments without CustomEvent dispatch support
    }
  }
}

const MAX_SANITIZED_ARRAY_LENGTH = 1000;

function sanitizeStringArray(val: unknown): string[] {
  if (!Array.isArray(val)) return [];
  const unique = new Set<string>();
  const limit = Math.min(val.length, MAX_SANITIZED_ARRAY_LENGTH);
  for (let i = 0; i < limit; i += 1) {
    const item = val[i];
    if (typeof item === 'string' && item.trim().length > 0 && item.length <= 64) {
      unique.add(item.trim());
    }
  }
  return Array.from(unique);
}

function sanitizeNumberArray(val: unknown): number[] {
  if (!Array.isArray(val)) return [];
  const unique = new Set<number>();
  const limit = Math.min(val.length, MAX_SANITIZED_ARRAY_LENGTH);
  for (let i = 0; i < limit; i += 1) {
    const item = val[i];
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
  if (!normalized || !VALID_EXERCISE_IDS_BY_UNIT.get(unitId)?.has(normalized)) return;
  let set = map.get(unitId);
  if (!set) {
    set = new Set<string>();
    map.set(unitId, set);
  }
  set.add(normalized);
}

function sanitizeExercisesByUnitRecord(raw: unknown): Partial<Record<UnitId, string[]>> {
  const map = new Map<UnitId, Set<string>>();
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    for (const [unitKey, rawList] of Object.entries(raw as Record<string, unknown>)) {
      if (!VALID_UNIT_IDS.has(unitKey)) continue;
      const unitId = unitKey as UnitId;
      for (const exId of sanitizeStringArray(rawList)) {
        addExerciseToMap(map, unitId, exId);
      }
    }
  }
  const result: Partial<Record<UnitId, string[]>> = {};
  for (const [unitId, set] of map.entries()) {
    if (set.size > 0) {
      result[unitId] = Array.from(set);
    }
  }
  return result;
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
  if (!normalizedId || !VALID_EXERCISE_IDS_BY_UNIT.get(unitId)?.has(normalizedId)) return current;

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

/**
 * 単元単位で「直近の採点が不正解（要再挑戦）」状態を更新する。
 * 不正解なら追加、正解なら解除し、空になった場合はフィールド自体を省略する。
 */
export function applyExerciseMissedUpdate(
  current: StudyProgress,
  unitId: UnitId,
  exerciseId: string,
  outcome: 'correct' | 'incorrect'
): StudyProgress {
  const normalizedId = normalizeExerciseIdForStorage(unitId, exerciseId.trim());
  if (!normalizedId || !VALID_EXERCISE_IDS_BY_UNIT.get(unitId)?.has(normalizedId)) return current;

  const currentMissed = current.missedExercisesByUnit ?? {};
  const list = currentMissed[unitId] ?? [];
  const exists = list.includes(normalizedId);

  if (outcome === 'incorrect') {
    if (exists) return current;
    return {
      ...current,
      missedExercisesByUnit: {
        ...currentMissed,
        [unitId]: [...list, normalizedId],
      },
    };
  }

  if (!exists) return current;
  const nextList = list.filter((id) => id !== normalizedId);
  const nextMissed = { ...currentMissed };
  if (nextList.length === 0) {
    delete nextMissed[unitId];
  } else {
    nextMissed[unitId] = nextList;
  }

  if (Object.keys(nextMissed).length === 0) {
    return {
      completedUnits: current.completedUnits,
      completedExercisesByUnit: current.completedExercisesByUnit,
      lastVisitedUnit: current.lastVisitedUnit,
    };
  }

  return {
    ...current,
    missedExercisesByUnit: nextMissed,
  };
}

export function validateAndNormalizeProgress(raw: unknown): StudyProgress | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return null;
  }
  const root = raw as Record<string, unknown>;
  if (
    typeof root.schema === 'string' &&
    root.schema.startsWith('dobokunomanabiya-progress-') &&
    root.schema !== PROGRESS_KEY_V1 &&
    root.schema !== PROGRESS_KEY_V2
  ) {
    return null;
  }
  const obj =
    root.progress && typeof root.progress === 'object' && !Array.isArray(root.progress)
      ? (root.progress as Record<string, unknown>)
      : root;
  const hasKnownKey =
    'completedUnits' in obj ||
    'completedExercisesByUnit' in obj ||
    'missedExercisesByUnit' in obj ||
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

  const missedExercisesByUnit = sanitizeExercisesByUnitRecord(obj.missedExercisesByUnit);

  const normalized: StudyProgress = {
    completedUnits,
    completedExercisesByUnit,
    lastVisitedUnit,
  };
  if (Object.keys(missedExercisesByUnit).length > 0) {
    normalized.missedExercisesByUnit = missedExercisesByUnit;
  }
  return normalized;
}

function parseStoredProgress(raw: string | null): StudyProgress | null {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    return validateAndNormalizeProgress(parsed);
  } catch {
    return null;
  }
}

export function loadStudyProgress(): StudyProgress {
  try {
    const normalizedV2 = parseStoredProgress(window.localStorage.getItem(PROGRESS_KEY_V2));
    if (normalizedV2) return normalizedV2;
    const migratedV1 = parseStoredProgress(window.localStorage.getItem(PROGRESS_KEY_V1));
    if (migratedV1) return migratedV1;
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
  notifyProgressSync();
}

export function exportProgressJson(progress: StudyProgress): string {
  return JSON.stringify(
    {
      schema: PROGRESS_KEY_V2,
      exportedAt: new Date().toISOString(),
      progress,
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

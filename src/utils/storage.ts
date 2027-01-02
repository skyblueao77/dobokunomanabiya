import {
  LEARNING_UNITS,
  UNIT_EXERCISE_IDS,
  normalizeExerciseIdForStorage,
  type UnitId,
} from '../data/curriculum';

export const PROGRESS_KEY_V2 = 'dobokunomanabiya-progress-v2';
export const PROGRESS_KEY_V1 = 'dobokunomanabiya-progress-v1';
export const PROGRESS_BACKUP_KEY = 'dobokunomanabiya-progress-backup';
export const PROGRESS_SYNC_EVENT = 'dobokunomanabiya:progress-sync';

/**
 * 将来、単元IDや演習IDを改名・統合する際は既存ユーザーの進捗を失わないよう
 * ここへ旧ID→新IDのエイリアスを追加してください（直接IDを削除・改名しないこと）。
 */
export const UNIT_ID_ALIASES: Readonly<Record<string, UnitId>> = {};
export const EXERCISE_ID_ALIASES: Readonly<Record<string, string>> = {};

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

const KNOWN_PROGRESS_ROOT_KEYS = new Set<string>([
  'schema',
  'exportedAt',
  'progress',
  'completedUnits',
  'completedExercisesByUnit',
  'missedExercisesByUnit',
  'lastVisitedUnit',
  'completedProblemIds',
  'completedContinuumExerciseIds',
  'completedMathProgExerciseIds',
  'completedBasicExerciseIds',
]);

function isPlainRecord(val: unknown): val is Record<string, unknown> {
  return Boolean(val) && typeof val === 'object' && !Array.isArray(val);
}

function parseJsonObject(raw: string | null): Record<string, unknown> | null {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    return isPlainRecord(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function isFutureSchemaObject(obj: Record<string, unknown> | null): boolean {
  if (!obj) return false;
  return (
    typeof obj.schema === 'string' &&
    obj.schema.startsWith('dobokunomanabiya-progress-') &&
    obj.schema !== PROGRESS_KEY_V1 &&
    obj.schema !== PROGRESS_KEY_V2
  );
}

function resolveCanonicalUnitId(rawId: string): UnitId | undefined {
  if (VALID_UNIT_IDS.has(rawId)) return rawId as UnitId;
  return UNIT_ID_ALIASES[rawId];
}

function resolveCanonicalExerciseId(unitId: UnitId, rawId: string): string {
  const trimmed = rawId.trim();
  const aliased = EXERCISE_ID_ALIASES[trimmed] ?? trimmed;
  return normalizeExerciseIdForStorage(unitId, aliased);
}

function hasUnknownCatalogIds(obj: Record<string, unknown>): boolean {
  const target = isPlainRecord(obj.progress) ? obj.progress : obj;
  if (Array.isArray(target.completedUnits)) {
    for (const item of target.completedUnits) {
      if (typeof item === 'string' && !resolveCanonicalUnitId(item.trim())) return true;
    }
  }
  for (const mapKey of ['completedExercisesByUnit', 'missedExercisesByUnit'] as const) {
    const rawMap = target[mapKey];
    if (!isPlainRecord(rawMap)) continue;
    for (const [unitKey, rawList] of Object.entries(rawMap)) {
      const unitId = resolveCanonicalUnitId(unitKey);
      if (!unitId) return true;
      if (!Array.isArray(rawList)) continue;
      const validSet = VALID_EXERCISE_IDS_BY_UNIT.get(unitId);
      for (const ex of rawList) {
        if (typeof ex === 'string' && ex.trim().length > 0) {
          const canonical = resolveCanonicalExerciseId(unitId, ex);
          if (!validSet?.has(canonical)) return true;
        }
      }
    }
  }
  return false;
}

function writeBackupRaw(raw: string): void {
  if (!raw) return;
  try {
    if (window.localStorage.getItem(PROGRESS_BACKUP_KEY) !== raw) {
      window.localStorage.setItem(PROGRESS_BACKUP_KEY, raw);
    }
  } catch {
    // Graceful no-op when storage is full or unavailable
  }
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
  const aliased = EXERCISE_ID_ALIASES[trimmed] ?? trimmed;
  return EXERCISE_ID_TO_UNIT.get(aliased) ?? EXERCISE_ID_TO_UNIT.get(trimmed);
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
  const normalized = resolveCanonicalExerciseId(unitId, exerciseId);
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
  if (isPlainRecord(raw)) {
    for (const [unitKey, rawList] of Object.entries(raw)) {
      const unitId = resolveCanonicalUnitId(unitKey);
      if (!unitId) continue;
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
  const normalizedId = resolveCanonicalExerciseId(unitId, exerciseId);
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
  const normalizedId = resolveCanonicalExerciseId(unitId, exerciseId);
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
  if (!isPlainRecord(raw)) {
    return null;
  }
  const root = raw;
  if (isFutureSchemaObject(root)) {
    return null;
  }
  const obj = isPlainRecord(root.progress) ? root.progress : root;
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

  const completedUnitsSet = new Set<UnitId>();
  for (const id of sanitizeStringArray(obj.completedUnits)) {
    const resolved = resolveCanonicalUnitId(id);
    if (resolved) completedUnitsSet.add(resolved);
  }
  const completedUnits = Array.from(completedUnitsSet);
  const lastVisitedUnit =
    typeof obj.lastVisitedUnit === 'string'
      ? (resolveCanonicalUnitId(obj.lastVisitedUnit) ?? null)
      : null;

  const byUnitMap = new Map<UnitId, Set<string>>();

  // v2 schema: completedExercisesByUnit
  if (isPlainRecord(obj.completedExercisesByUnit)) {
    for (const [unitKey, rawList] of Object.entries(obj.completedExercisesByUnit)) {
      const unitId = resolveCanonicalUnitId(unitKey);
      if (!unitId) continue;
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
        resolveUnitIdByExerciseId(rawId) ??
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

/**
 * JSON インポート等で既存データを明示的に置換する直前に、現在の生データを退避する。
 */
export function backupCurrentProgressBeforeReplace(): void {
  try {
    const existingRaw = window.localStorage.getItem(PROGRESS_KEY_V2);
    if (existingRaw && !isFutureSchemaObject(parseJsonObject(existingRaw))) {
      writeBackupRaw(existingRaw);
    }
  } catch {
    // Graceful no-op when storage is unavailable
  }
}

/**
 * 進捗を localStorage へ保存する。
 * - 将来スキーマ（v3 等）が存在する場合は上書きせず false を返して保護する。
 * - 破損データや現行カタログ外の未知 ID が含まれる場合は上書き前に退避する。
 * - 将来の拡張トップレベルフィールドはそのまま保持する。
 */
export function saveStudyProgress(progress: StudyProgress): boolean {
  try {
    const existingRaw = window.localStorage.getItem(PROGRESS_KEY_V2);
    const existingObj = parseJsonObject(existingRaw);
    if (isFutureSchemaObject(existingObj)) {
      return false;
    }

    const extraFields: Record<string, unknown> = {};
    if (existingRaw) {
      if (!existingObj || !validateAndNormalizeProgress(existingObj) || hasUnknownCatalogIds(existingObj)) {
        writeBackupRaw(existingRaw);
      }
      if (existingObj) {
        for (const [k, v] of Object.entries(existingObj)) {
          if (!KNOWN_PROGRESS_ROOT_KEYS.has(k)) {
            extraFields[k] = v;
          }
        }
      }
    }

    const payload: Record<string, unknown> = {
      ...extraFields,
      schema: PROGRESS_KEY_V2,
      completedUnits: progress.completedUnits,
      completedExercisesByUnit: progress.completedExercisesByUnit,
      lastVisitedUnit: progress.lastVisitedUnit,
    };
    if (progress.missedExercisesByUnit && Object.keys(progress.missedExercisesByUnit).length > 0) {
      payload.missedExercisesByUnit = progress.missedExercisesByUnit;
    }

    window.localStorage.setItem(PROGRESS_KEY_V2, JSON.stringify(payload));
    return true;
  } catch {
    // Graceful no-op when storage is unavailable
    return false;
  }
}

export function resetStudyProgress(): void {
  try {
    window.localStorage.removeItem(PROGRESS_KEY_V2);
    window.localStorage.removeItem(PROGRESS_KEY_V1);
    window.localStorage.removeItem(PROGRESS_BACKUP_KEY);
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
    if (val === 'light' || val === 'dark' || val === 'system') return val;
    return 'light';
  } catch {
    return 'light';
  }
}

export function applyThemePreference(pref: ThemePreference): void {
  const meta = document.querySelector('meta[name="color-scheme"]');
  const content = pref === 'system' ? 'light dark' : pref;
  if (meta) {
    meta.setAttribute('content', content);
  }
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  if (themeMeta) {
    const prefersDark =
      pref === 'dark' ||
      (pref === 'system' &&
        typeof window !== 'undefined' &&
        Boolean(window.matchMedia?.('(prefers-color-scheme: dark)').matches));
    themeMeta.setAttribute('content', prefersDark ? '#0f172a' : '#f5f4f0');
  }
  try {
    window.localStorage.setItem('color-scheme', pref);
  } catch {
    // Ignore storage restriction
  }
}

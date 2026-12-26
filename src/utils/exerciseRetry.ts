import type { ExerciseDifficulty } from './exerciseUtils';
import {
  PROGRESS_KEY_V1,
  PROGRESS_KEY_V2,
  PROGRESS_SYNC_EVENT,
  applyExerciseMissedUpdate,
  loadStudyProgress,
  notifyProgressSync,
  resolveUnitIdByExerciseId,
  saveStudyProgress,
  type StudyProgress,
} from './storage';

export type ExerciseStatusFilter = 'all' | 'unsolved' | 'missed';

export interface ExerciseFilterCandidate {
  id: string;
  difficulty?: ExerciseDifficulty;
}

export interface ExerciseFilterOptions {
  difficultyFilter: 'all' | ExerciseDifficulty;
  statusFilter: ExerciseStatusFilter;
  completedIds: readonly string[];
  missedIds: readonly string[];
  /** Exercises answered correctly during the current view so cards stay visible for review. */
  sessionSolvedIds?: readonly string[];
  /** Snapshot of missed IDs kept visible for the active retry session until re-filtered. */
  sessionRetryIds?: readonly string[];
}

/**
 * Given a list of exercises (standalone unit or single chapter), returns the ordered list
 * of exercise IDs whose last graded attempt was incorrect in the stored progress.
 */
export function getMissedIdsForExercises(
  exercises: ReadonlyArray<{ id: string }>,
  progress: StudyProgress
): string[] {
  const missedMap = progress.missedExercisesByUnit;
  if (!missedMap) return [];
  const result: string[] = [];
  const seen = new Set<string>();
  for (const ex of exercises) {
    if (seen.has(ex.id)) continue;
    const unitId = resolveUnitIdByExerciseId(ex.id);
    if (!unitId) continue;
    const unitMissed = missedMap[unitId];
    if (unitMissed && unitMissed.includes(ex.id)) {
      seen.add(ex.id);
      result.push(ex.id);
    }
  }
  return result;
}

/**
 * Filters exercises by difficulty and completion/retry status.
 *
 * Semantics:
 * - `statusFilter === 'all'`: ignores completion/missed state.
 * - `statusFilter === 'unsolved'`: hides completed exercises unless answered correctly in the
 *   current session (`sessionSolvedIds`).
 * - `statusFilter === 'missed'`: shows exercises whose last graded attempt was incorrect
 *   (`missedIds`), plus any IDs retained from the start of the active retry session
 *   (`sessionRetryIds`) so cards do not vanish mid-explanation after being solved.
 */
export function filterExercises<T extends ExerciseFilterCandidate>(
  exercises: readonly T[],
  options: ExerciseFilterOptions
): T[] {
  const {
    difficultyFilter,
    statusFilter,
    completedIds,
    missedIds,
    sessionSolvedIds = [],
    sessionRetryIds = [],
  } = options;

  const completedSet = statusFilter === 'unsolved' ? new Set(completedIds) : null;
  const sessionSolvedSet = statusFilter === 'unsolved' ? new Set(sessionSolvedIds) : null;
  const missedSet = statusFilter === 'missed' ? new Set(missedIds) : null;
  const sessionRetrySet = statusFilter === 'missed' ? new Set(sessionRetryIds) : null;

  return exercises.filter((ex) => {
    if (difficultyFilter !== 'all' && ex.difficulty !== difficultyFilter) {
      return false;
    }
    if (statusFilter === 'unsolved') {
      if (completedSet?.has(ex.id) && !sessionSolvedSet?.has(ex.id)) {
        return false;
      }
    } else if (statusFilter === 'missed') {
      if (!missedSet?.has(ex.id) && !sessionRetrySet?.has(ex.id)) {
        return false;
      }
    }
    return true;
  });
}

/**
 * Records a graded attempt ('correct' or 'incorrect') for an exercise in localStorage
 * under `dobokunomanabiya-progress-v2` and notifies same-tab listeners.
 */
export function recordExerciseAttempt(
  exerciseId: string,
  outcome: 'correct' | 'incorrect'
): StudyProgress {
  const current = loadStudyProgress();
  const unitId = resolveUnitIdByExerciseId(exerciseId);
  if (!unitId) return current;
  const updated = applyExerciseMissedUpdate(current, unitId, exerciseId, outcome);
  if (updated === current) return current;
  saveStudyProgress(updated);
  notifyProgressSync();
  return updated;
}

/**
 * Subscribes to both same-tab progress sync events and cross-tab localStorage changes.
 */
export function subscribeProgressSync(onStoreChange: () => void): () => void {
  if (typeof window === 'undefined') {
    return () => {};
  }
  const onSync = () => onStoreChange();
  const onStorage = (e: StorageEvent) => {
    if (e.key === PROGRESS_KEY_V2 || e.key === PROGRESS_KEY_V1 || e.key === null) {
      onStoreChange();
    }
  };
  window.addEventListener(PROGRESS_SYNC_EVENT, onSync);
  window.addEventListener('storage', onStorage);
  return () => {
    window.removeEventListener(PROGRESS_SYNC_EVENT, onSync);
    window.removeEventListener('storage', onStorage);
  };
}

/**
 * Returns a primitive comma-separated snapshot key for `useSyncExternalStore`
 * representing the missed exercise IDs belonging to the given exercise list.
 */
export function readMissedIdsSnapshotKey(exercises: ReadonlyArray<{ id: string }>): string {
  if (typeof window === 'undefined') return '';
  return getMissedIdsForExercises(exercises, loadStudyProgress()).join(',');
}

import { beforeEach, describe, expect, it } from 'vitest';
import {
  DEFAULT_PROGRESS,
  PROGRESS_KEY_V1,
  PROGRESS_KEY_V2,
  PROGRESS_SYNC_EVENT,
  loadStudyProgress,
  saveStudyProgress,
  type StudyProgress,
} from './storage';
import {
  filterExercises,
  getMissedIdsForExercises,
  readMissedIdsSnapshotKey,
  recordExerciseAttempt,
  subscribeProgressSync,
  type ExerciseFilterCandidate,
} from './exerciseRetry';

function createMockWindow(): {
  win: Window & typeof globalThis;
  emitStorage: (key: string | null) => void;
} {
  const store = new Map<string, string>();
  const target = new EventTarget();
  const localStorage: Storage = {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.get(key) ?? null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, value);
    },
  };

  const win = {
    localStorage,
    addEventListener: target.addEventListener.bind(target),
    removeEventListener: target.removeEventListener.bind(target),
    dispatchEvent: target.dispatchEvent.bind(target),
  } as unknown as Window & typeof globalThis;

  return {
    win,
    emitStorage(key: string | null) {
      const event = new Event('storage') as StorageEvent;
      Object.defineProperty(event, 'key', { value: key });
      target.dispatchEvent(event);
    },
  };
}

const BEAM_EXERCISES: ExerciseFilterCandidate[] = [
  { id: 'beam-q1', difficulty: 'basic' },
  { id: 'beam-q2', difficulty: 'standard' },
  { id: 'beam-q3', difficulty: 'exam' },
];

const MOHR_EXERCISES: ExerciseFilterCandidate[] = [
  { id: 'mohr-q1', difficulty: 'basic' },
  { id: 'mohr-q2', difficulty: 'standard' },
];

describe('exerciseRetry helpers', () => {
  let emitStorage: (key: string | null) => void;

  beforeEach(() => {
    const mock = createMockWindow();
    emitStorage = mock.emitStorage;
    Object.defineProperty(globalThis, 'window', {
      value: mock.win,
      configurable: true,
      writable: true,
    });
  });

  it('extracts missed IDs per exercise list and isolates units cleanly', () => {
    const emptyProgress: StudyProgress = { ...DEFAULT_PROGRESS };
    expect(getMissedIdsForExercises(BEAM_EXERCISES, emptyProgress)).toEqual([]);

    const mixedProgress: StudyProgress = {
      ...DEFAULT_PROGRESS,
      missedExercisesByUnit: {
        'beam-sfd-bmd': ['beam-q3', 'beam-q1'],
        'mohr-circle': ['mohr-q2'],
      },
    };
    // Preserves exercise display order within the current unit
    expect(getMissedIdsForExercises(BEAM_EXERCISES, mixedProgress)).toEqual([
      'beam-q1',
      'beam-q3',
    ]);
    // Switching units isolates to that unit's missed exercises
    expect(getMissedIdsForExercises(MOHR_EXERCISES, mixedProgress)).toEqual(['mohr-q2']);
  });

  it('filters none missed, some missed, all missed, and difficulty combinations', () => {
    // None missed
    expect(
      filterExercises(BEAM_EXERCISES, {
        difficultyFilter: 'all',
        statusFilter: 'missed',
        completedIds: ['beam-q1'],
        missedIds: [],
      })
    ).toEqual([]);

    // Some missed (including a previously completed exercise re-attempted incorrectly)
    expect(
      filterExercises(BEAM_EXERCISES, {
        difficultyFilter: 'all',
        statusFilter: 'missed',
        completedIds: ['beam-q1'],
        missedIds: ['beam-q1', 'beam-q3'],
      }).map((e) => e.id)
    ).toEqual(['beam-q1', 'beam-q3']);

    // All missed
    expect(
      filterExercises(BEAM_EXERCISES, {
        difficultyFilter: 'all',
        statusFilter: 'missed',
        completedIds: [],
        missedIds: ['beam-q1', 'beam-q2', 'beam-q3'],
      }).map((e) => e.id)
    ).toEqual(['beam-q1', 'beam-q2', 'beam-q3']);

    // Combined with difficulty filter
    expect(
      filterExercises(BEAM_EXERCISES, {
        difficultyFilter: 'exam',
        statusFilter: 'missed',
        completedIds: [],
        missedIds: ['beam-q1', 'beam-q3'],
      }).map((e) => e.id)
    ).toEqual(['beam-q3']);
  });

  it('retains newly solved cards during an active retry session and clears on re-filter', () => {
    // User started retry session with beam-q1 and beam-q2 missed, then answered beam-q1 correctly
    const duringSession = filterExercises(BEAM_EXERCISES, {
      difficultyFilter: 'all',
      statusFilter: 'missed',
      completedIds: ['beam-q1'],
      missedIds: ['beam-q2'],
      sessionRetryIds: ['beam-q1', 'beam-q2'],
    });
    expect(duringSession.map((e) => e.id)).toEqual(['beam-q1', 'beam-q2']);

    // After re-filtering / toggling off & back on, only still-missed beam-q2 remains
    const afterRefilter = filterExercises(BEAM_EXERCISES, {
      difficultyFilter: 'all',
      statusFilter: 'missed',
      completedIds: ['beam-q1'],
      missedIds: ['beam-q2'],
      sessionRetryIds: ['beam-q2'],
    });
    expect(afterRefilter.map((e) => e.id)).toEqual(['beam-q2']);

    // Unsolved filter keeps session-solved card visible
    const unsolvedDuringSession = filterExercises(BEAM_EXERCISES, {
      difficultyFilter: 'all',
      statusFilter: 'unsolved',
      completedIds: ['beam-q1'],
      missedIds: [],
      sessionSolvedIds: ['beam-q1'],
    });
    expect(unsolvedDuringSession.map((e) => e.id)).toEqual(['beam-q1', 'beam-q2', 'beam-q3']);
  });

  it('persists graded attempts across reloads and dispatches sync events without duplicate noise', () => {
    let syncEvents = 0;
    const unsubscribe = subscribeProgressSync(() => {
      syncEvents += 1;
    });

    // Seed existing completed exercise
    saveStudyProgress({
      completedUnits: [],
      completedExercisesByUnit: { 'beam-sfd-bmd': ['beam-q2'] },
      lastVisitedUnit: 'beam-sfd-bmd',
    });

    // Record incorrect attempt on beam-q1 and mohr-q1
    recordExerciseAttempt('beam-q1', 'incorrect');
    expect(syncEvents).toBe(1);
    expect(readMissedIdsSnapshotKey(BEAM_EXERCISES)).toBe('beam-q1');

    // Duplicate incorrect attempt does not fire redundant sync
    recordExerciseAttempt('beam-q1', 'incorrect');
    expect(syncEvents).toBe(1);

    recordExerciseAttempt('mohr-q1', 'incorrect');
    expect(syncEvents).toBe(2);
    expect(readMissedIdsSnapshotKey(MOHR_EXERCISES)).toBe('mohr-q1');

    // Unknown exercise ID is a safe no-op
    recordExerciseAttempt('unknown-ex-1', 'incorrect');
    expect(syncEvents).toBe(2);

    // Solving beam-q1 clears it from missed while keeping mohr-q1 and completed exercises
    recordExerciseAttempt('beam-q1', 'correct');
    expect(syncEvents).toBe(3);
    expect(readMissedIdsSnapshotKey(BEAM_EXERCISES)).toBe('');
    expect(loadStudyProgress()).toEqual({
      completedUnits: [],
      completedExercisesByUnit: { 'beam-sfd-bmd': ['beam-q2'] },
      missedExercisesByUnit: { 'mohr-circle': ['mohr-q1'] },
      lastVisitedUnit: 'beam-sfd-bmd',
    });

    // Solving mohr-q1 removes missedExercisesByUnit completely
    recordExerciseAttempt('mohr-q1', 'correct');
    expect('missedExercisesByUnit' in loadStudyProgress()).toBe(false);

    // Storage event sync filtering
    const beforeStorage = syncEvents;
    emitStorage('unrelated-key');
    expect(syncEvents).toBe(beforeStorage);
    emitStorage(PROGRESS_KEY_V2);
    expect(syncEvents).toBe(beforeStorage + 1);
    emitStorage(PROGRESS_KEY_V1);
    expect(syncEvents).toBe(beforeStorage + 2);
    emitStorage(null);
    expect(syncEvents).toBe(beforeStorage + 3);

    // Direct custom sync event
    window.dispatchEvent(new CustomEvent(PROGRESS_SYNC_EVENT));
    expect(syncEvents).toBe(beforeStorage + 4);

    unsubscribe();
    emitStorage(PROGRESS_KEY_V2);
    expect(syncEvents).toBe(beforeStorage + 4);
  });
});

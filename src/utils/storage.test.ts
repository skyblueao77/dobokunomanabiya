import { beforeEach, describe, expect, it } from 'vitest';
import {
  DEFAULT_PROGRESS,
  PROGRESS_KEY_V2,
  applyExerciseProgressUpdate,
  exportProgressJson,
  loadStudyProgress,
  resetStudyProgress,
  saveStudyProgress,
  validateAndNormalizeProgress,
} from './storage';

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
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
}

describe('study progress storage validation & serialization', () => {
  beforeEach(() => {
    const mockWindow = { localStorage: createMemoryStorage() } as unknown as Window & typeof globalThis;
    Object.defineProperty(globalThis, 'window', {
      value: mockWindow,
      configurable: true,
      writable: true,
    });
  });

  it('validates and normalizes exported v2 progress JSON cleanly', () => {
    const sample = {
      ...DEFAULT_PROGRESS,
      completedUnits: ['beam-sfd-bmd', 'mohr-circle'] as const,
      completedExercisesByUnit: {
        'mohr-circle': ['1', 'mohr-q2', 'mohr-q2'],
        'beam-sfd-bmd': ['beam-q1', 'beam-q1'],
        'open-channel-flow': ['channel-q2'],
        'geomechanics-continuum': ['ch1-q1'],
        'lp-optimization': ['lp-ch1-q1'],
      },
      lastVisitedUnit: 'beam-sfd-bmd' as const,
    };
    const json = exportProgressJson({
      ...sample,
      completedUnits: [...sample.completedUnits],
    });
    const parsed = JSON.parse(json) as Record<string, unknown>;
    expect(parsed.schema).toBe('dobokunomanabiya-progress-v2');
    expect('completedUnits' in parsed).toBe(false);
    expect('lastVisitedUnit' in parsed).toBe(false);
    expect(parsed.progress).toEqual({
      completedUnits: ['beam-sfd-bmd', 'mohr-circle'],
      completedExercisesByUnit: {
        'mohr-circle': ['1', 'mohr-q2', 'mohr-q2'],
        'beam-sfd-bmd': ['beam-q1', 'beam-q1'],
        'open-channel-flow': ['channel-q2'],
        'geomechanics-continuum': ['ch1-q1'],
        'lp-optimization': ['lp-ch1-q1'],
      },
      lastVisitedUnit: 'beam-sfd-bmd',
    });

    const normalized = validateAndNormalizeProgress(parsed);
    expect(normalized).toEqual({
      completedUnits: ['beam-sfd-bmd', 'mohr-circle'],
      completedExercisesByUnit: {
        'mohr-circle': ['mohr-q1', 'mohr-q2'],
        'beam-sfd-bmd': ['beam-q1'],
        'open-channel-flow': ['channel-q2'],
        'geomechanics-continuum': ['ch1-q1'],
        'lp-optimization': ['lp-ch1-q1'],
      },
      lastVisitedUnit: 'beam-sfd-bmd',
    });

    // Flat v2 payloads remain valid
    expect(
      validateAndNormalizeProgress({
        schema: 'dobokunomanabiya-progress-v2',
        completedUnits: ['beam-sfd-bmd'],
        completedExercisesByUnit: { 'beam-sfd-bmd': ['beam-q1'] },
        lastVisitedUnit: null,
      })
    ).toEqual({
      completedUnits: ['beam-sfd-bmd'],
      completedExercisesByUnit: { 'beam-sfd-bmd': ['beam-q1'] },
      lastVisitedUnit: null,
    });
  });

  it('migrates legacy v1 JSON payloads automatically into v2 completedExercisesByUnit', () => {
    const legacyV1 = {
      schema: 'dobokunomanabiya-progress-v1',
      completedUnits: ['mohr-circle', 'nonexistent-unit'],
      completedProblemIds: [1, 2, 2],
      completedBasicExerciseIds: ['beam-q1', 'channel-q2', 'rankine-q1', '', 123],
      completedContinuumExerciseIds: ['ch1-q1', 'shear-ch2-q1'],
      completedMathProgExerciseIds: ['lp-ch1-q1', 'nlp-ch2-q2'],
      lastVisitedUnit: 'mohr-circle',
    };

    const migrated = validateAndNormalizeProgress(legacyV1);
    expect(migrated).toEqual({
      completedUnits: ['mohr-circle'],
      completedExercisesByUnit: {
        'mohr-circle': ['mohr-q1', 'mohr-q2'],
        'beam-sfd-bmd': ['beam-q1'],
        'open-channel-flow': ['channel-q2'],
        'rankine-earth-pressure': ['rankine-q1'],
        'geomechanics-continuum': ['ch1-q1'],
        'soil-strain-shear': ['shear-ch2-q1'],
        'lp-optimization': ['lp-ch1-q1'],
        'nlp-optimization': ['nlp-ch2-q2'],
      },
      lastVisitedUnit: 'mohr-circle',
    });
  });

  it('strips invalid unit/exercise IDs and rejects unrelated or future schemas', () => {
    expect(validateAndNormalizeProgress(null)).toBeNull();
    expect(validateAndNormalizeProgress([])).toBeNull();
    expect(validateAndNormalizeProgress({ unrelated: true })).toBeNull();
    expect(
      validateAndNormalizeProgress({
        schema: 'dobokunomanabiya-progress-v3',
        progress: { completedUnits: ['beam-sfd-bmd'] },
      })
    ).toBeNull();

    const sanitized = validateAndNormalizeProgress({
      completedUnits: ['beam-sfd-bmd', 'nonexistent-unit'],
      completedExercisesByUnit: {
        'unknown-unit': ['foo'],
        'cantilever-beam': [],
        'beam-sfd-bmd': ['mohr-q1', 'beam-q1'],
        'rankine-earth-pressure': ['rankine-q1', '', 123],
      },
      lastVisitedUnit: 'unknown-unit',
    });
    expect(sanitized).toEqual({
      completedUnits: ['beam-sfd-bmd'],
      completedExercisesByUnit: {
        'beam-sfd-bmd': ['beam-q1'],
        'rankine-earth-pressure': ['rankine-q1'],
      },
      lastVisitedUnit: null,
    });
  });

  it('updates exercise progress cleanly across Mohr legacy IDs and standard units', () => {
    let state = { ...DEFAULT_PROGRESS };
    state = applyExerciseProgressUpdate(state, 'mohr-circle', 'mohr-q2', 'mark');
    expect(state.completedExercisesByUnit['mohr-circle']).toEqual(['mohr-q2']);
    state = applyExerciseProgressUpdate(state, 'mohr-circle', '2', 'mark');
    expect(state.completedExercisesByUnit['mohr-circle']).toEqual(['mohr-q2']);
    state = applyExerciseProgressUpdate(state, 'mohr-circle', 'mohr-q2', 'toggle');
    expect(state.completedExercisesByUnit['mohr-circle']).toBeUndefined();

    // Reject misplaced exercise ID on another unit
    const unchanged = applyExerciseProgressUpdate(state, 'beam-sfd-bmd', 'mohr-q1', 'mark');
    expect(unchanged).toBe(state);

    state = applyExerciseProgressUpdate(state, 'beam-sfd-bmd', 'beam-q1', 'toggle');
    expect(state.completedExercisesByUnit['beam-sfd-bmd']).toEqual(['beam-q1']);
  });

  it('loads legacy v1 localStorage automatically, falls back when v2 JSON is malformed, and clears both keys on reset', () => {
    window.localStorage.setItem(
      'dobokunomanabiya-progress-v1',
      JSON.stringify({
        completedUnits: ['mohr-circle'],
        completedProblemIds: [1],
        completedContinuumExerciseIds: [],
        completedMathProgExerciseIds: [],
        completedBasicExerciseIds: ['beam-q1'],
        lastVisitedUnit: 'mohr-circle',
      })
    );

    expect(loadStudyProgress()).toEqual({
      completedUnits: ['mohr-circle'],
      completedExercisesByUnit: {
        'mohr-circle': ['mohr-q1'],
        'beam-sfd-bmd': ['beam-q1'],
      },
      lastVisitedUnit: 'mohr-circle',
    });

    // Malformed v2 JSON falls back cleanly to valid v1 data
    window.localStorage.setItem('dobokunomanabiya-progress-v2', '{');
    expect(loadStudyProgress()).toEqual({
      completedUnits: ['mohr-circle'],
      completedExercisesByUnit: {
        'mohr-circle': ['mohr-q1'],
        'beam-sfd-bmd': ['beam-q1'],
      },
      lastVisitedUnit: 'mohr-circle',
    });

    window.localStorage.setItem(
      'dobokunomanabiya-progress-v2',
      JSON.stringify({
        completedUnits: ['cantilever-beam'],
        completedExercisesByUnit: { 'cantilever-beam': ['cantilever-q1'] },
        lastVisitedUnit: 'cantilever-beam',
      })
    );
    expect(loadStudyProgress().completedUnits).toEqual(['cantilever-beam']);

    resetStudyProgress();
    expect(window.localStorage.getItem('dobokunomanabiya-progress-v1')).toBeNull();
    expect(window.localStorage.getItem('dobokunomanabiya-progress-v2')).toBeNull();
    expect(loadStudyProgress()).toEqual(DEFAULT_PROGRESS);
  });

  it('exposes PROGRESS_KEY_V2 and reloads cross-tab progress updates cleanly', () => {
    expect(PROGRESS_KEY_V2).toBe('dobokunomanabiya-progress-v2');
    const updated = {
      ...DEFAULT_PROGRESS,
      completedUnits: ['mohr-circle'] as const,
      completedExercisesByUnit: { 'mohr-circle': ['mohr-q1'] },
      lastVisitedUnit: 'mohr-circle' as const,
    };
    saveStudyProgress({
      ...updated,
      completedUnits: [...updated.completedUnits],
    });
    expect(window.localStorage.getItem(PROGRESS_KEY_V2)).not.toBeNull();
    expect(loadStudyProgress()).toEqual({
      completedUnits: ['mohr-circle'],
      completedExercisesByUnit: { 'mohr-circle': ['mohr-q1'] },
      lastVisitedUnit: 'mohr-circle',
    });

    window.localStorage.removeItem(PROGRESS_KEY_V2);
    expect(loadStudyProgress()).toEqual(DEFAULT_PROGRESS);
  });
});

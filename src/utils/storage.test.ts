import { beforeEach, describe, expect, it } from 'vitest';
import {
  DEFAULT_PROGRESS,
  applyExerciseProgressUpdate,
  exportProgressJson,
  loadStudyProgress,
  resetStudyProgress,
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
    const parsed = JSON.parse(json) as { schema?: string };
    expect(parsed.schema).toBe('dobokunomanabiya-progress-v2');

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

  it('strips invalid unit IDs and rejects unrelated JSON payloads', () => {
    expect(validateAndNormalizeProgress(null)).toBeNull();
    expect(validateAndNormalizeProgress([])).toBeNull();
    expect(validateAndNormalizeProgress({ unrelated: true })).toBeNull();

    const sanitized = validateAndNormalizeProgress({
      completedUnits: ['beam-sfd-bmd', 'nonexistent-unit'],
      completedExercisesByUnit: {
        'unknown-unit': ['foo'],
        'cantilever-beam': [],
        'rankine-earth-pressure': ['rankine-q1', '', 123],
      },
      lastVisitedUnit: 'unknown-unit',
    });
    expect(sanitized).toEqual({
      completedUnits: ['beam-sfd-bmd'],
      completedExercisesByUnit: {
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

    state = applyExerciseProgressUpdate(state, 'beam-sfd-bmd', 'beam-q1', 'toggle');
    expect(state.completedExercisesByUnit['beam-sfd-bmd']).toEqual(['beam-q1']);
  });

  it('loads legacy v1 localStorage automatically and clears both v1 & v2 keys on reset', () => {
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
});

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
  type StudyProgress,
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

  it('tracks missed exercises safely with deduplication, normalization, and empty-field omission', async () => {
    const { applyExerciseMissedUpdate, resolveUnitIdByExerciseId } = await import('./storage');

    expect(resolveUnitIdByExerciseId('beam-q1')).toBe('beam-sfd-bmd');
    expect(resolveUnitIdByExerciseId('mohr-q2')).toBe('mohr-circle');
    expect(resolveUnitIdByExerciseId('nonexistent-q99')).toBeUndefined();

    let state: StudyProgress = {
      ...DEFAULT_PROGRESS,
      completedExercisesByUnit: { 'beam-sfd-bmd': ['beam-q2'] },
    };

    // Invalid/misplaced IDs are ignored (returns same reference)
    expect(applyExerciseMissedUpdate(state, 'beam-sfd-bmd', 'mohr-q1', 'incorrect')).toBe(state);
    expect(applyExerciseMissedUpdate(state, 'beam-sfd-bmd', '', 'incorrect')).toBe(state);

    // Add missed IDs (including legacy numeric Mohr ID normalization & deduplication)
    state = applyExerciseMissedUpdate(state, 'beam-sfd-bmd', 'beam-q1', 'incorrect');
    expect(state.missedExercisesByUnit).toEqual({ 'beam-sfd-bmd': ['beam-q1'] });
    expect(applyExerciseMissedUpdate(state, 'beam-sfd-bmd', 'beam-q1', 'incorrect')).toBe(state);

    state = applyExerciseMissedUpdate(state, 'mohr-circle', '2', 'incorrect');
    expect(state.missedExercisesByUnit).toEqual({
      'beam-sfd-bmd': ['beam-q1'],
      'mohr-circle': ['mohr-q2'],
    });
    expect(applyExerciseMissedUpdate(state, 'mohr-circle', 'mohr-q2', 'incorrect')).toBe(state);

    // Clear one unit's missed exercise while preserving another unit
    state = applyExerciseMissedUpdate(state, 'beam-sfd-bmd', 'beam-q1', 'correct');
    expect(state.missedExercisesByUnit).toEqual({ 'mohr-circle': ['mohr-q2'] });
    expect(state.completedExercisesByUnit).toEqual({ 'beam-sfd-bmd': ['beam-q2'] });

    // Clearing unknown/unmissed ID is a no-op
    expect(applyExerciseMissedUpdate(state, 'beam-sfd-bmd', 'beam-q1', 'correct')).toBe(state);

    // Clearing final missed ID omits missedExercisesByUnit completely
    state = applyExerciseMissedUpdate(state, 'mohr-circle', 'mohr-q2', 'correct');
    expect('missedExercisesByUnit' in state).toBe(false);
  });

  it('validates missedExercisesByUnit while preserving v1 and legacy v2 compatibility', async () => {
    const { PROGRESS_SYNC_EVENT } = await import('./storage');

    // Legacy v2 without missedExercisesByUnit loads cleanly with no extra field
    const legacyV2 = validateAndNormalizeProgress({
      schema: 'dobokunomanabiya-progress-v2',
      completedUnits: ['beam-sfd-bmd'],
      completedExercisesByUnit: { 'beam-sfd-bmd': ['beam-q1'] },
      lastVisitedUnit: 'beam-sfd-bmd',
    });
    expect(legacyV2).toEqual({
      completedUnits: ['beam-sfd-bmd'],
      completedExercisesByUnit: { 'beam-sfd-bmd': ['beam-q1'] },
      lastVisitedUnit: 'beam-sfd-bmd',
    });
    expect(legacyV2 && 'missedExercisesByUnit' in legacyV2).toBe(false);

    // v2 with valid + invalid missedExercisesByUnit sanitizes cleanly
    const normalized = validateAndNormalizeProgress({
      schema: 'dobokunomanabiya-progress-v2',
      completedUnits: ['beam-sfd-bmd'],
      completedExercisesByUnit: { 'beam-sfd-bmd': ['beam-q1'] },
      missedExercisesByUnit: {
        'unknown-unit': ['foo'],
        'beam-sfd-bmd': ['beam-q2', 'beam-q2', 'mohr-q1', '', 42],
        'mohr-circle': ['1', 'mohr-q1'],
        'cantilever-beam': [],
      },
      lastVisitedUnit: null,
    });
    expect(normalized).toEqual({
      completedUnits: ['beam-sfd-bmd'],
      completedExercisesByUnit: { 'beam-sfd-bmd': ['beam-q1'] },
      missedExercisesByUnit: {
        'beam-sfd-bmd': ['beam-q2'],
        'mohr-circle': ['mohr-q1'],
      },
      lastVisitedUnit: null,
    });

    // Malformed missedExercisesByUnit values do not wipe completedExercisesByUnit
    const partialInvalid = validateAndNormalizeProgress({
      completedUnits: [],
      completedExercisesByUnit: { 'beam-sfd-bmd': ['beam-q1'] },
      missedExercisesByUnit: ['not-an-object'],
      lastVisitedUnit: null,
    });
    expect(partialInvalid).toEqual({
      completedUnits: [],
      completedExercisesByUnit: { 'beam-sfd-bmd': ['beam-q1'] },
      lastVisitedUnit: null,
    });

    // Payload containing only missedExercisesByUnit is recognized as valid progress
    const missedOnly = validateAndNormalizeProgress({
      missedExercisesByUnit: { 'lp-optimization': ['lp-ch1-q1'] },
    });
    expect(missedOnly).toEqual({
      completedUnits: [],
      completedExercisesByUnit: {},
      missedExercisesByUnit: { 'lp-optimization': ['lp-ch1-q1'] },
      lastVisitedUnit: null,
    });

    // Round-trip via save/load and export/import preserves missedExercisesByUnit
    saveStudyProgress(normalized!);
    expect(loadStudyProgress()).toEqual(normalized);
    const exported = JSON.parse(exportProgressJson(normalized!)) as Record<string, unknown>;
    expect(validateAndNormalizeProgress(exported)).toEqual(normalized);

    // Reset clears storage and dispatches PROGRESS_SYNC_EVENT
    let syncCount = 0;
    const mockTarget = new EventTarget();
    Object.defineProperty(globalThis, 'window', {
      value: {
        localStorage: window.localStorage,
        dispatchEvent: (ev: Event) => mockTarget.dispatchEvent(ev),
      } as unknown as Window & typeof globalThis,
      configurable: true,
      writable: true,
    });
    mockTarget.addEventListener(PROGRESS_SYNC_EVENT, () => {
      syncCount += 1;
    });
    resetStudyProgress();
    expect(syncCount).toBe(1);
    expect(loadStudyProgress()).toEqual(DEFAULT_PROGRESS);
  });

  it('bounds scanning of oversized arrays in tampered progress payloads', () => {
    const oversizedUnits = [
      'mohr-circle',
      ...Array.from({ length: 1200 }, (_, i) => `invalid-${i}`),
      'beam-sfd-bmd',
    ];
    const oversizedLegacyIds = [
      1,
      ...Array.from({ length: 1200 }, (_, i) => 50_000 + i),
      2,
    ];
    const normalized = validateAndNormalizeProgress({
      completedUnits: oversizedUnits,
      completedProblemIds: oversizedLegacyIds,
    });
    expect(normalized).not.toBeNull();
    expect(normalized?.completedUnits).toEqual(['mohr-circle']);
    expect(normalized?.completedExercisesByUnit['mohr-circle']).toEqual(['mohr-q1']);
  });

  it('defaults theme preference to light when unset and preserves explicit light/dark/system choices', async () => {
    const { applyThemePreference, getThemePreference } = await import('./storage');

    let metaContent = 'light';
    Object.defineProperty(globalThis, 'document', {
      value: {
        querySelector: (selector: string) =>
          selector === 'meta[name="color-scheme"]'
            ? {
                setAttribute: (_name: string, val: string) => {
                  metaContent = val;
                },
              }
            : null,
      },
      configurable: true,
      writable: true,
    });

    // Empty localStorage defaults to light without writing to storage
    expect(getThemePreference()).toBe('light');
    expect(window.localStorage.getItem('color-scheme')).toBeNull();

    // Existing saved dark preference is respected verbatim
    window.localStorage.setItem('color-scheme', 'dark');
    expect(getThemePreference()).toBe('dark');

    // Explicit system preference sets light dark and persists across reload
    applyThemePreference('system');
    expect(metaContent).toBe('light dark');
    expect(window.localStorage.getItem('color-scheme')).toBe('system');
    expect(getThemePreference()).toBe('system');

    // Explicit dark preference sets dark and persists
    applyThemePreference('dark');
    expect(metaContent).toBe('dark');
    expect(window.localStorage.getItem('color-scheme')).toBe('dark');
    expect(getThemePreference()).toBe('dark');
  });

  it('refuses to overwrite future schema, backs up malformed/unknown-ID data, preserves extra fields, and clears backup on reset', async () => {
    const { PROGRESS_BACKUP_KEY, backupCurrentProgressBeforeReplace } = await import('./storage');

    // 1. Future schema (v3) must never be overwritten by older app code
    const futureRaw = JSON.stringify({
      schema: 'dobokunomanabiya-progress-v3',
      completedUnits: ['beam-sfd-bmd'],
    });
    window.localStorage.setItem(PROGRESS_KEY_V2, futureRaw);
    expect(saveStudyProgress(DEFAULT_PROGRESS)).toBe(false);
    expect(window.localStorage.getItem(PROGRESS_KEY_V2)).toBe(futureRaw);

    // 2. Malformed JSON is backed up before replacement
    window.localStorage.setItem(PROGRESS_KEY_V2, '{broken-json');
    expect(
      saveStudyProgress({
        ...DEFAULT_PROGRESS,
        completedUnits: ['beam-sfd-bmd'],
      })
    ).toBe(true);
    expect(window.localStorage.getItem(PROGRESS_BACKUP_KEY)).toBe('{broken-json');
    const savedV2 = JSON.parse(window.localStorage.getItem(PROGRESS_KEY_V2) ?? '{}') as Record<string, unknown>;
    expect(savedV2.schema).toBe(PROGRESS_KEY_V2);

    // 3. Unknown future top-level fields are preserved on save, and unknown catalog IDs trigger backup
    const withUnknownAndExtra = JSON.stringify({
      schema: PROGRESS_KEY_V2,
      completedUnits: ['beam-sfd-bmd', 'future-renamed-unit'],
      completedExercisesByUnit: { 'beam-sfd-bmd': ['beam-q1'] },
      lastVisitedUnit: 'beam-sfd-bmd',
      futureNotesByUnit: { 'beam-sfd-bmd': 'memo' },
    });
    window.localStorage.setItem(PROGRESS_KEY_V2, withUnknownAndExtra);
    expect(
      saveStudyProgress({
        completedUnits: ['beam-sfd-bmd'],
        completedExercisesByUnit: { 'beam-sfd-bmd': ['beam-q1', 'beam-q2'] },
        lastVisitedUnit: 'beam-sfd-bmd',
      })
    ).toBe(true);
    expect(window.localStorage.getItem(PROGRESS_BACKUP_KEY)).toBe(withUnknownAndExtra);
    const merged = JSON.parse(window.localStorage.getItem(PROGRESS_KEY_V2) ?? '{}') as Record<string, unknown>;
    expect(merged.futureNotesByUnit).toEqual({ 'beam-sfd-bmd': 'memo' });
    expect(merged.completedExercisesByUnit).toEqual({ 'beam-sfd-bmd': ['beam-q1', 'beam-q2'] });

    // 4. Explicit import backup snapshots current valid v2 data
    const currentBeforeImport = window.localStorage.getItem(PROGRESS_KEY_V2);
    backupCurrentProgressBeforeReplace();
    expect(window.localStorage.getItem(PROGRESS_BACKUP_KEY)).toBe(currentBeforeImport);

    // 5. Explicit reset removes v2, v1, and backup keys cleanly
    resetStudyProgress();
    expect(window.localStorage.getItem(PROGRESS_KEY_V2)).toBeNull();
    expect(window.localStorage.getItem(PROGRESS_BACKUP_KEY)).toBeNull();
  });
});

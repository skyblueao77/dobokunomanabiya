import { describe, expect, it } from 'vitest';
import { UNIT_EXERCISE_IDS, LEARNING_UNITS } from './curriculum';
import { EXERCISE_ID_ALIASES, UNIT_ID_ALIASES } from '../utils/storage';

/**
 * 既存ユーザーの localStorage 進捗（dobokunomanabiya-progress-v2）を守るための ID 互換コントラクト。
 *
 * - 新しい単元・演習IDの「追加」は自由に通ります。
 * - 既存の単元ID・演習IDを削除・改名する場合は、必ず `src/utils/storage.ts` の
 *   `UNIT_ID_ALIASES` / `EXERCISE_ID_ALIASES` に 旧ID → 新ID の移行マッピングを追加してください。
 */
const FROZEN_STORAGE_IDS_V1: Readonly<Record<string, readonly string[]>> = {
  'mohr-circle': [
    'mohr-q1',
    'mohr-q2',
    'mohr-q3',
    'mohr-q4',
    'mohr-q5',
    'mohr-q6',
    'mohr-q7',
    'mohr-q8',
  ],
  'rankine-earth-pressure': [
    'rankine-q1',
    'rankine-q2',
    'rankine-q3',
    'rankine-q4',
    'rankine-q5',
    'rankine-q6',
    'rankine-q7',
    'rankine-q8',
  ],
  'soil-strain-shear': [
    'shear-ch1-q1', 'shear-ch1-q2', 'shear-ch1-q3', 'shear-ch1-q4', 'shear-ch1-q5',
    'shear-ch2-q1', 'shear-ch2-q2', 'shear-ch2-q3', 'shear-ch2-q4', 'shear-ch2-q5',
    'shear-ch3-q1', 'shear-ch3-q2', 'shear-ch3-q3', 'shear-ch3-q4', 'shear-ch3-q5',
    'shear-ch4-q1', 'shear-ch4-q2', 'shear-ch4-q3', 'shear-ch4-q4', 'shear-ch4-q5',
    'shear-ch5-q1', 'shear-ch5-q2', 'shear-ch5-q3', 'shear-ch5-q4', 'shear-ch5-q5',
    'shear-ch6-q1', 'shear-ch6-q2', 'shear-ch6-q3', 'shear-ch6-q4', 'shear-ch6-q5',
  ],
  'geomechanics-continuum': [
    'ch1-q1', 'ch1-q2', 'ch1-q3', 'ch1-q4', 'ch1-q5',
    'ch2-q1', 'ch2-q2', 'ch2-q3', 'ch2-q4', 'ch2-q5',
    'ch3-q1', 'ch3-q2', 'ch3-q3', 'ch3-q4', 'ch3-q5',
    'ch4-q1', 'ch4-q2', 'ch4-q3', 'ch4-q4', 'ch4-q5',
    'ch5-q1', 'ch5-q2', 'ch5-q3', 'ch5-q4', 'ch5-q5',
    'ch6-q1', 'ch6-q2', 'ch6-q3', 'ch6-q4', 'ch6-q5',
  ],
  'soil-consolidation': [
    'consol-ch1-q1', 'consol-ch1-q2', 'consol-ch1-q3', 'consol-ch1-q4', 'consol-ch1-q5', 'consol-ch1-q6',
    'consol-ch2-q1', 'consol-ch2-q2', 'consol-ch2-q3', 'consol-ch2-q4', 'consol-ch2-q5', 'consol-ch2-q6',
  ],
  'beam-sfd-bmd': [
    'beam-q1', 'beam-q2', 'beam-q3', 'beam-q4', 'beam-q5', 'beam-q6', 'beam-q7', 'beam-q8',
  ],
  'cantilever-beam': [
    'cantilever-q1', 'cantilever-q2', 'cantilever-q3', 'cantilever-q4',
    'cantilever-q5', 'cantilever-q6', 'cantilever-q7', 'cantilever-q8',
  ],
  'structural-energy-influence': [
    'energy-ch1-q1', 'energy-ch1-q2', 'energy-ch1-q3', 'energy-ch1-q4', 'energy-ch1-q5',
    'energy-ch2-q1', 'energy-ch2-q2', 'energy-ch2-q3', 'energy-ch2-q4', 'energy-ch2-q5',
    'energy-ch3-q1', 'energy-ch3-q2', 'energy-ch3-q3', 'energy-ch3-q4', 'energy-ch3-q5',
    'energy-ch4-q1', 'energy-ch4-q2', 'energy-ch4-q3', 'energy-ch4-q4', 'energy-ch4-q5',
  ],
  'matrix-structural-analysis': [
    'matrix-q1', 'matrix-q2', 'matrix-q3', 'matrix-q4', 'matrix-q5', 'matrix-q6', 'matrix-q7', 'matrix-q8',
  ],
  'finite-element-method': [
    'fem-ch1-q1', 'fem-ch1-q2', 'fem-ch1-q3', 'fem-ch1-q4', 'fem-ch1-q5',
    'fem-ch2-q1', 'fem-ch2-q2', 'fem-ch2-q3', 'fem-ch2-q4', 'fem-ch2-q5',
    'fem-ch3-q1', 'fem-ch3-q2', 'fem-ch3-q3', 'fem-ch3-q4', 'fem-ch3-q5',
    'fem-ch4-q1', 'fem-ch4-q2', 'fem-ch4-q3', 'fem-ch4-q4', 'fem-ch4-q5',
  ],
  'fluid-equations-laminar': [
    'fluid-ch1-q1', 'fluid-ch1-q2', 'fluid-ch1-q3', 'fluid-ch1-q4',
    'fluid-ch2-q1', 'fluid-ch2-q2', 'fluid-ch2-q3', 'fluid-ch2-q4',
    'fluid-ch3-q1', 'fluid-ch3-q2', 'fluid-ch3-q3', 'fluid-ch3-q4',
  ],
  'turbulence-pipe-loss': [
    'pipe-ch1-q1', 'pipe-ch1-q2', 'pipe-ch1-q3', 'pipe-ch1-q4',
    'pipe-ch2-q1', 'pipe-ch2-q2', 'pipe-ch2-q3', 'pipe-ch2-q4', 'pipe-ch2-q5',
  ],
  'open-channel-flow': [
    'channel-q1', 'channel-q2', 'channel-q3', 'channel-q4',
    'channel-q5', 'channel-q6', 'channel-q7', 'channel-q8',
  ],
  'compound-channel-roughness': [
    'compound-ch1-q1', 'compound-ch1-q2', 'compound-ch1-q3', 'compound-ch1-q4',
    'compound-ch2-q1', 'compound-ch2-q2', 'compound-ch2-q3', 'compound-ch2-q4',
  ],
  'specific-energy-jump': [
    'energy-q1', 'energy-q2', 'energy-q3', 'energy-q4',
    'energy-q5', 'energy-q6', 'energy-q7', 'energy-q8',
  ],
  'gradually-varied-flow': [
    'gvf-ch1-q1', 'gvf-ch1-q2', 'gvf-ch1-q3',
    'gvf-ch2-q1', 'gvf-ch2-q2', 'gvf-ch2-q3',
    'gvf-ch3-q1', 'gvf-ch3-q2', 'gvf-ch3-q3',
  ],
  'lp-optimization': [
    'lp-ch1-q1', 'lp-ch1-q2', 'lp-ch1-q3', 'lp-ch1-q4', 'lp-ch1-q5',
    'lp-ch2-q1', 'lp-ch2-q2', 'lp-ch2-q3', 'lp-ch2-q4', 'lp-ch2-q5',
    'lp-ch3-q1', 'lp-ch3-q2', 'lp-ch3-q3', 'lp-ch3-q4', 'lp-ch3-q5',
    'lp-ch4-q1', 'lp-ch4-q2', 'lp-ch4-q3', 'lp-ch4-q4', 'lp-ch4-q5',
    'lp-ch5-q1', 'lp-ch5-q2', 'lp-ch5-q3', 'lp-ch5-q4', 'lp-ch5-q5',
  ],
  'nlp-optimization': [
    'nlp-ch1-q1', 'nlp-ch1-q2', 'nlp-ch1-q3', 'nlp-ch1-q4', 'nlp-ch1-q5',
    'nlp-ch2-q1', 'nlp-ch2-q2', 'nlp-ch2-q3', 'nlp-ch2-q4', 'nlp-ch2-q5',
    'nlp-ch3-q1', 'nlp-ch3-q2', 'nlp-ch3-q3', 'nlp-ch3-q4', 'nlp-ch3-q5',
  ],
};

describe('client-side localStorage ID backward-compatibility contract', () => {
  it('keeps all previously published unit IDs and exercise IDs resolvable (directly or via aliases)', () => {
    const currentUnitIds = new Set<string>(LEARNING_UNITS.map((u) => u.id));
    const currentExerciseIdsByUnit = new Map<string, Set<string>>(
      Object.entries(UNIT_EXERCISE_IDS).map(([unitId, list]) => [unitId, new Set(list)])
    );

    const missingUnits: string[] = [];
    const missingExercises: string[] = [];

    for (const [legacyUnitId, legacyExIds] of Object.entries(FROZEN_STORAGE_IDS_V1)) {
      const resolvedUnitId = currentUnitIds.has(legacyUnitId)
        ? legacyUnitId
        : UNIT_ID_ALIASES[legacyUnitId];

      if (!resolvedUnitId || !currentUnitIds.has(resolvedUnitId)) {
        missingUnits.push(legacyUnitId);
        continue;
      }

      const validExSet = currentExerciseIdsByUnit.get(resolvedUnitId);
      for (const legacyExId of legacyExIds) {
        const resolvedExId = validExSet?.has(legacyExId)
          ? legacyExId
          : EXERCISE_ID_ALIASES[legacyExId];
        if (!resolvedExId || !validExSet?.has(resolvedExId)) {
          missingExercises.push(`${legacyUnitId}:${legacyExId} -> ${resolvedUnitId}`);
        }
      }
    }

    expect(
      missingUnits,
      'Deleted/renamed unit IDs break existing localStorage progress. Add mappings to UNIT_ID_ALIASES in src/utils/storage.ts.'
    ).toEqual([]);
    expect(
      missingExercises,
      'Deleted/renamed exercise IDs break existing localStorage progress. Add mappings to EXERCISE_ID_ALIASES in src/utils/storage.ts.'
    ).toEqual([]);
  });

  it('keeps all canonical unit IDs and exercise IDs globally unique', () => {
    const seenUnits = new Set<string>();
    const seenExercises = new Set<string>();

    for (const unit of LEARNING_UNITS) {
      expect(seenUnits.has(unit.id), `Duplicate unit ID: ${unit.id}`).toBe(false);
      seenUnits.add(unit.id);

      for (const exId of UNIT_EXERCISE_IDS[unit.id]) {
        expect(seenExercises.has(exId), `Duplicate exercise ID across units: ${exId}`).toBe(false);
        seenExercises.add(exId);
      }
    }
  });
});

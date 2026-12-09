import { describe, expect, it } from 'vitest';
import {
  LEARNING_UNITS,
  SUBJECTS,
  UNIT_EXERCISE_IDS,
  getSubjectDescription,
  getSubjectMeta,
  getSubjectName,
  getSubjectNavLabel,
  getTotalExerciseProgress,
  getUnifiedCompletedExerciseIds,
  getUnitExerciseProgress,
  getUnitLevelLabel,
  getUnitStepLabel,
  getUnitSubtitle,
  getUnitTags,
  getUnitTitle,
  getUnitsBySubject,
} from './curriculum';
import { UNIT_REGISTRY } from './unitRegistry';

const HAS_JAPANESE_RE = /[\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FFF]/;

describe('curriculum', () => {
  it('orders top-bar subjects as 構造力学, 水理学, 土質力学, 数理計画', () => {
    expect(SUBJECTS.map((s) => s.id)).toEqual(['structural', 'hydraulics', 'soil', 'math-programming']);
    expect(SUBJECTS.map((s) => s.name)).toEqual(['構造力学', '水理学', '土質力学', '数理計画']);
    expect(SUBJECTS.map((s) => getSubjectName(s, 'en'))).toEqual([
      'Structural Mechanics',
      'Hydraulics',
      'Soil Mechanics',
      'Mathematical Programming',
    ]);
  });

  it('returns learning units grouped by subject without gaps', () => {
    const totalGrouped = SUBJECTS.reduce(
      (sum, subject) => sum + getUnitsBySubject(subject.id).length,
      0
    );
    expect(totalGrouped).toBe(LEARNING_UNITS.length);
    expect(getUnitsBySubject('structural').map((u) => u.id)).toEqual([
      'beam-sfd-bmd',
      'cantilever-beam',
    ]);
    expect(getUnitsBySubject('hydraulics').map((u) => u.id)).toEqual([
      'open-channel-flow',
      'specific-energy-jump',
    ]);
    expect(getUnitsBySubject('soil').map((u) => u.id)).toEqual([
      'geomechanics-continuum',
      'soil-strain-shear',
      'mohr-circle',
      'rankine-earth-pressure',
    ]);
    expect(getUnitsBySubject('math-programming').map((u) => u.id)).toEqual([
      'lp-optimization',
      'nlp-optimization',
    ]);
  });

  it('resolves subject metadata and bilingual strings for every subject id', () => {
    for (const s of SUBJECTS) {
      expect(getSubjectMeta(s.id)).toEqual(s);
      expect(getSubjectName(s, 'en')).toBe(s.englishName);
      expect(getSubjectNavLabel(s, 'en')).toBe(s.enShortName);
      expect(getSubjectDescription(s, 'en')).toBe(s.descriptionEn);
      expect(getSubjectName(s, 'en')).not.toMatch(HAS_JAPANESE_RE);
      expect(getSubjectDescription(s, 'en')).not.toMatch(HAS_JAPANESE_RE);
    }
  });

  it('provides complete English metadata without Japanese text for every learning unit', () => {
    for (const unit of LEARNING_UNITS) {
      expect(getUnitTitle(unit, 'ja')).toBe(unit.title);
      expect(getUnitTitle(unit, 'en').trim().length).toBeGreaterThan(0);
      expect(getUnitSubtitle(unit, 'en').trim().length).toBeGreaterThan(0);
      expect(getUnitStepLabel(unit, 'en').trim().length).toBeGreaterThan(0);
      expect(getUnitTags(unit, 'en').length).toBeGreaterThan(0);
      expect(getUnitLevelLabel(unit.level, 'en')).not.toMatch(HAS_JAPANESE_RE);

      expect(getUnitTitle(unit, 'en')).not.toMatch(HAS_JAPANESE_RE);
      expect(getUnitSubtitle(unit, 'en')).not.toMatch(HAS_JAPANESE_RE);
      expect(getUnitStepLabel(unit, 'en')).not.toMatch(HAS_JAPANESE_RE);
      for (const tag of getUnitTags(unit, 'en')) {
        expect(tag).not.toMatch(HAS_JAPANESE_RE);
      }
    }
  });

  it('enables practice sets on all 10 units and aggregates 54 total exercises accurately', () => {
    expect(LEARNING_UNITS).toHaveLength(10);
    for (const unit of LEARNING_UNITS) {
      expect(unit.hasPracticeSet).toBe(true);
      expect(unit.exerciseCount).toBe(UNIT_EXERCISE_IDS[unit.id].length);
    }
    const snapshot = {
      completedProblemIds: [1, 3],
      completedContinuumExerciseIds: ['ch1-q1', 'ch2-q2', 'shear-ch1-q1'],
      completedMathProgExerciseIds: ['lp-ch1-q1', 'nlp-ch1-q1'],
      completedBasicExerciseIds: ['beam-q1', 'cantilever-q1', 'channel-q1', 'energy-q1', 'rankine-q1'],
    };
    expect(getUnitExerciseProgress('beam-sfd-bmd', snapshot)).toEqual({ solved: 1, total: 3 });
    expect(getUnitExerciseProgress('cantilever-beam', snapshot)).toEqual({ solved: 1, total: 3 });
    expect(getUnitExerciseProgress('specific-energy-jump', snapshot)).toEqual({ solved: 1, total: 3 });
    expect(getUnitExerciseProgress('soil-strain-shear', snapshot)).toEqual({ solved: 1, total: 8 });
    expect(getUnitExerciseProgress('mohr-circle', snapshot)).toEqual({ solved: 2, total: 3 });
    expect(getTotalExerciseProgress(snapshot)).toEqual({ solved: 12, total: 54 });
    expect(getUnifiedCompletedExerciseIds(snapshot)).toContain('mohr-q1');
    expect(getUnifiedCompletedExerciseIds(snapshot)).toContain('mohr-q3');
  });

  it('keeps UNIT_REGISTRY synchronized with LEARNING_UNITS and loaders', () => {
    expect(UNIT_REGISTRY).toHaveLength(LEARNING_UNITS.length);
    for (const entry of UNIT_REGISTRY) {
      expect(typeof entry.loadModule).toBe('function');
      expect(entry.exerciseIds.length).toBe(entry.exerciseCount);
    }
  });
});

import { describe, expect, it } from 'vitest';
import readmeContent from '../../README.md?raw';
import seoHomeCatalog from './seoHomeCatalog.json';
import seoHomeCatalogEn from './seoHomeCatalog.en.json';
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
  getUnitCompletedExerciseIds,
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
      'Optimization',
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
      'structural-energy-influence',
      'indeterminate-structures',
      'matrix-structural-analysis',
      'finite-element-method',
    ]);
    expect(getUnitsBySubject('hydraulics').map((u) => u.id)).toEqual([
      'bernoulli-momentum',
      'fluid-equations-laminar',
      'turbulence-pipe-loss',
      'open-channel-flow',
      'compound-channel-roughness',
      'specific-energy-jump',
      'gradually-varied-flow',
    ]);
    expect(getUnitsBySubject('soil').map((u) => u.id)).toEqual([
      'mohr-circle',
      'rankine-earth-pressure',
      'soil-strain-shear',
      'geomechanics-continuum',
      'soil-consolidation',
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

  it('enables practice sets on all 20 units and aggregates 270 total exercises accurately', () => {
    expect(LEARNING_UNITS).toHaveLength(20);
    for (const unit of LEARNING_UNITS) {
      expect(unit.hasPracticeSet).toBe(true);
      expect(unit.exerciseCount).toBe(UNIT_EXERCISE_IDS[unit.id].length);
    }
    const snapshot = {
      completedExercisesByUnit: {
        'mohr-circle': ['1', 'mohr-q3'],
        'geomechanics-continuum': ['ch1-q1', 'ch2-q2'],
        'soil-strain-shear': ['shear-ch1-q1'],
        'soil-consolidation': ['consol-ch1-q1'],
        'lp-optimization': ['lp-ch1-q1'],
        'nlp-optimization': ['nlp-ch1-q1'],
        'beam-sfd-bmd': ['beam-q1'],
        'cantilever-beam': ['cantilever-q1'],
        'structural-energy-influence': ['energy-ch1-q1'],
        'indeterminate-structures': ['indet-ch1-q1'],
        'matrix-structural-analysis': ['matrix-q1'],
        'finite-element-method': ['fem-ch1-q1'],
        'bernoulli-momentum': ['bern-ch1-q1'],
        'fluid-equations-laminar': ['fluid-ch1-q1'],
        'turbulence-pipe-loss': ['pipe-ch1-q1'],
        'open-channel-flow': ['channel-q1'],
        'compound-channel-roughness': ['compound-ch1-q1'],
        'specific-energy-jump': ['energy-q1'],
        'gradually-varied-flow': ['gvf-ch1-q1'],
        'rankine-earth-pressure': ['rankine-q1'],
      },
    };
    expect(getUnitExerciseProgress('beam-sfd-bmd', snapshot)).toEqual({ solved: 1, total: 8 });
    expect(getUnitExerciseProgress('cantilever-beam', snapshot)).toEqual({ solved: 1, total: 8 });
    expect(getUnitExerciseProgress('structural-energy-influence', snapshot)).toEqual({
      solved: 1,
      total: 20,
    });
    expect(getUnitExerciseProgress('indeterminate-structures', snapshot)).toEqual({
      solved: 1,
      total: 12,
    });
    expect(getUnitExerciseProgress('matrix-structural-analysis', snapshot)).toEqual({
      solved: 1,
      total: 8,
    });
    expect(getUnitExerciseProgress('finite-element-method', snapshot)).toEqual({
      solved: 1,
      total: 20,
    });
    expect(getUnitExerciseProgress('bernoulli-momentum', snapshot)).toEqual({
      solved: 1,
      total: 12,
    });
    expect(getUnitExerciseProgress('fluid-equations-laminar', snapshot)).toEqual({
      solved: 1,
      total: 12,
    });
    expect(getUnitExerciseProgress('turbulence-pipe-loss', snapshot)).toEqual({
      solved: 1,
      total: 9,
    });
    expect(getUnitExerciseProgress('compound-channel-roughness', snapshot)).toEqual({
      solved: 1,
      total: 8,
    });
    expect(getUnitExerciseProgress('specific-energy-jump', snapshot)).toEqual({ solved: 1, total: 8 });
    expect(getUnitExerciseProgress('gradually-varied-flow', snapshot)).toEqual({ solved: 1, total: 9 });
    expect(getUnitExerciseProgress('soil-strain-shear', snapshot)).toEqual({ solved: 1, total: 30 });
    expect(getUnitExerciseProgress('soil-consolidation', snapshot)).toEqual({ solved: 1, total: 12 });
    expect(getUnitExerciseProgress('mohr-circle', snapshot)).toEqual({ solved: 2, total: 8 });
    expect(getTotalExerciseProgress(snapshot)).toEqual({ solved: 22, total: 270 });
    expect(getUnitCompletedExerciseIds('mohr-circle', snapshot)).toEqual(['mohr-q1', 'mohr-q3']);
    expect(getUnifiedCompletedExerciseIds(snapshot)).toContain('mohr-q1');
    expect(getUnifiedCompletedExerciseIds(snapshot)).toContain('mohr-q3');

    const misplacedSnapshot = {
      completedExercisesByUnit: {
        'beam-sfd-bmd': ['mohr-q1', 'beam-q2'],
      },
    };
    expect(getUnitCompletedExerciseIds('beam-sfd-bmd', misplacedSnapshot)).toEqual(['beam-q2']);
    expect(getUnitCompletedExerciseIds('mohr-circle', misplacedSnapshot)).toEqual([]);
    expect(getUnitExerciseProgress('mohr-circle', misplacedSnapshot)).toEqual({ solved: 0, total: 8 });
    expect(getUnifiedCompletedExerciseIds(misplacedSnapshot)).toEqual(['beam-q2']);
  });

  it('keeps UNIT_REGISTRY synchronized with LEARNING_UNITS and loaders', () => {
    expect(UNIT_REGISTRY).toHaveLength(LEARNING_UNITS.length);
    for (const entry of UNIT_REGISTRY) {
      expect(typeof entry.loadModule).toBe('function');
      expect(entry.exerciseIds.length).toBe(entry.exerciseCount);
    }
  });

  it('keeps README.md counts and seoHomeCatalog timeRequired synchronized with registry', () => {
    const readme = readmeContent;
    const totalUnits = LEARNING_UNITS.length;
    const totalChapters = LEARNING_UNITS.reduce((sum, u) => sum + u.chapterCount, 0);
    const totalExercises = LEARNING_UNITS.reduce((sum, u) => sum + u.exerciseCount, 0);
    const totalMinutes = LEARNING_UNITS.reduce((sum, u) => sum + u.estimatedMinutes, 0);

    expect(readme).toContain(`全${SUBJECTS.length}科目・${totalUnits}単元／${totalChapters}章・オリジナル演習${totalExercises}問`);
    expect(readme).toContain(`全${totalUnits}単元の代表公式集`);
    expect(readme).toContain(`| **合計** | **${totalUnits}** | **${totalExercises}** | 全${totalChapters}章`);

    for (const subject of SUBJECTS) {
      const units = getUnitsBySubject(subject.id);
      const exTotal = units.reduce((sum, u) => sum + u.exerciseCount, 0);
      const minTotal = units.reduce((sum, u) => sum + u.estimatedMinutes, 0);
      expect(readme).toContain(`| ${units.length} | ${exTotal} |`);
      expect(seoHomeCatalog.subjects[subject.id].timeRequired).toBe(`PT${minTotal}M`);
      expect(seoHomeCatalogEn.subjects[subject.id].timeRequired).toBe(`PT${minTotal}M`);
    }

    expect(seoHomeCatalog.routes.home.timeRequired).toBe(`PT${totalMinutes}M`);
    expect(seoHomeCatalogEn.routes.home.timeRequired).toBe(`PT${totalMinutes}M`);
  });
});

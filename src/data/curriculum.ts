import {
  SUBJECT_CATALOG,
  type ConcreteSubjectId,
  type SubjectIconKey,
  type SubjectId,
  type SubjectMeta,
  type SubjectThemeKey,
} from './subjectCatalog';
import {
  UNIT_METADATA_LIST,
  type UnitId,
  type UnitLevel,
  type UnitLocalizedMetadata,
} from './unitRegistry';
import type { Locale } from '../utils/i18n';

export type {
  ConcreteSubjectId,
  SubjectIconKey,
  SubjectId,
  SubjectMeta,
  SubjectThemeKey,
  UnitId,
  UnitLevel,
  UnitLocalizedMetadata,
};

export interface LearningUnit {
  id: UnitId;
  subjectId: ConcreteSubjectId;
  title: string;
  subtitle: string;
  level: UnitLevel;
  stepLabel: string;
  recommendedOrder: number;
  chapterCount: number;
  estimatedMinutes: number;
  tags: string[];
  en: UnitLocalizedMetadata;
  hasPracticeSet: boolean;
  exerciseCount: number;
  previewKind: string;
}

export const SUBJECTS: SubjectMeta[] = [...SUBJECT_CATALOG];

export const LEARNING_UNITS: LearningUnit[] = UNIT_METADATA_LIST.map((u) => ({
  id: u.id,
  subjectId: u.subjectId,
  title: u.title,
  subtitle: u.subtitle,
  level: u.level,
  stepLabel: u.stepLabel,
  recommendedOrder: u.recommendedOrder,
  chapterCount: u.chapterCount,
  estimatedMinutes: u.estimatedMinutes,
  tags: [...u.tags],
  en: u.en,
  hasPracticeSet: u.hasPracticeSet,
  exerciseCount: u.exerciseCount,
  previewKind: u.previewKind,
}));

export const UNIT_EXERCISE_IDS = UNIT_METADATA_LIST.reduce(
  (acc, unit) => {
    acc[unit.id] = unit.exerciseIds;
    return acc;
  },
  {} as Record<UnitId, readonly string[]>
);

export interface ExerciseProgressSnapshot {
  completedProblemIds: number[];
  completedContinuumExerciseIds: string[];
  completedMathProgExerciseIds: string[];
  completedBasicExerciseIds: string[];
}

/**
 * 4つの既存保存配列を単一の正規化演習IDリストへ統合する。
 * `completedProblemIds`（1, 2, 3）は `'mohr-q1'` 等へ正規化する。
 */
export function getUnifiedCompletedExerciseIds(progress: ExerciseProgressSnapshot): string[] {
  const merged = new Set<string>();
  for (const numId of progress.completedProblemIds) {
    merged.add(`mohr-q${numId}`);
  }
  for (const id of progress.completedContinuumExerciseIds) {
    merged.add(id);
  }
  for (const id of progress.completedMathProgExerciseIds) {
    merged.add(id);
  }
  for (const id of progress.completedBasicExerciseIds) {
    merged.add(id);
  }
  return Array.from(merged);
}

export function normalizeExerciseIdForStorage(unitId: UnitId, exerciseId: string): string {
  if (unitId === 'mohr-circle' && /^\d+$/.test(exerciseId)) {
    return `mohr-q${exerciseId}`;
  }
  return exerciseId;
}

export function getUnitExerciseProgress(
  unitId: UnitId,
  progress: ExerciseProgressSnapshot
): { solved: number; total: number } {
  const expected = UNIT_EXERCISE_IDS[unitId];
  const unifiedSet = new Set(getUnifiedCompletedExerciseIds(progress));
  const solved = expected.filter((rawId) => {
    const normalized = normalizeExerciseIdForStorage(unitId, rawId);
    return unifiedSet.has(rawId) || unifiedSet.has(normalized);
  }).length;
  return { solved, total: expected.length };
}

export function getTotalExerciseProgress(
  progress: ExerciseProgressSnapshot
): { solved: number; total: number } {
  return LEARNING_UNITS.reduce(
    (acc, unit) => {
      const u = getUnitExerciseProgress(unit.id, progress);
      return { solved: acc.solved + u.solved, total: acc.total + u.total };
    },
    { solved: 0, total: 0 }
  );
}

export function getSubjectMeta(id: ConcreteSubjectId): SubjectMeta {
  return SUBJECTS.find((s) => s.id === id) ?? SUBJECTS[0];
}

export function getUnitsBySubject(id: ConcreteSubjectId): LearningUnit[] {
  return LEARNING_UNITS.filter((u) => u.subjectId === id);
}

export function getSubjectName(subject: SubjectMeta, locale: Locale): string {
  return locale === 'en' ? subject.englishName : subject.name;
}

export function getSubjectNavLabel(subject: SubjectMeta, locale: Locale): string {
  return locale === 'en' ? subject.enShortName : subject.name;
}

export function getSubjectDescription(subject: SubjectMeta, locale: Locale): string {
  return locale === 'en' ? subject.descriptionEn : subject.description;
}

export function getUnitTitle(unit: LearningUnit, locale: Locale): string {
  return locale === 'en' ? unit.en.title : unit.title;
}

export function getUnitSubtitle(unit: LearningUnit, locale: Locale): string {
  return locale === 'en' ? unit.en.subtitle : unit.subtitle;
}

export function getUnitStepLabel(unit: LearningUnit, locale: Locale): string {
  return locale === 'en' ? unit.en.stepLabel : unit.stepLabel;
}

export function getUnitTags(unit: LearningUnit, locale: Locale): readonly string[] {
  return locale === 'en' ? unit.en.tags : unit.tags;
}

export function getUnitLevelLabel(level: UnitLevel, locale: Locale): string {
  if (locale !== 'en') return level;
  switch (level) {
    case '基礎':
      return 'Fundamentals';
    case '応用':
      return 'Applied';
    case '重要単元':
      return 'Core Unit';
  }
}

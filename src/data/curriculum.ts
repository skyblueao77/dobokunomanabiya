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
} from './unitRegistry';

export type {
  ConcreteSubjectId,
  SubjectIconKey,
  SubjectId,
  SubjectMeta,
  SubjectThemeKey,
  UnitId,
  UnitLevel,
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

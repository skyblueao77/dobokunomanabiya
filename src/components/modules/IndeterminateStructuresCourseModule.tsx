import React, { lazy, useMemo } from 'react';
import { getSubjectMeta, getSubjectName, UNIT_EXERCISE_IDS } from '../../data/curriculum';
import type { StandardUnitModuleProps } from '../../data/unitRegistry';
import { useI18n } from '../../utils/i18n';
import { buildRoutePath } from '../../utils/router';
import {
  CourseModuleShell,
  type CourseChapterDescriptor,
} from '../CourseModuleShell';

const IndeterminateCh1ForceMethod = lazy(() =>
  import('../structural/indeterminate/IndeterminateCh1ForceMethod').then((m) => ({
    default: m.IndeterminateCh1ForceMethod,
  }))
);
const IndeterminateCh2SlopeDeflection = lazy(() =>
  import('../structural/indeterminate/IndeterminateCh2SlopeDeflection').then((m) => ({
    default: m.IndeterminateCh2SlopeDeflection,
  }))
);
const IndeterminateCh3MomentDistribution = lazy(() =>
  import('../structural/indeterminate/IndeterminateCh3MomentDistribution').then((m) => ({
    default: m.IndeterminateCh3MomentDistribution,
  }))
);

type IndeterminateChapterIndex = 1 | 2 | 3;

export const IndeterminateStructuresCourseModule: React.FC<StandardUnitModuleProps> = ({
  unitId,
  isCompleted,
  onToggleUnitComplete,
  completedExerciseIds,
  onToggleExerciseDone,
  onMarkExerciseDone,
  onBackToPortal,
  onOpenFeedback,
}) => {
  const { locale, t } = useI18n();
  const unitExIds = UNIT_EXERCISE_IDS['indeterminate-structures'];
  const chapters = useMemo<readonly CourseChapterDescriptor<IndeterminateChapterIndex>[]>(
    () => [
      {
        id: 1,
        shortTitle: t('1. 応力法（適合条件）', '1. Force Method'),
        exerciseIds: unitExIds.filter((id) => id.startsWith('indet-ch1-')),
      },
      {
        id: 2,
        shortTitle: t('2. たわみ角法', '2. Slope-Deflection'),
        exerciseIds: unitExIds.filter((id) => id.startsWith('indet-ch2-')),
      },
      {
        id: 3,
        shortTitle: t('3. 固定モーメント法', '3. Moment Distribution'),
        exerciseIds: unitExIds.filter((id) => id.startsWith('indet-ch3-')),
      },
    ],
    [unitExIds, t]
  );

  return (
    <CourseModuleShell
      unitId={unitId}
      subjectTheme="structural"
      subjectName={getSubjectName(getSubjectMeta('structural'), locale)}
      unitPath={buildRoutePath('indeterminate-structures', 'all', '', locale)}
      title={t(
        '構造力学｜不静定構造物の解法（応力法・たわみ角法・固定モーメント法）',
        'Structural Mechanics | Indeterminate Structures'
      )}
      description={t(
        '不静定次数の判定から、応力法（適合条件法）による片持ち支持梁・両端固定梁の解析、たわみ角法による連続梁と支点沈下、固定モーメント法（ハーディ・クロス法）の反復収束までを3章で体系的に学びます。',
        'Analyze statically indeterminate beams across 3 interactive chapters: indeterminacy & Force Method compatibility, Slope-Deflection with support settlement, and Hardy Cross Moment Distribution convergence.'
      )}
      tablistAriaLabel={t(
        '不静定構造物の解法コースの学習ステップ（第1章〜第3章）',
        'Indeterminate Structures Course Chapters (Ch. 1 to Ch. 3)'
      )}
      chapters={chapters}
      isCompleted={isCompleted}
      onToggleUnitComplete={onToggleUnitComplete}
      completedExerciseIds={completedExerciseIds}
      onBackToPortal={onBackToPortal}
      onOpenFeedback={onOpenFeedback}
      renderChapter={(chId) => {
        switch (chId) {
          case 1:
            return (
              <IndeterminateCh1ForceMethod
                completedIds={completedExerciseIds}
                onToggleDone={onToggleExerciseDone}
                onMarkDone={onMarkExerciseDone}
              />
            );
          case 2:
            return (
              <IndeterminateCh2SlopeDeflection
                completedIds={completedExerciseIds}
                onToggleDone={onToggleExerciseDone}
                onMarkDone={onMarkExerciseDone}
              />
            );
          case 3:
            return (
              <IndeterminateCh3MomentDistribution
                completedIds={completedExerciseIds}
                onToggleDone={onToggleExerciseDone}
                onMarkDone={onMarkExerciseDone}
              />
            );
        }
      }}
    />
  );
};

export default IndeterminateStructuresCourseModule;

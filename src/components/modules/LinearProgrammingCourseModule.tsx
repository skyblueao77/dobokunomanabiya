import React, { lazy, useMemo } from 'react';
import { getSubjectMeta, getSubjectName, UNIT_EXERCISE_IDS } from '../../data/curriculum';
import type { StandardUnitModuleProps } from '../../data/unitRegistry';
import { useI18n } from '../../utils/i18n';
import { buildRoutePath } from '../../utils/router';
import {
  CourseModuleShell,
  type CourseChapterDescriptor,
} from '../CourseModuleShell';

const LpCh1Graphical = lazy(() =>
  import('../mathprog/LpCh1Graphical').then((m) => ({ default: m.LpCh1Graphical }))
);
const LpCh2Simplex = lazy(() =>
  import('../mathprog/LpCh2Simplex').then((m) => ({ default: m.LpCh2Simplex }))
);
const LpCh3Duality = lazy(() =>
  import('../mathprog/LpCh3Duality').then((m) => ({ default: m.LpCh3Duality }))
);
const LpCh4Sensitivity = lazy(() =>
  import('../mathprog/LpCh4Sensitivity').then((m) => ({ default: m.LpCh4Sensitivity }))
);
const LpCh5TransportAssign = lazy(() =>
  import('../mathprog/LpCh5TransportAssign').then((m) => ({
    default: m.LpCh5TransportAssign,
  }))
);

export type LpChapterIndex = 1 | 2 | 3 | 4 | 5;

export const LinearProgrammingCourseModule: React.FC<StandardUnitModuleProps> = ({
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
  const unitExIds = UNIT_EXERCISE_IDS['lp-optimization'];
  const chapters = useMemo<readonly CourseChapterDescriptor<LpChapterIndex>[]>(
    () => [
      { id: 1, shortTitle: t('1. 定式化と図解法', '1. Formulation & Graphical'), exerciseIds: unitExIds.filter((id) => id.startsWith('lp-ch1-')) },
      { id: 2, shortTitle: t('2. シンプレックス法', '2. Simplex Method'), exerciseIds: unitExIds.filter((id) => id.startsWith('lp-ch2-')) },
      { id: 3, shortTitle: t('3. 双対理論と相補性', '3. Duality & Complementarity'), exerciseIds: unitExIds.filter((id) => id.startsWith('lp-ch3-')) },
      { id: 4, shortTitle: t('4. 感度分析', '4. Sensitivity Analysis'), exerciseIds: unitExIds.filter((id) => id.startsWith('lp-ch4-')) },
      { id: 5, shortTitle: t('5. 輸送問題と割当問題', '5. Transport & Assignment'), exerciseIds: unitExIds.filter((id) => id.startsWith('lp-ch5-')) },
    ],
    [unitExIds, t]
  );

  return (
    <CourseModuleShell
      unitId={unitId}
      subjectTheme="math-programming"
      subjectName={getSubjectName(getSubjectMeta('math-programming'), locale)}
      unitPath={buildRoutePath('lp-optimization', 'all', '', locale)}
      title={t(
        '数理計画｜線形計画法（図解法〜シンプレックス・双対・感度分析・輸送計画）',
        'Mathematical Programming | Linear Programming (Graphical, Simplex, Duality & Transport)'
      )}
      description={t(
        '土木計画・資源配分で中核となる線形計画の原理を「図解 → タブロー掃き出し → 双対性・感度分析 → 輸送・割当」の5章で体感しながら学びます。',
        'Explore linear programming for civil engineering resource planning across 5 chapters: graphical solution, simplex pivoting, duality, sensitivity analysis, and transportation/assignment.'
      )}
      tablistAriaLabel={t(
        '線形計画法コースの学習ステップ（第1章〜第5章）',
        'Linear Programming Course Chapters (Ch. 1 to Ch. 5)'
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
              <LpCh1Graphical
                completedIds={completedExerciseIds}
                onToggleDone={onToggleExerciseDone}
                onMarkDone={onMarkExerciseDone}
              />
            );
          case 2:
            return (
              <LpCh2Simplex
                completedIds={completedExerciseIds}
                onToggleDone={onToggleExerciseDone}
                onMarkDone={onMarkExerciseDone}
              />
            );
          case 3:
            return (
              <LpCh3Duality
                completedIds={completedExerciseIds}
                onToggleDone={onToggleExerciseDone}
                onMarkDone={onMarkExerciseDone}
              />
            );
          case 4:
            return (
              <LpCh4Sensitivity
                completedIds={completedExerciseIds}
                onToggleDone={onToggleExerciseDone}
                onMarkDone={onMarkExerciseDone}
              />
            );
          case 5:
            return (
              <LpCh5TransportAssign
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

export default LinearProgrammingCourseModule;

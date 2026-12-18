import React, { lazy, useMemo } from 'react';
import { getSubjectMeta, getSubjectName, UNIT_EXERCISE_IDS } from '../../data/curriculum';
import type { StandardUnitModuleProps } from '../../data/unitRegistry';
import { useI18n } from '../../utils/i18n';
import { buildRoutePath } from '../../utils/router';
import {
  CourseModuleShell,
  type CourseChapterDescriptor,
} from '../CourseModuleShell';

const NlpCh1Optimality = lazy(() =>
  import('../mathprog/NlpCh1Optimality').then((m) => ({ default: m.NlpCh1Optimality }))
);
const NlpCh2ConvexSensitivity = lazy(() =>
  import('../mathprog/NlpCh2ConvexSensitivity').then((m) => ({
    default: m.NlpCh2ConvexSensitivity,
  }))
);
const NlpCh3Newton = lazy(() =>
  import('../mathprog/NlpCh3Newton').then((m) => ({ default: m.NlpCh3Newton }))
);

export type NlpChapterIndex = 1 | 2 | 3;

export const NonlinearProgrammingCourseModule: React.FC<StandardUnitModuleProps> = ({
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
  const unitExIds = UNIT_EXERCISE_IDS['nlp-optimization'];

  const chapters = useMemo<readonly CourseChapterDescriptor<NlpChapterIndex>[]>(
    () => [
      {
        id: 1,
        shortTitle: t('1. 最適性条件とヘッセ行列', '1. Optimality Conditions & Hessian'),
        exerciseIds: unitExIds.filter((id) => id.startsWith('nlp-ch1-')),
      },
      {
        id: 2,
        shortTitle: t('2. 狭義凸性と感度分析', '2. Strict Convexity & Sensitivity'),
        exerciseIds: unitExIds.filter((id) => id.startsWith('nlp-ch2-')),
      },
      {
        id: 3,
        shortTitle: t('3. ニュートン法と収束', "3. Newton's Method & Convergence"),
        exerciseIds: unitExIds.filter((id) => id.startsWith('nlp-ch3-')),
      },
    ],
    [unitExIds, t]
  );

  const unitPath = buildRoutePath('nlp-optimization', 'all', '', locale);
  const subjectName = getSubjectName(getSubjectMeta('math-programming'), locale);

  return (
    <CourseModuleShell
      unitId={unitId}
      subjectTheme="math-programming"
      subjectName={subjectName}
      unitPath={unitPath}
      title={t(
        '数理計画｜非線形計画法（最適性条件・狭義凸性・包絡線定理・ニュートン法）',
        "Mathematical Optimization | Nonlinear Programming (Optimality, Convexity, Envelope Theorem & Newton's Method)"
      )}
      description={t(
        '制約なし非線形最適化の理論と計算手法を、等高線マップと勾配・ヘッセ行列のリアルタイム可視化で直感的に習得します。',
        'Master unconstrained nonlinear optimization theory and algorithms through interactive contour maps, gradients, and real-time Hessian inspection.'
      )}
      tablistAriaLabel={t(
        '非線形計画法コースの学習ステップ（第1章〜第3章）',
        'Nonlinear programming course chapters (Chapters 1 to 3)'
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
              <NlpCh1Optimality
                completedIds={completedExerciseIds}
                onToggleDone={onToggleExerciseDone}
                onMarkDone={onMarkExerciseDone}
              />
            );
          case 2:
            return (
              <NlpCh2ConvexSensitivity
                completedIds={completedExerciseIds}
                onToggleDone={onToggleExerciseDone}
                onMarkDone={onMarkExerciseDone}
              />
            );
          case 3:
            return (
              <NlpCh3Newton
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

export default NonlinearProgrammingCourseModule;

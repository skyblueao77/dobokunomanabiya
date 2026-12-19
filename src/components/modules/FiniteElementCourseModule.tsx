import React, { lazy, useMemo } from 'react';
import { getSubjectMeta, getSubjectName, UNIT_EXERCISE_IDS } from '../../data/curriculum';
import type { StandardUnitModuleProps } from '../../data/unitRegistry';
import { useI18n } from '../../utils/i18n';
import { buildRoutePath } from '../../utils/router';
import {
  CourseModuleShell,
  type CourseChapterDescriptor,
} from '../CourseModuleShell';

const FemCh1Formulation = lazy(() =>
  import('../fem/FemCh1Formulation').then((m) => ({
    default: m.FemCh1Formulation,
  }))
);
const FemCh2ExcelFem = lazy(() =>
  import('../fem/FemCh2ExcelFem').then((m) => ({
    default: m.FemCh2ExcelFem,
  }))
);
const FemCh3ComputationTips = lazy(() =>
  import('../fem/FemCh3ComputationTips').then((m) => ({
    default: m.FemCh3ComputationTips,
  }))
);
const FemCh4PlaneElasticity = lazy(() =>
  import('../fem/FemCh4PlaneElasticity').then((m) => ({
    default: m.FemCh4PlaneElasticity,
  }))
);

export type FiniteElementChapterIndex = 1 | 2 | 3 | 4;

export const FiniteElementCourseModule: React.FC<StandardUnitModuleProps> = ({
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
  const unitExIds = UNIT_EXERCISE_IDS['finite-element-method'];
  const chapters = useMemo<readonly CourseChapterDescriptor<FiniteElementChapterIndex>[]>(
    () => [
      {
        id: 1,
        shortTitle: t('1. 有限要素法 定式化', '1. FEM Formulation'),
        exerciseIds: unitExIds.filter((id) => id.startsWith('fem-ch1-')),
      },
      {
        id: 2,
        shortTitle: t('2. Excel 有限要素法', '2. Excel FEM Sheet'),
        exerciseIds: unitExIds.filter((id) => id.startsWith('fem-ch2-')),
      },
      {
        id: 3,
        shortTitle: t('3. FEM計算のポイント', '3. Computation Tips'),
        exerciseIds: unitExIds.filter((id) => id.startsWith('fem-ch3-')),
      },
      {
        id: 4,
        shortTitle: t('4. 平面弾性問題 (CST)', '4. 2D Plane Elasticity'),
        exerciseIds: unitExIds.filter((id) => id.startsWith('fem-ch4-')),
      },
    ],
    [unitExIds, t]
  );

  return (
    <CourseModuleShell
      unitId={unitId}
      subjectTheme="structural"
      subjectName={getSubjectName(getSubjectMeta('structural'), locale)}
      unitPath={buildRoutePath('finite-element-method', 'all', '', locale)}
      title={t(
        '構造力学｜有限要素法 (FEM) コース（定式化・Excel実践・計算技巧・平面弾性）',
        'Structural Mechanics | Finite Element Method (FEM) Course'
      )}
      description={t(
        '弱形式とガラーキン法によるFEM定式化、Excel（MINVERSE/MMULT + CSV出力）での実装、収束性・境界条件・ロッキング対策の計算ポイント、定ひずみ三角形（CST）による2次元平面応力・平面ひずみ解析を4章で習得します。',
        'Master weak-form Galerkin FEM formulation, spreadsheet MINVERSE/MMULT implementation with CSV export, numerical convergence & boundary checks, and 2D CST plane stress/strain elasticity across 4 interactive chapters.'
      )}
      tablistAriaLabel={t(
        '有限要素法コースの学習ステップ（第1章〜第4章）',
        'Finite Element Method Course Chapters (Ch. 1 to Ch. 4)'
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
              <FemCh1Formulation
                completedIds={completedExerciseIds}
                onToggleDone={onToggleExerciseDone}
                onMarkDone={onMarkExerciseDone}
              />
            );
          case 2:
            return (
              <FemCh2ExcelFem
                completedIds={completedExerciseIds}
                onToggleDone={onToggleExerciseDone}
                onMarkDone={onMarkExerciseDone}
              />
            );
          case 3:
            return (
              <FemCh3ComputationTips
                completedIds={completedExerciseIds}
                onToggleDone={onToggleExerciseDone}
                onMarkDone={onMarkExerciseDone}
              />
            );
          case 4:
            return (
              <FemCh4PlaneElasticity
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

export default FiniteElementCourseModule;

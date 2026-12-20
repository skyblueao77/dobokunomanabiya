import React, { lazy, useMemo } from 'react';
import { getSubjectMeta, getSubjectName, UNIT_EXERCISE_IDS } from '../../data/curriculum';
import type { StandardUnitModuleProps } from '../../data/unitRegistry';
import { useI18n } from '../../utils/i18n';
import { buildRoutePath } from '../../utils/router';
import {
  CourseModuleShell,
  type CourseChapterDescriptor,
} from '../CourseModuleShell';
import { HydraulicsNavStrip } from '../hydraulics/HydraulicsNavStrip';

const FluidCh1Equations = lazy(() =>
  import('../hydraulics/fluid/FluidCh1Equations').then((m) => ({
    default: m.FluidCh1Equations,
  }))
);
const FluidCh2ParallelPlates = lazy(() =>
  import('../hydraulics/fluid/FluidCh2ParallelPlates').then((m) => ({
    default: m.FluidCh2ParallelPlates,
  }))
);
const FluidCh3HagenPoiseuille = lazy(() =>
  import('../hydraulics/fluid/FluidCh3HagenPoiseuille').then((m) => ({
    default: m.FluidCh3HagenPoiseuille,
  }))
);

export type FluidChapterIndex = 1 | 2 | 3;

export const FluidEquationsCourseModule: React.FC<StandardUnitModuleProps> = ({
  unitId,
  isCompleted,
  onToggleUnitComplete,
  completedExerciseIds,
  onToggleExerciseDone,
  onMarkExerciseDone,
  onBackToPortal,
  onNavigateUnit,
  onOpenFeedback,
}) => {
  const { locale, t } = useI18n();
  const unitExIds = UNIT_EXERCISE_IDS['fluid-equations-laminar'];
  const chapters = useMemo<readonly CourseChapterDescriptor<FluidChapterIndex>[]>(
    () => [
      {
        id: 1,
        shortTitle: t('1. 流体の運動方程式', '1. Fluid Equations'),
        exerciseIds: unitExIds.filter((id) => id.startsWith('fluid-ch1-')),
      },
      {
        id: 2,
        shortTitle: t('2. 平行平板間の層流', '2. Parallel Plates'),
        exerciseIds: unitExIds.filter((id) => id.startsWith('fluid-ch2-')),
      },
      {
        id: 3,
        shortTitle: t('3. 円管内の層流', '3. Hagen–Poiseuille'),
        exerciseIds: unitExIds.filter((id) => id.startsWith('fluid-ch3-')),
      },
    ],
    [unitExIds, t]
  );

  return (
    <div className="space-y-6">
      <CourseModuleShell
        unitId={unitId}
        subjectTheme="hydraulics"
        subjectName={getSubjectName(getSubjectMeta('hydraulics'), locale)}
        unitPath={buildRoutePath('fluid-equations-laminar', 'all', '', locale)}
        title={t(
          '水理学｜流体の運動方程式と層流（クエット・ハーゲン・ポアズイユ）',
          'Hydraulics | Fluid Equations of Motion & Laminar Flow'
        )}
        description={t(
          '連続の式・オイラー方程式・ナビエ・ストークス方程式の無次元化から、平行平板間（クエット／平板間ポアズイユ）と円管内（ハーゲン・ポアズイユ、f = 64/Re）の厳密層流解を3章構成で学びます。',
          'Explore nondimensionalized continuity, Euler, and Navier–Stokes equations, Couette and plane Poiseuille flow between parallel plates, and Hagen–Poiseuille circular pipe flow (f = 64/Re) across 3 chapters.'
        )}
        tablistAriaLabel={t(
          '流体の運動方程式と層流コースの章切替（第1章〜第3章）',
          'Fluid Equations and Laminar Flow Chapters (Ch. 1 to Ch. 3)'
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
                <FluidCh1Equations
                  completedIds={completedExerciseIds}
                  onToggleDone={onToggleExerciseDone}
                  onMarkDone={onMarkExerciseDone}
                />
              );
            case 2:
              return (
                <FluidCh2ParallelPlates
                  completedIds={completedExerciseIds}
                  onToggleDone={onToggleExerciseDone}
                  onMarkDone={onMarkExerciseDone}
                />
              );
            case 3:
              return (
                <FluidCh3HagenPoiseuille
                  completedIds={completedExerciseIds}
                  onToggleDone={onToggleExerciseDone}
                  onMarkDone={onMarkExerciseDone}
                />
              );
          }
        }}
      />
      <HydraulicsNavStrip currentUnitId={unitId} onNavigateUnit={onNavigateUnit} />
    </div>
  );
};

export default FluidEquationsCourseModule;

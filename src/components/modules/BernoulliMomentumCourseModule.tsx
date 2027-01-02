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

const BernoulliCh1EnergyLine = lazy(() =>
  import('../hydraulics/bernoulli/BernoulliCh1EnergyLine').then((m) => ({
    default: m.BernoulliCh1EnergyLine,
  }))
);
const BernoulliCh2OrificeWeirLoss = lazy(() =>
  import('../hydraulics/bernoulli/BernoulliCh2OrificeWeirLoss').then((m) => ({
    default: m.BernoulliCh2OrificeWeirLoss,
  }))
);
const BernoulliCh3MomentumForce = lazy(() =>
  import('../hydraulics/bernoulli/BernoulliCh3MomentumForce').then((m) => ({
    default: m.BernoulliCh3MomentumForce,
  }))
);

type BernoulliChapterIndex = 1 | 2 | 3;

export const BernoulliMomentumCourseModule: React.FC<StandardUnitModuleProps> = ({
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
  const unitExIds = UNIT_EXERCISE_IDS['bernoulli-momentum'];
  const chapters = useMemo<readonly CourseChapterDescriptor<BernoulliChapterIndex>[]>(
    () => [
      {
        id: 1,
        shortTitle: t('1. ベルヌーイとEGL/HGL', '1. Bernoulli & EGL/HGL'),
        exerciseIds: unitExIds.filter((id) => id.startsWith('bern-ch1-')),
      },
      {
        id: 2,
        shortTitle: t('2. オリフィス・堰・局所損失', '2. Orifice, Weir & Losses'),
        exerciseIds: unitExIds.filter((id) => id.startsWith('bern-ch2-')),
      },
      {
        id: 3,
        shortTitle: t('3. 運動量方程式とスラスト力', '3. Momentum & Thrust'),
        exerciseIds: unitExIds.filter((id) => id.startsWith('bern-ch3-')),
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
        unitPath={buildRoutePath('bernoulli-momentum', 'all', '', locale)}
        title={t(
          '水理学｜ベルヌーイの定理と運動量方程式（管路・堰・スラスト力）',
          'Hydraulics | Bernoulli Equation & Momentum Theorem'
        )}
        description={t(
          'エネルギー線（EGL）・動水勾配線（HGL）とベンチュリ計・ピトー管から、オリフィス・三角/四角堰・ボルダ–カルノー急拡大損失、ベンド管スラスト力と自由噴流までを3章構成で学びます。',
          'Explore EGL/HGL energy lines, Venturi & Pitot meters, orifices, rectangular & V-notch weirs, Borda–Carnot expansion losses, pipe-bend thrust forces, and free-jet deflection across 3 interactive chapters.'
        )}
        tablistAriaLabel={t(
          'ベルヌーイの定理と運動量方程式コースの章切替（第1章〜第3章）',
          'Bernoulli & Momentum Course Chapters (Ch. 1 to Ch. 3)'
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
                <BernoulliCh1EnergyLine
                  completedIds={completedExerciseIds}
                  onToggleDone={onToggleExerciseDone}
                  onMarkDone={onMarkExerciseDone}
                />
              );
            case 2:
              return (
                <BernoulliCh2OrificeWeirLoss
                  completedIds={completedExerciseIds}
                  onToggleDone={onToggleExerciseDone}
                  onMarkDone={onMarkExerciseDone}
                />
              );
            case 3:
              return (
                <BernoulliCh3MomentumForce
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

export default BernoulliMomentumCourseModule;

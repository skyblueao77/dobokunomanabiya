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

const GvfCh1Equation = lazy(() =>
  import('../hydraulics/gvf/GvfCh1Equation').then((m) => ({
    default: m.GvfCh1Equation,
  }))
);
const GvfCh2Classification = lazy(() =>
  import('../hydraulics/gvf/GvfCh2Classification').then((m) => ({
    default: m.GvfCh2Classification,
  }))
);
const GvfCh3Computation = lazy(() =>
  import('../hydraulics/gvf/GvfCh3Computation').then((m) => ({
    default: m.GvfCh3Computation,
  }))
);

export type GvfChapterIndex = 1 | 2 | 3;

export const GraduallyVariedFlowCourseModule: React.FC<StandardUnitModuleProps> = ({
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
  const unitExIds = UNIT_EXERCISE_IDS['gradually-varied-flow'];
  const chapters = useMemo<readonly CourseChapterDescriptor<GvfChapterIndex>[]>(
    () => [
      {
        id: 1,
        shortTitle: t('1. 不等流の基礎方程式', '1. GVF Governing Equation'),
        exerciseIds: unitExIds.filter((id) => id.startsWith('gvf-ch1-')),
      },
      {
        id: 2,
        shortTitle: t('2. 水面形の分類 (M・S・C・H・A)', '2. Profile Classification'),
        exerciseIds: unitExIds.filter((id) => id.startsWith('gvf-ch2-')),
      },
      {
        id: 3,
        shortTitle: t('3. 直接ステップ法計算', '3. Direct Step Computation'),
        exerciseIds: unitExIds.filter((id) => id.startsWith('gvf-ch3-')),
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
        unitPath={buildRoutePath('gradually-varied-flow', 'all', '', locale)}
        title={t(
          '水理学｜開水路の不等流（水面形分類・直接ステップ法）',
          'Hydraulics | Gradually Varied Flow (Classification & Direct Step)'
        )}
        description={t(
          '漸変流の基礎方程式 dh/dx = (I0 − Ie)/(1 − Fr²) の符号解析、M1〜S3・C・H・A 水面形の分類、直接ステップ法による縦断水面追跡を3章構成で対話学習します。',
          'Explore gradually varied flow via the governing equation, M1–S3/C/H/A water-surface profile classification, and direct-step longitudinal computation across 3 chapters.'
        )}
        tablistAriaLabel={t(
          '開水路不等流コースの章切替（第1章〜第3章）',
          'Gradually Varied Flow Chapters (Ch. 1 to Ch. 3)'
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
                <GvfCh1Equation
                  completedIds={completedExerciseIds}
                  onToggleDone={onToggleExerciseDone}
                  onMarkDone={onMarkExerciseDone}
                />
              );
            case 2:
              return (
                <GvfCh2Classification
                  completedIds={completedExerciseIds}
                  onToggleDone={onToggleExerciseDone}
                  onMarkDone={onMarkExerciseDone}
                />
              );
            case 3:
              return (
                <GvfCh3Computation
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

export default GraduallyVariedFlowCourseModule;

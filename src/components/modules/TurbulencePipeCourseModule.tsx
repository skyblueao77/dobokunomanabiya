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

const PipeCh1Reynolds = lazy(() =>
  import('../hydraulics/pipe/PipeCh1Reynolds').then((m) => ({
    default: m.PipeCh1Reynolds,
  }))
);
const PipeCh2DarcyMoody = lazy(() =>
  import('../hydraulics/pipe/PipeCh2DarcyMoody').then((m) => ({
    default: m.PipeCh2DarcyMoody,
  }))
);

export type PipeChapterIndex = 1 | 2;

export const TurbulencePipeCourseModule: React.FC<StandardUnitModuleProps> = ({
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
  const unitExIds = UNIT_EXERCISE_IDS['turbulence-pipe-loss'];
  const chapters = useMemo<readonly CourseChapterDescriptor<PipeChapterIndex>[]>(
    () => [
      {
        id: 1,
        shortTitle: t('1. 乱流とレイノルズ方程式', '1. Turbulence & Reynolds'),
        exerciseIds: unitExIds.filter((id) => id.startsWith('pipe-ch1-')),
      },
      {
        id: 2,
        shortTitle: t('2. 管路の摩擦損失とムーディ線図', '2. Darcy–Weisbach & Moody'),
        exerciseIds: unitExIds.filter((id) => id.startsWith('pipe-ch2-')),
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
        unitPath={buildRoutePath('turbulence-pipe-loss', 'all', '', locale)}
        title={t(
          '水理学｜乱流と管路の摩擦損失（レイノルズ方程式・ダルシー・ワイズバッハ）',
          'Hydraulics | Turbulence & Pipe Friction Loss (Darcy–Weisbach & Moody)'
        )}
        description={t(
          'レイノルズ分解とレイノルズ応力の発生機構、およびダルシー・ワイズバッハ式・コールブルック・ホワイト式・ムーディ線図・EGL/HGL を2章構成で対話学習します。',
          'Explore Reynolds decomposition and turbulent shear stress, then solve pipe friction losses with Darcy–Weisbach, Colebrook–White, the Moody chart, and EGL/HGL profiles across 2 chapters.'
        )}
        tablistAriaLabel={t(
          '乱流と管路の摩擦損失コースの章切替（第1章〜第2章）',
          'Turbulence and Pipe Loss Chapters (Ch. 1 to Ch. 2)'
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
                <PipeCh1Reynolds
                  completedIds={completedExerciseIds}
                  onToggleDone={onToggleExerciseDone}
                  onMarkDone={onMarkExerciseDone}
                />
              );
            case 2:
              return (
                <PipeCh2DarcyMoody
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

export default TurbulencePipeCourseModule;

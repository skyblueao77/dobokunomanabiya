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

const CompoundCh1Uniform = lazy(() =>
  import('../hydraulics/compound/CompoundCh1Uniform').then((m) => ({
    default: m.CompoundCh1Uniform,
  }))
);
const CompoundCh2EquivalentRoughness = lazy(() =>
  import('../hydraulics/compound/CompoundCh2EquivalentRoughness').then((m) => ({
    default: m.CompoundCh2EquivalentRoughness,
  }))
);

export type CompoundChapterIndex = 1 | 2;

export const CompoundChannelCourseModule: React.FC<StandardUnitModuleProps> = ({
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
  const unitExIds = UNIT_EXERCISE_IDS['compound-channel-roughness'];
  const chapters = useMemo<readonly CourseChapterDescriptor<CompoundChapterIndex>[]>(
    () => [
      {
        id: 1,
        shortTitle: t('1. 複断面水路の等流', '1. Compound Channel Flow'),
        exerciseIds: unitExIds.filter((id) => id.startsWith('compound-ch1-')),
      },
      {
        id: 2,
        shortTitle: t('2. 等価粗度（合成粗度係数）', '2. Equivalent Roughness'),
        exerciseIds: unitExIds.filter((id) => id.startsWith('compound-ch2-')),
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
        unitPath={buildRoutePath('compound-channel-roughness', 'all', '', locale)}
        title={t(
          '水理学｜複断面水路と等価粗度（複合開水路の等流）',
          'Hydraulics | Compound Open Channels & Equivalent Roughness'
        )}
        description={t(
          '低水路・高水敷の領域分割（仮想境界面を潤辺に含めない原則）による合成流量・エネルギー補正係数 α、および Horton–Einstein の等価粗度式を2章構成で対話学習します。',
          'Analyze compound open channels via sub-section division (excluding vertical dividing planes), Coriolis coefficient α, and Horton–Einstein equivalent roughness across 2 chapters.'
        )}
        tablistAriaLabel={t(
          '複断面水路と等価粗度コースの章切替（第1章〜第2章）',
          'Compound Channel and Roughness Chapters (Ch. 1 to Ch. 2)'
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
                <CompoundCh1Uniform
                  completedIds={completedExerciseIds}
                  onToggleDone={onToggleExerciseDone}
                  onMarkDone={onMarkExerciseDone}
                />
              );
            case 2:
              return (
                <CompoundCh2EquivalentRoughness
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

export default CompoundChannelCourseModule;

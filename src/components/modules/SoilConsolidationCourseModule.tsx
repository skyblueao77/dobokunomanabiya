import React, { lazy, useMemo } from 'react';
import { getSubjectMeta, getSubjectName, UNIT_EXERCISE_IDS } from '../../data/curriculum';
import type { StandardUnitModuleProps } from '../../data/unitRegistry';
import { useI18n } from '../../utils/i18n';
import { buildRoutePath } from '../../utils/router';
import {
  CourseModuleShell,
  type CourseChapterDescriptor,
} from '../CourseModuleShell';

const ConsolidationCh1Mechanism = lazy(() =>
  import('../soil/consolidation/ConsolidationCh1Mechanism').then((m) => ({
    default: m.ConsolidationCh1Mechanism,
  }))
);
const ConsolidationCh2Settlement = lazy(() =>
  import('../soil/consolidation/ConsolidationCh2Settlement').then((m) => ({
    default: m.ConsolidationCh2Settlement,
  }))
);

type ConsolidationChapterIndex = 1 | 2;

export const SoilConsolidationCourseModule: React.FC<StandardUnitModuleProps> = ({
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
  const unitExIds = UNIT_EXERCISE_IDS['soil-consolidation'];
  const chapters = useMemo<readonly CourseChapterDescriptor<ConsolidationChapterIndex>[]>(
    () => [
      {
        id: 1,
        shortTitle: t('1. 圧密メカニズムと等時曲線', '1. Mechanism & Isochrones'),
        exerciseIds: unitExIds.filter((id) => id.startsWith('consol-ch1-')),
      },
      {
        id: 2,
        shortTitle: t('2. 時間係数・圧密度と沈下予測', '2. Time Factor & Settlement'),
        exerciseIds: unitExIds.filter((id) => id.startsWith('consol-ch2-')),
      },
    ],
    [unitExIds, t]
  );

  return (
    <CourseModuleShell
      unitId={unitId}
      subjectTheme="soil"
      subjectName={getSubjectName(getSubjectMeta('soil'), locale)}
      unitPath={buildRoutePath('soil-consolidation', 'all', '', locale)}
      title={t(
        '土質力学｜一次元圧密（Terzaghi の圧密理論）',
        'Soil Mechanics | 1D Consolidation (Terzaghi Theory)'
      )}
      description={t(
        '過剰間隙水圧の消散と有効応力移行を示す等時曲線、両面・片面排水の排水距離 Hd、時間係数 Tv と圧密度 U(Tv)、mv 法・Cc/e0 法による沈下時間予測を2章構成で対話学習します。',
        'Interactively explore excess pore pressure dissipation, effective stress transfer isochrones, double vs. single drainage paths, time factor Tv, degree of consolidation U(Tv), and mv / Cc–e0 settlement forecasting across 2 chapters.'
      )}
      tablistAriaLabel={t(
        '一次元圧密コースの章切替（第1章〜第2章）',
        '1D Consolidation Course Chapters (Ch. 1 to Ch. 2)'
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
              <ConsolidationCh1Mechanism
                completedIds={completedExerciseIds}
                onToggleDone={onToggleExerciseDone}
                onMarkDone={onMarkExerciseDone}
              />
            );
          case 2:
            return (
              <ConsolidationCh2Settlement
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

export default SoilConsolidationCourseModule;

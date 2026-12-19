import React, { lazy, useMemo } from 'react';
import { getSubjectMeta, getSubjectName, UNIT_EXERCISE_IDS } from '../../data/curriculum';
import type { StandardUnitModuleProps } from '../../data/unitRegistry';
import { useI18n } from '../../utils/i18n';
import { buildRoutePath } from '../../utils/router';
import {
  CourseModuleShell,
  type CourseChapterDescriptor,
} from '../CourseModuleShell';

const EnergyCh1RigidVirtualWork = lazy(() =>
  import('../structural/EnergyCh1RigidVirtualWork').then((m) => ({
    default: m.EnergyCh1RigidVirtualWork,
  }))
);
const EnergyCh2ElasticVirtualWork = lazy(() =>
  import('../structural/EnergyCh2ElasticVirtualWork').then((m) => ({
    default: m.EnergyCh2ElasticVirtualWork,
  }))
);
const EnergyCh3ReciprocalInfluence = lazy(() =>
  import('../structural/EnergyCh3ReciprocalInfluence').then((m) => ({
    default: m.EnergyCh3ReciprocalInfluence,
  }))
);
const EnergyCh4CastiglianoEnergy = lazy(() =>
  import('../structural/EnergyCh4CastiglianoEnergy').then((m) => ({
    default: m.EnergyCh4CastiglianoEnergy,
  }))
);

export type StructuralEnergyChapterIndex = 1 | 2 | 3 | 4;

export const StructuralEnergyCourseModule: React.FC<StandardUnitModuleProps> = ({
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
  const unitExIds = UNIT_EXERCISE_IDS['structural-energy-influence'];
  const chapters = useMemo<readonly CourseChapterDescriptor<StructuralEnergyChapterIndex>[]>(
    () => [
      {
        id: 1,
        shortTitle: t('1. 剛体の仮想仕事', '1. Rigid-Body Virtual Work'),
        exerciseIds: unitExIds.filter((id) => id.startsWith('energy-ch1-')),
      },
      {
        id: 2,
        shortTitle: t('2. 弾性体の仮想仕事', '2. Elastic Virtual Work'),
        exerciseIds: unitExIds.filter((id) => id.startsWith('energy-ch2-')),
      },
      {
        id: 3,
        shortTitle: t('3. 相反定理と影響線', '3. Reciprocal & Influence Lines'),
        exerciseIds: unitExIds.filter((id) => id.startsWith('energy-ch3-')),
      },
      {
        id: 4,
        shortTitle: t('4. カステリアーノの定理・最小仕事', "4. Castigliano's Theorems"),
        exerciseIds: unitExIds.filter((id) => id.startsWith('energy-ch4-')),
      },
    ],
    [unitExIds, t]
  );

  return (
    <CourseModuleShell
      unitId={unitId}
      subjectTheme="structural"
      subjectName={getSubjectName(getSubjectMeta('structural'), locale)}
      unitPath={buildRoutePath('structural-energy-influence', 'all', '', locale)}
      title={t(
        '構造力学｜エネルギー法と影響線（仮想仕事・相反定理・カステリアーノ）',
        'Structural Mechanics | Energy Methods & Influence Lines'
      )}
      description={t(
        '剛体と弾性体の仮想仕事の原理（単位荷重法）、マクスウェル・ベッティの相反定理、影響線による移動荷重解析、カステリアーノの定理・最小仕事の原理を4章で体系的に学びます。',
        'Master rigid-body & elastic virtual work (unit load method), Maxwell-Betti reciprocity, moving-load influence lines, and Castigliano / Least Work theorems across 4 interactive chapters.'
      )}
      tablistAriaLabel={t(
        'エネルギー法と影響線コースの学習ステップ（第1章〜第4章）',
        'Energy Methods & Influence Lines Course Chapters (Ch. 1 to Ch. 4)'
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
              <EnergyCh1RigidVirtualWork
                completedIds={completedExerciseIds}
                onToggleDone={onToggleExerciseDone}
                onMarkDone={onMarkExerciseDone}
              />
            );
          case 2:
            return (
              <EnergyCh2ElasticVirtualWork
                completedIds={completedExerciseIds}
                onToggleDone={onToggleExerciseDone}
                onMarkDone={onMarkExerciseDone}
              />
            );
          case 3:
            return (
              <EnergyCh3ReciprocalInfluence
                completedIds={completedExerciseIds}
                onToggleDone={onToggleExerciseDone}
                onMarkDone={onMarkExerciseDone}
              />
            );
          case 4:
            return (
              <EnergyCh4CastiglianoEnergy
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

export default StructuralEnergyCourseModule;

import React, { lazy, useMemo } from 'react';
import type { StandardUnitModuleProps } from '../../data/unitRegistry';
import { buildRoutePath } from '../../utils/router';
import {
  CourseModuleShell,
  type CourseChapterDescriptor,
} from '../CourseModuleShell';
import { useI18n } from '../../utils/i18n';
import { UNIT_EXERCISE_IDS, getSubjectMeta, getSubjectName } from '../../data/curriculum';

const Ch1StressTensor = lazy(() =>
  import('../continuum/Ch1StressTensor').then((m) => ({ default: m.Ch1StressTensor }))
);
const Ch2CauchyTransform = lazy(() =>
  import('../continuum/Ch2CauchyTransform').then((m) => ({ default: m.Ch2CauchyTransform }))
);
const Ch3PrincipalInvariants = lazy(() =>
  import('../continuum/Ch3PrincipalInvariants').then((m) => ({
    default: m.Ch3PrincipalInvariants,
  }))
);
const Ch4MohrPole = lazy(() =>
  import('../continuum/Ch4MohrPole').then((m) => ({ default: m.Ch4MohrPole }))
);
const Ch5ElasticGroundStress = lazy(() =>
  import('../continuum/Ch5ElasticGroundStress').then((m) => ({
    default: m.Ch5ElasticGroundStress,
  }))
);
const Ch6ElasticDeformation = lazy(() =>
  import('../continuum/Ch6ElasticDeformation').then((m) => ({
    default: m.Ch6ElasticDeformation,
  }))
);

type ChapterIndex = 1 | 2 | 3 | 4 | 5 | 6;

export const GeomechanicsCourseModule: React.FC<StandardUnitModuleProps> = ({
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
  const unitPath = buildRoutePath('geomechanics-continuum', 'all', '', locale);
  const chapters = useMemo<readonly CourseChapterDescriptor<ChapterIndex>[]>(() => {
    const unitExIds = UNIT_EXERCISE_IDS['geomechanics-continuum'];
    return [
      {
        id: 1,
        shortTitle: t('1. 多次元応力の表現', '1. 3D Stress Tensor'),
        exerciseIds: unitExIds.filter((id) => id.startsWith('ch1-')),
      },
      {
        id: 2,
        shortTitle: t('2. コーシーの公式・変換', '2. Cauchy & Rotation'),
        exerciseIds: unitExIds.filter((id) => id.startsWith('ch2-')),
      },
      {
        id: 3,
        shortTitle: t('3. 主応力と不変量', '3. Principals & Invariants'),
        exerciseIds: unitExIds.filter((id) => id.startsWith('ch3-')),
      },
      {
        id: 4,
        shortTitle: t('4. モール円と用極法', "4. Mohr's Circle & Pole"),
        exerciseIds: unitExIds.filter((id) => id.startsWith('ch4-')),
      },
      {
        id: 5,
        shortTitle: t('5. 弾性地盤内の応力', '5. Elastic Ground Stress'),
        exerciseIds: unitExIds.filter((id) => id.startsWith('ch5-')),
      },
      {
        id: 6,
        shortTitle: t('6. 弾性地盤の応力と変形', '6. Stress & Deformation'),
        exerciseIds: unitExIds.filter((id) => id.startsWith('ch6-')),
      },
    ];
  }, [t]);

  return (
    <CourseModuleShell
      unitId={unitId}
      subjectTheme="soil"
      subjectName={getSubjectName(getSubjectMeta('soil'), locale)}
      unitPath={unitPath}
      title={t(
        '土質力学・地盤連続体｜応力テンソル〜弾性地盤の応力と変形',
        'Geomechanics & Continuum | Stress Tensors to Elastic Deformation'
      )}
      description={t(
        '多次元応力・コーシーの公式・主応力と不変量・用極法・弾性地盤の応力（Boussinesq / 重ね合わせ）・変形を「理解 → 想像 → 演習」で体系的に学びます。',
        'Systematically learn 3D stress tensors, Cauchy formula, principal invariants, Mohr pole method, Boussinesq ground stresses, and elastic deformation through Concept → Visualization → Practice.'
      )}
      tablistAriaLabel={t(
        'コースの学習ステップ（第1章〜第6章）',
        'Course chapters (Chapters 1 to 6)'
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
              <Ch1StressTensor
                completedIds={completedExerciseIds}
                onToggleDone={onToggleExerciseDone}
                onMarkDone={onMarkExerciseDone}
              />
            );
          case 2:
            return (
              <Ch2CauchyTransform
                completedIds={completedExerciseIds}
                onToggleDone={onToggleExerciseDone}
                onMarkDone={onMarkExerciseDone}
              />
            );
          case 3:
            return (
              <Ch3PrincipalInvariants
                completedIds={completedExerciseIds}
                onToggleDone={onToggleExerciseDone}
                onMarkDone={onMarkExerciseDone}
              />
            );
          case 4:
            return (
              <Ch4MohrPole
                completedIds={completedExerciseIds}
                onToggleDone={onToggleExerciseDone}
                onMarkDone={onMarkExerciseDone}
                onOpenUnit={(targetId) => onNavigateUnit(targetId)}
              />
            );
          case 5:
            return (
              <Ch5ElasticGroundStress
                completedIds={completedExerciseIds}
                onToggleDone={onToggleExerciseDone}
                onMarkDone={onMarkExerciseDone}
              />
            );
          case 6:
            return (
              <Ch6ElasticDeformation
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

export default GeomechanicsCourseModule;

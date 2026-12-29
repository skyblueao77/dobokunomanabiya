import React, { lazy, useMemo } from 'react';
import { getSubjectMeta, getSubjectName, UNIT_EXERCISE_IDS } from '../../data/curriculum';
import type { StandardUnitModuleProps } from '../../data/unitRegistry';
import { useI18n } from '../../utils/i18n';
import { buildRoutePath } from '../../utils/router';
import {
  CourseModuleShell,
  type CourseChapterDescriptor,
} from '../CourseModuleShell';

const Ch1StrainDefinition = lazy(() =>
  import('../soilshear/Ch1StrainDefinition').then((m) => ({
    default: m.Ch1StrainDefinition,
  }))
);
const Ch2ShearAndTestTypes = lazy(() =>
  import('../soilshear/Ch2ShearAndTestTypes').then((m) => ({
    default: m.Ch2ShearAndTestTypes,
  }))
);
const Ch3DirectShear = lazy(() =>
  import('../soilshear/Ch3DirectShear').then((m) => ({
    default: m.Ch3DirectShear,
  }))
);
const Ch4TriaxialShear = lazy(() =>
  import('../soilshear/Ch4TriaxialShear').then((m) => ({
    default: m.Ch4TriaxialShear,
  }))
);
const Ch5FailureCriteria = lazy(() =>
  import('../soilshear/Ch5FailureCriteria').then((m) => ({
    default: m.Ch5FailureCriteria,
  }))
);
const Ch6StressPathDilatancy = lazy(() =>
  import('../soilshear/Ch6StressPathDilatancy').then((m) => ({
    default: m.Ch6StressPathDilatancy,
  }))
);

type SoilShearChapterIndex = 1 | 2 | 3 | 4 | 5 | 6;

export const SoilStrainShearCourseModule: React.FC<StandardUnitModuleProps> = ({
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
  const unitExIds = UNIT_EXERCISE_IDS['soil-strain-shear'];
  const chapters = useMemo<readonly CourseChapterDescriptor<SoilShearChapterIndex>[]>(
    () => [
      {
        id: 1,
        shortTitle: t('1. ひずみの定義', '1. Strain Definitions'),
        exerciseIds: unitExIds.filter((id) => id.startsWith('shear-ch1-')),
      },
      {
        id: 2,
        shortTitle: t('2. せん断と試験分類', '2. Shear & Test Types'),
        exerciseIds: unitExIds.filter((id) => id.startsWith('shear-ch2-')),
      },
      {
        id: 3,
        shortTitle: t('3. 一面せん断（直接せん断）', '3. Direct Shear Test'),
        exerciseIds: unitExIds.filter((id) => id.startsWith('shear-ch3-')),
      },
      {
        id: 4,
        shortTitle: t('4. 三軸せん断（間接せん断）', '4. Triaxial Shear Test'),
        exerciseIds: unitExIds.filter((id) => id.startsWith('shear-ch4-')),
      },
      {
        id: 5,
        shortTitle: t('5. 土の破壊条件', '5. Failure Criteria'),
        exerciseIds: unitExIds.filter((id) => id.startsWith('shear-ch5-')),
      },
      {
        id: 6,
        shortTitle: t('6. 応力経路とダイレイタンシー', '6. Stress Paths & Dilatancy'),
        exerciseIds: unitExIds.filter((id) => id.startsWith('shear-ch6-')),
      },
    ],
    [unitExIds, t]
  );

  return (
    <CourseModuleShell
      unitId={unitId}
      subjectTheme="soil"
      subjectName={getSubjectName(getSubjectMeta('soil'), locale)}
      unitPath={buildRoutePath('soil-strain-shear', 'all', '', locale)}
      title={t(
        '土質力学｜ひずみの定義と土のせん断特性（一面・三軸・破壊条件・応力経路）',
        'Soil Mechanics | Strain, Shear, Failure Criteria & Stress Paths'
      )}
      description={t(
        '圧縮正規約によるひずみの定義、圧密とせん断の本質的違い、一面せん断・三軸試験の応答に加え、排水／非排水の破壊条件（3次元破壊曲面）と応力経路・ダイレイタンシー（TSP/ESP・CSL・液状化）まで全6章で体系的に学びます。',
        'Analyze compression-positive strains, consolidation vs. shearing, direct shear & triaxial tests, effective/total & 3D failure criteria, and stress paths with dilatancy, CSL, and liquefaction across 6 chapters.'
      )}
      tablistAriaLabel={t(
        'ひずみと土のせん断特性コースの学習ステップ（第1章〜第6章）',
        'Strain and Soil Shear Course Chapters (Ch. 1 to Ch. 6)'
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
              <Ch1StrainDefinition
                completedIds={completedExerciseIds}
                onToggleDone={onToggleExerciseDone}
                onMarkDone={onMarkExerciseDone}
              />
            );
          case 2:
            return (
              <Ch2ShearAndTestTypes
                completedIds={completedExerciseIds}
                onToggleDone={onToggleExerciseDone}
                onMarkDone={onMarkExerciseDone}
              />
            );
          case 3:
            return (
              <Ch3DirectShear
                completedIds={completedExerciseIds}
                onToggleDone={onToggleExerciseDone}
                onMarkDone={onMarkExerciseDone}
              />
            );
          case 4:
            return (
              <Ch4TriaxialShear
                completedIds={completedExerciseIds}
                onToggleDone={onToggleExerciseDone}
                onMarkDone={onMarkExerciseDone}
              />
            );
          case 5:
            return (
              <Ch5FailureCriteria
                completedIds={completedExerciseIds}
                onToggleDone={onToggleExerciseDone}
                onMarkDone={onMarkExerciseDone}
              />
            );
          case 6:
            return (
              <Ch6StressPathDilatancy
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

export default SoilStrainShearCourseModule;

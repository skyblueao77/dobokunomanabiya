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

export type SoilShearChapterIndex = 1 | 2 | 3 | 4;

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
        '土質力学｜ひずみの定義と土のせん断特性（一面せん断・三軸試験）',
        'Soil Mechanics | Strain Definitions & Shear Behavior (Direct & Triaxial)'
      )}
      description={t(
        '圧縮正規約における各種ひずみの定義、圧密とせん断の本質的違い、直接せん断（一面せん断）と間接せん断（三軸圧縮）の応答と有効応力経路を4章構成で学びます。',
        'Learn strain definitions under the compression-positive convention, consolidation vs. shearing, and stress-strain & effective stress paths in direct shear and triaxial tests across 4 chapters.'
      )}
      tablistAriaLabel={t(
        'ひずみと土のせん断特性コースの学習ステップ（第1章〜第4章）',
        'Strain and Soil Shear Course Chapters (Ch. 1 to Ch. 4)'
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
      }
    }}
  />
  );
};

export default SoilStrainShearCourseModule;

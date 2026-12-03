import React, { lazy } from 'react';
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

const SOIL_SHEAR_CHAPTERS: readonly CourseChapterDescriptor<SoilShearChapterIndex>[] = [
  { id: 1, shortTitle: '1. ひずみの定義', exerciseIds: ['shear-ch1-q1', 'shear-ch1-q2'] },
  { id: 2, shortTitle: '2. せん断と試験分類', exerciseIds: ['shear-ch2-q1', 'shear-ch2-q2'] },
  { id: 3, shortTitle: '3. 一面せん断（直接せん断）', exerciseIds: ['shear-ch3-q1', 'shear-ch3-q2'] },
  { id: 4, shortTitle: '4. 三軸せん断（間接せん断）', exerciseIds: ['shear-ch4-q1', 'shear-ch4-q2'] },
];

const UNIT_PATH = buildRoutePath('soil-strain-shear');

interface SoilStrainShearCourseModuleProps {
  isCompleted: boolean;
  onToggleUnitComplete: () => void;
  completedExerciseIds: string[];
  onToggleExerciseDone: (id: string) => void;
  onMarkExerciseDone: (id: string) => void;
  onBackToPortal: () => void;
}

export const SoilStrainShearCourseModule: React.FC<SoilStrainShearCourseModuleProps> = ({
  isCompleted,
  onToggleUnitComplete,
  completedExerciseIds,
  onToggleExerciseDone,
  onMarkExerciseDone,
  onBackToPortal,
}) => (
  <CourseModuleShell
    unitPath={UNIT_PATH}
    title="土質力学｜ひずみの定義と土のせん断特性（一面せん断・三軸試験）"
    description="圧縮正規約における各種ひずみの定義、圧密とせん断の本質的違い、直接せん断（一面せん断）と間接せん断（三軸圧縮）の応答と有効応力経路を4章構成で学びます。"
    tablistAriaLabel="ひずみと土のせん断特性コースの学習ステップ（第1章〜第4章）"
    chapters={SOIL_SHEAR_CHAPTERS}
    isCompleted={isCompleted}
    onToggleUnitComplete={onToggleUnitComplete}
    completedExerciseIds={completedExerciseIds}
    onBackToPortal={onBackToPortal}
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

export default SoilStrainShearCourseModule;

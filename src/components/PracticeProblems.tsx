import React, { useMemo } from 'react';
import { type MohrInputs } from '../utils/mohrPhysics';
import { useI18n } from '../utils/i18n';
import { ChapterExercisePanel } from './continuum/ChapterExercisePanel';
import { buildMohrExercises } from './modules/mohrCircleExercises';

interface PracticeProblemsProps {
  onLoadPreset: (preset: Partial<MohrInputs>) => void;
  completedIds: string[];
  onToggleProblemDone: (id: string) => void;
  onMarkProblemDone: (id: string) => void;
}

export const PracticeProblems: React.FC<PracticeProblemsProps> = ({
  onLoadPreset,
  completedIds,
  onToggleProblemDone,
  onMarkProblemDone,
}) => {
  const { t } = useI18n();

  const exercises = useMemo(
    () => buildMohrExercises(onLoadPreset, t),
    [onLoadPreset, t]
  );

  return (
    <ChapterExercisePanel
      chapterTitle={t('モールの応力円・破壊規準', "Mohr's Circle & Failure Criterion")}
      heading={t(
        'テスト対策・オリジナル演習問題（全3問・自動採点対応）',
        'Exam-Style Practice Problems (3 Auto-Graded Questions)'
      )}
      progressLabel={t('演習達成', 'Exercises')}
      exercises={exercises}
      completedIds={completedIds}
      onToggleDone={onToggleProblemDone}
      onMarkDone={onMarkProblemDone}
    />
  );
};

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Circle, Filter, Play } from 'lucide-react';
import { MathFormula } from '../MathFormula';
import { MathText } from '../MathText';
import { CopyShareButton } from '../CopyShareButton';
import {
  buildExerciseDeepLink,
  formatExerciseDifficulty,
  formatExerciseIntentTag,
  parseNormalizedNumber,
  parseSafeExerciseIdParam,
  type Exercise,
  type ExerciseDifficulty,
} from '../../utils/exerciseUtils';
import { mathMarkupToPlain } from '../../utils/mathMarkup';
import { getSearchParamFromLocation } from '../../utils/router';
import { type ParametricExerciseTemplate } from '../../utils/parametricEngine';
import { useI18n } from '../../utils/i18n';
import {
  ExerciseFeedbackAlert,
  ExerciseHintAndSteps,
  ExerciseNumericInput,
  type ExerciseFeedbackState,
} from './ExerciseSharedBlocks';
import {
  DIFFICULTY_BADGE_CLASSES,
  scrollElementIntoViewSafe,
} from './exerciseUiHelpers';
import { ParametricExerciseSection } from './ParametricExerciseSection';

export type {
  Exercise,
  ExerciseDifficulty,
  ExerciseIntentTag,
} from '../../utils/exerciseUtils';

interface ChapterExercisePanelProps {
  chapterTitle: string;
  heading?: string;
  progressLabel?: string;
  exercises: Exercise[];
  parametricTemplates?: readonly ParametricExerciseTemplate[];
  completedIds: string[];
  onToggleDone: (id: string) => void;
  onMarkDone: (id: string) => void;
}

type SubmissionState = { status: 'idle' } | ExerciseFeedbackState;

type ToolbarItemId = 'all' | ExerciseDifficulty | 'unsolved';

const DIFFICULTY_ORDER: readonly ExerciseDifficulty[] = ['basic', 'standard', 'exam'];

const FOCUSGROUP_TOOLBAR_ATTRS = {
  focusgroup: 'toolbar wrap',
} as React.HTMLAttributes<HTMLDivElement>;

export const ChapterExercisePanel: React.FC<ChapterExercisePanelProps> = ({
  chapterTitle,
  heading,
  progressLabel,
  exercises,
  parametricTemplates,
  completedIds,
  onToggleDone,
  onMarkDone,
}) => {
  const { isEn, locale, t } = useI18n();
  const resolvedProgressLabel = progressLabel ?? t('この章の達成', 'Chapter Progress');

  const [numericInputs, setNumericInputs] = useState<Record<string, string>>({});
  const [choiceInputs, setChoiceInputs] = useState<Record<string, string>>({});
  const [submissions, setSubmissions] = useState<Record<string, SubmissionState>>({});
  const [openHints, setOpenHints] = useState<Record<string, boolean>>({});
  const [openSteps, setOpenSteps] = useState<Record<string, boolean>>({});
  const [lastAnnounced, setLastAnnounced] = useState<{
    exId: string;
    state: ExerciseFeedbackState;
    seq: number;
  } | null>(null);

  const [difficultyFilter, setDifficultyFilter] = useState<'all' | ExerciseDifficulty>('all');
  const [unsolvedOnly, setUnsolvedOnly] = useState(false);
  const [highlightedExId, setHighlightedExId] = useState<string | null>(() => {
    const targetExId = parseSafeExerciseIdParam(getSearchParamFromLocation('ex'));
    return targetExId && exercises.some((item) => item.id === targetExId) ? targetExId : null;
  });
  const [activeToolId, setActiveToolId] = useState<ToolbarItemId>('all');

  const resolvedHighlightedExId =
    highlightedExId && exercises.some((item) => item.id === highlightedExId)
      ? highlightedExId
      : null;

  const toolbarRef = useRef<HTMLDivElement | null>(null);
  const lastScrolledExRef = useRef<string | null>(null);

  const supportsNativeFocusgroup =
    typeof HTMLElement !== 'undefined' && 'focusGroup' in HTMLElement.prototype;

  const solvedCount = exercises.filter((ex) => completedIds.includes(ex.id)).length;
  const unsolvedCount = exercises.length - solvedCount;

  const difficultyCounts = useMemo(() => {
    const counts: Record<ExerciseDifficulty, number> = { basic: 0, standard: 0, exam: 0 };
    for (const ex of exercises) {
      if (ex.difficulty) counts[ex.difficulty] += 1;
    }
    return counts;
  }, [exercises]);

  const presentDifficulties = useMemo(
    () => DIFFICULTY_ORDER.filter((d) => difficultyCounts[d] > 0),
    [difficultyCounts]
  );

  const toolbarOrder = useMemo<ToolbarItemId[]>(
    () => ['all', ...presentDifficulties, 'unsolved'],
    [presentDifficulties]
  );

  const resolvedActiveToolId: ToolbarItemId = toolbarOrder.includes(activeToolId)
    ? activeToolId
    : 'all';

  const scrollToExerciseCard = useCallback((targetExId: string, forceScroll: boolean) => {
    if (
      typeof window !== 'undefined' &&
      (forceScroll || lastScrolledExRef.current !== targetExId)
    ) {
      lastScrolledExRef.current = targetExId;
      window.requestAnimationFrame(() => {
        scrollElementIntoViewSafe(document.getElementById(`exercise-${targetExId}`));
      });
    }
  }, []);

  const applyDeepLinkFromUrl = useCallback(
    (forceScroll = false) => {
      const targetExId = parseSafeExerciseIdParam(getSearchParamFromLocation('ex'));
      if (!targetExId || !exercises.some((item) => item.id === targetExId)) {
        setHighlightedExId(null);
        return;
      }
      setDifficultyFilter('all');
      setUnsolvedOnly(false);
      setHighlightedExId(targetExId);
      scrollToExerciseCard(targetExId, forceScroll);
    },
    [exercises, scrollToExerciseCard]
  );

  useEffect(() => {
    if (resolvedHighlightedExId) {
      scrollToExerciseCard(resolvedHighlightedExId, false);
    }
    const onUrlChange = () => {
      applyDeepLinkFromUrl(true);
    };
    window.addEventListener('popstate', onUrlChange);
    window.addEventListener('hashchange', onUrlChange);
    return () => {
      window.removeEventListener('popstate', onUrlChange);
      window.removeEventListener('hashchange', onUrlChange);
    };
  }, [applyDeepLinkFromUrl, resolvedHighlightedExId, scrollToExerciseCard]);

  const visibleExercises = useMemo(() => {
    return exercises.filter((ex) => {
      if (difficultyFilter !== 'all' && ex.difficulty !== difficultyFilter) {
        return false;
      }
      if (
        unsolvedOnly &&
        completedIds.includes(ex.id) &&
        submissions[ex.id]?.status !== 'correct'
      ) {
        return false;
      }
      return true;
    });
  }, [exercises, difficultyFilter, unsolvedOnly, completedIds, submissions]);

  const liveAnnouncement = useMemo(() => {
    if (!lastAnnounced) return '';
    const ex = exercises.find((item) => item.id === lastAnnounced.exId);
    if (!ex) return '';
    const st = lastAnnounced.state;
    let base = '';
    if (st.status === 'invalid-input') {
      const msg =
        st.kind === 'numeric'
          ? t(
              '有効な数値を入力してから判定してください（全角数字や全角マイナスも入力可）。',
              'Please enter a valid number before checking.'
            )
          : t(
              '選択肢を1つ選んでから判定してください。',
              'Please select one option before checking.'
            );
      base = mathMarkupToPlain(`${ex.title}: ${msg}`);
    } else if (st.status === 'correct') {
      base = mathMarkupToPlain(
        `${ex.title}: ${t('正解です！', 'Correct!')} (${ex.answerSummary})`
      );
    } else if (st.userValueText) {
      base = mathMarkupToPlain(
        isEn
          ? `${ex.title}: Incorrect (entered: ${st.userValueText}). Review the hint or step-by-step solution and try again.`
          : `${ex.title}: 不正解です（入力値: ${st.userValueText}）。ヒントやステップ解説を確認して再挑戦してください。`
      );
    } else {
      base = mathMarkupToPlain(
        t(
          `${ex.title}: 不正解です。ヒントを確認してもう一度考えてみましょう。`,
          `${ex.title}: Incorrect. Check the hint and try again.`
        )
      );
    }
    return lastAnnounced.seq % 2 === 1 ? `${base}\u00A0` : base;
  }, [lastAnnounced, exercises, isEn, t]);

  const handleToolbarKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (supportsNativeFocusgroup) return;
    const keys = ['ArrowRight', 'ArrowLeft', 'Home', 'End'];
    if (!keys.includes(e.key) || !toolbarRef.current) return;

    const buttons = Array.from(
      toolbarRef.current.querySelectorAll<HTMLButtonElement>('[data-toolbar-item="true"]')
    );
    if (buttons.length === 0) return;

    const currentIdx = Math.max(0, buttons.indexOf(e.target as HTMLButtonElement));
    let nextIdx = currentIdx;
    if (e.key === 'ArrowRight') {
      nextIdx = (currentIdx + 1) % buttons.length;
    } else if (e.key === 'ArrowLeft') {
      nextIdx = (currentIdx - 1 + buttons.length) % buttons.length;
    } else if (e.key === 'Home') {
      nextIdx = 0;
    } else if (e.key === 'End') {
      nextIdx = buttons.length - 1;
    }

    e.preventDefault();
    const targetBtn = buttons[nextIdx];
    const nextToolId = targetBtn.dataset.toolId as ToolbarItemId | undefined;
    if (nextToolId) {
      setActiveToolId(nextToolId);
    }
    targetBtn.focus();
  };

  const handleCheck = (ex: Exercise) => {
    const recordSubmission = (nextState: ExerciseFeedbackState) => {
      setSubmissions((prev) => ({
        ...prev,
        [ex.id]: nextState,
      }));
      if (nextState.status === 'correct') {
        onMarkDone(ex.id);
      }
      setLastAnnounced((prev) => ({
        exId: ex.id,
        state: nextState,
        seq: (prev?.seq ?? 0) + 1,
      }));
    };

    if (ex.kind === 'numeric') {
      const parsed = parseNormalizedNumber(numericInputs[ex.id] ?? '');
      if (parsed === null) {
        recordSubmission({ status: 'invalid-input', kind: 'numeric' });
        return;
      }
      const expected = ex.expectedValue ?? 0;
      const tol = ex.tolerance ?? 0.5;
      if (Math.abs(parsed - expected) <= tol) {
        recordSubmission({ status: 'correct' });
      } else {
        const userValueText = `${parsed}${ex.unit ? ' ' + ex.unit : ''}`;
        recordSubmission({ status: 'incorrect', userValueText });
      }
      return;
    }

    const picked = choiceInputs[ex.id];
    if (!picked) {
      recordSubmission({ status: 'invalid-input', kind: 'choice' });
      return;
    }
    recordSubmission(
      picked === ex.correctChoiceId ? { status: 'correct' } : { status: 'incorrect' }
    );
  };

  const resetFilters = () => {
    setDifficultyFilter('all');
    setUnsolvedOnly(false);
    setActiveToolId('all');
  };

  return (
    <section className="app-surface rounded-xl shadow-sm overflow-hidden">
      <div className="app-surface-subtle border-x-0 border-t-0 px-4 py-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold">
            {heading ??
              (isEn ? `3. Exercises (${chapterTitle})` : `3. 演習問題（${chapterTitle}）`)}
          </h2>
          <p className="text-xs app-text-muted mt-0.5">
            {t(
              '自分で計算・考察して解答を判定できます。全角数字や全角マイナスにも対応し、条件をシミュレーターへ読み込んで視覚的に検算もできます。',
              'Solve and verify answers automatically, or load problem presets into the simulator to double-check visually.'
            )}
          </p>
        </div>
        <span className="text-xs font-semibold font-mono-num app-surface rounded-md px-2.5 py-1">
          {resolvedProgressLabel}: {solvedCount} / {exercises.length}
        </span>
      </div>

      {/* 難易度・未解答フィルタツールバー */}
      {exercises.length > 1 && (
        <div className="px-4 py-2.5 border-b border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2">
          <div
            ref={toolbarRef}
            role="toolbar"
            aria-label={t('演習問題の絞り込み', 'Filter exercises')}
            onKeyDown={handleToolbarKeyDown}
            {...FOCUSGROUP_TOOLBAR_ATTRS}
            className="flex flex-wrap items-center gap-1.5"
          >
            <span className="inline-flex items-center gap-1 text-xs font-semibold app-text-muted mr-1">
              <Filter className="w-3.5 h-3.5" aria-hidden="true" />
              {t('絞り込み:', 'Filter:')}
            </span>
            <div
              role="group"
              aria-label={t('難易度フィルタ', 'Difficulty filter')}
              className="flex flex-wrap items-center gap-1.5"
            >
              <button
                type="button"
                data-toolbar-item="true"
                data-tool-id="all"
                tabIndex={
                  supportsNativeFocusgroup ? undefined : resolvedActiveToolId === 'all' ? 0 : -1
                }
                aria-pressed={difficultyFilter === 'all'}
                onClick={() => {
                  setDifficultyFilter('all');
                  setActiveToolId('all');
                }}
                className={`interactive-btn min-h-8 rounded-md px-2.5 py-1 text-xs font-semibold border cursor-pointer ${
                  difficultyFilter === 'all'
                    ? 'bg-blue-700 text-white border-blue-700'
                    : 'app-surface'
                }`}
              >
                {t(`すべて (${exercises.length})`, `All (${exercises.length})`)}
              </button>
              {presentDifficulties.map((diff) => (
                <button
                  key={diff}
                  type="button"
                  data-toolbar-item="true"
                  data-tool-id={diff}
                  tabIndex={
                    supportsNativeFocusgroup ? undefined : resolvedActiveToolId === diff ? 0 : -1
                  }
                  aria-pressed={difficultyFilter === diff}
                  onClick={() => {
                    setDifficultyFilter(diff);
                    setActiveToolId(diff);
                  }}
                  className={`interactive-btn min-h-8 rounded-md px-2.5 py-1 text-xs font-semibold border cursor-pointer ${
                    difficultyFilter === diff
                      ? 'bg-blue-700 text-white border-blue-700'
                      : 'app-surface'
                  }`}
                >
                  {formatExerciseDifficulty(diff, locale)} ({difficultyCounts[diff]})
                </button>
              ))}
            </div>

            <span
              role="separator"
              aria-orientation="vertical"
              className="h-5 w-px bg-[var(--border-subtle)] mx-1"
            />

            <div
              role="group"
              aria-label={t('解答状況フィルタ', 'Completion filter')}
              className="flex items-center"
            >
              <button
                type="button"
                data-toolbar-item="true"
                data-tool-id="unsolved"
                tabIndex={
                  supportsNativeFocusgroup
                    ? undefined
                    : resolvedActiveToolId === 'unsolved'
                      ? 0
                      : -1
                }
                aria-pressed={unsolvedOnly}
                onClick={() => {
                  setUnsolvedOnly((prev) => !prev);
                  setActiveToolId('unsolved');
                }}
                className={`interactive-btn min-h-8 rounded-md px-2.5 py-1 text-xs font-semibold border cursor-pointer ${
                  unsolvedOnly ? 'bg-blue-700 text-white border-blue-700' : 'app-surface'
                }`}
              >
                {t(`未解答のみ (${unsolvedCount})`, `Unsolved only (${unsolvedCount})`)}
              </button>
            </div>
          </div>

          <span className="text-xs app-text-muted font-mono-num">
            {t(
              `表示中: ${visibleExercises.length} / ${exercises.length}問`,
              `Showing ${visibleExercises.length} of ${exercises.length}`
            )}
          </span>
        </div>
      )}

      {/* スクリーンリーダー向け単一 polite live region */}
      <div aria-live="polite" className="visually-hidden">
        {liveAnnouncement}
      </div>

      {visibleExercises.length === 0 ? (
        <div className="p-6 text-center space-y-3">
          <p className="text-sm app-text-muted">
            {t(
              '選択中の条件に一致する演習問題はありません。',
              'No exercises match the selected filters.'
            )}
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="interactive-btn app-surface rounded-lg px-3.5 py-1.5 text-xs font-semibold cursor-pointer min-h-8"
          >
            {t('フィルタをリセット', 'Reset filters')}
          </button>
        </div>
      ) : (
        <div className="divide-y divide-[var(--border-subtle)]">
          {visibleExercises.map((ex) => {
            const isDone = completedIds.includes(ex.id);
            const sub = submissions[ex.id] ?? { status: 'idle' as const };
            const hintOpen = !!openHints[ex.id];
            const stepsOpen = !!openSteps[ex.id];
            const hintId = `hint-${ex.id}`;
            const stepsId = `steps-${ex.id}`;
            const inputId = `ans-${ex.id}`;
            const errId = `err-${ex.id}`;
            const isInvalid = sub.status === 'incorrect' || sub.status === 'invalid-input';
            const isHighlighted = resolvedHighlightedExId === ex.id;
            const exNumber = exercises.findIndex((item) => item.id === ex.id) + 1;

            return (
              <div
                key={ex.id}
                id={`exercise-${ex.id}`}
                className={`p-4 sm:p-5 space-y-3.5 transition-shadow ${
                  isHighlighted
                    ? 'ring-2 ring-inset ring-blue-600/60 dark:ring-blue-400/60 bg-blue-500/5'
                    : ''
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="inline-block rounded-md bg-blue-500/15 px-2.5 py-0.5 text-xs font-semibold text-blue-800 dark:text-blue-200 border border-blue-500/30">
                      <MathText text={ex.category} />
                    </span>
                    {ex.difficulty && (
                      <span
                        className={`inline-block rounded-md px-2 py-0.5 text-xs font-semibold border ${DIFFICULTY_BADGE_CLASSES[ex.difficulty]}`}
                      >
                        {formatExerciseDifficulty(ex.difficulty, locale)}
                      </span>
                    )}
                    {ex.intentTag && (
                      <span className="inline-block app-surface-subtle rounded-md px-2 py-0.5 text-xs font-medium">
                        {formatExerciseIntentTag(ex.intentTag, locale)}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <CopyShareButton
                      compact
                      getTextToCopy={() => buildExerciseDeepLink(ex.id)}
                      label={t('問題リンク', 'Copy link')}
                      ariaLabel={t(`問題リンク（問${exNumber}）`, `Copy link (Q${exNumber})`)}
                    />
                    <button
                      type="button"
                      aria-pressed={isDone}
                      onClick={() => onToggleDone(ex.id)}
                      className={`interactive-btn inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold border cursor-pointer min-h-7 ${
                        isDone
                          ? 'bg-emerald-500/15 text-emerald-900 dark:text-emerald-200 border-emerald-500/35'
                          : 'app-surface'
                      }`}
                    >
                      {isDone ? (
                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : (
                        <Circle className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                      {isDone ? t('演習完了', 'Completed') : t('完了にする', 'Mark Done')}
                    </button>

                    {ex.onApplyPreset && (
                      <button
                        type="button"
                        onClick={ex.onApplyPreset}
                        className="interactive-btn app-surface-subtle inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer min-h-7"
                      >
                        <Play className="w-3.5 h-3.5" aria-hidden="true" />
                        {t('シミュレーターに読み込む', 'Load into Simulator')}
                      </button>
                    )}
                  </div>
                </div>

                <h3 className="text-sm font-bold">
                  <MathText text={ex.title} />
                </h3>
                <p className="text-sm app-text-muted leading-relaxed">
                  <MathText text={ex.statement} />
                </p>
                {ex.mathContext && (
                  <div className="app-surface-subtle rounded-lg px-3 py-2 overflow-x-auto">
                    <MathFormula wrap math={ex.mathContext} />
                  </div>
                )}

                {/* 解答入力UI */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleCheck(ex);
                  }}
                  className="space-y-3 pt-1"
                >
                  {ex.kind === 'numeric' ? (
                    <ExerciseNumericInput
                      inputId={inputId}
                      errId={errId}
                      value={numericInputs[ex.id] ?? ''}
                      unit={ex.unit}
                      inputHint={ex.inputHint}
                      hasSubmission={sub.status !== 'idle'}
                      isInvalid={isInvalid}
                      onChange={(value) => {
                        setNumericInputs((prev) => ({ ...prev, [ex.id]: value }));
                        if (sub.status !== 'idle') {
                          setSubmissions((prev) => ({
                            ...prev,
                            [ex.id]: { status: 'idle' },
                          }));
                        }
                      }}
                    />
                  ) : (
                    <fieldset
                      aria-invalid={isInvalid ? 'true' : 'false'}
                      aria-describedby={sub.status !== 'idle' ? errId : undefined}
                      className="space-y-2"
                    >
                      <legend className="text-xs font-semibold mb-1">
                        {t('最も適切な選択肢を選んでください', 'Select the best option')}
                      </legend>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {(ex.choices ?? []).map((ch) => {
                          const checked = choiceInputs[ex.id] === ch.id;
                          return (
                            <label
                              key={ch.id}
                              className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-xs sm:text-sm cursor-pointer transition-colors ${
                                checked
                                  ? 'border-blue-600 dark:border-blue-400 bg-blue-600/10 font-semibold'
                                  : 'border-[var(--border-control)] hover:bg-[var(--surface-subtle)]'
                              }`}
                            >
                              <input
                                type="radio"
                                name={`choice-${ex.id}`}
                                value={ch.id}
                                checked={checked}
                                aria-label={
                                  ch.label.includes('$') ? mathMarkupToPlain(ch.label) : undefined
                                }
                                onChange={() => {
                                  setChoiceInputs((prev) => ({ ...prev, [ex.id]: ch.id }));
                                  if (sub.status !== 'idle') {
                                    setSubmissions((prev) => ({
                                      ...prev,
                                      [ex.id]: { status: 'idle' },
                                    }));
                                  }
                                }}
                                className="mt-0.5 shrink-0"
                              />
                              <span>
                                <MathText text={ch.label} />
                              </span>
                            </label>
                          );
                        })}
                      </div>
                      <button
                        type="submit"
                        className="interactive-btn rounded-lg bg-blue-700 text-white px-4 py-1.5 text-xs font-semibold cursor-pointer min-h-9"
                      >
                        {t('解答を判定する', 'Check Answer')}
                      </button>
                    </fieldset>
                  )}

                  {sub.status !== 'idle' && (
                    <ExerciseFeedbackAlert
                      id={errId}
                      state={sub}
                      answerSummary={ex.answerSummary}
                    />
                  )}
                </form>

                <ExerciseHintAndSteps
                  hintId={hintId}
                  stepsId={stepsId}
                  hint={ex.hint}
                  steps={ex.steps}
                  answerSummary={ex.answerSummary}
                  hintOpen={hintOpen}
                  stepsOpen={stepsOpen}
                  onToggleHint={() => setOpenHints((p) => ({ ...p, [ex.id]: !p[ex.id] }))}
                  onToggleSteps={() => setOpenSteps((p) => ({ ...p, [ex.id]: !p[ex.id] }))}
                />
              </div>
            );
          })}
        </div>
      )}
      {parametricTemplates && parametricTemplates.length > 0 && (
        <ParametricExerciseSection templates={parametricTemplates} />
      )}
    </section>
  );
};

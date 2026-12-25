import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  Filter,
  HelpCircle,
  Play,
  XCircle,
} from 'lucide-react';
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
import { ParametricExerciseSection } from './ParametricExerciseSection';

export type {
  Exercise,
  ExerciseDifficulty,
  ExerciseIntentTag,
} from '../../utils/exerciseUtils';

export type ContinuumExercise = Exercise;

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

type SubmissionState =
  | { status: 'idle' }
  | { status: 'invalid-input'; kind: 'numeric' | 'choice' }
  | { status: 'correct' }
  | { status: 'incorrect'; userValueText?: string };

type ToolbarItemId = 'all' | ExerciseDifficulty | 'unsolved';

const DIFFICULTY_ORDER: readonly ExerciseDifficulty[] = ['basic', 'standard', 'exam'];

const DIFFICULTY_BADGE_CLASSES: Record<ExerciseDifficulty, string> = {
  basic: 'bg-emerald-500/15 text-emerald-900 dark:text-emerald-200 border-emerald-500/35',
  standard: 'bg-amber-500/15 text-amber-950 dark:text-amber-200 border-amber-500/40',
  exam: 'bg-rose-500/15 text-rose-900 dark:text-rose-200 border-rose-500/35',
};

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
    state: Exclude<SubmissionState, { status: 'idle' }>;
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
        const card = document.getElementById(`exercise-${targetExId}`);
        if (card) {
          const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
          card.scrollIntoView({
            behavior: reducedMotion ? 'auto' : 'smooth',
            block: 'start',
          });
        }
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

    const currentIdx = Math.max(
      0,
      buttons.indexOf(e.target as HTMLButtonElement)
    );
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
    if (ex.kind === 'numeric') {
      const parsed = parseNormalizedNumber(numericInputs[ex.id] ?? '');
      if (parsed === null) {
        const nextState: Exclude<SubmissionState, { status: 'idle' }> = {
          status: 'invalid-input',
          kind: 'numeric',
        };
        setSubmissions((prev) => ({
          ...prev,
          [ex.id]: nextState,
        }));
        setLastAnnounced((prev) => ({
          exId: ex.id,
          state: nextState,
          seq: (prev?.seq ?? 0) + 1,
        }));
        return;
      }
      const expected = ex.expectedValue ?? 0;
      const tol = ex.tolerance ?? 0.5;
      const ok = Math.abs(parsed - expected) <= tol;
      if (ok) {
        const nextState: Exclude<SubmissionState, { status: 'idle' }> = { status: 'correct' };
        setSubmissions((prev) => ({
          ...prev,
          [ex.id]: nextState,
        }));
        onMarkDone(ex.id);
        setLastAnnounced((prev) => ({
          exId: ex.id,
          state: nextState,
          seq: (prev?.seq ?? 0) + 1,
        }));
      } else {
        const userValueText = `${parsed}${ex.unit ? ' ' + ex.unit : ''}`;
        const nextState: Exclude<SubmissionState, { status: 'idle' }> = {
          status: 'incorrect',
          userValueText,
        };
        setSubmissions((prev) => ({
          ...prev,
          [ex.id]: nextState,
        }));
        setLastAnnounced((prev) => ({
          exId: ex.id,
          state: nextState,
          seq: (prev?.seq ?? 0) + 1,
        }));
      }
    } else {
      const picked = choiceInputs[ex.id];
      if (!picked) {
        const nextState: Exclude<SubmissionState, { status: 'idle' }> = {
          status: 'invalid-input',
          kind: 'choice',
        };
        setSubmissions((prev) => ({
          ...prev,
          [ex.id]: nextState,
        }));
        setLastAnnounced((prev) => ({
          exId: ex.id,
          state: nextState,
          seq: (prev?.seq ?? 0) + 1,
        }));
        return;
      }
      const ok = picked === ex.correctChoiceId;
      if (ok) {
        const nextState: Exclude<SubmissionState, { status: 'idle' }> = { status: 'correct' };
        setSubmissions((prev) => ({
          ...prev,
          [ex.id]: nextState,
        }));
        onMarkDone(ex.id);
        setLastAnnounced((prev) => ({
          exId: ex.id,
          state: nextState,
          seq: (prev?.seq ?? 0) + 1,
        }));
      } else {
        const nextState: Exclude<SubmissionState, { status: 'idle' }> = { status: 'incorrect' };
        setSubmissions((prev) => ({
          ...prev,
          [ex.id]: nextState,
        }));
        setLastAnnounced((prev) => ({
          exId: ex.id,
          state: nextState,
          seq: (prev?.seq ?? 0) + 1,
        }));
      }
    }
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
              (isEn
                ? `3. Exercises (${chapterTitle})`
                : `3. 演習問題（${chapterTitle}）`)}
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
                tabIndex={supportsNativeFocusgroup ? undefined : resolvedActiveToolId === 'all' ? 0 : -1}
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
                    <div className="space-y-1.5">
                      <label htmlFor={inputId} className="block text-xs font-semibold">
                        {t('解答の数値', 'Numeric Answer')}
                        {ex.unit ? ` (${ex.unit})` : ''}
                      </label>
                      {ex.inputHint && (
                        <p id={`${inputId}-hint`} className="text-xs app-text-muted">
                          <MathText text={ex.inputHint} />
                        </p>
                      )}
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          id={inputId}
                          type="text"
                          inputMode="decimal"
                          value={numericInputs[ex.id] ?? ''}
                          onChange={(e) => {
                            setNumericInputs((prev) => ({ ...prev, [ex.id]: e.target.value }));
                            if (sub.status !== 'idle') {
                              setSubmissions((prev) => ({
                                ...prev,
                                [ex.id]: { status: 'idle' },
                              }));
                            }
                          }}
                          onKeyDown={(e) => {
                            if (
                              e.key === 'Enter' &&
                              (e.nativeEvent.isComposing || e.keyCode === 229)
                            ) {
                              e.preventDefault();
                            }
                          }}
                          aria-invalid={isInvalid ? 'true' : 'false'}
                          aria-describedby={
                            [
                              ex.inputHint ? `${inputId}-hint` : '',
                              sub.status !== 'idle' ? errId : '',
                            ]
                              .filter(Boolean)
                              .join(' ') || undefined
                          }
                          placeholder={
                            ex.inputHint
                              ? mathMarkupToPlain(ex.inputHint).replace(
                                  /^(?:例|e\.g\.)[:：]\s*/i,
                                  isEn ? 'e.g. ' : '例: '
                                )
                              : undefined
                          }
                          className="app-surface rounded-lg px-3 py-1.5 text-base sm:text-sm font-mono-num w-36 sm:w-44 max-w-full min-h-9"
                        />
                        {ex.unit && (
                          <span className="text-xs font-semibold app-text-muted">{ex.unit}</span>
                        )}
                        <button
                          type="submit"
                          className="interactive-btn rounded-lg bg-blue-700 text-white px-4 py-1.5 text-xs font-semibold cursor-pointer min-h-9"
                        >
                          {t('解答を判定する', 'Check Answer')}
                        </button>
                      </div>
                    </div>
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
                                aria-label={ch.label.includes('$') ? mathMarkupToPlain(ch.label) : undefined}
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
                    <div
                      id={errId}
                      className={`rounded-lg border px-3 py-2 text-xs flex items-start gap-2 ${
                        sub.status === 'correct'
                          ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-900 dark:text-emerald-200'
                          : 'border-red-500/40 bg-red-500/10 text-red-900 dark:text-red-200'
                      }`}
                    >
                      {sub.status === 'correct' ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                      ) : (
                        <XCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                      )}
                      <span className="font-medium leading-relaxed">
                        {sub.status === 'correct' ? (
                          <>
                            {t('正解です！', 'Correct!')} (<MathText text={ex.answerSummary} />)
                          </>
                        ) : sub.status === 'invalid-input' ? (
                          sub.kind === 'numeric' ? (
                            t(
                              '有効な数値を入力してから判定してください（全角数字や全角マイナスも入力可）。',
                              'Please enter a valid number before checking.'
                            )
                          ) : (
                            t(
                              '選択肢を1つ選んでから判定してください。',
                              'Please select one option before checking.'
                            )
                          )
                        ) : sub.userValueText ? (
                          isEn ? (
                            `Incorrect (entered: ${sub.userValueText}). Review the hint or step-by-step solution and try again.`
                          ) : (
                            `不正解です（入力値: ${sub.userValueText}）。ヒントやステップ解説を確認して再挑戦してください。`
                          )
                        ) : (
                          t(
                            '不正解です。ヒントを確認してもう一度考えてみましょう。',
                            'Incorrect. Review the hint and try again.'
                          )
                        )}
                      </span>
                    </div>
                  )}
                </form>

                {/* ヒント・ステップ解説トグル */}
                <div className="flex flex-wrap items-center gap-4 pt-1">
                  <button
                    type="button"
                    aria-expanded={hintOpen}
                    aria-controls={hintId}
                    onClick={() => setOpenHints((p) => ({ ...p, [ex.id]: !p[ex.id] }))}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-amber-800 dark:text-amber-300 hover:underline cursor-pointer min-h-7"
                  >
                    <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
                    {hintOpen
                      ? t('ヒントを閉じる', 'Hide hint')
                      : t('ヒントを見る', 'Show hint')}
                  </button>

                  <button
                    type="button"
                    aria-expanded={stepsOpen}
                    aria-controls={stepsId}
                    onClick={() => setOpenSteps((p) => ({ ...p, [ex.id]: !p[ex.id] }))}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline cursor-pointer min-h-7"
                  >
                    {stepsOpen ? (
                      <>
                        <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                        {t('ステップ解説を閉じる', 'Hide step-by-step')}
                      </>
                    ) : (
                      <>
                        <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                        {t('ステップ解説を見る', 'Show step-by-step')}
                      </>
                    )}
                  </button>
                </div>

                {hintOpen && (
                  <div
                    id={hintId}
                    className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs leading-relaxed"
                  >
                    <span className="font-bold">{t('ヒント：', 'Hint: ')}</span>
                    <MathText text={ex.hint} />
                  </div>
                )}

                {stepsOpen && (
                  <div id={stepsId} className="app-surface-subtle rounded-lg p-4 space-y-2.5">
                    {ex.steps.map((step, idx) => (
                      <div key={idx}>
                        <div className="text-xs font-semibold app-text-muted">
                          Step {idx + 1}: <MathText text={step.label} />
                        </div>
                        <MathFormula wrap math={step.math} />
                      </div>
                    ))}
                    <div className="pt-2 border-t border-[var(--border-subtle)] text-sm font-bold text-emerald-800 dark:text-emerald-300">
                      {t('解答:', 'Answer:')} <MathText text={ex.answerSummary} />
                    </div>
                  </div>
                )}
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

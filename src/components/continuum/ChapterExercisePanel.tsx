import React, { useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  HelpCircle,
  Play,
  XCircle,
} from 'lucide-react';
import { MathFormula } from '../MathFormula';
import { MathText } from '../MathText';
import { mathMarkupToPlain } from '../../utils/mathMarkup';
import { useI18n } from '../../utils/i18n';

export interface Exercise {
  id: string;
  title: string;
  category: string;
  statement: string;
  mathContext?: string;
  kind: 'numeric' | 'choice';
  // kind === 'numeric'
  expectedValue?: number;
  tolerance?: number;
  unit?: string;
  inputHint?: string;
  // kind === 'choice'
  choices?: { id: string; label: string }[];
  correctChoiceId?: string;
  // Common
  hint: string;
  steps: { label: string; math: string }[];
  answerSummary: string;
  onApplyPreset?: () => void;
}

export type ContinuumExercise = Exercise;

interface ChapterExercisePanelProps {
  chapterTitle: string;
  heading?: string;
  progressLabel?: string;
  exercises: Exercise[];
  completedIds: string[];
  onToggleDone: (id: string) => void;
  onMarkDone: (id: string) => void;
}

type SubmissionState =
  | { status: 'idle' }
  | { status: 'invalid-input'; kind: 'numeric' | 'choice' }
  | { status: 'correct' }
  | { status: 'incorrect'; userValueText?: string };

export const ChapterExercisePanel: React.FC<ChapterExercisePanelProps> = ({
  chapterTitle,
  heading,
  progressLabel,
  exercises,
  completedIds,
  onToggleDone,
  onMarkDone,
}) => {
  const { isEn, t } = useI18n();
  const resolvedProgressLabel = progressLabel ?? t('この章の達成', 'Chapter Progress');

  const [numericInputs, setNumericInputs] = useState<Record<string, string>>({});
  const [choiceInputs, setChoiceInputs] = useState<Record<string, string>>({});
  const [submissions, setSubmissions] = useState<Record<string, SubmissionState>>({});
  const [openHints, setOpenHints] = useState<Record<string, boolean>>({});
  const [openSteps, setOpenSteps] = useState<Record<string, boolean>>({});
  const [lastAnnounced, setLastAnnounced] = useState<{
    exId: string;
    state: Exclude<SubmissionState, { status: 'idle' }>;
  } | null>(null);

  const solvedCount = exercises.filter((ex) => completedIds.includes(ex.id)).length;

  const liveAnnouncement = React.useMemo(() => {
    if (!lastAnnounced) return '';
    const ex = exercises.find((item) => item.id === lastAnnounced.exId);
    if (!ex) return '';
    const st = lastAnnounced.state;
    if (st.status === 'invalid-input') {
      const msg =
        st.kind === 'numeric'
          ? t(
              '半角数字で数値を入力してから判定してください。',
              'Please enter a valid number before checking.'
            )
          : t(
              '選択肢を1つ選んでから判定してください。',
              'Please select one option before checking.'
            );
      return mathMarkupToPlain(`${ex.title}: ${msg}`);
    }
    if (st.status === 'correct') {
      return mathMarkupToPlain(
        `${ex.title}: ${t('正解です！', 'Correct!')} (${ex.answerSummary})`
      );
    }
    if (st.userValueText) {
      return mathMarkupToPlain(
        isEn
          ? `${ex.title}: Incorrect (entered: ${st.userValueText}). Review the hint or step-by-step solution and try again.`
          : `${ex.title}: 不正解です（入力値: ${st.userValueText}）。ヒントやステップ解説を確認して再挑戦してください。`
      );
    }
    return mathMarkupToPlain(
      t(
        `${ex.title}: 不正解です。ヒントを確認してもう一度考えてみましょう。`,
        `${ex.title}: Incorrect. Check the hint and try again.`
      )
    );
  }, [lastAnnounced, exercises, isEn, t]);

  const handleCheck = (ex: ContinuumExercise) => {
    if (ex.kind === 'numeric') {
      const raw = (numericInputs[ex.id] ?? '').trim();
      const parsed = Number(raw);
      if (raw === '' || !Number.isFinite(parsed)) {
        const nextState: Exclude<SubmissionState, { status: 'idle' }> = {
          status: 'invalid-input',
          kind: 'numeric',
        };
        setSubmissions((prev) => ({
          ...prev,
          [ex.id]: nextState,
        }));
        setLastAnnounced({ exId: ex.id, state: nextState });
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
        setLastAnnounced({ exId: ex.id, state: nextState });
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
        setLastAnnounced({ exId: ex.id, state: nextState });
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
        setLastAnnounced({ exId: ex.id, state: nextState });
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
        setLastAnnounced({ exId: ex.id, state: nextState });
      } else {
        const nextState: Exclude<SubmissionState, { status: 'idle' }> = { status: 'incorrect' };
        setSubmissions((prev) => ({
          ...prev,
          [ex.id]: nextState,
        }));
        setLastAnnounced({ exId: ex.id, state: nextState });
      }
    }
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
              '自分で計算・考察して解答を判定できます。条件をシミュレーターへ読み込んで視覚的に検算もできます。',
              'Solve and verify your answers automatically, or load problem presets into the simulator to double-check visually.'
            )}
          </p>
        </div>
        <span className="text-xs font-semibold font-mono-num app-surface rounded-md px-2.5 py-1">
          {resolvedProgressLabel}: {solvedCount} / {exercises.length}
        </span>
      </div>

      {/* スクリーンリーダー向け単一 polite live region */}
      <div aria-live="polite" className="visually-hidden">
        {liveAnnouncement}
      </div>

      <div className="divide-y divide-[var(--border-subtle)]">
        {exercises.map((ex) => {
          const isDone = completedIds.includes(ex.id);
          const sub = submissions[ex.id] ?? { status: 'idle' as const };
          const hintOpen = !!openHints[ex.id];
          const stepsOpen = !!openSteps[ex.id];
          const hintId = `hint-${ex.id}`;
          const stepsId = `steps-${ex.id}`;
          const inputId = `ans-${ex.id}`;
          const errId = `err-${ex.id}`;

          return (
            <div key={ex.id} className="p-4 sm:p-5 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-block rounded-md bg-blue-500/15 px-2.5 py-0.5 text-xs font-semibold text-blue-700 dark:text-blue-300 border border-blue-500/30">
                  <MathText text={ex.category} />
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    aria-pressed={isDone}
                    onClick={() => onToggleDone(ex.id)}
                    className={`interactive-btn inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold border cursor-pointer ${
                      isDone
                        ? 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border-emerald-500/35'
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
                      className="interactive-btn app-surface-subtle inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer"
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
                        aria-invalid={sub.status === 'incorrect' || sub.status === 'invalid-input'}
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
                        className="app-surface rounded-lg px-3 py-1.5 text-sm font-mono-num w-36 sm:w-44 max-w-full"
                      />
                      {ex.unit && (
                        <span className="text-xs font-semibold app-text-muted">{ex.unit}</span>
                      )}
                      <button
                        type="submit"
                        className="interactive-btn rounded-lg bg-blue-700 text-white px-4 py-1.5 text-xs font-semibold cursor-pointer"
                      >
                        {t('解答を判定する', 'Check Answer')}
                      </button>
                    </div>
                  </div>
                ) : (
                  <fieldset className="space-y-2">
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
                      className="interactive-btn rounded-lg bg-blue-700 text-white px-4 py-1.5 text-xs font-semibold cursor-pointer"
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
                        ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200'
                        : 'border-red-500/40 bg-red-500/10 text-red-800 dark:text-red-200'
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
                            '半角数字で数値を入力してから判定してください。',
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
                  className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 dark:text-amber-300 hover:underline cursor-pointer"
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
                  className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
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
                  <div className="pt-2 border-t border-[var(--border-subtle)] text-sm font-bold text-emerald-700 dark:text-emerald-300">
                    {t('解答:', 'Answer:')} <MathText text={ex.answerSummary} />
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
};

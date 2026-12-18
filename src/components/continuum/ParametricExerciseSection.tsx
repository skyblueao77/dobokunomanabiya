import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  Play,
  RefreshCw,
  Sparkles,
  XCircle,
} from 'lucide-react';
import {
  buildParametricDeepLink,
  formatExerciseDifficulty,
  formatExerciseIntentTag,
  parseNormalizedNumber,
  parseSafeGenIdParam,
  parseSafeSeedParam,
  type ExerciseDifficulty,
} from '../../utils/exerciseUtils';
import {
  DEFAULT_PARAMETRIC_SEED,
  generateRandomSeed,
  type ParametricExerciseTemplate,
} from '../../utils/parametricEngine';
import { mathMarkupToPlain } from '../../utils/mathMarkup';
import { getSearchParamFromLocation, replaceHistoryUrl } from '../../utils/router';
import { useI18n } from '../../utils/i18n';
import { CopyShareButton } from '../CopyShareButton';
import { MathFormula } from '../MathFormula';
import { MathText } from '../MathText';

interface ParametricExerciseSectionProps {
  templates: readonly ParametricExerciseTemplate[];
}

type DrillSubmission =
  | { status: 'idle' }
  | { status: 'invalid-input' }
  | { status: 'correct' }
  | { status: 'incorrect'; userValueText: string };

const DIFFICULTY_BADGE_CLASSES: Record<ExerciseDifficulty, string> = {
  basic: 'bg-emerald-500/15 text-emerald-900 dark:text-emerald-200 border-emerald-500/35',
  standard: 'bg-amber-500/15 text-amber-950 dark:text-amber-200 border-amber-500/40',
  exam: 'bg-rose-500/15 text-rose-900 dark:text-rose-200 border-rose-500/35',
};

export const ParametricExerciseSection: React.FC<ParametricExerciseSectionProps> = ({
  templates,
}) => {
  const { isEn, locale, t } = useI18n();

  const resolveInitialState = useCallback(() => {
    const urlGen = parseSafeGenIdParam(getSearchParamFromLocation('gen'));
    const urlSeed = parseSafeSeedParam(getSearchParamFromLocation('seed'));
    const matched = urlGen ? templates.find((tpl) => tpl.id === urlGen) : undefined;
    return {
      templateId: matched?.id ?? templates[0]?.id ?? '',
      seed: urlSeed ?? DEFAULT_PARAMETRIC_SEED,
      fromUrl: !!matched,
    };
  }, [templates]);

  const initial = useMemo(() => resolveInitialState(), [resolveInitialState]);
  const [selectedId, setSelectedId] = useState<string>(initial.templateId);
  const [seed, setSeed] = useState<number>(initial.seed);
  const [inputVal, setInputVal] = useState('');
  const [submission, setSubmission] = useState<DrillSubmission>({ status: 'idle' });
  const [hintOpen, setHintOpen] = useState(false);
  const [stepsOpen, setStepsOpen] = useState(false);
  const [solvedKeys, setSolvedKeys] = useState<ReadonlySet<string>>(() => new Set());
  const [attemptedKeys, setAttemptedKeys] = useState<ReadonlySet<string>>(() => new Set());
  const [lastAnnounced, setLastAnnounced] = useState<{ msg: string; seq: number } | null>(null);
  const lastScrolledGenRef = useRef<string | null>(null);

  useEffect(() => {
    const syncFromUrl = () => {
      const urlGen = parseSafeGenIdParam(getSearchParamFromLocation('gen'));
      const urlSeed = parseSafeSeedParam(getSearchParamFromLocation('seed'));
      const matched = urlGen ? templates.find((tpl) => tpl.id === urlGen) : undefined;
      if (matched) {
        setSelectedId(matched.id);
        if (urlSeed !== null) setSeed(urlSeed);
        const token = `${matched.id}:${urlSeed ?? seed}`;
        if (typeof window !== 'undefined' && lastScrolledGenRef.current !== token) {
          lastScrolledGenRef.current = token;
          window.requestAnimationFrame(() => {
            const el = document.getElementById('parametric-drill-section');
            if (el) {
              const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
              el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
            }
          });
        }
      } else if (urlSeed !== null) {
        setSeed(urlSeed);
      }
    };
    syncFromUrl();
    window.addEventListener('popstate', syncFromUrl);
    window.addEventListener('hashchange', syncFromUrl);
    return () => {
      window.removeEventListener('popstate', syncFromUrl);
      window.removeEventListener('hashchange', syncFromUrl);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [templates]);

  const activeTemplate = useMemo(
    () => templates.find((tpl) => tpl.id === selectedId) ?? templates[0],
    [templates, selectedId]
  );

  const generatedEx = useMemo(
    () => (activeTemplate ? activeTemplate.build(seed) : null),
    [activeTemplate, seed]
  );

  if (!activeTemplate || !generatedEx) {
    return null;
  }

  const updateUrlIfTracking = (nextId: string, nextSeed: number) => {
    if (typeof window === 'undefined') return;
    if (getSearchParamFromLocation('gen') || getSearchParamFromLocation('seed')) {
      const u = new URL(buildParametricDeepLink(nextId, nextSeed));
      replaceHistoryUrl(`${u.pathname}${u.search}${u.hash}`);
    }
  };

  const resetAttemptState = () => {
    setInputVal('');
    setSubmission({ status: 'idle' });
    setHintOpen(false);
    setStepsOpen(false);
  };

  const handleSelectTemplate = (tplId: string) => {
    setSelectedId(tplId);
    resetAttemptState();
    updateUrlIfTracking(tplId, seed);
  };

  const handleRegenerate = () => {
    const nextSeed = generateRandomSeed(seed);
    setSeed(nextSeed);
    resetAttemptState();
    updateUrlIfTracking(activeTemplate.id, nextSeed);
  };

  const handleCheck = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseNormalizedNumber(inputVal);
    const plainTitle = mathMarkupToPlain(generatedEx.title);
    if (parsed === null) {
      setSubmission({ status: 'invalid-input' });
      const msg = `${plainTitle}: ${t(
        '有効な数値を入力してから判定してください。',
        'Please enter a valid number before checking.'
      )}`;
      setLastAnnounced((prev) => ({ msg, seq: (prev?.seq ?? 0) + 1 }));
      return;
    }

    const attemptKey = `${activeTemplate.id}:${seed}`;
    setAttemptedKeys((prev) => {
      if (prev.has(attemptKey)) return prev;
      const next = new Set(prev);
      next.add(attemptKey);
      return next;
    });

    const expected = generatedEx.expectedValue ?? 0;
    const tol = generatedEx.tolerance ?? 0.5;
    if (Math.abs(parsed - expected) <= tol) {
      setSubmission({ status: 'correct' });
      setSolvedKeys((prev) => {
        if (prev.has(attemptKey)) return prev;
        const next = new Set(prev);
        next.add(attemptKey);
        return next;
      });
      const msg = mathMarkupToPlain(
        `${plainTitle}: ${t('正解です！', 'Correct!')} (${generatedEx.answerSummary})`
      );
      setLastAnnounced((prev) => ({ msg, seq: (prev?.seq ?? 0) + 1 }));
    } else {
      const userValueText = `${parsed}${generatedEx.unit ? ' ' + generatedEx.unit : ''}`;
      setSubmission({ status: 'incorrect', userValueText });
      const msg = mathMarkupToPlain(
        isEn
          ? `${plainTitle}: Incorrect (entered: ${userValueText}). Review the hint or step-by-step solution.`
          : `${plainTitle}: 不正解です（入力値: ${userValueText}）。ヒントやステップ解説を確認してください。`
      );
      setLastAnnounced((prev) => ({ msg, seq: (prev?.seq ?? 0) + 1 }));
    }
  };

  const isInvalid = submission.status === 'invalid-input' || submission.status === 'incorrect';
  const inputId = 'ans-parametric-drill';
  const errId = 'err-parametric-drill';
  const hintId = 'hint-parametric-drill';
  const stepsId = 'steps-parametric-drill';
  const liveMessage =
    lastAnnounced === null
      ? ''
      : lastAnnounced.seq % 2 === 1
        ? `${lastAnnounced.msg}\u00A0`
        : lastAnnounced.msg;

  return (
    <div
      id="parametric-drill-section"
      className="border-t-2 border-[var(--border-subtle)] bg-[var(--surface-subtle)]/40"
    >
      <div className="px-4 py-3 border-b border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-blue-700 dark:text-blue-400" aria-hidden="true" />
            {t(
              '無限類題ドリル（物理ソルバー自動生成）',
              'Unlimited Parametric Variants (Solver-Backed)'
            )}
          </h3>
          <p className="text-xs app-text-muted mt-0.5">
            {t(
              'シード付き乱数で数値条件を切り替えて反復練習できます（固定問題の進捗保存には影響しません）。',
              'Practice infinite seeded variants computed live by the physics solver without affecting saved chapter progress.'
            )}
          </p>
        </div>
        <span
          data-testid="parametric-session-score"
          className="text-xs font-semibold font-mono-num app-surface rounded-md px-2.5 py-1"
        >
          {t(
            `セッション正答: ${solvedKeys.size} / ${attemptedKeys.size}`,
            `Session score: ${solvedKeys.size} / ${attemptedKeys.size}`
          )}
        </span>
      </div>

      <div aria-live="polite" className="visually-hidden">
        {liveMessage}
      </div>

      <div className="p-4 sm:p-5 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {templates.length > 1 && (
              <div
                role="group"
                aria-label={t('類題パターンの選択', 'Select variant pattern')}
                className="flex flex-wrap items-center gap-1.5 mr-1"
              >
                {templates.map((tpl) => {
                  const active = tpl.id === activeTemplate.id;
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => handleSelectTemplate(tpl.id)}
                      className={`interactive-btn min-h-8 rounded-md px-2.5 py-1 text-xs font-semibold border cursor-pointer ${
                        active ? 'bg-blue-700 text-white border-blue-700' : 'app-surface'
                      }`}
                    >
                      {tpl.label}
                    </button>
                  );
                })}
              </div>
            )}
            <span className="inline-block rounded-md bg-blue-500/15 px-2.5 py-0.5 text-xs font-semibold text-blue-800 dark:text-blue-200 border border-blue-500/30">
              {t('自動生成', 'Generated')}
            </span>
            {generatedEx.difficulty && (
              <span
                className={`inline-block rounded-md px-2 py-0.5 text-xs font-semibold border ${DIFFICULTY_BADGE_CLASSES[generatedEx.difficulty]}`}
              >
                {formatExerciseDifficulty(generatedEx.difficulty, locale)}
              </span>
            )}
            {generatedEx.intentTag && (
              <span className="inline-block app-surface rounded-md px-2 py-0.5 text-xs font-medium">
                {formatExerciseIntentTag(generatedEx.intentTag, locale)}
              </span>
            )}
            <span className="inline-block app-surface rounded-md px-2 py-0.5 text-xs font-mono-num">
              Seed #{seed}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleRegenerate}
              className="interactive-btn app-surface inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer min-h-7"
            >
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              {t('別の数値で類題を生成', 'New Numbers')}
            </button>
            <CopyShareButton
              compact
              getTextToCopy={() => buildParametricDeepLink(activeTemplate.id, seed)}
              label={t('この類題リンクをコピー', 'Copy Variant Link')}
            />
            {generatedEx.onApplyPreset && (
              <button
                type="button"
                onClick={generatedEx.onApplyPreset}
                className="interactive-btn app-surface-subtle inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer min-h-7"
              >
                <Play className="w-3.5 h-3.5" aria-hidden="true" />
                {t('シミュレーターに読み込む', 'Load into Simulator')}
              </button>
            )}
          </div>
        </div>

        <h4 className="text-sm font-bold">
          <MathText text={generatedEx.title} />
        </h4>
        <p className="text-sm app-text-muted leading-relaxed">
          <MathText text={generatedEx.statement} />
        </p>
        {generatedEx.mathContext && (
          <div className="app-surface rounded-lg px-3 py-2 overflow-x-auto">
            <MathFormula wrap math={generatedEx.mathContext} />
          </div>
        )}

        <form onSubmit={handleCheck} className="space-y-3 pt-1">
          <div className="space-y-1.5">
            <label htmlFor={inputId} className="block text-xs font-semibold">
              {t('解答の数値', 'Numeric Answer')}
              {generatedEx.unit ? ` (${generatedEx.unit})` : ''}
            </label>
            {generatedEx.inputHint && (
              <p id={`${inputId}-hint`} className="text-xs app-text-muted">
                <MathText text={generatedEx.inputHint} />
              </p>
            )}
            <div className="flex flex-wrap items-center gap-2">
              <input
                id={inputId}
                type="text"
                inputMode="decimal"
                value={inputVal}
                onChange={(e) => {
                  setInputVal(e.target.value);
                  if (submission.status !== 'idle') {
                    setSubmission({ status: 'idle' });
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && (e.nativeEvent.isComposing || e.keyCode === 229)) {
                    e.preventDefault();
                  }
                }}
                aria-invalid={isInvalid ? 'true' : 'false'}
                aria-describedby={
                  [
                    generatedEx.inputHint ? `${inputId}-hint` : '',
                    submission.status !== 'idle' ? errId : '',
                  ]
                    .filter(Boolean)
                    .join(' ') || undefined
                }
                placeholder={
                  generatedEx.inputHint
                    ? mathMarkupToPlain(generatedEx.inputHint).replace(
                        /^(?:例|e\.g\.)[:：]\s*/i,
                        isEn ? 'e.g. ' : '例: '
                      )
                    : undefined
                }
                className="app-surface rounded-lg px-3 py-1.5 text-base sm:text-sm font-mono-num w-36 sm:w-44 max-w-full min-h-9"
              />
              {generatedEx.unit && (
                <span className="text-xs font-semibold app-text-muted">{generatedEx.unit}</span>
              )}
              <button
                type="submit"
                className="interactive-btn rounded-lg bg-blue-700 text-white px-4 py-1.5 text-xs font-semibold cursor-pointer min-h-9"
              >
                {t('解答を判定する', 'Check Answer')}
              </button>
            </div>
          </div>

          {submission.status !== 'idle' && (
            <div
              id={errId}
              className={`rounded-lg border px-3 py-2 text-xs flex items-start gap-2 ${
                submission.status === 'correct'
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-900 dark:text-emerald-200'
                  : 'border-red-500/40 bg-red-500/10 text-red-900 dark:text-red-200'
              }`}
            >
              {submission.status === 'correct' ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
              ) : (
                <XCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
              )}
              <span className="font-medium leading-relaxed">
                {submission.status === 'correct' ? (
                  <>
                    {t('正解です！', 'Correct!')} (<MathText text={generatedEx.answerSummary} />)
                  </>
                ) : submission.status === 'invalid-input' ? (
                  t(
                    '有効な数値を入力してから判定してください（全角数字や全角マイナスも入力可）。',
                    'Please enter a valid number before checking.'
                  )
                ) : isEn ? (
                  `Incorrect (entered: ${submission.userValueText}). Review the hint or step-by-step solution and try again.`
                ) : (
                  `不正解です（入力値: ${submission.userValueText}）。ヒントやステップ解説を確認して再挑戦してください。`
                )}
              </span>
            </div>
          )}
        </form>

        <div className="flex flex-wrap items-center gap-4 pt-1">
          <button
            type="button"
            aria-expanded={hintOpen}
            aria-controls={hintId}
            onClick={() => setHintOpen((p) => !p)}
            className="inline-flex items-center gap-1 text-xs font-semibold text-amber-800 dark:text-amber-300 hover:underline cursor-pointer min-h-7"
          >
            <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
            {hintOpen ? t('ヒントを閉じる', 'Hide hint') : t('ヒントを見る', 'Show hint')}
          </button>

          <button
            type="button"
            aria-expanded={stepsOpen}
            aria-controls={stepsId}
            onClick={() => setStepsOpen((p) => !p)}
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
            <MathText text={generatedEx.hint} />
          </div>
        )}

        {stepsOpen && (
          <div id={stepsId} className="app-surface rounded-lg p-4 space-y-2.5">
            {generatedEx.steps.map((step, idx) => (
              <div key={idx}>
                <div className="text-xs font-semibold app-text-muted">
                  Step {idx + 1}: <MathText text={step.label} />
                </div>
                <MathFormula wrap math={step.math} />
              </div>
            ))}
            <div className="pt-2 border-t border-[var(--border-subtle)] text-sm font-bold text-emerald-800 dark:text-emerald-300">
              {t('解答:', 'Answer:')} <MathText text={generatedEx.answerSummary} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

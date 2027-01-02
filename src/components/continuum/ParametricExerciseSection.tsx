import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Play, RefreshCw, SlidersHorizontal } from 'lucide-react';
import {
  buildParametricDeepLink,
  formatExerciseDifficulty,
  formatExerciseIntentTag,
  parseNormalizedNumber,
  parseSafeGenIdParam,
  parseSafeSeedParam,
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
import { useUnitTabs } from '../../utils/unitTabs';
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

interface ParametricExerciseSectionProps {
  templates: readonly ParametricExerciseTemplate[];
}

type DrillSubmission = { status: 'idle' } | ExerciseFeedbackState;

export const ParametricExerciseSection: React.FC<ParametricExerciseSectionProps> = ({
  templates,
}) => {
  const { isEn, locale, t } = useI18n();
  const unitTabs = useUnitTabs();

  const resolveInitialState = useCallback(() => {
    const urlGen = parseSafeGenIdParam(getSearchParamFromLocation('gen'));
    const urlSeed = parseSafeSeedParam(getSearchParamFromLocation('seed'));
    const matched = urlGen ? templates.find((tpl) => tpl.id === urlGen) : undefined;
    return {
      templateId: matched?.id ?? templates[0]?.id ?? '',
      seed: urlSeed ?? DEFAULT_PARAMETRIC_SEED,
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
            scrollElementIntoViewSafe(document.getElementById('parametric-drill-section'));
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
      setSubmission({ status: 'invalid-input', kind: 'numeric' });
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
            <SlidersHorizontal className="w-4 h-4 text-blue-700 dark:text-blue-400" aria-hidden="true" />
            {t(
              '類題生成ドリル（ソルバー計算）',
              'Parametric practice variants (solver-backed)'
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
          className="text-xs font-semibold font-num app-surface rounded-md px-2.5 py-1"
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

      <div id="exercise-parametric-drill" className="p-4 sm:p-5 space-y-3.5 scroll-mt-24">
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
            <span className="inline-block app-surface rounded-md px-2 py-0.5 text-xs font-num">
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
                onClick={() => {
                  const apply = generatedEx.onApplyPreset!;
                  if (unitTabs) {
                    unitTabs.openSimulatorFromExercise(
                      {
                        exId: 'parametric-drill',
                        exNumber: 0,
                        exTitle: activeTemplate.label,
                      },
                      apply
                    );
                  } else {
                    apply();
                  }
                }}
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
          <ExerciseNumericInput
            inputId={inputId}
            errId={errId}
            value={inputVal}
            unit={generatedEx.unit}
            inputHint={generatedEx.inputHint}
            hasSubmission={submission.status !== 'idle'}
            isInvalid={isInvalid}
            onChange={(value) => {
              setInputVal(value);
              if (submission.status !== 'idle') {
                setSubmission({ status: 'idle' });
              }
            }}
          />

          {submission.status !== 'idle' && (
            <ExerciseFeedbackAlert
              id={errId}
              state={submission}
              answerSummary={generatedEx.answerSummary}
            />
          )}
        </form>

        <ExerciseHintAndSteps
          hintId={hintId}
          stepsId={stepsId}
          hint={generatedEx.hint}
          steps={generatedEx.steps}
          answerSummary={generatedEx.answerSummary}
          hintOpen={hintOpen}
          stepsOpen={stepsOpen}
          onToggleHint={() => setHintOpen((p) => !p)}
          onToggleSteps={() => setStepsOpen((p) => !p)}
          stepsSurfaceClassName="app-surface"
        />
      </div>
    </div>
  );
};

import React from 'react';
import { CheckCircle2, ChevronDown, ChevronUp, HelpCircle, XCircle } from 'lucide-react';
import { mathMarkupToPlain } from '../../utils/mathMarkup';
import { useI18n } from '../../utils/i18n';
import { MathFormula } from '../MathFormula';
import { MathText } from '../MathText';

interface ExerciseNumericInputProps {
  inputId: string;
  errId: string;
  value: string;
  unit?: string;
  inputHint?: string;
  hasSubmission: boolean;
  isInvalid: boolean;
  onChange: (value: string) => void;
}

/**
 * Shared numeric exercise input and submit button.
 * CRITICAL: <input> and submit <button> must remain siblings inside the same direct
 * parent <div> for E2E XPath selectors (ancestor::div[1]//button[contains(., "解答を判定")]).
 */
export const ExerciseNumericInput: React.FC<ExerciseNumericInputProps> = ({
  inputId,
  errId,
  value,
  unit,
  inputHint,
  hasSubmission,
  isInvalid,
  onChange,
}) => {
  const { isEn, t } = useI18n();

  return (
    <div className="space-y-1.5">
      <label htmlFor={inputId} className="block text-xs font-semibold">
        {t('解答の数値', 'Numeric Answer')}
        {unit ? ` (${unit})` : ''}
      </label>
      {inputHint && (
        <p id={`${inputId}-hint`} className="text-xs app-text-muted">
          <MathText text={inputHint} />
        </p>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <input
          id={inputId}
          type="text"
          inputMode="decimal"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && (e.nativeEvent.isComposing || e.keyCode === 229)) {
              e.preventDefault();
            }
          }}
          aria-invalid={isInvalid ? 'true' : 'false'}
          aria-describedby={
            [inputHint ? `${inputId}-hint` : '', hasSubmission ? errId : '']
              .filter(Boolean)
              .join(' ') || undefined
          }
          placeholder={(() => {
            if (!inputHint) return undefined;
            const normalized = mathMarkupToPlain(inputHint).replace(
              /^(?:例|e\.g\.)[:：]\s*/i,
              isEn ? 'e.g. ' : '例: '
            );
            return normalized.length <= (isEn ? 18 : 12)
              ? normalized
              : t('数値を入力', 'Enter value');
          })()}
          className="app-surface rounded-lg px-3 py-1.5 text-base sm:text-sm font-mono-num w-36 sm:w-44 max-w-full min-h-9"
        />
        {unit && <span className="text-xs font-semibold app-text-muted">{unit}</span>}
        <button
          type="submit"
          className="interactive-btn rounded-lg bg-blue-700 text-white px-4 py-1.5 text-xs font-semibold cursor-pointer min-h-9"
        >
          {t('解答を判定する', 'Check Answer')}
        </button>
      </div>
    </div>
  );
};

export type ExerciseFeedbackState =
  | { status: 'invalid-input'; kind: 'numeric' | 'choice' }
  | { status: 'correct' }
  | { status: 'incorrect'; userValueText?: string };

interface ExerciseFeedbackAlertProps {
  id: string;
  state: ExerciseFeedbackState;
  answerSummary: string;
  incorrectMessage?: string;
}

export const ExerciseFeedbackAlert: React.FC<ExerciseFeedbackAlertProps> = ({
  id,
  state,
  answerSummary,
  incorrectMessage,
}) => {
  const { isEn, t } = useI18n();

  return (
    <div
      id={id}
      className={`rounded-lg border px-3 py-2 text-xs flex items-start gap-2 ${
        state.status === 'correct'
          ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-900 dark:text-emerald-200'
          : 'border-red-500/40 bg-red-500/10 text-red-900 dark:text-red-200'
      }`}
    >
      {state.status === 'correct' ? (
        <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
      ) : (
        <XCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
      )}
      <span className="font-medium leading-relaxed">
        {state.status === 'correct' ? (
          <>
            {t('正解です！', 'Correct!')} (<MathText text={answerSummary} />)
          </>
        ) : state.status === 'invalid-input' ? (
          state.kind === 'numeric' ? (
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
        ) : incorrectMessage ? (
          incorrectMessage
        ) : state.userValueText ? (
          isEn ? (
            `Incorrect (entered: ${state.userValueText}). Review the hint or step-by-step solution and try again.`
          ) : (
            `不正解です（入力値: ${state.userValueText}）。ヒントやステップ解説を確認して再挑戦してください。`
          )
        ) : (
          t(
            '不正解です。ヒントを確認してもう一度考えてみましょう。',
            'Incorrect. Review the hint and try again.'
          )
        )}
      </span>
    </div>
  );
};

interface ExerciseHintAndStepsProps {
  hintId: string;
  stepsId: string;
  hint: string;
  steps: ReadonlyArray<{ label: string; math: string }>;
  answerSummary: string;
  hintOpen: boolean;
  stepsOpen: boolean;
  onToggleHint: () => void;
  onToggleSteps: () => void;
  stepsSurfaceClassName?: string;
}

export const ExerciseHintAndSteps: React.FC<ExerciseHintAndStepsProps> = ({
  hintId,
  stepsId,
  hint,
  steps,
  answerSummary,
  hintOpen,
  stepsOpen,
  onToggleHint,
  onToggleSteps,
  stepsSurfaceClassName = 'app-surface-subtle',
}) => {
  const { t } = useI18n();

  return (
    <>
      <div className="flex flex-wrap items-center gap-4 pt-1">
        <button
          type="button"
          aria-expanded={hintOpen}
          aria-controls={hintId}
          onClick={onToggleHint}
          className="inline-flex items-center gap-1 text-xs font-semibold text-amber-800 dark:text-amber-300 hover:underline cursor-pointer min-h-7"
        >
          <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
          {hintOpen ? t('ヒントを閉じる', 'Hide hint') : t('ヒントを見る', 'Show hint')}
        </button>

        <button
          type="button"
          aria-expanded={stepsOpen}
          aria-controls={stepsId}
          onClick={onToggleSteps}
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
          <MathText text={hint} />
        </div>
      )}

      {stepsOpen && (
        <div id={stepsId} className={`${stepsSurfaceClassName} rounded-lg p-4 space-y-2.5`}>
          {steps.map((step, idx) => (
            <div key={idx}>
              <div className="text-xs font-semibold app-text-muted">
                Step {idx + 1}: <MathText text={step.label} />
              </div>
              <MathFormula wrap math={step.math} />
            </div>
          ))}
          <div className="pt-2 border-t border-[var(--border-subtle)] text-sm font-bold text-emerald-800 dark:text-emerald-300">
            {t('解答:', 'Answer:')} <MathText text={answerSummary} />
          </div>
        </div>
      )}
    </>
  );
};

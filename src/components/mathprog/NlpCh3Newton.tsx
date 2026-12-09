import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, RotateCcw, SkipForward } from 'lucide-react';
import { useI18n } from '../../utils/i18n';
import {
  NLP_MODELS,
  round2,
  round3,
  round4,
  runGradientDescent,
  runNewtonMethod,
} from '../../utils/mathProgramming';
import { SliderInput } from '../SliderInput';
import { MathFormula } from '../MathFormula';
import { MathText } from '../MathText';
import { NlpContourPlot } from './NlpContourPlot';
import { ChapterExercisePanel, type ContinuumExercise } from '../continuum/ChapterExercisePanel';

interface NlpCh3Props {
  completedIds: string[];
  onToggleDone: (id: string) => void;
  onMarkDone: (id: string) => void;
}

type NewtonModelId = 'infra-cost' | 'log-quad' | 'quad-convex';
const NEWTON_MODELS: NewtonModelId[] = ['infra-cost', 'log-quad', 'quad-convex'];

export const NlpCh3Newton: React.FC<NlpCh3Props> = ({
  completedIds,
  onToggleDone,
  onMarkDone,
}) => {
  const { isEn, t } = useI18n();
  const [modelId, setModelId] = useState<NewtonModelId>('infra-cost');
  const [x0_1, setX0_1] = useState<number>(NLP_MODELS['infra-cost'].defaultX0[0]);
  const [x0_2, setX0_2] = useState<number>(NLP_MODELS['infra-cost'].defaultX0[1]);
  const [stepIdx, setStepIdx] = useState(0);
  const [showGd, setShowGd] = useState(true);

  const model = NLP_MODELS[modelId];
  const newtonRecords = useMemo(
    () => runNewtonMethod(modelId, [x0_1, x0_2], 7, model.defaultTheta),
    [modelId, x0_1, x0_2, model.defaultTheta]
  );
  const gdTrail = useMemo(
    () =>
      showGd ? runGradientDescent(modelId, [x0_1, x0_2], 0.08, 18, model.defaultTheta) : undefined,
    [showGd, modelId, x0_1, x0_2, model.defaultTheta]
  );

  const safeIdx = Math.min(stepIdx, Math.max(0, newtonRecords.length - 1));
  const curRec = newtonRecords[safeIdx];
  const visibleTrajectory = newtonRecords.slice(0, safeIdx + 1).map((r) => r.x);

  const selectModel = (id: NewtonModelId, init?: [number, number], targetStep = 0) => {
    const m = NLP_MODELS[id];
    const [ix1, ix2] = init ?? m.defaultX0;
    setModelId(id);
    setX0_1(ix1);
    setX0_2(ix2);
    setStepIdx(targetStep);
  };

  const exercises = useMemo<ContinuumExercise[]>(
    () => [
      {
        id: 'nlp-ch3-q1',
        title: t(
          '問1：多変数ニュートン法の1回目反復計算',
          "Q1: First Iteration of Multivariable Newton's Method"
        ),
        category: t('ニュートン法の手計算', "Newton's Method Hand Calculation"),
        statement: t(
          '制約なし非線形計画問題 $\\min f(x_1, x_2) = 2x_1 + 2x_2 + \\frac{8}{x_1} + \\frac{8}{x_2} + (x_1 - x_2)^2$ に対し、初期値 $\\mathbf{x}^{(0)} = (1, 1)$ として直線探索を行わないニュートン法を適用する。1回目の反復が終了した直後の $x_1^{(1)}$ の値を求めよ。',
          'Apply pure multivariable Newton steps (without line search) starting at $\\mathbf{x}^{(0)} = (1, 1)$ to $\\min f(x_1, x_2) = 2x_1 + 2x_2 + \\frac{8}{x_1} + \\frac{8}{x_2} + (x_1 - x_2)^2$. Find the value of $x_1^{(1)}$ after the first iteration.'
        ),
        mathContext:
          '\\mathbf{x}^{(1)} = \\mathbf{x}^{(0)} - H(\\mathbf{x}^{(0)})^{-1}\\nabla f(\\mathbf{x}^{(0)}),\\quad \\mathbf{x}^{(0)} = (1, 1)',
        kind: 'numeric',
        expectedValue: 1.375,
        tolerance: 0.005,
        unit: '',
        inputHint: t(
          '$\\mathbf{x}^{(0)} = (1, 1)$ における勾配 $\\nabla f(1,1) = (-6, -6)^T$ とヘッセ行列 $H(1,1)$ を計算して連立方程式を解きます。',
          'Evaluate the gradient $\\nabla f(1,1) = (-6, -6)^T$ and Hessian $H(1,1)$, then solve the Newton linear system.'
        ),
        hint: t(
          '$H(1,1) = \\begin{pmatrix} 18 & -2 \\\\ -2 & 18 \\end{pmatrix}$ より $18\\Delta x_1 - 2\\Delta x_2 = 6,\\; -2\\Delta x_1 + 18\\Delta x_2 = 6$。対称性より $\\Delta x_1 = \\Delta x_2 = 6/16 = 0.375$ となります。',
          'Since $H(1,1) = \\begin{pmatrix} 18 & -2 \\\\ -2 & 18 \\end{pmatrix}$, solving $18\\Delta x_1 - 2\\Delta x_2 = 6,\\; -2\\Delta x_1 + 18\\Delta x_2 = 6$ gives $\\Delta x_1 = \\Delta x_2 = 6/16 = 0.375$.'
        ),
        steps: [
          {
            label: t(
              '$\\mathbf{x}^{(0)} = (1, 1)$ で勾配とヘッセ行列を求める',
              'Compute the gradient and Hessian at $\\mathbf{x}^{(0)} = (1, 1)$'
            ),
            math: '\\nabla f(1,1) = \\begin{pmatrix} 2 - 8 + 0 \\\\ 2 - 8 - 0 \\end{pmatrix} = \\begin{pmatrix} -6 \\\\ -6 \\end{pmatrix},\\quad H(1,1) = \\begin{pmatrix} 18 & -2 \\\\ -2 & 18 \\end{pmatrix}',
          },
          {
            label: t(
              '更新ベクトル $\\Delta\\mathbf{x} = -H^{-1}\\nabla f$ を計算し、$\\mathbf{x}^{(1)}$ を求める',
              'Compute the Newton step $\\Delta\\mathbf{x} = -H^{-1}\\nabla f$ and update $\\mathbf{x}^{(1)}$'
            ),
            math: '\\Delta x_1 = \\Delta x_2 = \\frac{6}{16} = 0.375 \\implies \\mathbf{x}^{(1)} = (1.375,\\; 1.375)',
          },
        ],
        answerSummary: t(
          '$x_1^{(1)} = 1.375$（$= 11/8$、$\\mathbf{x}^{(1)} = (1.375, 1.375)$）',
          '$x_1^{(1)} = 1.375$ ($= 11/8$, so $\\mathbf{x}^{(1)} = (1.375, 1.375)$)'
        ),
        onApplyPreset: () => selectModel('infra-cost', [1, 1], 0),
      },
      {
        id: 'nlp-ch3-q2',
        title: t(
          '問2：多変数ニュートン法の収束特性と2次関数での振る舞い',
          "Q2: Convergence Properties of Newton's Method & Behavior on Quadratics"
        ),
        category: t('ニュートン法の理論特性', "Theoretical Properties of Newton's Method"),
        statement: t(
          '直線探索なしの多変数ニュートン法 $\\mathbf{x}^{(k+1)} = \\mathbf{x}^{(k)} - H(\\mathbf{x}^{(k)})^{-1}\\nabla f(\\mathbf{x}^{(k)})$ の性質として、最も適切な記述を選べ。',
          "Which statement best describes pure multivariable Newton's method $\\mathbf{x}^{(k+1)} = \\mathbf{x}^{(k)} - H(\\mathbf{x}^{(k)})^{-1}\\nabla f(\\mathbf{x}^{(k)})$?"
        ),
        kind: 'choice',
        choices: [
          {
            id: 'a',
            label: t(
              '正定値な2次関数では任意の初期点から1回で厳密解に到達し、一般の狭義凸関数でも解の近傍で2次収束する',
              'For a positive-definite quadratic objective, it reaches the exact optimum in a single step from any starting point, and near the solution of general strictly convex functions it exhibits quadratic convergence.'
            ),
          },
          {
            id: 'b',
            label: t(
              '2次導関数を使わずに勾配の逆向きだけへ進むため、2次関数であっても最適解へ到達するには数十回の反復が必要になる',
              'Because it ignores second derivatives and only moves opposite the gradient, even a quadratic function requires dozens of iterations.'
            ),
          },
          {
            id: 'c',
            label: t(
              'ヘッセ行列が非正定値であっても、ニュートン法を使えば必ず鞍点を避けて大域的最小点にのみ収束する',
              "Even when the Hessian is indefinite, Newton's method automatically avoids saddle points and always converges to the global minimum."
            ),
          },
          {
            id: 'd',
            label: t(
              '定義域が $x_1 > 0$ の問題でも、直線探索なしでは常に領域の内部に留まり境界を越えることはない',
              'Even on problems requiring $x_1 > 0$, pure Newton steps without line search always remain strictly inside the domain.'
            ),
          },
        ],
        correctChoiceId: 'a',
        hint: t(
          'ニュートン法は現在点で関数を2次テイラー近似して最小化するため、元の関数自体が正定値2次関数なら1歩で最適解に一致します。',
          "Newton's method minimizes the second-order Taylor quadratic model at the current point—so for a positive-definite quadratic function, the model is exact and one step jumps straight to the minimum."
        ),
        steps: [
          {
            label: t(
              '2次テイラー近似の性質を確認する',
              'Inspect the second-order Taylor approximation'
            ),
            math: 'q(\\mathbf{x}) = f(\\mathbf{x}^{(k)}) + \\nabla f^T(\\mathbf{x}-\\mathbf{x}^{(k)}) + \\frac{1}{2}(\\mathbf{x}-\\mathbf{x}^{(k)})^T H (\\mathbf{x}-\\mathbf{x}^{(k)})',
          },
          {
            label: t(
              '正定値2次関数では近似が厳密一致するため1回で収束（一般には局所2次収束）',
              'Exact 1-step convergence on positive-definite quadratics; local quadratic convergence in general'
            ),
            math: '\\|\\mathbf{x}^{(k+1)} - \\mathbf{x}^*\\| \\le C \\|\\mathbf{x}^{(k)} - \\mathbf{x}^*\\|^2',
          },
        ],
        answerSummary: t(
          '正定値2次関数では1回で厳密解に到達し、一般には解近傍で2次収束する',
          '1-step exact on positive-definite quadratics; locally quadratically convergent in general'
        ),
        onApplyPreset: () => selectModel('quad-convex', [0, 0], 0),
      },
    ],
    [t]
  );

  return (
    <div className="space-y-6">
      {/* 1. 理解パート */}
      <section className="@container app-surface rounded-xl p-5 space-y-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2.5">
          <h2 className="text-base sm:text-lg font-bold">
            {t(
              '1. 理解：多変数ニュートン法（2次近似による高速収束）',
              "1. Understand: Multivariable Newton's Method (Quadratic Convergence)"
            )}
          </h2>
          <span className="rounded-md bg-blue-500/15 px-2.5 py-0.5 text-xs font-semibold text-blue-700 dark:text-blue-300 border border-blue-500/30">
            {t('第3章：ニュートン法と収束', "Chapter 3: Newton's Method & Convergence")}
          </span>
        </div>

        <div className="grid grid-cols-1 @2xl:grid-cols-2 gap-4 text-sm leading-relaxed">
          <div className="app-surface-subtle rounded-lg p-4 space-y-2 min-w-0">
            <h3 className="font-bold text-sm">
              {t(
                '更新式と最急降下法との違い',
                'Update Formula vs. Steepest Descent'
              )}
            </h3>
            <p className="text-xs sm:text-sm app-text-muted">
              {isEn ? (
                <>
                  Unlike steepest descent (which uses only first derivatives and zigzags in narrow
                  valleys), Newton&apos;s method multiplies by the inverse of the{' '}
                  <strong>Hessian <MathFormula math="H" /> (curvature matrix)</strong>, aiming
                  directly toward the minimum of the local quadratic bowl.
                </>
              ) : (
                <>
                  1階の勾配のみを使う最急降下法（ジグザグになりやすい）と異なり、ニュートン法は
                  <strong>ヘッセ行列 <MathFormula math="H" />（曲率情報）の逆行列</strong>
                  を掛けることで、楕円の細長い谷でも最小点方向を直接向いて一気に収束します。
                </>
              )}
            </p>
            <MathFormula wrap math={`\\mathbf{x}^{(k+1)} = \\mathbf{x}^{(k)} - H(\\mathbf{x}^{(k)})^{-1}\\nabla f(\\mathbf{x}^{(k)})`} />
          </div>

          <div className="app-surface-subtle rounded-lg p-4 space-y-2 min-w-0">
            <h3 className="font-bold text-sm">
              {t(
                '2次収束と非凸・定義域外への注意',
                'Quadratic Convergence & Practical Caveats'
              )}
            </h3>
            <p className="text-xs sm:text-sm app-text-muted">
              {isEn ? (
                <>
                  Near the solution, the error shrinks quadratically per step (<strong>quadratic convergence</strong>). Without line search, however, far starting points may overshoot domain boundaries (such as <MathFormula math="x_1 > 0" />) or be attracted toward saddles/maxima when <MathFormula math="H" /> is not positive definite—so practical solvers pair Newton steps with line search or modified Hessians.
                </>
              ) : (
                <>
                  解の近傍では誤差が反復ごとに「2乗」で縮む<strong>2次収束</strong>を示します。一方、直線探索（ステップ幅調整）を入れない場合、遠い初期点では定義域（<MathFormula math="x_1 > 0" /> 等）の外へ飛び出す危険があり、非凸関数ではヘッセ行列が非正定値になって鞍点や極大点へ引き寄せられることもあるため、実務では直線探索や修正ヘッセ行列と併用します。
                </>
              )}
            </p>
          </div>
        </div>
      </section>

      {/* 2. 想像パート */}
      <section className="simulator-grid grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
        <aside className="simulator-controls lg:col-span-5 app-surface rounded-xl p-4 space-y-4 shadow-sm">
          <h2 className="text-sm font-bold border-b border-[var(--border-subtle)] pb-2">
            {t(
              '2. 想像：ニュートン反復と最急降下法の軌跡比較',
              "2. Imagine: Newton's Method vs. Gradient Descent Trajectories"
            )}
          </h2>

          <div className="flex flex-col gap-1.5">
            {NEWTON_MODELS.map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => selectModel(id)}
                className={`text-left rounded-lg px-3 py-2 text-xs font-semibold border cursor-pointer transition-colors ${
                  modelId === id
                    ? 'bg-blue-700 text-white border-blue-700'
                    : 'app-surface-subtle border-[var(--border-control)]'
                }`}
              >
                {isEn ? NLP_MODELS[id].nameEn : NLP_MODELS[id].name}
              </button>
            ))}
          </div>

          <div className="app-surface-subtle rounded-lg p-3 overflow-x-auto">
            <MathFormula wrap math={model.formulaLatex} />
          </div>

          <div className="space-y-3">
            <SliderInput
              label={t('第1初期点', 'Initial 1st Coordinate')}
              symbol="x₁⁽⁰⁾"
              symbolTex="x_1^{(0)}"
              unit=""
              value={x0_1}
              min={model.positiveDomainOnly ? 0.5 : model.domainMin[0]}
              max={model.domainMax[0]}
              step={0.1}
              onChange={(v) => {
                setX0_1(v);
                setStepIdx(0);
              }}
            />
            <SliderInput
              label={t('第2初期点', 'Initial 2nd Coordinate')}
              symbol="x₂⁽⁰⁾"
              symbolTex="x_2^{(0)}"
              unit=""
              value={x0_2}
              min={model.positiveDomainOnly ? 0.5 : model.domainMin[1]}
              max={model.domainMax[1]}
              step={0.1}
              onChange={(v) => {
                setX0_2(v);
                setStepIdx(0);
              }}
            />
          </div>

          <label className="flex items-center justify-between gap-2 text-xs font-semibold cursor-pointer">
            <span>
              {t(
                '最急降下法の軌跡（青緑破線）を比較表示',
                'Compare with Gradient Descent trajectory (teal dashed)'
              )}
            </span>
            <input
              type="checkbox"
              checked={showGd}
              onChange={(e) => setShowGd(e.target.checked)}
              className="h-4 w-4 accent-[var(--accent-color)]"
            />
          </label>

          {/* ステップ制御ボタン */}
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            <button
              type="button"
              onClick={() => setStepIdx(0)}
              disabled={safeIdx === 0}
              className="interactive-btn app-surface-subtle inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-semibold disabled:opacity-45 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              k=0
            </button>
            <button
              type="button"
              onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
              disabled={safeIdx === 0}
              className="interactive-btn app-surface-subtle inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-semibold disabled:opacity-45 cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
              {t('戻る', 'Back')}
            </button>
            <button
              type="button"
              onClick={() => setStepIdx((i) => Math.min(newtonRecords.length - 1, i + 1))}
              disabled={safeIdx >= newtonRecords.length - 1}
              className="interactive-btn inline-flex items-center gap-1 rounded-md bg-blue-700 text-white px-3 py-1.5 text-xs font-semibold disabled:opacity-45 cursor-pointer"
            >
              {t('1ステップ進める', 'Next Step')}
              <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setStepIdx(newtonRecords.length - 1)}
              disabled={safeIdx >= newtonRecords.length - 1}
              className="interactive-btn app-surface-subtle inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-semibold disabled:opacity-45 cursor-pointer"
            >
              <SkipForward className="w-3.5 h-3.5" aria-hidden="true" />
              {t('収束点へ', 'To Optimum')}
            </button>
          </div>
        </aside>

        <div className="lg:col-span-7 space-y-4">
          <div className="app-surface rounded-xl overflow-hidden shadow-sm">
            <div className="app-surface-subtle border-x-0 border-t-0 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-semibold">
                {t(
                  '等高線上の探索軌跡（橙: ニュートン法 ／ 青緑破線: 最急降下法）',
                  "Contour Trajectories (Amber: Newton's Method / Teal Dashed: Gradient Descent)"
                )}
              </span>
              <span className="text-xs font-mono-num font-bold">
                {t('表示ステップ', 'Showing step')}{' '}
                <MathFormula math={`k = ${safeIdx} / ${newtonRecords.length - 1}`} />
              </span>
            </div>
            <div className="p-4">
              <NlpContourPlot
                modelId={modelId}
                theta={model.defaultTheta}
                trajectory={visibleTrajectory}
                activeStepIndex={safeIdx}
                secondaryTrajectory={gdTrail}
                secondaryIsDashed={true}
                ariaLabel={t(
                  'ニュートン法と最急降下法の反復軌跡の比較図',
                  "Comparison of Newton's method and gradient descent trajectories on the contour plot"
                )}
              />
            </div>
          </div>

          {/* ステップkの詳細数式 */}
          {curRec && (
            <div className="app-surface rounded-xl p-4 shadow-sm space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-bold app-text-muted">
                  {t('反復ステップ', 'Iteration')} <MathFormula math={`k = ${curRec.k}`} />{' '}
                  {t('の計算詳細', 'Computation Details')}
                </h3>
                {curRec.domainWarning && (
                  <span className="rounded bg-red-500/15 px-2 py-0.5 text-xs font-bold text-red-700 dark:text-red-300">
                    <MathText
                      text={t(
                        '直線探索なしで次ステップが定義域外 ($x \\le 0$) に到達',
                        'Without line search, the next step leaves the positive domain ($x \\le 0$)'
                      )}
                    />
                  </span>
                )}
              </div>

              <div className="app-surface-subtle rounded-lg p-3 overflow-x-auto text-xs">
                <MathFormula
                  wrap
                  math={`\\mathbf{x}^{(${curRec.k})} = \\begin{pmatrix} ${round4(curRec.x[0])} \\\\ ${round4(curRec.x[1])} \\end{pmatrix},\\quad \\nabla f = \\begin{pmatrix} ${round4(curRec.grad[0])} \\\\ ${round4(curRec.grad[1])} \\end{pmatrix},\\quad H = \\begin{pmatrix} ${round3(curRec.hessian[0][0])} & ${round3(curRec.hessian[0][1])} \\\\ ${round3(curRec.hessian[1][0])} & ${round3(curRec.hessian[1][1])} \\end{pmatrix}`}
                />
                {curRec.nextX && curRec.deltaX && (
                  <MathFormula
                    wrap
                    math={`\\Delta\\mathbf{x}^{(${curRec.k})} = -H^{-1}\\nabla f = \\begin{pmatrix} ${round4(curRec.deltaX[0])} \\\\ ${round4(curRec.deltaX[1])} \\end{pmatrix} \\implies \\mathbf{x}^{(${curRec.k + 1})} = \\begin{pmatrix} ${round4(curRec.nextX[0])} \\\\ ${round4(curRec.nextX[1])} \\end{pmatrix}`}
                  />
                )}
              </div>

              {/* 反復履歴テーブル */}
              <div
                tabIndex={0}
                role="region"
                aria-label={t('反復履歴テーブル', 'Iteration history table')}
                className="overflow-x-auto overscroll-x-contain rounded-lg border border-[var(--border-subtle)]"
              >
                <table className="w-full border-collapse text-xs font-mono-num">
                  <thead>
                    <tr className="app-surface-subtle border-b border-[var(--border-subtle)]">
                      <th scope="col" className="px-2.5 py-1.5 text-left">
                        <MathFormula math="k" />
                      </th>
                      <th scope="col" className="px-2.5 py-1.5 text-right">
                        <MathFormula math="x_1^{(k)}" />
                      </th>
                      <th scope="col" className="px-2.5 py-1.5 text-right">
                        <MathFormula math="x_2^{(k)}" />
                      </th>
                      <th scope="col" className="px-2.5 py-1.5 text-right">
                        <MathFormula math="f(\mathbf{x}^{(k)})" />
                      </th>
                      <th scope="col" className="px-2.5 py-1.5 text-right">
                        <MathFormula math="\|\nabla f(\mathbf{x}^{(k)})\|" />
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)]">
                    {newtonRecords.map((r) => (
                      <tr
                        key={`nr-${r.k}`}
                        className={r.k === safeIdx ? 'bg-blue-500/15 font-bold' : ''}
                      >
                        <td className="px-2 py-1">
                          <button
                            type="button"
                            aria-pressed={r.k === safeIdx}
                            aria-label={t(
                              `反復ステップ ${r.k} を表示`,
                              `Show iteration step ${r.k}`
                            )}
                            onClick={() => setStepIdx(r.k)}
                            className={`rounded px-2.5 py-1 text-xs font-semibold cursor-pointer border ${
                              r.k === safeIdx
                                ? 'bg-blue-700 text-white border-blue-700'
                                : 'app-surface-subtle border-[var(--border-control)] hover:opacity-90'
                            }`}
                          >
                            {r.k}
                          </button>
                        </td>
                        <td className="px-2.5 py-1.5 text-right">{round4(r.x[0])}</td>
                        <td className="px-2.5 py-1.5 text-right">{round4(r.x[1])}</td>
                        <td className="px-2.5 py-1.5 text-right">{round4(r.f)}</td>
                        <td className="px-2.5 py-1.5 text-right">
                          {r.gradNorm < 1e-4 ? r.gradNorm.toExponential(2) : round4(r.gradNorm)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="text-xs app-text-muted">
                {t('現在選択:', 'Starting point:')}{' '}
                <MathFormula math={`\\mathbf{x}^{(0)} = (${round2(x0_1)},\\; ${round2(x0_2)})`} />
                {t(
                  '。ステップ番号ボタンを押して反復を切り替えられます。',
                  '. Click any iteration index button to inspect that step.'
                )}
              </p>
            </div>
          )}
        </div>
      </section>

      {/* 3. 演習パート */}
      <ChapterExercisePanel
        chapterTitle={t(
          '第3章：多変数ニュートン法と反復収束',
          "Chapter 3: Multivariable Newton's Method & Convergence"
        )}
        exercises={exercises}
        completedIds={completedIds}
        onToggleDone={onToggleDone}
        onMarkDone={onMarkDone}
      />
    </div>
  );
};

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
import { ChapterExercisePanel } from '../continuum/ChapterExercisePanel';
import { buildNlpCh3Exercises, type NlpCh3Preset } from './nlpCh3Exercises';
import type { StandardChapterProps } from '../CourseModuleShell';

type NewtonModelId = 'infra-cost' | 'log-quad' | 'quad-convex';
const NEWTON_MODELS: NewtonModelId[] = ['infra-cost', 'log-quad', 'quad-convex'];

export const NlpCh3Newton: React.FC<StandardChapterProps> = ({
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
  const [theta, setTheta] = useState<number>(NLP_MODELS['infra-cost'].defaultTheta);

  const model = NLP_MODELS[modelId];
  const newtonRecords = useMemo(
    () => runNewtonMethod(modelId, [x0_1, x0_2], 7, theta),
    [modelId, x0_1, x0_2, theta]
  );
  const gdTrail = useMemo(
    () => (showGd ? runGradientDescent(modelId, [x0_1, x0_2], 0.08, 18, theta) : undefined),
    [showGd, modelId, x0_1, x0_2, theta]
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
    setTheta(m.defaultTheta);
    setStepIdx(targetStep);
  };

  const exercises = useMemo(
    () =>
      buildNlpCh3Exercises((preset: NlpCh3Preset) => {
        setModelId(preset.modelId);
        setX0_1(preset.init[0]);
        setX0_2(preset.init[1]);
        setTheta(preset.theta ?? NLP_MODELS[preset.modelId].defaultTheta);
        setStepIdx(preset.targetStep);
      }, t),
    [t]
  );

  return (
    <div className="space-y-6">
      {/* 1. 理解パート */}
      <section data-unit-tab-section="notes" className="@container app-surface rounded-xl p-3.5 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2.5">
          <h2 className="text-base sm:text-lg font-bold">
            {t(
              '多変数ニュートン法（2次近似による高速収束）',
              "Multivariable Newton's Method (Quadratic Convergence)"
            )}
          </h2>
          <span className="rounded-md bg-blue-500/15 px-2.5 py-0.5 text-xs font-semibold text-blue-700 dark:text-blue-300 border border-blue-500/30">
            {t('第3章：ニュートン法と収束', "Chapter 3: Newton's Method & Convergence")}
          </span>
        </div>

        <div className="grid grid-cols-1 @2xl:grid-cols-2 gap-3 sm:gap-4 text-sm leading-relaxed">
          <div className="app-surface-subtle rounded-lg p-3 sm:p-4 space-y-2 min-w-0">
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

          <div className="app-surface-subtle rounded-lg p-3 sm:p-4 space-y-2 min-w-0">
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
        <aside className="simulator-controls lg:col-span-5 app-surface rounded-xl p-3.5 sm:p-4 space-y-4">
          <h2 className="text-sm font-bold border-b border-[var(--border-subtle)] pb-2">
            {t(
              'ニュートン反復と最急降下法の軌跡比較',
              "Newton's Method vs. Gradient Descent Trajectories"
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

          <div className="app-surface-subtle rounded-lg p-3 min-w-0">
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
          <div className="app-surface rounded-xl overflow-hidden">
            <div className="app-surface-subtle border-x-0 border-t-0 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-semibold">
                {t(
                  '等高線上の探索軌跡（橙: ニュートン法 ／ 青緑破線: 最急降下法）',
                  "Contour Trajectories (Amber: Newton's Method / Teal Dashed: Gradient Descent)"
                )}
              </span>
              <span className="text-xs font-num font-bold">
                {t('表示ステップ', 'Showing step')}{' '}
                <MathFormula math={`k = ${safeIdx} / ${newtonRecords.length - 1}`} />
              </span>
            </div>
            <div className="p-4">
              <NlpContourPlot
                modelId={modelId}
                theta={theta}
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
            <div className="app-surface rounded-xl p-3.5 sm:p-4 space-y-3">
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

              <div className="app-surface-subtle rounded-lg p-3 min-w-0 text-xs">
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
                className="matrix-table-scroll rounded-lg border border-[var(--border-subtle)]"
              >
                <table className="w-full border-separate border-spacing-0 text-xs font-num">
                  <thead>
                    <tr className="app-surface-subtle [&_th]:border-b [&_th]:border-[var(--border-subtle)]">
                      <th scope="col" className="px-2 py-1.5 sm:px-2.5 text-left whitespace-nowrap">
                        <MathFormula math="k" />
                      </th>
                      <th scope="col" className="px-2 py-1.5 sm:px-2.5 text-right whitespace-nowrap">
                        <MathFormula math="x_1^{(k)}" />
                      </th>
                      <th scope="col" className="px-2 py-1.5 sm:px-2.5 text-right whitespace-nowrap">
                        <MathFormula math="x_2^{(k)}" />
                      </th>
                      <th scope="col" className="px-2 py-1.5 sm:px-2.5 text-right whitespace-nowrap">
                        <MathFormula math="f(\mathbf{x}^{(k)})" />
                      </th>
                      <th scope="col" className="px-2 py-1.5 sm:px-2.5 text-right whitespace-nowrap">
                        <MathFormula math="\|\nabla f(\mathbf{x}^{(k)})\|" />
                      </th>
                    </tr>
                  </thead>
                  <tbody className="[&_tr:not(:last-child)>*]:border-b [&_tr:not(:last-child)>*]:border-[var(--border-subtle)]">
                    {newtonRecords.map((r) => (
                      <tr
                        key={`nr-${r.k}`}
                        className={r.k === safeIdx ? 'is-sticky-active bg-blue-500/15 font-bold' : ''}
                      >
                        <th scope="row" className="px-2 py-1 text-left font-normal whitespace-nowrap">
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
                        </th>
                        <td className="px-2 py-1.5 sm:px-2.5 text-right whitespace-nowrap">{round4(r.x[0])}</td>
                        <td className="px-2 py-1.5 sm:px-2.5 text-right whitespace-nowrap">{round4(r.x[1])}</td>
                        <td className="px-2 py-1.5 sm:px-2.5 text-right whitespace-nowrap">{round4(r.f)}</td>
                        <td className="px-2 py-1.5 sm:px-2.5 text-right whitespace-nowrap">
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

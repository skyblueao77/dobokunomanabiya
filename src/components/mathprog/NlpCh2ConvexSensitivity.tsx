import React, { useMemo, useState } from 'react';
import { useI18n } from '../../utils/i18n';
import {
  NLP_MODELS,
  round2,
  round3,
  round4,
  solveParametricOptimum,
} from '../../utils/mathProgramming';
import { SliderInput } from '../SliderInput';
import { MathFormula } from '../MathFormula';
import { MathText } from '../MathText';
import { SvgMathText } from '../svg/SvgMathText';
import { NlpContourPlot } from './NlpContourPlot';
import { ChapterExercisePanel } from '../continuum/ChapterExercisePanel';
import {
  buildNlpCh2Exercises,
  buildNlpCh2ParametricTemplates,
  type NlpCh2Preset,
} from './nlpCh2Exercises';
import type { StandardChapterProps } from '../CourseModuleShell';

type ParamModelId = 'infra-cost' | 'log-quad';

const CONVEX_PROOF_LATEX: Record<ParamModelId, string> = {
  'infra-cost':
    'D_1 = \\frac{16}{x_1^3} + 2 > 0,\\quad D_2 = \\frac{256}{x_1^3 x_2^3} + \\frac{32}{x_1^3} + \\frac{32}{x_2^3} > 0\\quad (\\forall x_1, x_2 > 0)',
  'log-quad':
    'D_1 = 2\\theta + \\frac{6}{x_1^2} > 0,\\quad D_2 = \\left(2\\theta + \\frac{6}{x_1^2}\\right)\\left(4 + \\frac{2}{x_2^2}\\right) - 1 > 8\\theta - 1 > 0\\quad (\\theta > 0.25,\\; x_1,x_2 > 0)',
};

export const NlpCh2ConvexSensitivity: React.FC<StandardChapterProps> = ({
  completedIds,
  onToggleDone,
  onMarkDone,
}) => {
  const { isEn, t } = useI18n();
  const [modelId, setModelId] = useState<ParamModelId>('infra-cost');
  const [theta, setTheta] = useState<number>(NLP_MODELS['infra-cost'].defaultTheta);

  const model = NLP_MODELS[modelId];
  const optRes = useMemo(() => solveParametricOptimum(modelId, theta), [modelId, theta]);

  // θ スイープによる最適解軌跡と最適値曲線 F*(θ)
  const sweepData = useMemo(() => {
    const pts: { th: number; xStar: [number, number]; fStar: number }[] = [];
    const steps = 20;
    for (let i = 0; i <= steps; i++) {
      const th = model.thetaMin + ((model.thetaMax - model.thetaMin) * i) / steps;
      const res = solveParametricOptimum(modelId, th);
      pts.push({ th, xStar: res.xStar, fStar: res.fStar });
    }
    return pts;
  }, [modelId, model.thetaMin, model.thetaMax]);

  const selectModel = (id: ParamModelId, customTheta?: number) => {
    setModelId(id);
    setTheta(customTheta ?? NLP_MODELS[id].defaultTheta);
  };

  const exercises = useMemo(
    () =>
      buildNlpCh2Exercises((preset: NlpCh2Preset) => {
        setModelId(preset.modelId);
        setTheta(preset.theta);
      }, t),
    [t]
  );
  const parametricTemplates = useMemo(
    () =>
      buildNlpCh2ParametricTemplates((preset: NlpCh2Preset) => {
        setModelId(preset.modelId);
        setTheta(preset.theta);
      }, t),
    [t]
  );

  // F*(θ) + 包絡線接線 SVG 座標
  const cw = 460;
  const ch = 200;
  const padL = 48;
  const padR = 20;
  const padT = 16;
  const padB = 32;
  const pW = cw - padL - padR;
  const pH = ch - padT - padB;
  const thMin = model.thetaMin;
  const thMax = model.thetaMax;
  const fVals = sweepData.map((p) => p.fStar);
  const fMin = Math.min(...fVals) - 1;
  const fMax = Math.max(...fVals) + 1;
  const toCx = (th: number) => padL + ((th - thMin) / Math.max(1e-6, thMax - thMin)) * pW;
  const toCy = (f: number) => padT + pH - ((f - fMin) / Math.max(1e-6, fMax - fMin)) * pH;

  const curvePath = sweepData
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${toCx(p.th).toFixed(1)} ${toCy(p.fStar).toFixed(1)}`)
    .join(' ');
  const tanSpan = (thMax - thMin) * 0.28;
  const t1 = Math.max(thMin, theta - tanSpan);
  const t2 = Math.min(thMax, theta + tanSpan);
  const tanY1 = optRes.fStar + optRes.dFDtheta * (t1 - theta);
  const tanY2 = optRes.fStar + optRes.dFDtheta * (t2 - theta);

  return (
    <div className="space-y-6">
      {/* 1. 理解パート */}
      <section data-unit-tab-section="notes" className="app-surface rounded-xl p-3.5 sm:p-5 space-y-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2.5">
          <h2 className="text-base sm:text-lg font-bold">
            {t(
              '1. 理解：狭義凸関数の一意大域最適性・陰関数定理と包絡線定理',
              '1. Understand: Strict Convexity, Implicit Function Theorem & Envelope Theorem'
            )}
          </h2>
          <span className="rounded-md bg-blue-500/15 px-2.5 py-0.5 text-xs font-semibold text-blue-700 dark:text-blue-300 border border-blue-500/30">
            {t('第2章：狭義凸性と感度分析', 'Chapter 2: Strict Convexity & Sensitivity')}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4 text-sm leading-relaxed">
          <div className="app-surface-subtle rounded-lg p-3 sm:p-4 space-y-2 min-w-0">
            <h3 className="font-bold text-sm">
              {t(
                '① 狭義凸性と大域的最小点の一意性',
                '1. Strict Convexity & Unique Global Optimum'
              )}
            </h3>
            <p className="text-xs app-text-muted">
              {isEn ? (
                <>
                  If the Hessian <MathFormula math="H(\mathbf{x})" /> is positive definite (<MathFormula math="D_1 > 0, D_2 > 0" />) everywhere on a convex domain, the objective is <strong>strictly convex</strong>, and any point with <MathFormula math="\nabla f(\mathbf{x}^*) = \mathbf{0}" /> is the <strong>unique global minimum</strong>.
                </>
              ) : (
                <>
                  定義域全域でヘッセ行列 <MathFormula math="H(\mathbf{x})" /> が正定値（<MathFormula math="D_1 > 0, D_2 > 0" />）ならば関数は<strong>狭義凸</strong>であり、<MathFormula math="\nabla f(\mathbf{x}^*) = \mathbf{0}" /> を満たす点は<strong>ただ1つの大域的最小点</strong>になります。
                </>
              )}
            </p>
          </div>

          <div className="app-surface-subtle rounded-lg p-3 sm:p-4 space-y-2 min-w-0">
            <h3 className="font-bold text-sm">
              {t('② 陰関数定理による解の感度', '2. Solution Sensitivity')} <MathFormula math="d\mathbf{x}^*/d\theta" />
            </h3>
            <p className="text-xs app-text-muted">
              {isEn ? (
                <>
                  Differentiating <MathFormula math="\nabla f(\mathbf{x}^*(\theta); \theta) = \mathbf{0}" /> with respect to parameter <MathFormula math="\theta" /> yields a linear system for the optimizer&apos;s sensitivity vector.
                </>
              ) : (
                <>
                  パラメータ <MathFormula math="\theta" /> を含む一階条件 <MathFormula math="\nabla f(\mathbf{x}^*(\theta); \theta) = \mathbf{0}" /> の両辺を <MathFormula math="\theta" /> で全微分すると、感度ベクトルに関する線形連立方程式が得られます。
                </>
              )}
            </p>
            <MathFormula wrap math={`H(\\mathbf{x}^*;\\theta)\\frac{d\\mathbf{x}^*}{d\\theta} = -\\frac{\\partial \\nabla f}{\\partial\\theta}`} />
          </div>

          <div className="app-surface-subtle rounded-lg p-3 sm:p-4 space-y-2 min-w-0">
            <h3 className="font-bold text-sm">
              {t('③ 包絡線定理（Envelope Theorem）', '3. Envelope Theorem')}
            </h3>
            <p className="text-xs app-text-muted">
              {isEn ? (
                <>
                  For the optimal value function <MathFormula math="F^*(\theta) = f(\mathbf{x}^*(\theta);\theta)" />, <MathFormula math="\nabla f(\mathbf{x}^*)=\mathbf{0}" /> cancels the <MathFormula math="d\mathbf{x}^*/d\theta" /> terms, so partial differentiation alone gives the slope!
                </>
              ) : (
                <>
                  最適値関数 <MathFormula math="F^*(\theta) = f(\mathbf{x}^*(\theta);\theta)" /> の微分では、<MathFormula math="\nabla f(\mathbf{x}^*)=\mathbf{0}" /> のおかげで <MathFormula math="d\mathbf{x}^*/d\theta" /> を求めなくても直接偏微分だけで傾きが求まります！
                </>
              )}
            </p>
            <MathFormula wrap math={`\\frac{dF^*}{d\\theta} = \\frac{\\partial f}{\\partial\\theta}(\\mathbf{x}^*(\\theta);\\theta)`} />
          </div>
        </div>

        <p className="text-xs app-text-muted border-t border-[var(--border-subtle)] pt-3">
          {isEn ? (
            <>
              Note: Sensitivities from the Implicit Function and Envelope theorems provide{' '}
              <strong>local first-order approximations</strong> around the current point. Large
              parameter shifts, inequality constraints, nonconvexity, or uncertainty in real civil
              engineering designs require separate global checks.
            </>
          ) : (
            <>
              ※ 注意：陰関数定理・包絡線定理が与える感度は現在点まわりの
              <strong>局所的な1次近似</strong>
              であり、パラメータの大幅変化時や実務の土木計画に存在する
              <strong>不等式制約・非凸性・不確実性</strong>
              がある場合には成立条件や大域挙動を別途検証する必要があります。
            </>
          )}
        </p>
      </section>

      {/* 2. 想像パート */}
      <section className="simulator-grid grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
        <aside className="simulator-controls lg:col-span-5 app-surface rounded-xl p-3.5 sm:p-4 space-y-4 shadow-sm">
          <h2 className="text-sm font-bold border-b border-[var(--border-subtle)] pb-2">
            <MathText
              text={t(
                '2. 想像：パラメータ $\\theta$ の変化と感度・包絡線定理',
                '2. Imagine: Parameter $\\theta$ Sensitivity & Envelope Theorem'
              )}
            />
          </h2>

          <div className="flex flex-col gap-1.5">
            {(['infra-cost', 'log-quad'] as ParamModelId[]).map((id) => (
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

          <div className="app-surface-subtle rounded-lg p-3 min-w-0 space-y-1.5">
            <MathFormula wrap math={model.formulaLatex} />
            <div className="text-xs font-bold text-emerald-700 dark:text-emerald-300">
              {t(
                '定義域全域で狭義凸となる根拠（シルベスター判定）：',
                'Proof of global strict convexity (Sylvester criterion):'
              )}
            </div>
            <MathFormula wrap math={CONVEX_PROOF_LATEX[modelId]} />
          </div>

          <SliderInput
            label={t('コスト・重みパラメータ', 'Cost / Weight Parameter')}
            symbol="θ"
            symbolTex="\theta"
            unit=""
            value={theta}
            min={model.thetaMin}
            max={model.thetaMax}
            step={model.thetaStep}
            onChange={setTheta}
          />

          {/* 陰関数定理と包絡線定理の数値パネル */}
          <div className="app-surface-subtle rounded-lg p-3.5 space-y-2 text-xs font-mono-num">
            <div>
              {t('最適解', 'Optimum')}{' '}
              <MathFormula
                math={`\\mathbf{x}^*(\\theta) = (${round4(optRes.xStar[0])},\\; ${round4(optRes.xStar[1])})`}
              />{' '}
              {t('／', '/')} <MathFormula math={`F^*(\\theta) = ${round4(optRes.fStar)}`} />
            </div>
            <div className="border-t border-[var(--border-subtle)] pt-2">
              <div className="font-bold text-blue-700 dark:text-blue-300 mb-1">
                {t(
                  '陰関数定理の連立方程式と解（感度）：',
                  'Implicit Function Theorem system & sensitivity:'
                )}
              </div>
              <MathFormula
                wrap
                math={`\\begin{pmatrix} ${round3(optRes.hessianAtOpt[0][0])} & ${round3(optRes.hessianAtOpt[0][1])} \\\\ ${round3(optRes.hessianAtOpt[1][0])} & ${round3(optRes.hessianAtOpt[1][1])} \\end{pmatrix}\\begin{pmatrix} dx_1^*/d\\theta \\\\ dx_2^*/d\\theta \\end{pmatrix} = \\begin{pmatrix} ${round3(-optRes.dGradDtheta[0])} \\\\ ${round3(-optRes.dGradDtheta[1])} \\end{pmatrix} \\implies \\begin{pmatrix} ${round4(optRes.dxDtheta[0])} \\\\ ${round4(optRes.dxDtheta[1])} \\end{pmatrix}`}
              />
            </div>
            <div className="border-t border-[var(--border-subtle)] pt-2">
              <span className="font-bold text-emerald-700 dark:text-emerald-300">
                {t('包絡線定理', 'Envelope Theorem')}{' '}
                <MathFormula
                  math={`\\frac{dF^*}{d\\theta} = \\frac{\\partial f}{\\partial\\theta} = ${round4(optRes.dFDtheta)}`}
                />
              </span>
            </div>
          </div>
        </aside>

        <div className="lg:col-span-7 space-y-4">
          {/* 1. 等高線＋最適解軌跡 */}
          <div className="app-surface rounded-xl overflow-hidden shadow-sm">
            <div className="app-surface-subtle border-x-0 border-t-0 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-semibold">
                <MathText
                  text={t(
                    '$\\theta$ による等高線の変化と最適解軌跡 $\\mathbf{x}^*(\\theta)$（青緑の線）',
                    'Contours & Optimal Solution Locus $\\mathbf{x}^*(\\theta)$ (Teal Curve) vs. $\\theta$'
                  )}
                />
              </span>
            </div>
            <div className="p-4">
              <NlpContourPlot
                modelId={modelId}
                theta={theta}
                highlightOptimum={optRes.xStar}
                secondaryTrajectory={sweepData.map((p) => p.xStar)}
                secondaryIsDashed={false}
                ariaLabel={t(
                  'パラメータθに対する等高線と最適解軌跡',
                  'Contour plot showing how the optimal point moves with parameter theta'
                )}
              />
            </div>
          </div>

          {/* 2. F*(θ) と接線（包絡線定理） */}
          <div className="app-surface rounded-xl overflow-hidden shadow-sm">
            <div className="app-surface-subtle border-x-0 border-t-0 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-semibold">
                <MathText
                  text={t(
                    `最適値関数 $F^*(\\theta)$ と包絡線定理の接線（傾き $= ${round3(optRes.dFDtheta)}$）`,
                    `Optimal Value $F^*(\\theta)$ & Envelope Tangent (Slope $= ${round3(optRes.dFDtheta)}$)`
                  )}
                />
              </span>
            </div>
            <div className="p-4 flex flex-col items-center">
              <svg
                viewBox={`0 0 ${cw} ${ch}`}
                className="w-full max-w-[460px] h-auto select-none"
                role="img"
                aria-label={t(
                  '最適値関数F*(θ)と現在θにおける接線',
                  'Optimal value curve F*(theta) and Envelope Theorem tangent line at current theta'
                )}
              >
                <line x1={padL} y1={padT + pH} x2={padL + pW} y2={padT + pH} stroke="currentColor" strokeOpacity="0.6" />
                <line x1={padL} y1={padT} x2={padL} y2={padT + pH} stroke="currentColor" strokeOpacity="0.6" />
                <path d={curvePath} fill="none" stroke="var(--diagram-blue)" strokeWidth="2.4" />
                <line
                  x1={toCx(t1)}
                  y1={toCy(tanY1)}
                  x2={toCx(t2)}
                  y2={toCy(tanY2)}
                  stroke="var(--diagram-amber)"
                  strokeWidth="2.2"
                  strokeDasharray="5 3"
                />
                <circle
                  cx={toCx(theta)}
                  cy={toCy(optRes.fStar)}
                  r="5.5"
                  fill="var(--diagram-emerald)"
                  stroke="var(--diagram-halo)"
                  strokeWidth="2"
                />
                <text x={padL + pW} y={padT + pH + 22} textAnchor="end" className="text-xs font-bold fill-current font-mono-num">
                  θ = {round2(theta)}
                </text>
                <SvgMathText
                  x={padL + 6}
                  y={padT + 14}
                  text="F^*(θ)"
                  className="text-xs font-bold fill-current"
                />
              </svg>
            </div>
          </div>
        </div>
      </section>

      {/* 3. 演習パート */}
      <ChapterExercisePanel
        chapterTitle={t(
          '第2章：狭義凸性とパラメータ感度分析・包絡線定理',
          'Chapter 2: Strict Convexity, Sensitivity Analysis & Envelope Theorem'
        )}
        exercises={exercises}
        parametricTemplates={parametricTemplates}
        completedIds={completedIds}
        onToggleDone={onToggleDone}
        onMarkDone={onMarkDone}
      />
    </div>
  );
};

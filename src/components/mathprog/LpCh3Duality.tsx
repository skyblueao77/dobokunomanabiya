import React, { useMemo, useState } from 'react';
import {
  buildDualSummary,
  evaluateComplementarySlackness,
  formatRational,
  formatRationalLatex,
  round3,
  runSimplexSteps,
  type SimplexProblemInput,
} from '../../utils/mathProgramming';
import { SliderInput } from '../SliderInput';
import { MathFormula } from '../MathFormula';
import { MathText } from '../MathText';
import { SimplexTableauView } from './SimplexTableauView';
import { ChapterExercisePanel } from '../continuum/ChapterExercisePanel';
import {
  buildLpCh3Exercises,
  buildLpCh3ParametricTemplates,
  type LpCh3Preset,
} from './lpCh3Exercises';
import { useI18n, type TranslateFn } from '../../utils/i18n';
import type { StandardChapterProps } from '../CourseModuleShell';

function formatDualTextTokens(src: string): string {
  return src.replace(
    /×\s*([xy])(\d+)/g,
    (_, sym: string, idx: string) => `$\\times ${sym}_{${idx}}$`
  );
}

type DualPresetId = 'standard-3var' | 'concrete-mix' | 'soil-stabilizer';

interface DualPreset {
  id: DualPresetId;
  title: string;
  primalLatex: string;
  dualLatex: string;
  problem: SimplexProblemInput;
  unitLabel: string;
}

function getDualPresets(t: TranslateFn): Record<DualPresetId, DualPreset> {
  return {
    'standard-3var': {
      id: 'standard-3var',
      title: t(
        '① 建設資材3品目の利益最大化（最大型 → 最小型）',
        '1. 3 Construction Materials (Max Primal -> Min Dual)'
      ),
      primalLatex:
        '\\max_{x}\\; 5x_1 + 3x_2 + 7x_3 \\quad\\text{s.t. } 2x_1 + x_2 + 2x_3 \\le 24,\\; x_1 + 2x_2 + 3x_3 \\le 30,\\; x \\ge 0',
      dualLatex:
        '\\min_{y}\\; 24y_1 + 30y_2 \\quad\\text{s.t. } 2y_1 + y_2 \\ge 5,\\; y_1 + 2y_2 \\ge 3,\\; 2y_1 + 3y_2 \\ge 7,\\; y \\ge 0',
      problem: {
        sense: 'max',
        c: [5, 3, 7],
        constraints: [
          { a: [2, 1, 2], op: '<=', b: 24 },
          { a: [1, 2, 3], op: '<=', b: 30 },
        ],
        varNames: ['x1', 'x2', 'x3'],
      },
      unitLabel: '',
    },
    'concrete-mix': {
      id: 'concrete-mix',
      title: t(
        '② コンクリート二次製品の生産配分（3制約）',
        '2. Precast Concrete Mix (3 Constraints)'
      ),
      primalLatex:
        '\\max_{x}\\; 5x_1 + 4x_2 \\quad\\text{s.t. } 2x_1 + x_2 \\le 18,\\; x_1 + 2x_2 \\le 18,\\; x_1 \\le 7,\\; x \\ge 0',
      dualLatex:
        '\\min_{y}\\; 18y_1 + 18y_2 + 7y_3 \\quad\\text{s.t. } 2y_1 + y_2 + y_3 \\ge 5,\\; y_1 + 2y_2 \\ge 4,\\; y \\ge 0',
      problem: {
        sense: 'max',
        c: [5, 4],
        constraints: [
          { a: [2, 1], op: '<=', b: 18 },
          { a: [1, 2], op: '<=', b: 18 },
          { a: [1, 0], op: '<=', b: 7 },
        ],
        varNames: ['x1', 'x2'],
      },
      unitLabel: t('百万円', 'M JPY'),
    },
    'soil-stabilizer': {
      id: 'soil-stabilizer',
      title: t(
        '③ 軟弱地盤改良固化材の配合（最小型 → 最大型）',
        '3. Soil Stabilizer Blending (Min Primal -> Max Dual)'
      ),
      primalLatex:
        '\\min_{x}\\; 4x_1 + 5x_2 \\quad\\text{s.t. } 3x_1 + x_2 \\ge 9,\\; x_1 + 2x_2 \\ge 8,\\; x_2 \\ge 1,\\; x \\ge 0',
      dualLatex:
        '\\max_{y}\\; 9y_1 + 8y_2 + y_3 \\quad\\text{s.t. } 3y_1 + y_2 \\le 4,\\; y_1 + 2y_2 + y_3 \\le 5,\\; y \\ge 0',
      problem: {
        sense: 'min',
        c: [4, 5],
        constraints: [
          { a: [3, 1], op: '>=', b: 9 },
          { a: [1, 2], op: '>=', b: 8 },
          { a: [0, 1], op: '>=', b: 1 },
        ],
        varNames: ['x1', 'x2'],
      },
      unitLabel: t('万円', '10k JPY'),
    },
  };
}

export const LpCh3Duality: React.FC<StandardChapterProps> = ({
  completedIds,
  onToggleDone,
  onMarkDone,
}) => {
  const { isEn, locale, t } = useI18n();
  const presets = useMemo(() => getDualPresets(t), [t]);
  const [presetId, setPresetId] = useState<DualPresetId>('standard-3var');
  const [selectedConstraint, setSelectedConstraint] = useState(0);
  const [deltaB, setDeltaB] = useState(1);

  const preset = presets[presetId];
  const sim = useMemo(() => runSimplexSteps(preset.problem, locale), [preset, locale]);
  const optStep = sim.steps[sim.steps.length - 1];
  const dualSummary = useMemo(() => buildDualSummary(preset.problem), [preset]);
  const csRows = useMemo(
    () => evaluateComplementarySlackness(preset.problem, sim.primalSolution, sim.dualSolution, locale),
    [preset, sim.primalSolution, sim.dualSolution, locale]
  );

  const selectPreset = (id: DualPresetId) => {
    setPresetId(id);
    setSelectedConstraint(0);
    setDeltaB(1);
  };

  const safeConIdx = Math.min(selectedConstraint, preset.problem.constraints.length - 1);
  const shadowPrice = sim.dualSolution[safeConIdx] ?? 0;
  const predictedDeltaOpt = shadowPrice * deltaB;
  const baseOpt = sim.optimalObjective ?? 0;
  const predictedNewOpt = baseOpt + predictedDeltaOpt;

  const exercises = useMemo(
    () =>
      buildLpCh3Exercises((p: LpCh3Preset) => {
        setPresetId(p.presetId);
        setSelectedConstraint(p.selectedConstraint ?? 0);
        setDeltaB(p.deltaB ?? 1);
      }, t),
    [t]
  );
  const parametricTemplates = useMemo(
    () =>
      buildLpCh3ParametricTemplates((p: LpCh3Preset) => {
        setPresetId(p.presetId);
        setSelectedConstraint(p.selectedConstraint ?? 0);
        setDeltaB(p.deltaB ?? 1);
      }, t),
    [t]
  );

  return (
    <div className="space-y-6">
      {/* 1. 理解パート */}
      <section data-unit-tab-section="notes" className="app-surface rounded-xl p-3.5 sm:p-5 space-y-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2.5">
          <h2 className="text-base sm:text-lg font-bold">
            {t(
              '1. 理解：双対問題・強双対定理・相補性条件とシャドー・プライス',
              '1. Understand: Duality, Strong Duality, Complementary Slackness & Shadow Prices'
            )}
          </h2>
          <span className="rounded-md bg-blue-500/15 px-2.5 py-0.5 text-xs font-semibold text-blue-700 dark:text-blue-300 border border-blue-500/30">
            {t('第3章：双対理論と相補性条件', 'Ch. 3: Duality & Complementarity')}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4 text-sm leading-relaxed">
          <div className="app-surface-subtle rounded-lg p-3 sm:p-4 space-y-2 min-w-0">
            <h3 className="font-bold text-sm">
              {t('① 主問題と双対問題の対応', '1. Primal-Dual Correspondence')}
            </h3>
            <p className="text-xs app-text-muted">
              {isEn ? (
                <>
                  Transposing the constraint matrix of the primal (<MathFormula math="\max \mathbf{c}^T\mathbf{x},\ A\mathbf{x}\le\mathbf{b}" />) and swapping <MathFormula math="\mathbf{c}" /> and <MathFormula math="\mathbf{b}" /> yields the dual <MathFormula math="\min \mathbf{b}^T\mathbf{y},\ A^T\mathbf{y}\ge\mathbf{c}" />. When finite optima exist, both share the exact same optimal value (<strong>Strong Duality</strong>).
                </>
              ) : (
                <>
                  主問題（<MathFormula math="\max \mathbf{c}^T\mathbf{x},\ A\mathbf{x}\le\mathbf{b}" />）の係数行列を転置し、目的係数 <MathFormula math="\mathbf{c}" /> と右辺 <MathFormula math="\mathbf{b}" /> を入れ替えた <MathFormula math="\min \mathbf{b}^T\mathbf{y},\ A^T\mathbf{y}\ge\mathbf{c}" /> が双対問題です。最適値が存在すれば両者は必ず一致します（<strong>強双対定理</strong>）。
                </>
              )}
            </p>
          </div>

          <div className="app-surface-subtle rounded-lg p-3 sm:p-4 space-y-2 min-w-0">
            <h3 className="font-bold text-sm">
              {t('② 相補性条件（K.K.T.の原型）', '2. Complementary Slackness (KKT Prototype)')}
            </h3>
            <p className="text-xs app-text-muted">
              {isEn ? (
                <>
                  If a primal constraint has positive slack (<MathFormula math="&gt;0" />), its dual variable must equal <MathFormula math="0" />. Conversely, if <MathFormula math="y_i^* &gt; 0" />, primal constraint <MathFormula math="i" /> is tight at equality.
                </>
              ) : (
                <>
                  主制約に余裕（スラック <MathFormula math=">0" />）があれば、対応する双対変数は必ず <MathFormula math="0" />。逆に双対変数 <MathFormula math="y_i^* > 0" /> なら主制約 <MathFormula math="i" /> は等号でギリギリ成立します。
                </>
              )}
            </p>
            <MathFormula
              wrap
              math={t(
                `(\\text{主制約余裕}_i) \\cdot y_i^* = 0,\\quad (\\text{双対余裕}_j) \\cdot x_j^* = 0`,
                `(\\text{Primal slack}_i) \\cdot y_i^* = 0,\\quad (\\text{Dual slack}_j) \\cdot x_j^* = 0`
              )}
            />
          </div>

          <div className="app-surface-subtle rounded-lg p-3 sm:p-4 space-y-2 min-w-0">
            <h3 className="font-bold text-sm">
              {t('③ タブローからの読取と潜在価格', '3. Reading Shadow Prices from Tableau')}
            </h3>
            <p className="text-xs app-text-muted">
              {isEn ? (
                <>
                  In the optimal simplex tableau, the <strong><MathFormula math="z" />-row coefficient in slack column <MathFormula math="s_i" /></strong> directly gives the dual optimum <MathFormula math="y_i^*" /> (the marginal value or shadow price per unit increase in RHS <MathFormula math="b_i" />). Note: under <strong>degeneracy</strong>, left and right directional rates can differ.
                </>
              ) : (
                <>
                  主問題をシンプレックス法で解いた<strong>最適タブローの <MathFormula math="z" /> 行におけるスラック列 <MathFormula math="s_i" /> の係数</strong>がそのまま双対最適解 <MathFormula math="y_i^*" />（＝制約右辺を1増やしたときの最適値変化率・シャドー・プライス）になります。なお、主問題が<strong>退化</strong>（基底変数が0を含む状態）している場合、双対解やシャドー・プライスが一意に定まらず、増加側と減少側で変化率が異なる点に注意が必要です。
                </>
              )}
            </p>
          </div>
        </div>
      </section>

      {/* 2. 想像パート */}
      <section className="app-surface rounded-xl p-3.5 sm:p-5 space-y-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2.5">
          <h2 className="text-sm sm:text-base font-bold">
            {t('2. 想像：主問題・双対問題・相補性条件の連動検証', '2. Imagine: Primal, Dual & Complementary Slackness Verifier')}
          </h2>
          <span className="text-xs font-mono-num app-surface-subtle rounded px-2.5 py-1 font-semibold">
            {t('最適値一致', 'Strong Duality')}
            {t('：', ': ')}
            {formatRational(baseOpt)} {preset.unitLabel} ={' '}
            {formatRational(
              dualSummary.dualObjectiveCoeffs.reduce(
                (acc, bVal, i) => acc + bVal * (sim.dualSolution[i] ?? 0),
                0
              )
            )}{' '}
            {preset.unitLabel}
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          {(Object.keys(presets) as DualPresetId[]).map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => selectPreset(id)}
              className={`rounded-lg px-3 py-2 text-xs font-semibold border cursor-pointer transition-colors ${
                presetId === id
                  ? 'bg-blue-700 text-white border-blue-700'
                  : 'app-surface-subtle border-[var(--border-control)]'
              }`}
            >
              {presets[id].title}
            </button>
          ))}
        </div>

        <div className="@container">
          <div className="grid grid-cols-1 @2xl:grid-cols-2 gap-3 sm:gap-4">
            <div className="app-surface-subtle rounded-lg p-3 sm:p-3.5 min-w-0 space-y-1">
              <div className="text-xs font-bold text-blue-700 dark:text-blue-300">
                {t('主問題 (Primal) — 解', 'Primal Problem — Opt.')}: ({sim.primalSolution.map((v) => formatRational(v)).join(', ')})
              </div>
              <MathFormula wrap math={preset.primalLatex} />
            </div>
            <div className="app-surface-subtle rounded-lg p-3 sm:p-3.5 min-w-0 space-y-1">
              <div className="text-xs font-bold text-emerald-700 dark:text-emerald-300">
                {t('双対問題 (Dual) — 解', 'Dual Problem — Opt.')}: ({sim.dualSolution.map((v) => formatRational(v)).join(', ')})
              </div>
              <MathFormula wrap math={preset.dualLatex} />
            </div>
          </div>
        </div>

        {/* 最適タブローとスラック列ハイライト */}
        <div className="space-y-2">
          <div className="text-xs font-bold app-text-muted">
            <MathText
              text={t(
                '主問題の最適タブロー（緑色のスラック／余剰列の $z$ 行が双対最適解 $y^*$ に一致）',
                'Optimal Primal Tableau (green slack/surplus $z$-row values equal dual optimum $y^*$)'
              )}
            />
          </div>
          <SimplexTableauView
            step={optStep}
            highlightCols={sim.constraintVarCols.filter((c) => c >= 0)}
            caption={t('主問題の最適タブローと双対最適解の対応', 'Optimal Primal Tableau & Dual Correspondence')}
          />
        </div>

        <div className="simulator-grid grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* 相補性条件テーブル */}
          <div
            tabIndex={0}
            role="region"
            aria-label={t('相補性条件テーブル', 'Complementary Slackness Table')}
            className="lg:col-span-7 min-w-0 matrix-table-scroll rounded-lg border border-[var(--border-subtle)]"
          >
            <table className="w-full border-separate border-spacing-0 text-xs font-mono-num">
              <thead>
                <tr className="app-surface-subtle [&_th]:border-b [&_th]:border-[var(--border-subtle)]">
                  <th scope="col" className="px-2 py-1.5 sm:px-3 sm:py-2 text-left whitespace-nowrap">
                    {t('相補性条件チェック', 'Condition')}
                  </th>
                  <th scope="col" className="px-2 py-1.5 sm:px-3 sm:py-2 text-right whitespace-nowrap">
                    {t('制約余裕', 'Slack')}
                  </th>
                  <th scope="col" className="px-2 py-1.5 sm:px-3 sm:py-2 text-right whitespace-nowrap">
                    {t('乗数', 'Mult.')}
                  </th>
                  <th scope="col" className="px-2 py-1.5 sm:px-3 sm:py-2 text-right whitespace-nowrap">
                    {t('積', 'Prod.')}
                  </th>
                  <th scope="col" className="px-2 py-1.5 sm:px-3 sm:py-2 text-center whitespace-nowrap">
                    {t('判定', 'Status')}
                  </th>
                </tr>
              </thead>
              <tbody className="[&_tr:not(:last-child)>*]:border-b [&_tr:not(:last-child)>*]:border-[var(--border-subtle)]">
                {csRows.map((row, idx) => (
                  <tr key={`cs-${idx}`}>
                    <th scope="row" className="px-2 py-1.5 sm:px-3 sm:py-2 text-left font-medium whitespace-nowrap">
                      <MathText text={formatDualTextTokens(row.label)} />
                    </th>
                    <td className="px-2 py-1.5 sm:px-3 sm:py-2 text-right whitespace-nowrap">{formatRational(row.slackValue)}</td>
                    <td className="px-2 py-1.5 sm:px-3 sm:py-2 text-right whitespace-nowrap">{formatRational(row.multiplierValue)}</td>
                    <td className="px-2 py-1.5 sm:px-3 sm:py-2 text-right font-bold whitespace-nowrap">{round3(row.product)}</td>
                    <td className="px-2 py-1.5 sm:px-3 sm:py-2 text-center whitespace-nowrap">
                      <span
                        className={`inline-block rounded px-1.5 py-0.5 font-semibold ${
                          row.isSatisfied
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                            : 'bg-red-500/15 text-red-700 dark:text-red-300'
                        }`}
                      >
                        {row.isSatisfied ? <MathText text={t('成立 ($=0$)', 'OK ($=0$)')} /> : t('不一致', 'Mismatch')}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* 微小変化Δb予測パネル */}
          <div className="lg:col-span-5 app-surface-subtle rounded-lg p-4 space-y-3">
            <h3 className="text-xs font-bold">
              <MathText
                text={t(
                  'シャドー・プライスによる微小変化予測 ($\\Delta b$)',
                  'Marginal Change Forecast via Shadow Price ($\\Delta b$)'
                )}
              />
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {preset.problem.constraints.map((_, idx) => (
                <button
                  key={`con-btn-${idx}`}
                  type="button"
                  onClick={() => setSelectedConstraint(idx)}
                  className={`rounded px-2.5 py-1 text-xs font-semibold border cursor-pointer ${
                    safeConIdx === idx
                      ? 'bg-blue-700 text-white border-blue-700'
                      : 'app-surface border-[var(--border-control)]'
                  }`}
                >
                  <MathText
                    text={t(
                      `制約 ${idx + 1} ($y_{${idx + 1}}^* = ${formatRationalLatex(sim.dualSolution[idx] ?? 0)}$)`,
                      `Const. ${idx + 1} ($y_{${idx + 1}}^* = ${formatRationalLatex(sim.dualSolution[idx] ?? 0)}$)`
                    )}
                  />
                </button>
              ))}
            </div>

            <SliderInput
              label={t(`第${safeConIdx + 1}制約 右辺の変化量`, `Constraint ${safeConIdx + 1} RHS change`)}
              symbol="Δb"
              symbolTex="\Delta b"
              unit=""
              value={deltaB}
              min={-2}
              max={2}
              step={0.5}
              onChange={setDeltaB}
            />

            <div className="app-surface rounded-md p-3 text-xs space-y-1 font-mono-num">
              <MathFormula
                wrap
                math={`\\Delta ${preset.problem.sense === 'max' ? 'z' : 'w'}^* \\approx y_{${safeConIdx + 1}}^* \\cdot \\Delta b = ${formatRationalLatex(shadowPrice)} \\times (${deltaB}) = ${round3(predictedDeltaOpt)}`}
              />
              <p className="app-text-muted">
                {t('予測最適値', 'Forecast opt.')}
                {t('：', ': ')}
                {formatRational(baseOpt)} + ({round3(predictedDeltaOpt)}) ={' '}
                <strong className="text-[var(--text-primary)]">
                  {round3(predictedNewOpt)} {preset.unitLabel}
                </strong>
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 3. 演習パート */}
      <ChapterExercisePanel
        chapterTitle={t('第3章：双対理論と相補性条件・シャドー・プライス', 'Ch. 3: Duality, Complementary Slackness & Shadow Prices')}
        exercises={exercises}
        parametricTemplates={parametricTemplates}
        completedIds={completedIds}
        onToggleDone={onToggleDone}
        onMarkDone={onMarkDone}
      />
    </div>
  );
};

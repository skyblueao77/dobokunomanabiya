import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, RotateCcw, SkipForward } from 'lucide-react';
import {
  formatRational,
  formatRationalLatex,
  runGaussJordanCustomOrder,
  runSimplexSteps,
  type SimplexProblemInput,
} from '../../utils/mathProgramming';
import { MathFormula } from '../MathFormula';
import { MathText } from '../MathText';
import { SimplexTableauView } from './SimplexTableauView';
import { ChapterExercisePanel, type ContinuumExercise } from '../continuum/ChapterExercisePanel';
import { useI18n, type TranslateFn } from '../../utils/i18n';

function formatSimplexTextTokens(src: string): string {
  return src
    .replace(/\[A \| b\]/g, '$[A \\mid b]$')
    .replace(/\b([xsav])(\d+)\b/g, (_, sym: string, idx: string) => `$${sym}_{${idx}}$`);
}

interface LpCh2Props {
  completedIds: string[];
  onToggleDone: (id: string) => void;
  onMarkDone: (id: string) => void;
}

type SimplexPresetId = 'standard-3var' | 'neg-coeff' | 'two-phase';

interface SimplexPreset {
  id: SimplexPresetId;
  title: string;
  description: string;
  primalLatex: string;
  standardFormLatex: string;
  problem: SimplexProblemInput;
}

function getSimplexPresets(t: TranslateFn): Record<SimplexPresetId, SimplexPreset> {
  return {
    'standard-3var': {
      id: 'standard-3var',
      title: t(
        '① 建設資材3品目の利益最大化（標準形）',
        '1. Profit Maximization for 3 Construction Materials (Standard Form)'
      ),
      description: t(
        'すべての制約が「$\\le$」かつ右辺が正のため、スラック変数を初期基底として即座に開始できます。',
        'Because all constraints are "$\\le$" with positive RHS values, slack variables immediately form an initial feasible basis.'
      ),
      primalLatex:
        '\\max_{x_1,x_2,x_3}\\; 5x_1 + 3x_2 + 7x_3 \\quad\\text{s.t. } 2x_1 + x_2 + 2x_3 \\le 24,\\; x_1 + 2x_2 + 3x_3 \\le 30,\\; x_1,x_2,x_3 \\ge 0',
      standardFormLatex:
        '\\begin{aligned} z - 5x_1 - 3x_2 - 7x_3 &= 0 \\\\ 2x_1 + x_2 + 2x_3 + s_1 &= 24 \\\\ x_1 + 2x_2 + 3x_3 + s_2 &= 30 \\quad (x_j, s_i \\ge 0) \\end{aligned}',
      problem: {
        sense: 'max',
        c: [5, 3, 7],
        constraints: [
          { a: [2, 1, 2], op: '<=', b: 24 },
          { a: [1, 2, 3], op: '<=', b: 30 },
        ],
        varNames: ['x1', 'x2', 'x3'],
      },
    },
    'neg-coeff': {
      id: 'neg-coeff',
      title: t(
        '② 負係数を含む制約と「最小比テストの除外ルール」',
        '2. Negative Coefficients & Minimum-Ratio Exclusion Rule'
      ),
      description: t(
        'ピボット列に $0$ 以下の係数が現れた行は、進入変数を増やしても負にならないため最小比テスト（$b/a$）の計算から除外します。',
        'Rows whose pivot-column coefficient is $\\le 0$ cannot go negative as the entering variable grows, so they are excluded from the minimum-ratio ($b/a$) test.'
      ),
      primalLatex:
        '\\max_{x_1,x_2}\\; 2x_1 + 5x_2 \\quad\\text{s.t. } -x_1 + x_2 \\le 4,\\; x_1 + 2x_2 \\le 14,\\; 3x_1 - x_2 \\le 15,\\; x_1,x_2 \\ge 0',
      standardFormLatex:
        '\\begin{aligned} z - 2x_1 - 5x_2 &= 0 \\\\ -x_1 + x_2 + s_1 &= 4 \\\\ x_1 + 2x_2 + s_2 &= 14 \\\\ 3x_1 - x_2 + s_3 &= 15 \\quad (x_j, s_i \\ge 0) \\end{aligned}',
      problem: {
        sense: 'max',
        c: [2, 5],
        constraints: [
          { a: [-1, 1], op: '<=', b: 4 },
          { a: [1, 2], op: '<=', b: 14 },
          { a: [3, -1], op: '<=', b: 15 },
        ],
        varNames: ['x1', 'x2'],
      },
    },
    'two-phase': {
      id: 'two-phase',
      title: t(
        '③ 原点が非実行可能な最小化問題（二段階法）',
        '3. Infeasible Origin Minimization (Two-Phase Simplex)'
      ),
      description: t(
        '原点が制約を満たさない「$\\ge$」型問題。第1段階で人為変数を用いて実行可能頂点を見つけ、第2段階で本来の目的を最適化します。',
        'For "$\\ge$" constraints where the origin is infeasible, Phase I drives artificial variables to zero to find a feasible vertex, and Phase II optimizes the true objective.'
      ),
      primalLatex:
        '\\min_{x_1,x_2}\\; 2x_1 + 5x_2 \\quad\\text{s.t. } x_1 + 2x_2 \\ge 6,\\; 2x_1 + x_2 \\ge 6,\\; x_1,x_2 \\ge 0',
      standardFormLatex: t(
        '\\begin{aligned} (-w) + 2x_1 + 5x_2 &= 0 \\quad (z = -w \\text{ を最大化}) \\\\ x_1 + 2x_2 - s_1 + a_1 &= 6 \\\\ 2x_1 + x_2 - s_2 + a_2 &= 6 \\quad (x_j, s_i, a_i \\ge 0) \\end{aligned}',
        '\\begin{aligned} (-w) + 2x_1 + 5x_2 &= 0 \\quad (\\text{max } z = -w) \\\\ x_1 + 2x_2 - s_1 + a_1 &= 6 \\\\ 2x_1 + x_2 - s_2 + a_2 &= 6 \\quad (x_j, s_i, a_i \\ge 0) \\end{aligned}'
      ),
      problem: {
        sense: 'min',
        c: [2, 5],
        constraints: [
          { a: [1, 2], op: '>=', b: 6 },
          { a: [2, 1], op: '>=', b: 6 },
        ],
        varNames: ['x1', 'x2'],
      },
    },
  };
}

export const LpCh2Simplex: React.FC<LpCh2Props> = ({
  completedIds,
  onToggleDone,
  onMarkDone,
}) => {
  const { isEn, locale, t } = useI18n();
  const presets = useMemo(() => getSimplexPresets(t), [t]);

  // 2A: ピボット掃き出し法（行交換なし）
  const gjRes = useMemo(
    () =>
      runGaussJordanCustomOrder(
        [
          [2, 0, 1],
          [0, 4, 0],
          [1, 2, 0],
        ],
        [11, 12, 9],
        [
          [1, 1],
          [2, 0],
          [0, 2],
        ],
        locale
      ),
    [locale]
  );
  const [gjStepIdx, setGjStepIdx] = useState(0);
  const currentGj = gjRes.steps[gjStepIdx] ?? gjRes.steps[0];

  // 2B: シンプレックスタブロー
  const [presetId, setPresetId] = useState<SimplexPresetId>('standard-3var');
  const [simStepIdx, setSimStepIdx] = useState(0);

  const preset = presets[presetId];
  const simRes = useMemo(() => runSimplexSteps(preset.problem, locale), [preset, locale]);
  const safeSimIdx = Math.min(simStepIdx, simRes.steps.length - 1);
  const currentSim = simRes.steps[safeSimIdx];

  const selectPreset = (id: SimplexPresetId) => {
    setPresetId(id);
    setSimStepIdx(0);
  };

  const exercises = useMemo<ContinuumExercise[]>(
    () => [
      {
        id: 'lp-ch2-q1',
        title: t(
          '問1：負係数を含む制約がある LP のシンプレックス法',
          'Q1: Simplex Method with Negative Constraint Coefficients'
        ),
        category: t('最小比テストとシンプレックス法', 'Minimum-Ratio Test & Simplex'),
        statement: t(
          '次の線形計画問題をシンプレックス法で解く。初回反復で $x_2$ を進入変数に選んだとき、最小比テスト（$b/a$）の適用ルールに注意しながら反復を進め、目的関数 $z$ の最適値を求めよ。',
          'Solve the LP below with the simplex method. When entering $x_2$ first, apply the minimum-ratio ($b/a$) exclusion rule carefully and find the optimal objective value $z^*$.'
        ),
        mathContext:
          '\\max_{x_1, x_2} 2x_1 + 5x_2 \\quad\\text{s.t. } -x_1 + x_2 \\le 4,\\; x_1 + 2x_2 \\le 14,\\; 3x_1 - x_2 \\le 15,\\; x_1, x_2 \\ge 0',
        kind: 'numeric',
        expectedValue: 34,
        tolerance: 0.2,
        unit: '',
        inputHint: t(
          '第3制約の $x_2$ 係数は $-1 \\le 0$ のため最小比テストの計算対象から除外します。',
          'In row 3, the coefficient of $x_2$ is $-1 \\le 0$, so exclude row 3 from the ratio test.'
        ),
        hint: t(
          '初回は $x_2$ が進入し、第1制約の最小比 $4/1=4$ が最小なので $s_1$ が退出して $(x_1, x_2)=(0, 4)$ へ移動。次に $x_1$ が進入し $(2, 6)$ で最適になります。',
          'First, $x_2$ enters and leaves $s_1$ via min ratio $4/1 = 4$, moving to $(0, 4)$. Next, $x_1$ enters to reach optimality at $(2, 6)$.'
        ),
        steps: [
          {
            label: t(
              '反復1：$x_2$ 列を進入列に選び、最小比を計算（第3行は係数 $-1 \\le 0$ のため除外）',
              'Iteration 1: Enter $x_2$ and compute ratios (exclude row 3 since coeff. $-1 \\le 0$)'
            ),
            math: t(
              '\\text{第1行: } \\frac{4}{1}=4,\\quad \\text{第2行: } \\frac{14}{2}=7,\\quad \\text{第3行: 除外} \\implies \\text{最小比 } 4\\text{（}s_1\\text{ 退出）}',
              '\\text{Row 1: } \\frac{4}{1}=4,\\quad \\text{Row 2: } \\frac{14}{2}=7,\\quad \\text{Row 3: Excl.} \\implies \\min = 4\\text{ (}s_1\\text{ leaves)}'
            ),
          },
          {
            label: t(
              '反復2：$x_1$ を進入させると $(x_1, x_2) = (2, 6)$ に到達し、全 $z$ 行係数が非負となる',
              'Iteration 2: Entering $x_1$ reaches $(x_1, x_2) = (2, 6)$ with all $z$-row coefficients $\\ge 0$'
            ),
            math: 'z^* = 2(2) + 5(6) = 34',
          },
        ],
        answerSummary: t(
          '最適値 $z^* = 34$（最適解 $x_1 = 2,\\; x_2 = 6$）',
          'Optimal $z^* = 34$ (solution $x_1 = 2,\\; x_2 = 6$)'
        ),
        onApplyPreset: () => selectPreset('neg-coeff'),
      },
      {
        id: 'lp-ch2-q2',
        title: t(
          '問2：3変数標準線形計画問題の最適値',
          'Q2: Optimal Value of a 3-Variable Standard LP'
        ),
        category: t('シンプレックスタブロー', 'Simplex Tableau'),
        statement: t(
          '次の3変数線形計画問題を等式標準形に直し、シンプレックス法を適用して目的関数 $z$ の最適値を求めよ。',
          'Convert the following 3-variable LP into standard equality form and find its optimal objective value $z^*$ using the simplex method.'
        ),
        mathContext:
          '\\max_{x_1, x_2, x_3} 5x_1 + 3x_2 + 7x_3 \\quad\\text{s.t. } 2x_1 + x_2 + 2x_3 \\le 24,\\; x_1 + 2x_2 + 3x_3 \\le 30,\\; x_1,x_2,x_3 \\ge 0',
        kind: 'numeric',
        expectedValue: 78,
        tolerance: 0.2,
        unit: '',
        inputHint: t(
          '最も利益単価の高い $x_3$ から進入させ、続いて $x_1$ を進入させます。',
          'Enter $x_3$ (highest unit coefficient) first, then pivot $x_1$ into the basis.'
        ),
        hint: t(
          '反復1で $x_3$ が第2行 ($30/3=10$) から進入し、反復2で $x_1$ が第1行から進入すると基底 $(x_1, x_3) = (3, 9)$ に到達します。',
          'In step 1, $x_3$ enters row 2 ($30/3 = 10$); in step 2, $x_1$ enters row 1 to yield basic solution $(x_1, x_3) = (3, 9)$.'
        ),
        steps: [
          {
            label: t(
              '反復1：$x_3$ を進入させ $s_2$ を退出させる（基底: $s_1=4,\\; x_3=10,\\; z=70$）',
              'Iteration 1: Enter $x_3$, leave $s_2$ (basis: $s_1=4,\\; x_3=10,\\; z=70$)'
            ),
            math: '\\min\\left(\\frac{24}{2},\\ \\frac{30}{3}\\right) = 10 \\implies x_3 = 10',
          },
          {
            label: t(
              '反復2：$z$ 行で唯一負の $x_1$ を進入させ $s_1$ を退出させる',
              'Iteration 2: Enter $x_1$ (the only negative $z$-row entry), leave $s_1$'
            ),
            math: 'x_1 = 3,\\ x_2 = 0,\\ x_3 = 9 \\implies z^* = 5(3) + 3(0) + 7(9) = 78',
          },
        ],
        answerSummary: t(
          '最適値 $z^* = 78$（$x_1 = 3,\\; x_2 = 0,\\; x_3 = 9$）',
          'Optimal $z^* = 78$ ($x_1 = 3,\\; x_2 = 0,\\; x_3 = 9$)'
        ),
        onApplyPreset: () => selectPreset('standard-3var'),
      },
    ],
    [t]
  );

  return (
    <div className="space-y-6">
      {/* 1. 理解パート */}
      <section className="app-surface rounded-xl p-5 space-y-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2.5">
          <h2 className="text-base sm:text-lg font-bold">
            {t(
              '1. 理解：等式標準形・ピボット掃き出し法とシンプレックス法の原理',
              '1. Understand: Standard Form, Gauss-Jordan Pivoting & Simplex Algorithm'
            )}
          </h2>
          <span className="rounded-md bg-blue-500/15 px-2.5 py-0.5 text-xs font-semibold text-blue-700 dark:text-blue-300 border border-blue-500/30">
            {t('第2章：等式標準形とシンプレックス法', 'Ch. 2: Standard Form & Simplex')}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm leading-relaxed">
          <div className="app-surface-subtle rounded-lg p-4 space-y-2">
            <h3 className="font-bold text-sm">
              {t('① 等式標準形への変換', '1. Standard Equality Form')}
            </h3>
            <p className="text-xs app-text-muted">
              {isEn ? (
                <>
                  Introduce nonnegative <strong>slack variables</strong> <MathFormula math="s_i \ge 0" /> (or surplus <MathFormula math="-s_i" /> and artificial <MathFormula math="a_i" /> for <MathFormula math="\ge" /> constraints) to write all constraints as equalities, and express the objective row as <MathFormula math="z - \sum c_j x_j = 0" />.
                </>
              ) : (
                <>
                  各不等式制約に非負の<strong>スラック変数</strong> <MathFormula math="s_i \ge 0" />（<MathFormula math="\ge" /> なら余剰変数 <MathFormula math="-s_i" /> と人為変数 <MathFormula math="a_i" />）を導入して等式に揃え、目的関数も <MathFormula math="z - \sum c_j x_j = 0" /> の形にまとめます。
                </>
              )}
            </p>
          </div>

          <div className="app-surface-subtle rounded-lg p-4 space-y-2">
            <h3 className="font-bold text-sm">
              {t('② ピボット選択（最小比テストの注意点）', '2. Pivot Selection & Minimum-Ratio Test')}
            </h3>
            <ul className="text-xs app-text-muted list-disc pl-4 space-y-1">
              <li>
                <strong>{t('進入列', 'Entering column')}</strong>
                {t('：', ': pick the nonbasic variable with the most negative coefficient in the ')}
                <MathFormula math="z" />
                {t(' 行の非基底係数が負（最も小さい値）の変数を選ぶ。すべて ', ' row. If all entries are ')}
                <MathFormula math="\ge 0" />
                {t(' なら最適！', ', the solution is optimal!')}
              </li>
              <li>
                {isEn ? (
                  <>
                    <strong>Leaving row</strong>: compute <MathFormula math="b_i / a_{i,k}" /> only where <MathFormula math="a_{i,k} &gt; 0" /> and pick the minimum.{' '}
                    <strong>Exclude rows with <MathFormula math="a_{i,k} \le 0" /></strong> since increasing the variable keeps them nonnegative.
                  </>
                ) : (
                  <>
                    <strong>退出行</strong>：進入列の係数 <MathFormula math="a_{i,k} > 0" /> の行だけ比 <MathFormula math="b_i / a_{i,k}" /> を計算し最小の行を選ぶ。<strong><MathFormula math="a_{i,k} \le 0" /> の行は除外</strong>（増やしても非負制約を破らないため）。
                  </>
                )}
              </li>
            </ul>
          </div>

          <div className="app-surface-subtle rounded-lg p-4 space-y-2">
            <h3 className="font-bold text-sm">
              {t('③ ピボット掃き出し法と退化・複数解', '3. Pivoting, Alternative Optima & Degeneracy')}
            </h3>
            <p className="text-xs app-text-muted">
              {isEn ? (
                <>
                  Without swapping rows, tracking each unit column maps each row directly to its basic variable value on the RHS. Zero <MathFormula math="z" />-row cost on a nonbasic column signals <strong>multiple optima</strong>, while a <strong>0</strong> basic RHS value indicates <strong>degeneracy</strong> (requiring Bland&apos;s rule to avoid cycling).
                </>
              ) : (
                <>
                  行を入れ替えなくても、各行に対応する単位列ベクトルを追跡すれば右辺から基底変数の解を直接読めます。また、最適タブローで非基底変数の <MathFormula math="z" /> 行係数が <strong>0</strong> なら別の最適解が存在し、基底値が <strong>0</strong> を含む場合は<strong>退化</strong>（巡回防止に添字規則が必要）となります。
                </>
              )}
            </p>
          </div>
        </div>
      </section>

      {/* 2A. ピボット掃き出し法ステッパー */}
      <section className="app-surface rounded-xl p-5 space-y-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2.5">
          <div>
            <h2 className="text-sm sm:text-base font-bold">
              {t('2A. 想像：ピボット掃き出し法ステッパー（行交換なし）', '2A. Imagine: Gauss-Jordan Pivot Stepper (No Row Swaps)')}
            </h2>
            <p className="text-xs app-text-muted mt-0.5">
              <MathText
                text={t(
                  'ピボット位置を「第2行 $x_2$ → 第3行 $x_1$ → 第1行 $x_3$」の順に掃き出し、行と変数の対応がどう決まるかを確認します。',
                  'Pivot in order (Row 2 $x_2$ -> Row 3 $x_1$ -> Row 1 $x_3$) and watch how row-to-variable mapping emerges.'
                )}
              />
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setGjStepIdx(0)}
              disabled={gjStepIdx === 0}
              className="interactive-btn app-surface-subtle inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-semibold disabled:opacity-45 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              {t('初期へ', 'Reset')}
            </button>
            <button
              type="button"
              onClick={() => setGjStepIdx((i) => Math.max(0, i - 1))}
              disabled={gjStepIdx === 0}
              className="interactive-btn app-surface-subtle inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-semibold disabled:opacity-45 cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
              {t('戻る', 'Back')}
            </button>
            <button
              type="button"
              onClick={() => setGjStepIdx((i) => Math.min(gjRes.steps.length - 1, i + 1))}
              disabled={gjStepIdx === gjRes.steps.length - 1}
              className="interactive-btn inline-flex items-center gap-1 rounded-md bg-blue-700 text-white px-3 py-1.5 text-xs font-semibold disabled:opacity-45 cursor-pointer"
            >
              {t('次へ', 'Next')}
              <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="simulator-grid grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
          <div className="lg:col-span-4 app-surface-subtle rounded-lg p-3 overflow-x-auto overscroll-x-contain">
            <MathFormula
              block
              math={`\\begin{pmatrix} 2 & 0 & 1 \\\\ 0 & 4 & 0 \\\\ 1 & 2 & 0 \\end{pmatrix}\\begin{pmatrix} x_1 \\\\ x_2 \\\\ x_3 \\end{pmatrix} = \\begin{pmatrix} 11 \\\\ 12 \\\\ 9 \\end{pmatrix}`}
            />
            <p className="text-xs app-text-muted mt-1">
              {t('ステップ', 'Step')} {gjStepIdx} / {gjRes.steps.length - 1}：
              <MathText text={formatSimplexTextTokens(currentGj.description)} />
            </p>
          </div>

          <div
            tabIndex={0}
            role="region"
            aria-label={t('ガウス・ジョルダン法 拡大係数行列', 'Gauss-Jordan Augmented Matrix')}
            className="lg:col-span-8 overflow-x-auto overscroll-x-contain rounded-lg border border-[var(--border-subtle)]"
          >
            <table className="w-full border-collapse text-xs font-mono-num">
              <thead>
                <tr className="app-surface-subtle border-b border-[var(--border-subtle)]">
                  <th scope="col" className="px-3 py-2 text-left">
                    {t('対応する変数', 'Mapped Variable')}
                  </th>
                  <th scope="col" className="px-3 py-2 text-right">
                    <MathFormula math="x_1" />
                  </th>
                  <th scope="col" className="px-3 py-2 text-right">
                    <MathFormula math="x_2" />
                  </th>
                  <th scope="col" className="px-3 py-2 text-right">
                    <MathFormula math="x_3" />
                  </th>
                  <th scope="col" className="px-3 py-2 text-right border-l border-[var(--border-subtle)]">
                    <MathText text={t('右辺 $b$', 'RHS $b$')} />
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {currentGj.matrix.map((row, rIdx) => {
                  const mapped = currentGj.rowVarMapping[rIdx];
                  return (
                    <tr key={`gj-r-${rIdx}`}>
                      <th scope="row" className="px-3 py-2 text-left font-bold">
                        {mapped !== null ? (
                          <span className="text-emerald-700 dark:text-emerald-300">
                            <MathFormula math={`x_{${mapped + 1}} = ${formatRationalLatex(row[3])}`} />
                          </span>
                        ) : (
                          <span className="app-text-muted">
                            {t(`未確定（行${rIdx + 1}）`, `Unassigned (Row ${rIdx + 1})`)}
                          </span>
                        )}
                      </th>
                      {[0, 1, 2].map((cIdx) => {
                        const isNextPivot =
                          currentGj.nextPivot?.[0] === rIdx && currentGj.nextPivot?.[1] === cIdx;
                        const isJustApplied =
                          currentGj.appliedPivot?.[0] === rIdx && currentGj.appliedPivot?.[1] === cIdx;
                        return (
                          <td
                            key={`gj-${rIdx}-${cIdx}`}
                            className={`px-3 py-2 text-right ${
                              isNextPivot
                                ? 'bg-amber-500/25 font-bold ring-2 ring-inset ring-amber-600 dark:ring-amber-400'
                                : isJustApplied
                                  ? 'bg-emerald-500/15 font-bold'
                                  : ''
                            }`}
                          >
                            {formatRational(row[cIdx])}
                          </td>
                        );
                      })}
                      <td className="px-3 py-2 text-right font-semibold border-l border-[var(--border-subtle)]">
                        {formatRational(row[3])}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* 2B. インタラクティブ・シンプレックスタブロー */}
      <section className="app-surface rounded-xl p-5 space-y-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2.5">
          <h2 className="text-sm sm:text-base font-bold">
            {t('2B. 想像：シンプレックスタブロー・ステップ実行器', '2B. Imagine: Simplex Tableau Stepper')}
          </h2>
          <span className="text-xs font-mono-num app-surface-subtle rounded px-2.5 py-1 font-semibold">
            {t('ステップ', 'Step')} {safeSimIdx + 1} / {simRes.steps.length}
            {currentSim.phase === 1
              ? t('（第1段階：人為変数消去）', ' (Phase I: Eliminate Artificial Vars)')
              : t('（第2段階：本計算）', ' (Phase II: Main Optimization)')}
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          {(Object.keys(presets) as SimplexPresetId[]).map((id) => (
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

        <p className="text-xs app-text-muted">
          <MathText text={preset.description} />
        </p>

        <div className="@container">
          <div className="grid grid-cols-1 @2xl:grid-cols-2 gap-3">
            <div className="app-surface-subtle rounded-lg p-3 overflow-x-auto">
              <div className="text-xs font-bold mb-1">
                {t('元の線形計画問題', 'Original Linear Program')}
              </div>
              <MathFormula wrap math={preset.primalLatex} />
            </div>
            <div className="app-surface-subtle rounded-lg p-3 overflow-x-auto">
              <div className="text-xs font-bold mb-1">
                {t('スラック変数等を導入した等式標準形', 'Standard Equality Form (with Slack Vars)')}
              </div>
              <MathFormula wrap math={preset.standardFormLatex} />
            </div>
          </div>
        </div>

        {/* 操作バー */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSimStepIdx(0)}
              disabled={safeSimIdx === 0}
              className="interactive-btn app-surface-subtle inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold disabled:opacity-45 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              {t('初期タブロー', 'Initial Tableau')}
            </button>
            <button
              type="button"
              onClick={() => setSimStepIdx((i) => Math.max(0, i - 1))}
              disabled={safeSimIdx === 0}
              className="interactive-btn app-surface-subtle inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold disabled:opacity-45 cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
              {t('前の反復', 'Prev Step')}
            </button>
            <button
              type="button"
              onClick={() => setSimStepIdx((i) => Math.min(simRes.steps.length - 1, i + 1))}
              disabled={safeSimIdx >= simRes.steps.length - 1}
              className="interactive-btn inline-flex items-center gap-1 rounded-lg bg-blue-700 text-white px-3.5 py-1.5 text-xs font-semibold disabled:opacity-45 cursor-pointer"
            >
              {t('ピボットを実行（次へ）', 'Run Pivot (Next)')}
              <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setSimStepIdx(simRes.steps.length - 1)}
              disabled={safeSimIdx >= simRes.steps.length - 1}
              className="interactive-btn app-surface-subtle inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold disabled:opacity-45 cursor-pointer"
            >
              <SkipForward className="w-3.5 h-3.5" aria-hidden="true" />
              {t('最適解へ', 'To Optimum')}
            </button>
          </div>

          {currentSim.status === 'optimal' && simRes.optimalObjective !== null && (
            <span className="rounded-lg bg-emerald-500/15 border border-emerald-500/35 px-3 py-1 text-xs font-bold text-emerald-700 dark:text-emerald-300 font-mono-num">
              {t('最適解', 'Optimum')}: ({simRes.primalSolution.map((v) => formatRational(v)).join(', ')}) ／{' '}
              {t('最適値', 'Obj')}: {formatRational(simRes.optimalObjective)}
            </span>
          )}
        </div>

        <div className="rounded-lg border border-blue-500/30 bg-blue-500/10 px-3.5 py-2 text-xs font-medium">
          <MathText text={formatSimplexTextTokens(currentSim.note)} />
        </div>

        <SimplexTableauView
          step={currentSim}
          highlightPivot={true}
          caption={t('シンプレックスタブローの反復経過', 'Simplex Tableau Iteration State')}
        />

        <div className="flex flex-wrap items-center gap-4 text-xs app-text-muted">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded bg-blue-500/20 border border-blue-500/40 inline-block" aria-hidden="true" />
            {t('進入列（ピボット列）', 'Entering Column (Pivot Col)')}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded bg-amber-500/30 border border-amber-600 inline-block" aria-hidden="true" />
            {t('ピボット要素（退出行との交点）', 'Pivot Entry (Entering x Leaving)')}
          </span>
        </div>
      </section>

      {/* 3. 演習パート */}
      <ChapterExercisePanel
        chapterTitle={t('第2章：等式標準形・掃き出し法とシンプレックス法', 'Ch. 2: Standard Form, Pivoting & Simplex')}
        exercises={exercises}
        completedIds={completedIds}
        onToggleDone={onToggleDone}
        onMarkDone={onMarkDone}
      />
    </div>
  );
};

import type { Exercise } from '../../utils/exerciseUtils';
import type { TranslateFn } from '../../utils/i18n';

export interface LpCh4Preset {
  mode: 'rhs' | 'obj';
  conIdx?: 0 | 1;
  varIdx?: 0 | 1 | 2;
  deltaB?: number;
  deltaC?: number;
}

export function buildLpCh4Exercises(
  applyPreset: (preset: LpCh4Preset) => void,
  t: TranslateFn
): Exercise[] {
  return [
    {
      id: 'lp-ch4-q1',
      title: t(
        '問1：制約右辺値 $\\Delta b_2$ の変化に対する最適基底維持の上限',
        'Q1: Upper Bound on RHS Change $\\Delta b_2$ Preserving the Optimal Basis'
      ),
      category: t('右辺値の感度分析', 'RHS Sensitivity Analysis'),
      difficulty: 'standard',
      intentTag: 'inverse-design',
      statement: t(
        '基準問題 $\\max 5x_1 + 3x_2 + 7x_3,\\; \\text{s.t. } 2x_1 + x_2 + 2x_3 \\le 24,\\; x_1 + 2x_2 + 3x_3 \\le 30$ において、第2制約の右辺が $30 + \\Delta b_2$ に変化する。現在の最適基底 $(x_1, x_3)$ がそのまま最適であり続ける $\\Delta b_2$ の最大値（上限）を求めよ。',
        'In the baseline LP ($\\max 5x_1 + 3x_2 + 7x_3,\\; \\text{s.t. } 2x_1 + x_2 + 2x_3 \\le 24,\\; x_1 + 2x_2 + 3x_3 \\le 30$), the second RHS changes to $30 + \\Delta b_2$. Find the maximum allowed increase $\\Delta b_2$ that keeps basis $(x_1, x_3)$ optimal.'
      ),
      mathContext:
        '\\mathbf{x}_B(\\Delta b_2) = \\begin{pmatrix} x_1 \\\\ x_3 \\end{pmatrix} = \\begin{pmatrix} 3 \\\\ 9 \\end{pmatrix} + \\begin{pmatrix} -1/2 \\\\ 1/2 \\end{pmatrix}\\Delta b_2 \\ge \\mathbf{0}',
      kind: 'numeric',
      expectedValue: 6,
      tolerance: 0.05,
      unit: '',
      inputHint: t(
        'スラック変数 $s_2$ 列の係数 $(-\\frac{1}{2},\\; \\frac{1}{2})$ を用いて $x_1 \\ge 0,\\; x_3 \\ge 0$ となる範囲を解きます。',
        'Use the $s_2$ column $(-\\frac{1}{2},\\; \\frac{1}{2})$ to keep $x_1 \\ge 0$ and $x_3 \\ge 0$.'
      ),
      hint: t(
        '$3 - \\frac{1}{2}\\Delta b_2 \\ge 0$ から上限 $\\Delta b_2 \\le 6$ が、$9 + \\frac{1}{2}\\Delta b_2 \\ge 0$ から下限 $\\Delta b_2 \\ge -18$ が得られます。',
        'From $3 - \\frac{1}{2}\\Delta b_2 \\ge 0$ we get $\\Delta b_2 \\le 6$, and $9 + \\frac{1}{2}\\Delta b_2 \\ge 0$ yields $\\Delta b_2 \\ge -18$.'
      ),
      steps: [
        {
          label: t(
            '最適タブローの $s_2$ 列の係数 $(-\\frac{1}{2},\\; \\frac{1}{2})$ から各基底変数の非負条件を立てる',
            'Set up nonnegativity conditions from the $s_2$ column $(-\\frac{1}{2},\\; \\frac{1}{2})$'
          ),
          math: 'x_1 = 3 - \\frac{1}{2}\\Delta b_2 \\ge 0,\\quad x_3 = 9 + \\frac{1}{2}\\Delta b_2 \\ge 0',
        },
        {
          label: t('$\\Delta b_2$ について解き、上限を求める', 'Solve for the $\\Delta b_2$ upper bound'),
          math: t(
            '-18 \\le \\Delta b_2 \\le 6 \\implies \\text{上限 } = 6',
            '-18 \\le \\Delta b_2 \\le 6 \\implies \\text{Upper bound } = 6'
          ),
        },
      ],
      answerSummary: t(
        '$\\Delta b_2$ の上限 $= 6$（範囲 $-18 \\le \\Delta b_2 \\le 6$）',
        'Upper bound $\\Delta b_2 = 6$ (range $-18 \\le \\Delta b_2 \\le 6$)'
      ),
      onApplyPreset: () =>
        applyPreset({
          mode: 'rhs',
          conIdx: 1,
          deltaB: 6,
        }),
    },
    {
      id: 'lp-ch4-q2',
      title: t(
        '問2：目的関数係数 $\\Delta c_1$ の変化に対する最適基底維持の上限',
        'Q2: Upper Bound on Objective Perturbation $\\Delta c_1$'
      ),
      category: t('目的係数の感度分析', 'Objective Sensitivity Analysis'),
      difficulty: 'exam',
      intentTag: 'inverse-design',
      statement: t(
        '同じ基準問題において、基底変数 $x_1$ の目的係数 $5$ が $5 + \\Delta c_1$ に変化する。現在の最適基底 $(x_1, x_3)$ が最適性を失わない（全非基底変数の $z$ 行係数が $0$ 以上を保つ）$\\Delta c_1$ の最大値（上限）を求めよ。',
        'In the same baseline LP, the objective coefficient of basic variable $x_1$ shifts to $5 + \\Delta c_1$. Find the maximum allowed $\\Delta c_1$ keeping all nonbasic $z$-row coefficients $\\ge 0$ so basis $(x_1, x_3)$ remains optimal.'
      ),
      mathContext: t(
        '\\text{第1基底行 }(x_1\\text{行})\\text{ の非基底係数 } (x_2, s_1, s_2) = \\left(-\\frac{1}{4},\\; \\frac{3}{4},\\; -\\frac{1}{2}\\right),\\quad \\bar{\\mathbf{c}} = (1,\\; 2,\\; 1)',
        '\\text{Row 1 (}x_1\\text{) nonbasic entries } (x_2, s_1, s_2) = \\left(-\\frac{1}{4},\\; \\frac{3}{4},\\; -\\frac{1}{2}\\right),\\quad \\bar{\\mathbf{c}} = (1,\\; 2,\\; 1)'
      ),
      kind: 'numeric',
      expectedValue: 2,
      tolerance: 0.05,
      unit: '',
      inputHint: t(
        '非基底列 $k$ ごとに（$z$ 行係数）$+\\; (x_1\\text{ 行係数}) \\times \\Delta c_1 \\ge 0$ を立てて共通範囲を求めます。',
        'For each nonbasic column $k$, enforce reduced cost $+\\; (x_1\\text{-row entry}) \\times \\Delta c_1 \\ge 0$ and intersect the intervals.'
      ),
      hint: t(
        '$x_2$ 列: $1 - \\frac{1}{4}\\Delta c_1 \\ge 0$ ($\\Delta c_1 \\le 4$)、$s_1$ 列: $2 + \\frac{3}{4}\\Delta c_1 \\ge 0$ ($\\Delta c_1 \\ge -\\frac{8}{3}$)、$s_2$ 列: $1 - \\frac{1}{2}\\Delta c_1 \\ge 0$ ($\\Delta c_1 \\le 2$) の共通部分をとります。',
        'Intersect $1 - \\frac{1}{4}\\Delta c_1 \\ge 0$ ($\\Delta c_1 \\le 4$), $2 + \\frac{3}{4}\\Delta c_1 \\ge 0$ ($\\Delta c_1 \\ge -8/3$), and $1 - \\frac{1}{2}\\Delta c_1 \\ge 0$ ($\\Delta c_1 \\le 2$).'
      ),
      steps: [
        {
          label: t('各非基底列に対する $z$ 行係数更新式を立てる', 'Set up updated reduced-cost inequalities'),
          math: '1 - \\frac{1}{4}\\Delta c_1 \\ge 0,\\quad 2 + \\frac{3}{4}\\Delta c_1 \\ge 0,\\quad 1 - \\frac{1}{2}\\Delta c_1 \\ge 0',
        },
        {
          label: t('すべての不等式を満たす $\\Delta c_1$ の範囲をまとめる', 'Combine the bounds on $\\Delta c_1$'),
          math: t(
            '-\\frac{8}{3} \\le \\Delta c_1 \\le 2 \\implies \\text{上限 } = 2',
            '-\\frac{8}{3} \\le \\Delta c_1 \\le 2 \\implies \\text{Upper bound } = 2'
          ),
        },
      ],
      answerSummary: t(
        '$\\Delta c_1$ の上限 $= 2$（範囲 $-\\frac{8}{3} \\le \\Delta c_1 \\le 2$）',
        'Upper bound $\\Delta c_1 = 2$ (range $-\\frac{8}{3} \\le \\Delta c_1 \\le 2$)'
      ),
      onApplyPreset: () =>
        applyPreset({
          mode: 'obj',
          varIdx: 0,
          deltaC: 2,
        }),
    },
  ];
}

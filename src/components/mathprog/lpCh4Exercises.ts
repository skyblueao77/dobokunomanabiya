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
        '\\begin{gathered} \\text{第1基底行 }(x_1\\text{行})\\text{ の非基底係数} \\\\ (x_2, s_1, s_2) = \\left(-\\tfrac{1}{4},\\; \\tfrac{3}{4},\\; -\\tfrac{1}{2}\\right) \\\\ \\bar{\\mathbf{c}} = (1,\\; 2,\\; 1) \\end{gathered}',
        '\\begin{gathered} \\text{Row 1 (}x_1\\text{) nonbasic entries} \\\\ (x_2, s_1, s_2) = \\left(-\\tfrac{1}{4},\\; \\tfrac{3}{4},\\; -\\tfrac{1}{2}\\right) \\\\ \\bar{\\mathbf{c}} = (1,\\; 2,\\; 1) \\end{gathered}'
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
    {
      id: 'lp-ch4-q3',
      title: t(
        '問3：第1制約右辺値 $\\Delta b_1$ 減少方向に対する最適基底維持の下限',
        'Q3: Lower Bound on First RHS Perturbation $\\Delta b_1$ Preserving Optimal Basis'
      ),
      category: t('右辺値減少の許容限界', 'RHS Allowable Decrease'),
      difficulty: 'standard',
      intentTag: 'sign-boundary',
      statement: t(
        '基準問題 $\\max 5x_1 + 3x_2 + 7x_3,\\; \\text{s.t. } 2x_1 + x_2 + 2x_3 \\le 24,\\; x_1 + 2x_2 + 3x_3 \\le 30$ で第1制約右辺が $24 + \\Delta b_1$ へ変化する（最適タブローの $s_1$ 列は $(3/4,\\; -1/4)^T$）。現在の最適基底 $(x_1, x_3) = (3, 9)$ を維持できる $\\Delta b_1$ の下限（最小負値）を求めよ。',
        'In the baseline LP ($24 + \\Delta b_1$ in constraint 1, $s_1$ column $(3/4,\\; -1/4)^T$ in optimal basis $(x_1, x_3) = (3, 9)$), find the minimum allowed $\\Delta b_1$ (negative lower bound) before $x_1$ becomes negative.'
      ),
      mathContext: 'x_1 = 3 + \\frac{3}{4}\\Delta b_1 \\ge 0,\\quad x_3 = 9 - \\frac{1}{4}\\Delta b_1 \\ge 0',
      kind: 'numeric',
      expectedValue: -4,
      tolerance: 0.1,
      unit: '',
      inputHint: t('負号を含めて入力', 'Include sign'),
      hint: t(
        '$x_1 = 3 + \\frac{3}{4}\\Delta b_1 \\ge 0$ を解くと下限が得られ、$x_3 = 9 - \\frac{1}{4}\\Delta b_1 \\ge 0$ から上限 $+36$ が得られます。',
        'Solving $3 + \\frac{3}{4}\\Delta b_1 \\ge 0$ gives the lower bound; $9 - \\frac{1}{4}\\Delta b_1 \\ge 0$ gives the upper bound $+36$.'
      ),
      steps: [
        {
          label: t('$s_1$ 列から許容範囲 $-4 \\le \\Delta b_1 \\le 36$ を導く', 'Derive allowable range $-4 \\le \\Delta b_1 \\le 36$ from $s_1$ column'),
          math: '3 + \\frac{3}{4}\\Delta b_1 \\ge 0 \\implies \\Delta b_1 \\ge -4',
        },
      ],
      answerSummary: '$\\Delta b_{1,\\min} = -4$ ($-4 \\le \\Delta b_1 \\le 36$)',
      onApplyPreset: () =>
        applyPreset({
          mode: 'rhs',
          conIdx: 0,
          deltaB: -4,
        }),
    },
    {
      id: 'lp-ch4-q4',
      title: t(
        '問4：基底変数 $x_3$ の利益係数増加（$\\Delta c_3 = +2$）後の新最適目的値 $z^*_{\\text{new}}$',
        'Q4: New Optimal Value $z^*_{\\text{new}}$ After Increasing Basic Coefficient $c_3$'
      ),
      category: t('基底維持下の最適値更新', 'Objective Re-evaluation'),
      difficulty: 'exam',
      intentTag: 'calculation',
      statement: t(
        '基準問題（最適解 $x_1^*=3, x_2^*=0, x_3^*=9, z^*=78$）において、基底変数 $x_3$ の目的係数 $7$ を $+2$ だけ引き上げて $9$ にする（許容範囲 $-4/3 \\le \\Delta c_3 \\le 8$ 内）。新しい最適目的値 $z^*_{\\text{new}}$ を求めよ。',
        'In the baseline LP ($x_1^*=3, x_2^*=0, x_3^*=9, z^*=78$), increase basic variable $x_3$’s coefficient by $\\Delta c_3 = +2$ (from 7 to 9, strictly within $[-4/3, 8]$). Find the updated optimal objective value $z^*_{\\text{new}}$.'
      ),
      mathContext: 'z^*_{\\text{new}} = z^* + x_3^* \\Delta c_3\\quad (\\Delta c_3 \\in [-4/3,\\; 8])',
      kind: 'numeric',
      expectedValue: 96,
      tolerance: 0.2,
      unit: '',
      inputHint: t('数値を入力', 'Enter a number'),
      hint: t(
        '$\\Delta c_3 = +2$ は最適基底を変化させない範囲内であるため、再計算なしで $z^*_{\\text{new}} = 78 + 9 \\times 2$ と求まります。',
        'Since $\\Delta c_3 = +2$ keeps the same basis $(x_1, x_3) = (3, 9)$ optimal, simply evaluate $z^*_{\\text{new}} = 78 + 9 \\times 2$.'
      ),
      steps: [
        {
          label: t('基底不変性を確認して目的値を更新する', 'Update objective directly using basis invariance'),
          math: 'z^*_{\\text{new}} = 78 + 9 \\times 2 = 96',
        },
      ],
      answerSummary: '$z^*_{\\text{new}} = 96$ ($x_1=3, x_3=9$ unchanged)',
      onApplyPreset: () =>
        applyPreset({
          mode: 'obj',
          varIdx: 2,
          deltaC: 2,
        }),
    },
    {
      id: 'lp-ch4-q5',
      title: t(
        '問5：非基底変数 $x_2$ の目的係数変化と減少費用の意味',
        'Q5: Sensitivity Bound for Nonbasic Variables via Reduced Cost'
      ),
      category: t('非基底変数の感度分析', 'Nonbasic Sensitivity'),
      difficulty: 'basic',
      intentTag: 'concept',
      statement: t(
        '基準問題の最適解において非基底変数 $x_2^* = 0$ の最適タブロー $z$ 行係数（減少費用）が $\\bar{c}_2 = 1$ であるとき、$x_2$ の利益係数 $c_2$ の感度について正しいものはどれか。',
        'In the optimal baseline tableau, nonbasic variable $x_2^* = 0$ has reduced cost $\\bar{c}_2 = 1$. Which statement accurately describes sensitivity to changing $c_2$?'
      ),
      kind: 'choice',
      choices: [
        {
          id: 'nonbasic-reduced-cost-limit',
          label: t(
            '最大化問題では $\\Delta c_2 \\le \\bar{c}_2 = 1$ を満たす限り $(x_1, x_3) = (3, 9)$ と $z^* = 78$ は一切変わらず、$\\Delta c_2 > 1$ を超えて初めて $x_2$ の生産を始めるのが有利になる',
            'As long as $\\Delta c_2 \\le \\bar{c}_2 = 1$, $(x_1, x_3) = (3, 9)$ and $z^* = 78$ stay unchanged; $x_2$ enters production only when $\\Delta c_2 > 1$'
          ),
        },
        {
          id: 'nonbasic-lowers-z',
          label: t(
            '$x_2^* = 0$ であっても利益係数 $c_2$ を下げる（$\\Delta c_2 < 0$）と最適目的値 $z^*$ が減少する',
            'Lowering $c_2$ ($\\Delta c_2 < 0$) immediately decreases $z^*$ even though $x_2^* = 0$'
          ),
        },
        {
          id: 'nonbasic-enters-at-any-plus',
          label: t(
            '少しでも $c_2$ を増やす（例えば $\\Delta c_2 = 0.2$）と直ちに最適基底が切り替わり $x_2 > 0$ となる',
            'Any positive boost such as $\\Delta c_2 = 0.2$ immediately brings $x_2$ into the optimal basis'
          ),
        },
      ],
      correctChoiceId: 'nonbasic-reduced-cost-limit',
      hint: t(
        '減少費用 $\\bar{c}_2 = 1$ は「$x_2$ を1単位生産するには既存生産の組替で利益が $1$ 減る（限界機会費用）」ことを意味するため、$\\Delta c_2 \\le 1$ なら $x_2 = 0$ のまま最適性が保たれます。',
        'Reduced cost $\\bar{c}_2 = 1$ measures the opportunity cost of forcing $x_2 = 1$; until $\\Delta c_2 > 1$, $x_2 = 0$ remains optimal.'
      ),
      steps: [
        {
          label: t('非基底変数の最適性維持条件を確認する', 'Check optimality inequality for nonbasic $x_2$'),
          math: '\\bar{c}_2 - \\Delta c_2 \\ge 0 \\iff -\\infty < \\Delta c_2 \\le \\bar{c}_2 = 1',
        },
      ],
      answerSummary: t(
        '非基底変数 $x_2^*=0$ は $\\Delta c_2 \\le \\bar{c}_2$ の範囲で $z^*$ と基底に影響を与えない',
        'A nonbasic variable with $x_j^*=0$ preserves both basis and $z^*$ for all $\\Delta c_j \\le \\bar{c}_j$'
      ),
    },
  ];
}

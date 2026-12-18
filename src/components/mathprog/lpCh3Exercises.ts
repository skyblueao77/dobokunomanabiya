import { runSimplexSteps, type SimplexProblemInput } from '../../utils/mathProgramming';
import type { Exercise } from '../../utils/exerciseUtils';
import type { TranslateFn } from '../../utils/i18n';
import {
  createRng,
  pickOne,
  randStep,
  roundTo,
  type ParametricExerciseTemplate,
} from '../../utils/parametricEngine';

export type LpCh3PresetId = 'standard-3var' | 'concrete-mix' | 'soil-stabilizer';

export interface LpCh3Preset {
  presetId: LpCh3PresetId;
  selectedConstraint?: number;
  deltaB?: number;
}

export function buildLpCh3Exercises(
  applyPreset: (preset: LpCh3Preset) => void,
  t: TranslateFn
): Exercise[] {
  return [
    {
      id: 'lp-ch3-q1',
      title: t(
        '問1：相補性条件から生産配分問題の双対解 $y_1^*$ を求める',
        'Q1: Find Dual Solution $y_1^*$ via Complementary Slackness'
      ),
      category: t('双対理論・相補性条件', 'Duality & Complementary Slackness'),
      difficulty: 'standard',
      intentTag: 'calculation',
      statement: t(
        '最大型の主問題（$\\max 5x_1 + 4x_2,\\; \\text{s.t. } 2x_1 + x_2 \\le 18,\\; x_1 + 2x_2 \\le 18,\\; x_1 \\le 7,\\; x_1, x_2 \\ge 0$）において、主問題の最適解が $(x_1^*, x_2^*) = (6, 6)$ であることが分かっている。相補性条件を用いて双対最適解 $(y_1^*, y_2^*, y_3^*)$ を求め、第1制約に対応する双対変数 $y_1^*$ の値を答えよ。',
        'In the maximization primal ($\\max 5x_1 + 4x_2,\\; \\text{s.t. } 2x_1 + x_2 \\le 18,\\; x_1 + 2x_2 \\le 18,\\; x_1 \\le 7,\\; x_1, x_2 \\ge 0$), the optimal primal solution is $(x_1^*, x_2^*) = (6, 6)$. Using complementary slackness, find the dual optimum $(y_1^*, y_2^*, y_3^*)$ and enter $y_1^*$.'
      ),
      mathContext: t(
        '\\text{主最適解 } (x_1^*, x_2^*) = (6, 6),\\quad \\text{双対制約 } 2y_1 + y_2 + y_3 \\ge 5,\\; y_1 + 2y_2 \\ge 4',
        '\\text{Primal Opt. } (x_1^*, x_2^*) = (6, 6),\\quad \\text{Dual Constraints } 2y_1 + y_2 + y_3 \\ge 5,\\; y_1 + 2y_2 \\ge 4'
      ),
      kind: 'numeric',
      expectedValue: 2,
      tolerance: 0.05,
      unit: '',
      inputHint: t(
        '第3制約 $x_1 \\le 7$ は $x_1^* = 6 < 7$ で余裕があるため、相補性条件より $y_3^* = 0$ となります。',
        'Because $x_1^* = 6 < 7$ leaves slack in constraint 3, complementary slackness forces $y_3^* = 0$.'
      ),
      hint: t(
        '$x_1^* > 0,\\; x_2^* > 0$ より双対の2本の制約はともに等号で成立し、$y_3^* = 0$ から $2y_1 + y_2 = 5,\\; y_1 + 2y_2 = 4$ を解けます。',
        'Since $x_1^* > 0$ and $x_2^* > 0$, both dual constraints hold with equality; with $y_3^* = 0$, solve $2y_1 + y_2 = 5$ and $y_1 + 2y_2 = 4$.'
      ),
      steps: [
        {
          label: t(
            '主制約3に余裕 ($7 - 6 = 1 > 0$) があるため、相補性条件より $y_3^* = 0$',
            'Constraint 3 has positive slack ($7 - 6 = 1 > 0$), so $y_3^* = 0$'
          ),
          math: '(7 - x_1^*) y_3^* = 1 \\cdot y_3^* = 0 \\implies y_3^* = 0',
        },
        {
          label: t(
            '$x_1^* > 0,\\; x_2^* > 0$ より双対制約1・2は等号成立。連立方程式を解く',
            'Both dual constraints bind since $x_1^* > 0, x_2^* > 0$; solve the system'
          ),
          math: '2y_1^* + y_2^* = 5,\\quad y_1^* + 2y_2^* = 4 \\implies (y_1^*, y_2^*, y_3^*) = (2,\\ 1,\\ 0)',
        },
      ],
      answerSummary: '$y_1^* = 2$ ($y_2^* = 1,\\; y_3^* = 0$)',
      onApplyPreset: () => applyPreset({ presetId: 'concrete-mix' }),
    },
    {
      id: 'lp-ch3-q2',
      title: t(
        '問2：シャドー・プライスによる制約右辺変化の影響予測',
        'Q2: Predicting Objective Change via Shadow Price'
      ),
      category: t('シャドー・プライス（潜在価格）', 'Shadow Price'),
      difficulty: 'standard',
      intentTag: 'calculation',
      statement: t(
        '最小型の配合問題（$\\min 4x_1 + 5x_2,\\; \\text{s.t. } 3x_1 + x_2 \\ge 9,\\; x_1 + 2x_2 \\ge 8,\\; x_2 \\ge 1,\\; x_1, x_2 \\ge 0$）において、主最適解は $(x_1^*, x_2^*) = (2, 3)$ であり、双対最適解は $(y_1^*, y_2^*, y_3^*) = (0.6, 2.2, 0)$ である。第2制約 $x_1 + 2x_2 \\ge 8$ の右辺（必要下限）が $\\Delta b_2 = 0.5$ だけ増えたとき、最適総費用はいくら増えるか。',
        'In the minimization blending LP ($\\min 4x_1 + 5x_2,\\; \\text{s.t. } 3x_1 + x_2 \\ge 9,\\; x_1 + 2x_2 \\ge 8,\\; x_2 \\ge 1$), the primal optimum is $(2, 3)$ and dual optimum is $(0.6, 2.2, 0)$. If the RHS of constraint 2 increases by $\\Delta b_2 = 0.5$, how much does minimum total cost increase?'
      ),
      mathContext: t(
        '\\Delta w^* = y_2^* \\cdot \\Delta b_2 \\quad (\\text{ただし } \\Delta b_2 = 0.5)',
        '\\Delta w^* = y_2^* \\cdot \\Delta b_2 \\quad (\\Delta b_2 = 0.5)'
      ),
      kind: 'numeric',
      expectedValue: 1.1,
      tolerance: 0.05,
      unit: t('万円', '10k JPY'),
      inputHint: t(
        '微小変化 $\\Delta b_2$ に対する目的関数最適値の変化量は、対応する双対最適値 $y_2^*$ を掛けて求めます。',
        'For a small perturbation $\\Delta b_2$, multiply by the shadow price $y_2^*$.'
      ),
      hint: t(
        '双対変数 $y_2^* = 2.2$ は「第2制約の右辺が $1$ 増えたときの最小費用の増分」を表します。$2.2 \\times 0.5$ を計算してください。',
        'Dual variable $y_2^* = 2.2$ gives the marginal cost rise per unit increase in $b_2$. Compute $2.2 \\times 0.5$.'
      ),
      steps: [
        {
          label: t('強双対定理と双対最適解の意味を確認する', 'Apply strong duality sensitivity'),
          math: 'w^* = 9y_1^* + 8y_2^* + 1y_3^* \\implies \\frac{\\partial w^*}{\\partial b_2} = y_2^* = 2.2',
        },
        {
          label: t('右辺増分 $\\Delta b_2 = 0.5$ を掛ける', 'Multiply by $\\Delta b_2 = 0.5$'),
          math: t(
            '\\Delta w^* = 2.2 \\times 0.5 = 1.1\\text{ 万円}',
            '\\Delta w^* = 2.2 \\times 0.5 = 1.1\\text{ (10k JPY)}'
          ),
        },
      ],
      answerSummary: t('1.1 万円増加する', 'Increases by 1.1 (10k JPY)'),
      onApplyPreset: () =>
        applyPreset({
          presetId: 'soil-stabilizer',
          selectedConstraint: 1,
          deltaB: 0.5,
        }),
    },
    {
      id: 'lp-ch3-q3',
      title: t(
        '問3：2制約生産最適化における第2資源のシャドー・プライス $y_2^*$',
        'Q3: Second Resource Shadow Price $y_2^*$ from Dual Equations'
      ),
      category: t('双対変数の算出', 'Dual Variable Calculation'),
      difficulty: 'standard',
      intentTag: 'calculation',
      statement: t(
        '主問題 $\\max 40x_1 + 30x_2,\\; \\text{s.t. } 2x_1 + x_2 \\le 16,\\; x_1 + x_2 \\le 10,\\; x_1, x_2 \\ge 0$ の最適解は $(x_1^*, x_2^*) = (6, 4)$ である。第2制約（$x_1 + x_2 \\le 10$）に対応する双対変数（シャドー・プライス）$y_2^*$ を求めよ。',
        'For $\\max 40x_1 + 30x_2$ s.t. $2x_1 + x_2 \\le 16$, $x_1 + x_2 \\le 10$, and $x_1, x_2 \\ge 0$, the primal optimum is $(x_1^*, x_2^*) = (6, 4)$. Compute the dual variable (shadow price) $y_2^*$ of the second constraint.'
      ),
      mathContext: '2y_1^* + y_2^* = 40,\\quad y_1^* + y_2^* = 30\\quad (x_1^* > 0,\\; x_2^* > 0)',
      kind: 'numeric',
      expectedValue: 20,
      tolerance: 0.1,
      unit: '',
      inputHint: t('例: 20', 'e.g. 20'),
      hint: t(
        '$x_1^* = 6 > 0,\\; x_2^* = 4 > 0$ より相補性条件から両方の双対制約が等号で成り立ちます：$2y_1^* + y_2^* = 40,\\; y_1^* + y_2^* = 30$。',
        'Since both $x_1^*, x_2^* > 0$, complementary slackness enforces equality in both dual constraints.'
      ),
      steps: [
        {
          label: t('双対連立方程式を解いて $y_1^*, y_2^*$ を求める', 'Solve dual equations for $y_1^*$ and $y_2^*$'),
          math: t(
            'y_1^* = 40 - 30 = 10,\\quad y_2^* = 30 - 10 = 20\\quad (\\text{検算: } 16\\times 10 + 10\\times 20 = 360 = z^*)',
            'y_1^* = 40 - 30 = 10,\\quad y_2^* = 30 - 10 = 20\\quad (\\text{Check: } 16\\times 10 + 10\\times 20 = 360 = z^*)'
          ),
        },
      ],
      answerSummary: '$y_2^* = 20$ ($y_1^* = 10$, $z^* = w^* = 360$)',
      onApplyPreset: () =>
        applyPreset({
          presetId: 'concrete-mix',
          selectedConstraint: 1,
          deltaB: 1,
        }),
    },
    {
      id: 'lp-ch3-q4',
      title: t(
        '問4：余裕制約（$s_2 > 0$）と相補性条件を活用した第3双対変数 $y_3^*$',
        'Q4: Third Dual Variable $y_3^*$ via Complementary Slackness ($s_2 > 0$)'
      ),
      category: t('相補性条件（CS定理）', 'Complementary Slackness'),
      difficulty: 'exam',
      intentTag: 'sign-boundary',
      statement: t(
        '主問題 $\\max 12x_1 + 10x_2,\\; \\text{s.t. } 3x_1 + 2x_2 \\le 22,\\; x_1 + 2x_2 \\le 18,\\; x_2 \\le 5,\\; x_1, x_2 \\ge 0$ の最適解は $(x_1^*, x_2^*) = (4, 5)$ である。第2制約には余裕（$s_2^* = 4 > 0$）が生じることに注目し、第3制約 ($x_2 \\le 5$) に対応する双対変数 $y_3^*$ を求めよ。',
        'For $\\max 12x_1 + 10x_2$ s.t. $3x_1 + 2x_2 \\le 22$, $x_1 + 2x_2 \\le 18$, $x_2 \\le 5$, $x_1, x_2 \\ge 0$, the optimum is $(4, 5)$. Noting slack in constraint 2 ($s_2^* = 4 > 0$), compute the dual variable $y_3^*$ associated with $x_2 \\le 5$.'
      ),
      mathContext: 's_2^* > 0 \\implies y_2^* = 0,\\quad 3y_1^* + y_2^* = 12,\\quad 2y_1^* + 2y_2^* + y_3^* = 10',
      kind: 'numeric',
      expectedValue: 2,
      tolerance: 0.05,
      unit: '',
      inputHint: t('例: 2', 'e.g. 2'),
      hint: t(
        '$s_2^* = 4 > 0$ より $y_2^* = 0$。また $x_1^*, x_2^* > 0$ より $3y_1^* = 12 \\implies y_1^* = 4$、続いて $2(4) + y_3^* = 10$ を解きます。',
        '$s_2^* > 0 \\implies y_2^* = 0$. Since $x_1^*, x_2^* > 0$, $3y_1^* = 12 \\implies y_1^* = 4$, leaving $2(4) + y_3^* = 10$.'
      ),
      steps: [
        {
          label: t('相補性定理から $y_2^* = 0$ を確定し、双対等式を解く', 'Apply $s_2^* y_2^* = 0$ and solve dual equations'),
          math: 'y_2^* = 0,\\; 3y_1^* = 12 \\implies y_1^* = 4,\\quad 2(4) + 0 + y_3^* = 10 \\implies y_3^* = 2',
        },
      ],
      answerSummary: '$y_3^* = 2$ ($y_1^* = 4, y_2^* = 0$, $22(4)+18(0)+5(2) = 98 = z^*$)',
      onApplyPreset: () =>
        applyPreset({
          presetId: 'standard-3var',
          selectedConstraint: 2,
          deltaB: 1,
        }),
    },
    {
      id: 'lp-ch3-q5',
      title: t(
        '問5：弱双対定理・強双対定理と資源シャドー・プライスの経済解釈',
        'Q5: Weak/Strong Duality & Complementary Slackness Interpretation'
      ),
      category: t('双対定理の理論', 'Duality Theory'),
      difficulty: 'basic',
      intentTag: 'concept',
      statement: t(
        '最大化主問題 $\\max \\mathbf{c}^T\\mathbf{x}$ とその最小化双対問題 $\\min \\mathbf{b}^T\\mathbf{y}$ の間に成り立つ弱双対定理・強双対定理・相補性条件について正しい記述はどれか。',
        'Which statement accurately characterizes Weak Duality, Strong Duality, and Complementary Slackness between a primal max LP and its dual min LP?'
      ),
      kind: 'choice',
      choices: [
        {
          id: 'weak-strong-cs',
          label: t(
            '任意の実行可能解対では常に $\\mathbf{c}^T\\mathbf{x} \\le \\mathbf{b}^T\\mathbf{y}$（弱双対）、最適解対では $\\mathbf{c}^T\\mathbf{x}^* = \\mathbf{b}^T\\mathbf{y}^*$（強双対）が成り立ち、スラックが残る（$s_i^* > 0$）資源のシャドー・プライス $y_i^*$ は必ず $0$ になる',
            'Any feasible pair satisfies $\\mathbf{c}^T\\mathbf{x} \\le \\mathbf{b}^T\\mathbf{y}$ (weak duality), optimal pairs achieve $\\mathbf{c}^T\\mathbf{x}^* = \\mathbf{b}^T\\mathbf{y}^*$ (strong duality), and any slack constraint ($s_i^* > 0$) has zero shadow price ($y_i^* = 0$)'
          ),
        },
        {
          id: 'primal-exceeds-dual',
          label: t(
            '主問題の最適値は常に双対問題の最小値より厳密に大きくなる（$\\mathbf{c}^T\\mathbf{x}^* > \\mathbf{b}^T\\mathbf{y}^*$）',
            'For bounded LPs, primal optimal profit strictly exceeds the dual optimal value ($\\mathbf{c}^T\\mathbf{x}^* > \\mathbf{b}^T\\mathbf{y}^*$)'
          ),
        },
        {
          id: 'slack-positive-shadow',
          label: t(
            '使い残しのある資源（$s_i^* > 0$）のほうが不足資源よりも高いシャドー・プライス $y_i^* > 0$ を持つ',
            'Abundant constraints with positive slack ($s_i^* > 0$) carry strictly higher shadow prices than bottleneck constraints'
          ),
        },
      ],
      correctChoiceId: 'weak-strong-cs',
      hint: t(
        '余っている資源を1単位買い足しても最適利益は増えないため、限界価値 $y_i^*$ はゼロになります。',
        'Extra units of an unexhausted resource cannot increase optimal profit, so its shadow price must vanish.'
      ),
      steps: [
        {
          label: t('弱・強双対関係と相補性条件を確認する', 'Verify weak/strong duality and complementary slackness'),
          math: '\\mathbf{c}^T\\mathbf{x} \\le \\mathbf{c}^T\\mathbf{x}^* = \\mathbf{b}^T\\mathbf{y}^* \\le \\mathbf{b}^T\\mathbf{y},\\qquad s_i^* y_i^* = 0',
        },
      ],
      answerSummary: t(
        '強双対性で $\\mathbf{c}^T\\mathbf{x}^* = \\mathbf{b}^T\\mathbf{y}^*$ が成り立ち、余剰スラック $s_i^* > 0$ の資源は $y_i^* = 0$ となる',
        'Strong duality gives $\\mathbf{c}^T\\mathbf{x}^* = \\mathbf{b}^T\\mathbf{y}^*$ and slack constraints ($s_i^* > 0$) enforce $y_i^* = 0$'
      ),
    },
  ];
}

const DUAL_PROBLEMS: Record<LpCh3PresetId, { labelJa: string; labelEn: string; problem: SimplexProblemInput }> = {
  'standard-3var': {
    labelJa: '3製品利益最大化問題（$\\max 5x_1 + 3x_2 + 7x_3$）',
    labelEn: '3-Product Maximization Problem ($\\max 5x_1 + 3x_2 + 7x_3$)',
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
  'concrete-mix': {
    labelJa: 'コンクリート二次製品配分（$\\max 5x_1 + 4x_2$）',
    labelEn: 'Precast Concrete Mix ($\\max 5x_1 + 4x_2$)',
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
  },
  'soil-stabilizer': {
    labelJa: '地盤改良固化材配合（$\\min 4x_1 + 5x_2$）',
    labelEn: 'Soil Stabilizer Blending ($\\min 4x_1 + 5x_2$)',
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
  },
};

export function buildLpCh3ParametricTemplates(
  applyPreset: (preset: LpCh3Preset) => void,
  t: TranslateFn
): ParametricExerciseTemplate[] {
  return [
    {
      id: 'lp-ch3-var-shadow',
      label: t('双対価格感度分析類題', 'Shadow Price Sensitivity Variant'),
      difficulty: 'standard',
      build: (seed) => {
        const rng = createRng(seed);
        const presetId = pickOne<LpCh3PresetId>(rng, ['standard-3var', 'concrete-mix', 'soil-stabilizer']);
        const spec = DUAL_PROBLEMS[presetId];
        const sim = runSimplexSteps(spec.problem);
        const activeIndices = sim.dualSolution
          .map((val, idx) => ({ idx, val }))
          .filter((item) => item.val > 0.05);
        const chosen = pickOne(rng, activeIndices);
        const shadowPrice = roundTo(chosen.val, 4);
        const deltaB = randStep(rng, 0.5, 4.0, 0.5);
        const ans = roundTo(shadowPrice * deltaB, 3);
        const cNum = chosen.idx + 1;

        return {
          id: 'lp-ch3-var-shadow',
          isGenerated: true,
          category: t('類題（シャドー・プライス感度）', 'Variant (Shadow Price Sensitivity)'),
          difficulty: 'standard',
          intentTag: 'calculation',
          title: t(
            `類題：第 ${cNum} 制約の右辺変化 Δb${cNum} = ${deltaB} による最適値変化量`,
            `Variant: Objective Change Under RHS Shift (Constraint ${cNum}, delta b = ${deltaB})`
          ),
          statement: t(
            `${spec.labelJa}において、第 ${cNum} 制約に対応する双対最適解（シャドー・プライス）が $y_${cNum}^* = ${roundTo(shadowPrice, 2)}$ であるとき、基底不変の微小範囲で第 ${cNum} 制約の右辺を $\\Delta b_${cNum} = +${deltaB}$ 増加させた場合の最適目的関数値の変化量 $\\Delta z^* = y_${cNum}^* \\cdot \\Delta b_${cNum}$ を求めよ。`,
            `In ${spec.labelEn}, the shadow price of Constraint ${cNum} is $y_${cNum}^* = ${roundTo(shadowPrice, 2)}$. Within the basis-invariance range, when the RHS increases by $\\Delta b_${cNum} = +${deltaB}$, compute the first-order change in optimal objective $\\Delta z^* = y_${cNum}^* \\cdot \\Delta b_${cNum}$.`
          ),
          mathContext: `\\Delta z^* = y_i^* \\cdot \\Delta b_i`,
          kind: 'numeric',
          expectedValue: ans,
          tolerance: 0.05,
          unit: '',
          inputHint: t(`例: ${ans.toFixed(2)}`, `e.g. ${ans.toFixed(2)}`),
          hint: t(
            '強双対定理より $z^* = \\sum b_i y_i^*$ となるため、第 $i$ 制約の右辺 $b_i$ に対する感度はシャドー・プライス $y_i^*$ に等しくなります。',
            'By strong duality $z^* = \\sum b_i y_i^*$, marginal sensitivity to $b_i$ equals its shadow price $y_i^*$.'
          ),
          steps: [
            {
              label: t('シャドー・プライスと右辺増分を掛ける', 'Multiply shadow price by RHS increment'),
              math: `\\Delta z^* = ${roundTo(shadowPrice, 3)} \\times ${deltaB} = ${ans}`,
            },
          ],
          answerSummary: `$\\Delta z^* = ${ans}$`,
          onApplyPreset: () =>
            applyPreset({
              presetId,
              selectedConstraint: chosen.idx,
              deltaB,
            }),
        };
      },
    },
  ];
}


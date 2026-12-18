import { solveLP2D } from '../../utils/mathProgramming';
import type { Exercise } from '../../utils/exerciseUtils';
import type { TranslateFn } from '../../utils/i18n';
import {
  createRng,
  randInt,
  roundTo,
  type ParametricExerciseTemplate,
} from '../../utils/parametricEngine';

export type LpCh1PresetId = 'concrete-mix' | 'soil-stabilizer';

export function buildLpCh1Exercises(
  loadPreset: (id: LpCh1PresetId) => void,
  t: TranslateFn
): Exercise[] {
  return [
    {
      id: 'lp-ch1-q1',
      title: t(
        '問1：コンクリート二次製品の生産配分（最大化）',
        'Q1: Precast Concrete Production Mix (Maximization)'
      ),
      category: t('図解法（最大化）', 'Graphical Method (Maximization)'),
      difficulty: 'basic',
      intentTag: 'calculation',
      statement: t(
        'プレキャスト製品 A（1日あたり生産量 $x_1$）と製品 B（生産量 $x_2$）を生産する。1単位あたりの利益は A が 5 百万円、B が 4 百万円である。制約条件が $2x_1 + x_2 \\le 18$（型枠工数）、$x_1 + 2x_2 \\le 18$（養生槽容量）、$x_1 \\le 7$（骨材供給上限）、$x_1 \\ge 0,\\; x_2 \\ge 0$ のとき、利益の最大値を求めよ。',
        'A plant manufactures precast product A (daily output $x_1$) and product B ($x_2$) with unit profits of 5 M JPY and 4 M JPY. Subject to $2x_1 + x_2 \\le 18$ (formwork hours), $x_1 + 2x_2 \\le 18$ (curing capacity), $x_1 \\le 7$ (aggregate supply), and $x_1, x_2 \\ge 0$, find the maximum profit.'
      ),
      mathContext:
        '\\max_{x_1, x_2} 5x_1 + 4x_2 \\quad\\text{s.t. } 2x_1 + x_2 \\le 18,\\; x_1 + 2x_2 \\le 18,\\; x_1 \\le 7,\\; x_1, x_2 \\ge 0',
      kind: 'numeric',
      expectedValue: 54,
      tolerance: 0.2,
      unit: t('百万円', 'M JPY'),
      inputHint: t(
        '制約境界線の交点をすべて求め、実行可能領域の各頂点で目的関数値を評価します。',
        'Find all boundary intersections and evaluate the objective function at every corner point of the feasible polygon.'
      ),
      hint: t(
        '$2x_1 + x_2 = 18$ と $x_1 + 2x_2 = 18$ の交点は $(x_1, x_2) = (6, 6)$ であり、$x_1 \\le 7$ も満たします。',
        'Intersecting $2x_1 + x_2 = 18$ and $x_1 + 2x_2 = 18$ yields $(x_1, x_2) = (6, 6)$, which also satisfies $x_1 \\le 7$.'
      ),
      steps: [
        {
          label: t('実行可能領域の頂点（端点）を列挙する', 'Enumerate feasible corner vertices'),
          math: '(0,0),\\ (7,0),\\ (7,4),\\ (6,6),\\ (0,9)',
        },
        {
          label: t('各頂点で目的関数 $z = 5x_1 + 4x_2$ を比較する', 'Compare objective $z = 5x_1 + 4x_2$ at vertices'),
          math: 'z(6,6) = 5(6) + 4(6) = 54 > z(7,4) = 51 > z(0,9) = 36 > z(7,0) = 35',
        },
      ],
      answerSummary: t(
        '54 百万円（最適生産量 $x_1 = 6,\\; x_2 = 6$）',
        '54 M JPY (optimal mix $x_1 = 6,\\; x_2 = 6$)'
      ),
      onApplyPreset: () => loadPreset('concrete-mix'),
    },
    {
      id: 'lp-ch1-q2',
      title: t(
        '問2：軟弱地盤改良固化材の配合（最小化）',
        'Q2: Soil Stabilizer Blending (Minimization)'
      ),
      category: t('図解法（最小化）', 'Graphical Method (Minimization)'),
      difficulty: 'standard',
      intentTag: 'calculation',
      statement: t(
        '固化材 $C_1$（配合量 $x_1$）と固化材 $C_2$（配合量 $x_2$）を混合する。1単位あたりの費用は $C_1$ が 4 万円、$C_2$ が 5 万円である。所要品質の制約が $3x_1 + x_2 \\ge 9$、$x_1 + 2x_2 \\ge 8$、$x_2 \\ge 1$、$x_1 \\ge 0,\\; x_2 \\ge 0$ のとき、合計費用の最小値を求めよ。',
        'Mix stabilizer $C_1$ ($x_1$) and $C_2$ ($x_2$) costing 4 and 5 (10k JPY/unit). Subject to quality constraints $3x_1 + x_2 \\ge 9$, $x_1 + 2x_2 \\ge 8$, $x_2 \\ge 1$, and $x_1, x_2 \\ge 0$, find the minimum total cost.'
      ),
      mathContext:
        '\\min_{x_1, x_2} 4x_1 + 5x_2 \\quad\\text{s.t. } 3x_1 + x_2 \\ge 9,\\; x_1 + 2x_2 \\ge 8,\\; x_2 \\ge 1,\\; x_1, x_2 \\ge 0',
      kind: 'numeric',
      expectedValue: 23,
      tolerance: 0.2,
      unit: t('万円', '10k JPY'),
      inputHint: t(
        '最小化問題なので、実行可能領域の下側境界の端点で目的関数を最小にする点を探します。',
        'For minimization, inspect the lower boundary vertices of the unbounded feasible region.'
      ),
      hint: t(
        '$3x_1 + x_2 = 9$ と $x_1 + 2x_2 = 8$ を連立させると $(x_1, x_2) = (2, 3)$ が得られます。',
        'Solving $3x_1 + x_2 = 9$ and $x_1 + 2x_2 = 8$ gives $(x_1, x_2) = (2, 3)$.'
      ),
      steps: [
        {
          label: t('実行可能領域の頂点（下側境界の端点）を求める', 'Locate the lower-envelope vertices'),
          math: '(6,1),\\ (2,3),\\ (0,9)',
        },
        {
          label: t(
            '各頂点で費用 $w = 4x_1 + 5x_2$ を計算して最小値を求める',
            'Evaluate cost $w = 4x_1 + 5x_2$ at each vertex'
          ),
          math: 'w(6,1) = 29,\\quad w(2,3) = 4(2)+5(3)=23,\\quad w(0,9) = 45',
        },
      ],
      answerSummary: t(
        '23 万円（最適配合量 $x_1 = 2,\\; x_2 = 3$）',
        '23 (10k JPY) (optimal blend $x_1 = 2,\\; x_2 = 3$)'
      ),
      onApplyPreset: () => loadPreset('soil-stabilizer'),
    },
  ];
}

export interface LpCh1ParametricPreset {
  presetId: LpCh1PresetId;
  c1: number;
  c2: number;
  b1: number;
  b2: number;
}

export function buildLpCh1ParametricTemplates(
  applyParametricPreset: (preset: LpCh1ParametricPreset) => void,
  t: TranslateFn
): ParametricExerciseTemplate[] {
  return [
    {
      id: 'lp-ch1-var-mix',
      label: t('生産配分 LP 類題', 'LP Mix Optimization Variant'),
      difficulty: 'standard',
      build: (seed) => {
        const rng = createRng(seed);
        const x1Star = randInt(rng, 3, 6);
        const x2Star = randInt(rng, 3, 6);
        const b1 = 2 * x1Star + x2Star;
        const b2 = x1Star + 2 * x2Star;
        const c1 = randInt(rng, 4, 8);
        const minC2 = Math.floor(c1 / 2) + 1;
        const maxC2 = Math.min(9, 2 * c1 - 1);
        const c2 = randInt(rng, minC2, maxC2);

        const lpRes = solveLP2D({
          sense: 'max',
          c1,
          c2,
          constraints: [
            { a1: 2, a2: 1, op: '<=', b: b1, label: 'C1' },
            { a1: 1, a2: 2, op: '<=', b: b2, label: 'C2' },
            { a1: 1, a2: 0, op: '<=', b: 7, label: 'C3' },
          ],
          maxX: 14,
          maxY: 14,
        });
        const ans = roundTo(lpRes.optimalValue ?? c1 * x1Star + c2 * x2Star, 2);

        return {
          id: 'lp-ch1-var-mix',
          isGenerated: true,
          category: t('類題（図解法 最大化）', 'Variant (LP Graphical Maximization)'),
          difficulty: 'standard',
          intentTag: 'calculation',
          title: t(
            `類題：利益最大化 $z = ${c1}x_1 + ${c2}x_2$ の最適値`,
            `Variant: Optimal Value for $\\max\\; z = ${c1}x_1 + ${c2}x_2$`
          ),
          statement: t(
            `製品 A・B の生産量 $x_1, x_2 \\ge 0$ に対し、制約 $2x_1 + x_2 \\le ${b1}$、$x_1 + 2x_2 \\le ${b2}$、$x_1 \\le 7$ のもとで目的関数 $z = ${c1}x_1 + ${c2}x_2$（単位：百万円）を最大化せよ。最適値 $z^*$ を求めよ。`,
            `Maximize profit $z = ${c1}x_1 + ${c2}x_2$ (M JPY) subject to $2x_1 + x_2 \\le ${b1}$, $x_1 + 2x_2 \\le ${b2}$, $x_1 \\le 7$, and $x_1, x_2 \\ge 0$. Find the optimal objective value $z^*$.`
          ),
          mathContext: `\\max_{x_1, x_2}\\; ${c1}x_1 + ${c2}x_2\\quad\\text{s.t. } 2x_1 + x_2 \\le ${b1},\\; x_1 + 2x_2 \\le ${b2},\\; x_1 \\le 7,\\; x \\ge 0`,
          kind: 'numeric',
          expectedValue: ans,
          tolerance: 0.2,
          unit: t('百万円', 'M JPY'),
          inputHint: t(`例: ${ans.toFixed(0)}`, `e.g. ${ans.toFixed(0)}`),
          hint: t(
            `制約境界 $2x_1 + x_2 = ${b1}$ と $x_1 + 2x_2 = ${b2}$ の交点が $x_1 \\le 7$ を満たし、目的関数の傾きは 2 制約の傾きの間にあります。`,
            `Intersection of $2x_1 + x_2 = ${b1}$ and $x_1 + 2x_2 = ${b2}$ satisfies $x_1 \\le 7$, and the objective slope lies between the two active constraint slopes.`
          ),
          steps: [
            {
              label: t('活性制約の連立方程式から最適点 $(x_1^*, x_2^*)$ を求める', 'Solve the two active constraint equations'),
              math: `\\begin{cases} 2x_1 + x_2 = ${b1} \\\\ x_1 + 2x_2 = ${b2} \\end{cases} \\implies (x_1^*, x_2^*) = (${x1Star}, ${x2Star})`,
            },
            {
              label: t('目的関数に代入して最大値 $z^*$ を得る', 'Evaluate objective $z^*$ at optimal corner'),
              math: `z^* = ${c1}(${x1Star}) + ${c2}(${x2Star}) = ${ans}`,
            },
          ],
          answerSummary: t(
            `${ans} 百万円（$x^* = (${x1Star}, ${x2Star})$）`,
            `${ans} M JPY ($x^* = (${x1Star}, ${x2Star})$)`
          ),
          onApplyPreset: () =>
            applyParametricPreset({
              presetId: 'concrete-mix',
              c1,
              c2,
              b1,
              b2,
            }),
        };
      },
    },
  ];
}


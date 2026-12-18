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
    {
      id: 'lp-ch1-q3',
      title: t(
        '問3：橋梁補修配分（2変数最大化 LP）の図解法と最適値',
        'Q3: Graphical Optimal Value of a 2-Variable Maximization LP'
      ),
      category: t('図解法（頂点比較）', 'Graphical Method (Corner Points)'),
      difficulty: 'basic',
      intentTag: 'calculation',
      statement: t(
        '線形計画問題 $\\max 6x_1 + 4x_2,\\; \\text{s.t. } x_1 + x_2 \\le 10,\\; 2x_1 + x_2 \\le 14,\\; x_1, x_2 \\ge 0$ について、実行可能領域の端点を比較し目的関数 $z$ の最大値 $z^*$ を求めよ。',
        'Solve $\\max 6x_1 + 4x_2$ subject to $x_1 + x_2 \\le 10$, $2x_1 + x_2 \\le 14$, and $x_1, x_2 \\ge 0$ by evaluating corner points, and find the maximum value $z^*$.'
      ),
      mathContext: '\\max 6x_1 + 4x_2 \\quad\\text{s.t. } x_1 + x_2 \\le 10,\\; 2x_1 + x_2 \\le 14,\\; x_1, x_2 \\ge 0',
      kind: 'numeric',
      expectedValue: 48,
      tolerance: 0.1,
      unit: '',
      inputHint: t('例: 48', 'e.g. 48'),
      hint: t(
        '2直線の交点 $x_1 + x_2 = 10$ と $2x_1 + x_2 = 14$ より $(x_1, x_2) = (4, 6)$ が求まり、他の端点 $(7, 0)$・$(0, 10)$ と目的値を比較します。',
        'Intersecting $x_1 + x_2 = 10$ and $2x_1 + x_2 = 14$ yields $(4, 6)$; compare against $(7, 0)$ and $(0, 10)$.'
      ),
      steps: [
        {
          label: t('実行可能領域の4頂点で目的関数値を評価する', 'Evaluate objective at all 4 feasible corner points'),
          math: 'z(0,0)=0,\\quad z(7,0)=42,\\quad z(0,10)=40,\\quad z(4,6)=6(4)+4(6)=48',
        },
      ],
      answerSummary: '$z^* = 48$ ($x_1 = 4, x_2 = 6$)',
      onApplyPreset: () => loadPreset('concrete-mix'),
    },
    {
      id: 'lp-ch1-q4',
      title: t(
        '問4：最適端点が別の頂点へ切り替わる目的係数 $c_1$ の境界値',
        'Q4: Inverse Design of Objective Coefficient $c_1$ Threshold Shifting Optimal Corner'
      ),
      category: t('等値線の傾きと最適解切替', 'Isoprofit Slope Threshold'),
      difficulty: 'standard',
      intentTag: 'inverse-design',
      statement: t(
        '問題 $\\max c_1 x_1 + 5 x_2,\\; \\text{s.t. } 2x_1 + x_2 \\le 12,\\; x_1 + 2x_2 \\le 12,\\; x_1, x_2 \\ge 0$ において、$c_1 > 0$ を増加させて最適点が交点 $(4, 4)$ から境界端点の $(6, 0)$ へ切り替わる（等値線が $2x_1 + x_2 = 12$ と平行になる）最小の $c_1$ を求めよ。',
        'For $\\max c_1 x_1 + 5 x_2$ s.t. $2x_1 + x_2 \\le 12$, $x_1 + 2x_2 \\le 12$, and $x_1, x_2 \\ge 0$, compute the minimum coefficient $c_1$ at which the corner point $(6, 0)$ matches/overtakes $(4, 4)$ (isoprofit line parallel to $2x_1 + x_2 = 12$).'
      ),
      mathContext: 'z(6, 0) \\ge z(4, 4) \\iff 6c_1 \\ge 4c_1 + 20',
      kind: 'numeric',
      expectedValue: 10,
      tolerance: 0.1,
      unit: '',
      inputHint: t('例: 10', 'e.g. 10'),
      hint: t(
        '傾き $-c_1/5$ が制約直線 $2x_1 + x_2 = 12$ の傾き $-2$ に一致するとき、両端点 $(4,4)$ と $(6,0)$ の目的値が等しくなります。',
        'Match isoprofit slope $-c_1/5 = -2$, or equate $z(6,0) = 6c_1$ and $z(4,4) = 4c_1 + 20$.'
      ),
      steps: [
        {
          label: t('境界条件から $c_1$ を逆算する', 'Solve slope/corner indifference condition for $c_1$'),
          math: '6c_1 = 4c_1 + 5(4) \\implies 2c_1 = 20 \\implies c_1 = 10',
        },
      ],
      answerSummary: '$c_1 = 10$',
      onApplyPreset: () => loadPreset('concrete-mix'),
    },
    {
      id: 'lp-ch1-q5',
      title: t(
        '問5：線形計画法の基本定理（端点最適性・非有界・複数最適解）',
        'Q5: Fundamental Theorem of LP — Corner Solutions & Multiple Optima'
      ),
      category: t('LP の幾何学的性質', 'Geometric LP Theory'),
      difficulty: 'exam',
      intentTag: 'concept',
      statement: t(
        '実行可能領域が凸多面体となる線形計画問題（LP）における最適解の幾何学的性質として正しいものはどれか。',
        'Which geometric property holds for optimal solutions of linear programs whose feasible region is a convex polyhedron?'
      ),
      kind: 'choice',
      choices: [
        {
          id: 'corner-and-parallel',
          label: t(
            '有限の最適値が存在すれば必ず実行可能領域の端点（基底解）の少なくとも1つで達成され、目的関数等値線が活性制約と平行な場合はその辺全体が無数の代替最適解になる',
            'Whenever a finite optimum exists, it is attained at least at one extreme point (basic feasible solution); if the objective parallels a binding constraint, the entire edge yields alternate optima'
          ),
        },
        {
          id: 'strictly-interior',
          label: t(
            '最適解はどの制約境界上にも存在せず、必ず実行可能領域の厳密な内部（全スラック正）に現れる',
            'The optimal solution always lies strictly in the interior of the feasible region with all slack variables positive'
          ),
        },
        {
          id: 'disjoint-feasible',
          label: t(
            '線形不等式制約で囲まれた実行可能領域は、互いに離れた複数の独立な島に分裂することがある',
            'A feasible region defined by linear inequalities can split into multiple disconnected islands'
          ),
        },
      ],
      correctChoiceId: 'corner-and-parallel',
      hint: t(
        '半空間の共通部分は常に凸集合であり、線形関数は凸多面体の極端点（コーナー）で最大・最小値をとります。',
        'Intersections of half-spaces are convex, so a linear objective attains its extrema at polyhedral corners.'
      ),
      steps: [
        {
          label: t('凸多面体と線形目的関数の基本性質を確認する', 'Verify polyhedral convexity and corner optimality theorem'),
          math: '\\text{Bounded feasible LP} \\implies \\exists\\,\\mathbf{x}^* \\in \\text{Vertices}(\\mathcal{F})\\text{ maximizing }\\mathbf{c}^T\\mathbf{x}',
        },
      ],
      answerSummary: t(
        '有限最適値があれば必ず端点で達成され、等値線が辺と平行なときは辺全体が最適解となる',
        'Finite optima occur at corner points; objective lines parallel to a binding edge create infinitely many optima along that edge'
      ),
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


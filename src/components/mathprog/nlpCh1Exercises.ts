import { evaluateNlpPoint, type NlpModelId } from '../../utils/mathProgramming';
import type { Exercise } from '../../utils/exerciseUtils';
import type { TranslateFn } from '../../utils/i18n';
import {
  createRng,
  randStep,
  roundTo,
  type ParametricExerciseTemplate,
} from '../../utils/parametricEngine';

export interface NlpCh1Preset {
  modelId: NlpModelId;
  point: [number, number];
}

export function buildNlpCh1Exercises(
  applyPreset: (preset: NlpCh1Preset) => void,
  t: TranslateFn
): Exercise[] {
  return [
    {
      id: 'nlp-ch1-q1',
      title: t(
        '問1：2次非線形計画問題の一階・二階最適性条件と最小値',
        'Q1: First- & Second-Order Optimality Conditions and Minimum of a Quadratic Function'
      ),
      category: t('最適性条件（2次関数）', 'Optimality Conditions (Quadratic)'),
      difficulty: 'basic',
      intentTag: 'calculation',
      statement: t(
        '制約なし非線形計画問題 $\\min f(x_1, x_2) = 2x_1^2 - 2x_1 x_2 + x_2^2 - 6x_1 + 2x_2 + 10$ について、一階の最適性条件 $\\nabla f(\\mathbf{x}^*) = \\mathbf{0}$ を満たす点 $\\mathbf{x}^*$ を求め、その点における目的関数の最小値 $f(\\mathbf{x}^*)$ を答えよ。',
        'For the unconstrained problem $\\min f(x_1, x_2) = 2x_1^2 - 2x_1 x_2 + x_2^2 - 6x_1 + 2x_2 + 10$, find the point $\\mathbf{x}^*$ satisfying the first-order condition $\\nabla f(\\mathbf{x}^*) = \\mathbf{0}$, and evaluate the minimum objective value $f(\\mathbf{x}^*)$.'
      ),
      mathContext:
        '\\min_{x_1, x_2} f(x_1, x_2) = 2x_1^2 - 2x_1 x_2 + x_2^2 - 6x_1 + 2x_2 + 10',
      kind: 'numeric',
      expectedValue: 5,
      tolerance: 0.05,
      unit: '',
      inputHint: t(
        '$\\partial f/\\partial x_1 = 4x_1 - 2x_2 - 6 = 0$ と $\\partial f/\\partial x_2 = -2x_1 + 2x_2 + 2 = 0$ を連立して解きます。',
        'Solve $\\partial f/\\partial x_1 = 4x_1 - 2x_2 - 6 = 0$ and $\\partial f/\\partial x_2 = -2x_1 + 2x_2 + 2 = 0$ simultaneously.'
      ),
      hint: t(
        '2式を足すと $2x_1 - 4 = 0$ より $x_1^* = 2$、これを第2式へ代入すると $x_2^* = 1$ が得られます。',
        'Adding the two equations gives $2x_1 - 4 = 0 \\implies x_1^* = 2$. Substituting back into the second equation yields $x_2^* = 1$.'
      ),
      steps: [
        {
          label: t(
            '一階の必要条件 $\\nabla f(\\mathbf{x}^*) = \\mathbf{0}$ を立てて解く',
            'Set up and solve the first-order necessary condition $\\nabla f(\\mathbf{x}^*) = \\mathbf{0}$'
          ),
          math: '\\begin{cases} 4x_1 - 2x_2 - 6 = 0 \\\\ -2x_1 + 2x_2 + 2 = 0 \\end{cases} \\implies (x_1^*, x_2^*) = (2,\\ 1)',
        },
        {
          label: t(
            'ヘッセ行列の正定値性を確認し、最小値を計算する',
            'Verify positive definiteness of the Hessian and compute the minimum'
          ),
          math: 'H = \\begin{pmatrix} 4 & -2 \\\\ -2 & 2 \\end{pmatrix}\\ (D_1=4>0,\\ D_2=4>0),\\quad f(2,1) = 8 - 4 + 1 - 12 + 2 + 10 = 5',
        },
      ],
      answerSummary: t('最小値 $f(2, 1) = 5$', 'Minimum value $f(2, 1) = 5$'),
      onApplyPreset: () => applyPreset({ modelId: 'quad-convex', point: [2, 1] }),
    },
    {
      id: 'nlp-ch1-q2',
      title: t(
        '問2：非凸関数の停留点におけるヘッセ行列の定値性と鞍点判定',
        'Q2: Hessian Definiteness & Saddle-Point Classification in a Nonconvex Function'
      ),
      category: t('二階条件と鞍点', 'Second-Order Condition & Saddle Point'),
      difficulty: 'standard',
      intentTag: 'concept',
      statement: t(
        '関数 $f(x_1, x_2) = x_1^3 - 3x_1 + x_2^2 - 2x_2 + 5$ について、勾配がゼロとなる停留点のうち $\\mathbf{x}^* = (-1, 1)$ におけるヘッセ行列 $H(-1, 1)$ を調べたとき、この点の性質として正しいものはどれか。',
        'For $f(x_1, x_2) = x_1^3 - 3x_1 + x_2^2 - 2x_2 + 5$, consider the stationary point $\\mathbf{x}^* = (-1, 1)$ where $\\nabla f = \\mathbf{0}$. Inspect $H(-1, 1)$ and identify the nature of this point.'
      ),
      mathContext:
        '\\nabla f(x_1, x_2) = \\begin{pmatrix} 3x_1^2 - 3 \\\\ 2x_2 - 2 \\end{pmatrix},\\quad H(x_1, x_2) = \\begin{pmatrix} 6x_1 & 0 \\\\ 0 & 2 \\end{pmatrix}',
      kind: 'choice',
      choices: [
        {
          id: 'a',
          label: t(
            '固有値が $-6$ と $+2$ となり不定値であるため、鞍点（最小点でも最大点でもない）である',
            'Its eigenvalues are $-6$ and $+2$ (indefinite), so it is a saddle point (neither a minimum nor a maximum).'
          ),
        },
        {
          id: 'b',
          label: t(
            '一階の最適性条件 $\\nabla f = \\mathbf{0}$ を満たすため、必ず局所的最小点になる',
            'Because it satisfies $\\nabla f = \\mathbf{0}$, it must be a local minimum.'
          ),
        },
        {
          id: 'c',
          label: t(
            '行列式が負であっても $x_2$ 方向に下に凸なので大域的最小点になる',
            'Even with a negative determinant, convexity along $x_2$ guarantees a global minimum.'
          ),
        },
        {
          id: 'd',
          label: t(
            '固有値がすべて負となるため、局所的最大点になる',
            'All eigenvalues are negative, making it a local maximum.'
          ),
        },
      ],
      correctChoiceId: 'a',
      hint: t(
        '$x_1 = -1$ をヘッセ行列へ代入すると $\\operatorname{diag}(-6, 2)$ になります。$x_1$ 方向には上に凸（減少）、$x_2$ 方向には下に凸（増加）です。',
        'Substituting $x_1 = -1$ gives $H = \\operatorname{diag}(-6, 2)$: concave (curving down) along $x_1$ and convex (curving up) along $x_2$.'
      ),
      steps: [
        {
          label: t(
            '$\\mathbf{x}^* = (-1, 1)$ でのヘッセ行列を評価する',
            'Evaluate the Hessian at $\\mathbf{x}^* = (-1, 1)$'
          ),
          math: t(
            'H(-1, 1) = \\begin{pmatrix} -6 & 0 \\\\ 0 & 2 \\end{pmatrix} \\implies \\text{固有値 } \\lambda_1 = 2 > 0,\\; \\lambda_2 = -6 < 0',
            'H(-1, 1) = \\begin{pmatrix} -6 & 0 \\\\ 0 & 2 \\end{pmatrix} \\implies \\text{eigenvalues } \\lambda_1 = 2 > 0,\\; \\lambda_2 = -6 < 0'
          ),
        },
        {
          label: t(
            '異符号の固有値を持つため不定値（鞍点）と判定される',
            'Opposite-sign eigenvalues mean $H$ is indefinite (saddle point)'
          ),
          math: t(
            'x_1\\text{方向に動くと減少、}x_2\\text{方向に動くと増加} \\implies \\text{鞍点}',
            '\\text{Decreases along } x_1,\\text{ increases along } x_2 \\implies \\text{saddle point}'
          ),
        },
      ],
      answerSummary: t(
        '固有値 $-6$ と $+2$ の不定値であるため鞍点',
        'Indefinite with eigenvalues $-6$ and $+2$, therefore a saddle point'
      ),
      onApplyPreset: () => applyPreset({ modelId: 'cubic-saddle', point: [-1, 1] }),
    },
    {
      id: 'nlp-ch1-q3',
      title: t(
        '問3：3次非凸関数の停留点 $(1, 1)$ におけるヘッセ行列式 $D_2$',
        'Q3: Hessian Determinant $D_2$ at Stationary Point $(1, 1)$ of a Cubic Function'
      ),
      category: t('2階十分条件とシルベスター基準', 'Second-Order Sufficiency'),
      difficulty: 'basic',
      intentTag: 'calculation',
      statement: t(
        '目的関数 $f(x_1, x_2) = x_1^3 - 3x_1 + x_2^2 - 2x_2 + 5$ の停留点 $\\mathbf{x}^* = (1, 1)$ において、ヘッセ行列 $H(1, 1)$ の行列式 $D_2 = f_{11} f_{22} - f_{12}^2$ の値を求めよ。',
        'For $f(x_1, x_2) = x_1^3 - 3x_1 + x_2^2 - 2x_2 + 5$, compute the Hessian determinant $D_2 = f_{11} f_{22} - f_{12}^2$ at the stationary point $\\mathbf{x}^* = (1, 1)$.'
      ),
      mathContext: 'H(x_1, x_2) = \\begin{pmatrix} 6x_1 & 0 \\\\ 0 & 2 \\end{pmatrix}',
      kind: 'numeric',
      expectedValue: 12,
      tolerance: 0.1,
      unit: '',
      inputHint: t('例: 12', 'e.g. 12'),
      hint: t(
        '2階偏導関数を計算すると $f_{11} = 6x_1, f_{22} = 2, f_{12} = 0$ です。$(1, 1)$ を代入すると $D_1 = 6 > 0, D_2 = 12 > 0$（正定値＝局所最小点）となります。',
        'Evaluate $f_{11}(1,1) = 6$, $f_{22} = 2$, $f_{12} = 0$ to obtain $D_2 = 6 \\times 2 - 0 = 12 > 0$ (positive definite local min).'
      ),
      steps: [
        {
          label: t('$(1, 1)$ でのヘッセ行列を組み立てて行列式 $D_2$ を求める', 'Assemble Hessian at $(1, 1)$ and compute $D_2$'),
          math: 'H(1, 1) = \\begin{pmatrix} 6 & 0 \\\\ 0 & 2 \\end{pmatrix} \\implies D_1 = 6 > 0,\\quad D_2 = 6 \\times 2 = 12 > 0',
        },
      ],
      answerSummary: t('$D_2 = 12$（$D_1 = 6 > 0, D_2 > 0$ のため局所最小点）', '$D_2 = 12$ ($D_1 > 0, D_2 > 0 \\implies$ local minimum)'),
      onApplyPreset: () => applyPreset({ modelId: 'cubic-saddle', point: [1, 1] }),
    },
    {
      id: 'nlp-ch1-q4',
      title: t(
        '問4：二峰谷ポテンシャルの鞍点 $(0, 1)$ におけるヘッセ行列式 $D_2$ の符号判定',
        'Q4: Negative Hessian Determinant $D_2$ at Saddle Point $(0, 1)$'
      ),
      category: t('鞍点の識別', 'Saddle Point Identification'),
      difficulty: 'standard',
      intentTag: 'sign-boundary',
      statement: t(
        '二峰谷ポテンシャル $f(x_1, x_2) = \\frac{1}{4}x_1^4 - \\frac{1}{2}x_1^2 + \\frac{1}{2}(x_2 - 1)^2 + 1$ には3つの停留点 $(\\pm 1, 1)$ と $(0, 1)$ がある。鞍点 $(0, 1)$ におけるヘッセ行列式 $D_2 = \\det H(0, 1)$ を符号を含めて求めよ。',
        'The double-well potential $f(x_1, x_2) = \\frac{1}{4}x_1^4 - \\frac{1}{2}x_1^2 + \\frac{1}{2}(x_2 - 1)^2 + 1$ has stationary points at $(\\pm 1, 1)$ and $(0, 1)$. Compute the signed Hessian determinant $D_2 = \\det H(0, 1)$ at the saddle point $(0, 1)$.'
      ),
      mathContext: 'H(x_1, x_2) = \\begin{pmatrix} 3x_1^2 - 1 & 0 \\\\ 0 & 1 \\end{pmatrix}',
      kind: 'numeric',
      expectedValue: -1,
      tolerance: 0.05,
      unit: '',
      inputHint: t('負号を含めて入力（例: -1）', 'Include sign (e.g. -1)'),
      hint: t(
        '$(0, 1)$ で $f_{11} = -1 < 0, f_{22} = +1 > 0$ と主対角成分が異符号になるため、固有値が負と正に分かれ $D_2 < 0$（不定値＝鞍点）になります。',
        'At $(0, 1)$, $f_{11} = -1 < 0$ and $f_{22} = +1 > 0$, giving mixed-sign eigenvalues and $D_2 = -1 < 0$ (saddle).'
      ),
      steps: [
        {
          label: t('$(0, 1)$ での $H$ から $D_2$ を計算する', 'Evaluate $D_2 = \\det H(0, 1)$'),
          math: 'H(0, 1) = \\begin{pmatrix} -1 & 0 \\\\ 0 & 1 \\end{pmatrix} \\implies D_2 = (-1)(1) - 0 = -1 < 0',
        },
      ],
      answerSummary: t('$D_2 = -1$（固有値 $-1, +1$ の不定値・鞍点）', '$D_2 = -1$ (indefinite eigenvalues $-1, +1$: saddle point)'),
      onApplyPreset: () => applyPreset({ modelId: 'double-well', point: [0, 1] }),
    },
    {
      id: 'nlp-ch1-q5',
      title: t(
        '問5：1階必要条件と2階十分条件（正定値性・半正定値境界）の区別',
        'Q5: Distinguishing First-Order Stationarity and Second-Order Sufficiency'
      ),
      category: t('最適性条件の理論', 'Optimality Conditions'),
      difficulty: 'exam',
      intentTag: 'definition',
      statement: t(
        '2変数滑らか関数 $f(x_1, x_2)$ の極小点判定における1階必要条件（$\\nabla f = \\mathbf{0}$）および2階十分条件（シルベスター基準 $D_1, D_2$）の論理関係として正しいものはどれか。',
        'Which logical statement correctly characterizes first-order stationarity ($\\nabla f = \\mathbf{0}$) and second-order sufficiency ($D_1, D_2$) for smooth minimization?'
      ),
      kind: 'choice',
      choices: [
        {
          id: 'syllvester-criterion',
          label: t(
            '$\\nabla f = \\mathbf{0}$ だけでは極小・極大・鞍点を区別できず、$D_1 = f_{11} > 0$ かつ $D_2 = \\det H > 0$ なら正定値で厳密極小点、$D_2 < 0$ なら不定値で鞍点と確定する',
            '$\\nabla f = \\mathbf{0}$ cannot separate minima, maxima, or saddles alone; $D_1 > 0$ and $D_2 > 0$ proves positive definiteness (strict local minimum), while $D_2 < 0$ proves an indefinite saddle point'
          ),
        },
        {
          id: 'zero-grad-always-min',
          label: t(
            '$\\nabla f(\\mathbf{x}^*) = \\mathbf{0}$ を満たす点はすべて無条件に局所最小点になる',
            'Every point satisfying $\\nabla f(\\mathbf{x}^*) = \\mathbf{0}$ is unconditionally a local minimum'
          ),
        },
        {
          id: 'd2-pos-only-min',
          label: t(
            '行列式 $D_2 = \\det H > 0$ かつ $D_1 = f_{11} < 0$ のときは、正の固有値が2つあるため局所最小点となる',
            'If $D_2 = \\det H > 0$ and $D_1 = f_{11} < 0$, both eigenvalues are positive so the point is a local minimum'
          ),
        },
      ],
      correctChoiceId: 'syllvester-criterion',
      hint: t(
        '$D_2 > 0$ かつ $D_1 < 0$ は2つの固有値がともに負（負定値＝局所最大点）を表します。',
        'Recall that $D_2 > 0$ with $D_1 < 0$ indicates two negative eigenvalues (negative definite: local maximum).'
      ),
      steps: [
        {
          label: t('シルベスター基準による2×2ヘッセ行列分類を整理する', 'Summarize Sylvester classification for 2×2 Hessians'),
          math: '\\text{Local Min}: D_1>0,\\, D_2>0;\\quad \\text{Local Max}: D_1<0,\\, D_2>0;\\quad \\text{Saddle}: D_2<0',
        },
      ],
      answerSummary: t(
        '$\\nabla f=0$ かつ $D_1>0, D_2>0$ で局所最小点、$D_2<0$ で鞍点と判定される',
        '$\\nabla f=0$ with $D_1>0, D_2>0$ ensures a local min, whereas $D_2<0$ guarantees a saddle'
      ),
    },
  ];
}

export function buildNlpCh1ParametricTemplates(
  applyPreset: (preset: NlpCh1Preset) => void,
  t: TranslateFn
): ParametricExerciseTemplate[] {
  return [
    {
      id: 'nlp-ch1-var-quad',
      label: t('2次目的関数評価類題', 'Quadratic Function Evaluation Variant'),
      difficulty: 'basic',
      build: (seed) => {
        const rng = createRng(seed);
        const x1 = randStep(rng, -1.0, 4.0, 0.5);
        const x2 = randStep(rng, -1.0, 3.0, 0.5);
        const ev = evaluateNlpPoint('quad-convex', x1, x2);
        const ans = roundTo(ev.value, 2);

        return {
          id: 'nlp-ch1-var-quad',
          isGenerated: true,
          category: t('類題（2次非線形計画）', 'Variant (Quadratic NLP)'),
          difficulty: 'basic',
          intentTag: 'calculation',
          title: t(
            `類題：点 (${x1}, ${x2}) における2次目的関数値 f(x1, x2)`,
            `Variant: Objective Value f(${x1}, ${x2}) for Quadratic Model`
          ),
          statement: t(
            `2次関数 $f(x_1, x_2) = 2x_1^2 - 2x_1 x_2 + x_2^2 - 6x_1 + 2x_2 + 10$ に対し、探索点 $\\mathbf{x} = (${x1}, ${x2})$ における目的関数値 $f(${x1}, ${x2})$ を求めよ（最小値は $\\mathbf{x}^* = (2, 1)$ での $5$）。`,
            `For the quadratic function $f(x_1, x_2) = 2x_1^2 - 2x_1 x_2 + x_2^2 - 6x_1 + 2x_2 + 10$, evaluate $f(${x1}, ${x2})$ at probe point $\\mathbf{x} = (${x1}, ${x2})$ (global min is $5$ at $(2, 1)$).`
          ),
          mathContext: `f(x_1, x_2) = 2x_1^2 - 2x_1 x_2 + x_2^2 - 6x_1 + 2x_2 + 10`,
          kind: 'numeric',
          expectedValue: ans,
          tolerance: 0.05,
          unit: '',
          inputHint: t(`例: ${ans.toFixed(1)}`, `e.g. ${ans.toFixed(1)}`),
          hint: t(
            '各項に $x_1, x_2$ を代入するか、完全平方 $f = (x_1 - 2)^2 + (x_1 - x_2 - 1)^2 + 5$ を用いると暗算でも検算できます。',
            'Substitute $(x_1, x_2)$ directly or use the sum-of-squares form $f = (x_1 - 2)^2 + (x_1 - x_2 - 1)^2 + 5$.'
          ),
          steps: [
            {
              label: t('平方完成表現または多項式へ代入して値を計算する', 'Substitute point coordinates into objective function'),
              math: `f(${x1}, ${x2}) = (${x1} - 2)^2 + (${x1} - (${x2}) - 1)^2 + 5 = ${ans}`,
            },
          ],
          answerSummary: `$f(${x1}, ${x2}) = ${ans}$`,
          onApplyPreset: () =>
            applyPreset({
              modelId: 'quad-convex',
              point: [x1, x2],
            }),
        };
      },
    },
  ];
}


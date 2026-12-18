import type { Exercise } from '../../utils/exerciseUtils';
import type { TranslateFn } from '../../utils/i18n';

export type NlpCh3ModelId = 'infra-cost' | 'log-quad' | 'quad-convex';

export interface NlpCh3Preset {
  modelId: NlpCh3ModelId;
  init: [number, number];
  targetStep: number;
}

export function buildNlpCh3Exercises(
  applyPreset: (preset: NlpCh3Preset) => void,
  t: TranslateFn
): Exercise[] {
  return [
    {
      id: 'nlp-ch3-q1',
      title: t(
        '問1：多変数ニュートン法の1回目反復計算',
        "Q1: First Iteration of Multivariable Newton's Method"
      ),
      category: t('ニュートン法の手計算', "Newton's Method Hand Calculation"),
      difficulty: 'standard',
      intentTag: 'calculation',
      statement: t(
        '制約なし非線形計画問題 $\\min f(x_1, x_2) = 2x_1 + 2x_2 + \\frac{8}{x_1} + \\frac{8}{x_2} + (x_1 - x_2)^2$ に対し、初期値 $\\mathbf{x}^{(0)} = (1, 1)$ として直線探索を行わないニュートン法を適用する。1回目の反復が終了した直後の $x_1^{(1)}$ の値を求めよ。',
        'Apply pure multivariable Newton steps (without line search) starting at $\\mathbf{x}^{(0)} = (1, 1)$ to $\\min f(x_1, x_2) = 2x_1 + 2x_2 + \\frac{8}{x_1} + \\frac{8}{x_2} + (x_1 - x_2)^2$. Find the value of $x_1^{(1)}$ after the first iteration.'
      ),
      mathContext:
        '\\mathbf{x}^{(1)} = \\mathbf{x}^{(0)} - H(\\mathbf{x}^{(0)})^{-1}\\nabla f(\\mathbf{x}^{(0)}),\\quad \\mathbf{x}^{(0)} = (1, 1)',
      kind: 'numeric',
      expectedValue: 1.375,
      tolerance: 0.005,
      unit: '',
      inputHint: t(
        '$\\mathbf{x}^{(0)} = (1, 1)$ における勾配 $\\nabla f(1,1) = (-6, -6)^T$ とヘッセ行列 $H(1,1)$ を計算して連立方程式を解きます。',
        'Evaluate the gradient $\\nabla f(1,1) = (-6, -6)^T$ and Hessian $H(1,1)$, then solve the Newton linear system.'
      ),
      hint: t(
        '$H(1,1) = \\begin{pmatrix} 18 & -2 \\\\ -2 & 18 \\end{pmatrix}$ より $18\\Delta x_1 - 2\\Delta x_2 = 6,\\; -2\\Delta x_1 + 18\\Delta x_2 = 6$。対称性より $\\Delta x_1 = \\Delta x_2 = 6/16 = 0.375$ となります。',
        'Since $H(1,1) = \\begin{pmatrix} 18 & -2 \\\\ -2 & 18 \\end{pmatrix}$, solving $18\\Delta x_1 - 2\\Delta x_2 = 6,\\; -2\\Delta x_1 + 18\\Delta x_2 = 6$ gives $\\Delta x_1 = \\Delta x_2 = 6/16 = 0.375$.'
      ),
      steps: [
        {
          label: t(
            '$\\mathbf{x}^{(0)} = (1, 1)$ で勾配とヘッセ行列を求める',
            'Compute the gradient and Hessian at $\\mathbf{x}^{(0)} = (1, 1)$'
          ),
          math: '\\nabla f(1,1) = \\begin{pmatrix} 2 - 8 + 0 \\\\ 2 - 8 - 0 \\end{pmatrix} = \\begin{pmatrix} -6 \\\\ -6 \\end{pmatrix},\\quad H(1,1) = \\begin{pmatrix} 18 & -2 \\\\ -2 & 18 \\end{pmatrix}',
        },
        {
          label: t(
            '更新ベクトル $\\Delta\\mathbf{x} = -H^{-1}\\nabla f$ を計算し、$\\mathbf{x}^{(1)}$ を求める',
            'Compute the Newton step $\\Delta\\mathbf{x} = -H^{-1}\\nabla f$ and update $\\mathbf{x}^{(1)}$'
          ),
          math: '\\Delta x_1 = \\Delta x_2 = \\frac{6}{16} = 0.375 \\implies \\mathbf{x}^{(1)} = (1.375,\\; 1.375)',
        },
      ],
      answerSummary: t(
        '$x_1^{(1)} = 1.375$（$= 11/8$、$\\mathbf{x}^{(1)} = (1.375, 1.375)$）',
        '$x_1^{(1)} = 1.375$ ($= 11/8$, so $\\mathbf{x}^{(1)} = (1.375, 1.375)$)'
      ),
      onApplyPreset: () => applyPreset({ modelId: 'infra-cost', init: [1, 1], targetStep: 0 }),
    },
    {
      id: 'nlp-ch3-q2',
      title: t(
        '問2：多変数ニュートン法の収束特性と2次関数での振る舞い',
        "Q2: Convergence Properties of Newton's Method & Behavior on Quadratics"
      ),
      category: t('ニュートン法の理論特性', "Theoretical Properties of Newton's Method"),
      difficulty: 'basic',
      intentTag: 'concept',
      statement: t(
        '直線探索なしの多変数ニュートン法 $\\mathbf{x}^{(k+1)} = \\mathbf{x}^{(k)} - H(\\mathbf{x}^{(k)})^{-1}\\nabla f(\\mathbf{x}^{(k)})$ の性質として、最も適切な記述を選べ。',
        "Which statement best describes pure multivariable Newton's method $\\mathbf{x}^{(k+1)} = \\mathbf{x}^{(k)} - H(\\mathbf{x}^{(k)})^{-1}\\nabla f(\\mathbf{x}^{(k)})$?"
      ),
      kind: 'choice',
      choices: [
        {
          id: 'a',
          label: t(
            '正定値な2次関数では任意の初期点から1回で厳密解に到達し、一般の狭義凸関数でも解の近傍で2次収束する',
            'For a positive-definite quadratic objective, it reaches the exact optimum in a single step from any starting point, and near the solution of general strictly convex functions it exhibits quadratic convergence.'
          ),
        },
        {
          id: 'b',
          label: t(
            '2次導関数を使わずに勾配の逆向きだけへ進むため、2次関数であっても最適解へ到達するには数十回の反復が必要になる',
            'Because it ignores second derivatives and only moves opposite the gradient, even a quadratic function requires dozens of iterations.'
          ),
        },
        {
          id: 'c',
          label: t(
            'ヘッセ行列が非正定値であっても、ニュートン法を使えば必ず鞍点を避けて大域的最小点にのみ収束する',
            "Even when the Hessian is indefinite, Newton's method automatically avoids saddle points and always converges to the global minimum."
          ),
        },
        {
          id: 'd',
          label: t(
            '定義域が $x_1 > 0$ の問題でも、直線探索なしでは常に領域の内部に留まり境界を越えることはない',
            'Even on problems requiring $x_1 > 0$, pure Newton steps without line search always remain strictly inside the domain.'
          ),
        },
      ],
      correctChoiceId: 'a',
      hint: t(
        'ニュートン法は現在点で関数を2次テイラー近似して最小化するため、元の関数自体が正定値2次関数なら1歩で最適解に一致します。',
        "Newton's method minimizes the second-order Taylor quadratic model at the current point—so for a positive-definite quadratic function, the model is exact and one step jumps straight to the minimum."
      ),
      steps: [
        {
          label: t(
            '2次テイラー近似の性質を確認する',
            'Inspect the second-order Taylor approximation'
          ),
          math: 'q(\\mathbf{x}) = f(\\mathbf{x}^{(k)}) + \\nabla f^T(\\mathbf{x}-\\mathbf{x}^{(k)}) + \\frac{1}{2}(\\mathbf{x}-\\mathbf{x}^{(k)})^T H (\\mathbf{x}-\\mathbf{x}^{(k)})',
        },
        {
          label: t(
            '正定値2次関数では近似が厳密一致するため1回で収束（一般には局所2次収束）',
            'Exact 1-step convergence on positive-definite quadratics; local quadratic convergence in general'
          ),
          math: '\\|\\mathbf{x}^{(k+1)} - \\mathbf{x}^*\\| \\le C \\|\\mathbf{x}^{(k)} - \\mathbf{x}^*\\|^2',
        },
      ],
      answerSummary: t(
        '正定値2次関数では1回で厳密解に到達し、一般には解近傍で2次収束する',
        '1-step exact on positive-definite quadratics; locally quadratically convergent in general'
      ),
      onApplyPreset: () => applyPreset({ modelId: 'quad-convex', init: [0, 0], targetStep: 0 }),
    },
  ];
}

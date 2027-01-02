import type { Exercise } from '../../utils/exerciseUtils';
import type { TranslateFn } from '../../utils/i18n';

type NlpCh3ModelId = 'infra-cost' | 'log-quad' | 'quad-convex';

export interface NlpCh3Preset {
  modelId: NlpCh3ModelId;
  init: [number, number];
  targetStep: number;
  theta?: number;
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
    {
      id: 'nlp-ch3-q3',
      title: t(
        '問3：正定値2次関数に対するニュートン法の1ステップ厳密収束',
        "Q3: Exact 1-Step Convergence of Newton's Method on a Positive-Definite Quadratic"
      ),
      category: t('2次モデルでの1回収束', 'Quadratic 1-Step Convergence'),
      difficulty: 'basic',
      intentTag: 'calculation',
      statement: t(
        '正定値2次関数 $f(x_1, x_2) = 2x_1^2 - 2x_1 x_2 + x_2^2 - 6x_1 + 2x_2 + 10$ に対し、初期値 $\\mathbf{x}^{(0)} = (0, 0)$ から純ニュートン法（直線探索なし）を1回だけ実行した点 $\\mathbf{x}^{(1)}$ の第1成分 $x_1^{(1)}$ を求めよ。',
        "Apply one pure Newton step from $\\mathbf{x}^{(0)} = (0, 0)$ to positive-definite quadratic $f(x_1, x_2) = 2x_1^2 - 2x_1 x_2 + x_2^2 - 6x_1 + 2x_2 + 10$. Find the first coordinate $x_1^{(1)}$ after iteration 1."
      ),
      mathContext: '\\nabla f(0,0) = \\begin{pmatrix} -6 \\\\ 2 \\end{pmatrix},\\quad H = \\begin{pmatrix} 4 & -2 \\\\ -2 & 2 \\end{pmatrix}',
      kind: 'numeric',
      expectedValue: 2,
      tolerance: 0.02,
      unit: '',
      inputHint: t('数値を入力', 'Enter a number'),
      hint: t(
        '$H^{-1} = \\frac{1}{4}\\begin{pmatrix} 2 & 2 \\\\ 2 & 4 \\end{pmatrix}$ を用いて $\\Delta\\mathbf{x} = -H^{-1}\\nabla f(0,0) = (2, 1)^T$ を計算します。',
        'Invert $H^{-1} = \\frac{1}{4}\\begin{pmatrix} 2 & 2 \\\\ 2 & 4 \\end{pmatrix}$ to get step $\\Delta\\mathbf{x} = -H^{-1}\\nabla f(0,0) = (2, 1)^T$.'
      ),
      steps: [
        {
          label: t('ニュートン方程式 $H\\Delta\\mathbf{x} = -\\nabla f(0,0)$ を解く', 'Solve Newton linear system $H\\Delta\\mathbf{x} = -\\nabla f(0,0)$'),
          math: '\\mathbf{x}^{(1)} = \\begin{pmatrix} 0 \\\\ 0 \\end{pmatrix} - \\frac{1}{4}\\begin{pmatrix} 2 & 2 \\\\ 2 & 4 \\end{pmatrix}\\begin{pmatrix} -6 \\\\ 2 \\end{pmatrix} = \\begin{pmatrix} 2.0 \\\\ 1.0 \\end{pmatrix}',
        },
      ],
      answerSummary: t('$x_1^{(1)} = 2.0$（1歩で厳密解 $(2, 1)$ に到達）', '$x_1^{(1)} = 2.0$ (exact optimum $(2, 1)$ reached in 1 step)'),
      onApplyPreset: () => applyPreset({ modelId: 'quad-convex', init: [0, 0], targetStep: 1 }),
    },
    {
      id: 'nlp-ch3-q4',
      title: t(
        '問4：パラメータ変更モデル（$\\theta = 5$）における初期点 $\\mathbf{x}^{(0)}=(2, 2)$ からのニュートン更新 $x_2^{(1)}$',
        'Q4: Updating $x_2^{(1)}$ via Newton Step from $\\mathbf{x}^{(0)} = (2, 2)$ at $\\theta = 5$'
      ),
      category: t('多変数ニュートンステップ計算', 'Multivariate Newton Update'),
      difficulty: 'exam',
      intentTag: 'combined-application',
      statement: t(
        'インフラ維持モデル $f(x_1, x_2; \\theta=5) = 5x_1 + 2x_2 + \\frac{8}{x_1} + \\frac{8}{x_2} + (x_1 - x_2)^2$ に対し、$\\mathbf{x}^{(0)} = (2, 2)$（$\\nabla f = (3, 0)^T,\\; H = \\begin{pmatrix} 4 & -2 \\\\ -2 & 4 \\end{pmatrix}$）からニュートン法を1回適用した後の第2成分 $x_2^{(1)}$ を求めよ。',
        'Starting at $\\mathbf{x}^{(0)} = (2, 2)$ for $f(x_1, x_2; \\theta=5) = 5x_1 + 2x_2 + \\frac{8}{x_1} + \\frac{8}{x_2} + (x_1 - x_2)^2$ where $\\nabla f = (3, 0)^T$ and $H = \\begin{pmatrix} 4 & -2 \\\\ -2 & 4 \\end{pmatrix}$, find $x_2^{(1)}$ after one pure Newton step.'
      ),
      mathContext: '\\mathbf{x}^{(1)} = \\begin{pmatrix} 2 \\\\ 2 \\end{pmatrix} - \\frac{1}{12}\\begin{pmatrix} 4 & 2 \\\\ 2 & 4 \\end{pmatrix}\\begin{pmatrix} 3 \\\\ 0 \\end{pmatrix}',
      kind: 'numeric',
      expectedValue: 1.5,
      tolerance: 0.02,
      unit: '',
      inputHint: t('数値を入力', 'Enter a number'),
      hint: t(
        '$\\det H = 12$ より $\\Delta x_1 = -(4\\times 3)/12 = -1.0$、$\\Delta x_2 = -(2\\times 3)/12 = -0.5$ となり、非対角ヘッセ項を通じて $x_2$ も同時に調整されます。',
        'With $\\det H = 12$, $\\Delta x_1 = -1.0$ and $\\Delta x_2 = -0.5$; off-diagonal coupling updates $x_2$ simultaneously despite $\\partial f / \\partial x_2 = 0$.'
      ),
      steps: [
        {
          label: t('逆ヘッセ行列を掛けて更新ベクトルと $\\mathbf{x}^{(1)}$ を求める', 'Multiply by $H^{-1}$ and update $\\mathbf{x}^{(1)}$'),
          math: '\\Delta\\mathbf{x} = \\begin{pmatrix} -1.0 \\\\ -0.5 \\end{pmatrix} \\implies \\mathbf{x}^{(1)} = \\begin{pmatrix} 1.0 \\\\ 1.5 \\end{pmatrix} \\implies x_2^{(1)} = 1.5',
        },
      ],
      answerSummary: '$x_2^{(1)} = 1.5$ ($\\mathbf{x}^{(1)} = (1.0, 1.5)$)',
      onApplyPreset: () => applyPreset({ modelId: 'infra-cost', init: [2, 2], targetStep: 1, theta: 5 }),
    },
    {
      id: 'nlp-ch3-q5',
      title: t(
        '問5：最急降下法との比較および純ニュートン法の定義域超過リスク',
        "Q5: Steepest Descent Zig-Zagging vs. Pure Newton's Domain-Overshoot Risk"
      ),
      category: t('収束性と安全策', 'Convergence & Safeguarding'),
      difficulty: 'standard',
      intentTag: 'sign-boundary',
      statement: t(
        '最急降下法と直線探索（減衰）なしの純ニュートン法を現場コスト関数（細長い谷や対数障壁 $x_i > 0$ を含む問題）へ適用する際の実務上の比較として正しいものはどれか。',
        'Which practical comparison holds between steepest descent and undamped Newton’s method on ill-conditioned valleys or log/barrier domains ($x_i > 0$)?'
      ),
      kind: 'choice',
      choices: [
        {
          id: 'newton-never-leaves-domain',
          label: t(
            '逆数や対数項で発散障壁がある場合でも、純ニュートンステップ $\\mathbf{x} - H^{-1}\\nabla f$ は絶対に $x_i \\le 0$ へ飛び出すことはない',
            'Even near reciprocal/log barriers, an undamped Newton step $\\mathbf{x} - H^{-1}\\nabla f$ can never jump across $x_i \\le 0$'
          ),
        },
        {
          id: 'steepest-quadratic',
          label: t(
            '最急降下法はヘッセ行列の逆行列計算不要で常に1ステップ2次収束を達成するため、どの問題でもニュートン法より高速である',
            'Steepest descent achieves quadratic convergence in 1 step without Hessians, outperforming Newton everywhere'
          ),
        },
        {
          id: 'zigzag-vs-overshoot',
          label: t(
            '最急降下法はヘッセ行列の条件数が大きい細長い谷でジグザグ運動により線形収束へ停滞しやすく、純ニュートン法は解近傍で2次収束するものの、直線探索なしでは正値定義域（$x_i > 0$）を越える過大ステップを踏む危険がある',
            'Steepest descent zig-zags slowly (linear convergence) along ill-conditioned valleys; pure Newton converges quadratically near optima, yet without line search it can overshoot past $x_i > 0$ domain boundaries'
          ),
        },
      ],
      correctChoiceId: 'zigzag-vs-overshoot',
      hint: t(
        '条件数 $\\kappa = \\lambda_{\\max}/\\lambda_{\\min} \\gg 1$ での最急降下の振動と、直線探索（アルミホ条件＋バックトラック）でステップ幅 $\\alpha \\in (0, 1]$ を縮める理由を想起します。',
        'Contrast condition-number $\\kappa$ zig-zagging in steepest descent against backtracking line search enforcing domain feasibility and descent.'
      ),
      steps: [
        {
          label: t('アルゴリズム比較と減衰付きニュートン法の方針を確認する', 'Compare convergence vs. line-search safeguarding'),
          math: '\\text{Steepest descent}: \\mathcal{O}\\!\\left(\\left(\\tfrac{\\kappa-1}{\\kappa+1}\\right)^k\\right),\\qquad \\text{Damped Newton}: \\mathbf{x}^{(k+1)} = \\mathbf{x}^{(k)} - \\alpha_k H_k^{-1}\\nabla f_k',
        },
      ],
      answerSummary: t(
        '最急降下法は悪条件谷でジグザグ停滞し、純ニュートン法は定義域逸脱を防ぐため直線探索（減衰 $\\alpha_k$）と併用するのが安全である',
        'Steepest descent zig-zags in narrow valleys; pure Newton requires line-search damping ($\\alpha_k$) to prevent domain overshoot'
      ),
    },
  ];
}

import { solveParametricOptimum } from '../../utils/mathProgramming';
import type { Exercise } from '../../utils/exerciseUtils';
import type { TranslateFn } from '../../utils/i18n';
import {
  createRng,
  randStep,
  roundTo,
  type ParametricExerciseTemplate,
} from '../../utils/parametricEngine';

export type NlpCh2ModelId = 'infra-cost' | 'log-quad';

export interface NlpCh2Preset {
  modelId: NlpCh2ModelId;
  theta: number;
}

export function buildNlpCh2Exercises(
  applyPreset: (preset: NlpCh2Preset) => void,
  t: TranslateFn
): Exercise[] {
  return [
    {
      id: 'nlp-ch2-q1',
      title: t(
        '問1：包絡線定理による最適値関数 F*(θ) の微分値',
        'Q1: Derivative of Optimal Value Function F*(θ) via the Envelope Theorem'
      ),
      category: t('包絡線定理 (Envelope Theorem)', 'Envelope Theorem'),
      difficulty: 'standard',
      intentTag: 'calculation',
      statement: t(
        '対数障壁・2次配分モデル $f(x_1, x_2; \\theta) = \\theta x_1^2 + 2x_2^2 - 6\\ln x_1 - 2\\ln x_2 - x_1 x_2$（$x_1, x_2 > 0,\\; \\theta > 0.25$）において、$\\theta = 1$ のときの最適解は $\\mathbf{x}^*(1) = (2, 1)$ である。最適値関数 $F^*(\\theta) = f(\\mathbf{x}^*(\\theta); \\theta)$ について、包絡線定理を用いて $\\theta = 1$ における微分係数 $\\left.\\frac{dF^*}{d\\theta}\\right|_{\\theta=1}$ を求めよ。',
        'For the log-barrier quadratic model $f(x_1, x_2; \\theta) = \\theta x_1^2 + 2x_2^2 - 6\\ln x_1 - 2\\ln x_2 - x_1 x_2$ ($x_1, x_2 > 0,\\; \\theta > 0.25$), the optimal solution at $\\theta = 1$ is $\\mathbf{x}^*(1) = (2, 1)$. Let $F^*(\\theta) = f(\\mathbf{x}^*(\\theta); \\theta)$. Use the Envelope Theorem to find $\\left.\\frac{dF^*}{d\\theta}\\right|_{\\theta=1}$.'
      ),
      mathContext:
        '\\frac{dF^*}{d\\theta}(\\theta) = \\left.\\frac{\\partial f(x_1, x_2; \\theta)}{\\partial\\theta}\\right|_{\\mathbf{x}=\\mathbf{x}^*(\\theta)}',
      kind: 'numeric',
      expectedValue: 4,
      tolerance: 0.05,
      unit: '',
      inputHint: t(
        '一階の最適性条件 $\\nabla f = \\mathbf{0}$ により、$d\\mathbf{x}^*/d\\theta$ を経由する項が消えて $\\partial f/\\partial\\theta$ のみが残ります。',
        'Because $\\nabla f(\\mathbf{x}^*) = \\mathbf{0}$, the indirect term through $d\\mathbf{x}^*/d\\theta$ vanishes, leaving only $\\partial f/\\partial\\theta$.'
      ),
      hint: t(
        '$f$ を $\\theta$ で偏微分すると $\\partial f/\\partial\\theta = x_1^2$ になります。これに $x_1^*(1) = 2$ を代入してください。',
        'Differentiating $f$ partially with respect to $\\theta$ gives $\\partial f/\\partial\\theta = x_1^2$. Evaluate this at $x_1^*(1) = 2$.'
      ),
      steps: [
        {
          label: t(
            '包絡線定理を適用し、連鎖律の項 $\\nabla f \\cdot (d\\mathbf{x}^*/d\\theta) = 0$ を消去する',
            'Apply the Envelope Theorem to drop the zero chain-rule term $\\nabla f \\cdot (d\\mathbf{x}^*/d\\theta) = 0$'
          ),
          math: '\\frac{dF^*}{d\\theta} = \\nabla_{\\mathbf{x}} f(\\mathbf{x}^*)\\cdot\\frac{d\\mathbf{x}^*}{d\\theta} + \\frac{\\partial f}{\\partial\\theta}(\\mathbf{x}^*;\\theta) = \\left(x_1^*(\\theta)\\right)^2',
        },
        {
          label: t(
            '$\\theta = 1$ における $x_1^*(1) = 2$ を代入する',
            'Substitute $x_1^*(1) = 2$ at $\\theta = 1$'
          ),
          math: '\\left.\\frac{dF^*}{d\\theta}\\right|_{\\theta=1} = 2^2 = 4',
        },
      ],
      answerSummary: '$\\left.\\frac{dF^*}{d\\theta}\\right|_{\\theta=1} = 4$',
      onApplyPreset: () => applyPreset({ modelId: 'log-quad', theta: 1 }),
    },
    {
      id: 'nlp-ch2-q2',
      title: t(
        '問2：陰関数定理による最適解の感度 $dx_1^*/d\\theta$ の計算',
        'Q2: Solution Sensitivity $dx_1^*/d\\theta$ via the Implicit Function Theorem'
      ),
      category: t('陰関数定理と感度分析', 'Implicit Function Theorem & Sensitivity'),
      difficulty: 'exam',
      intentTag: 'calculation',
      statement: t(
        '問1と同じモデル $f(x_1, x_2; \\theta) = \\theta x_1^2 + 2x_2^2 - 6\\ln x_1 - 2\\ln x_2 - x_1 x_2$ の一階の最適性条件 $\\nabla f(\\mathbf{x}^*(\\theta); \\theta) = \\mathbf{0}$ の両辺を $\\theta$ で微分して線形連立方程式を立て、$\\theta = 1$（$\\mathbf{x}^* = (2, 1)$）における最適解の感度 $\\left.\\frac{dx_1^*}{d\\theta}\\right|_{\\theta=1}$ を求めよ（小数で回答可）。',
        'For the same model $f(x_1, x_2; \\theta) = \\theta x_1^2 + 2x_2^2 - 6\\ln x_1 - 2\\ln x_2 - x_1 x_2$, differentiate the first-order condition $\\nabla f(\\mathbf{x}^*(\\theta); \\theta) = \\mathbf{0}$ with respect to $\\theta$ and solve the resulting linear system at $\\theta = 1$ ($\\mathbf{x}^* = (2, 1)$) for $\\left.\\frac{dx_1^*}{d\\theta}\\right|_{\\theta=1}$ (decimal allowed).'
      ),
      mathContext:
        'H(\\mathbf{x}^*; 1)\\begin{pmatrix} dx_1^*/d\\theta \\\\ dx_2^*/d\\theta \\end{pmatrix} = -\\frac{\\partial \\nabla f}{\\partial\\theta}(\\mathbf{x}^*; 1)',
      kind: 'numeric',
      expectedValue: -1.2,
      tolerance: 0.02,
      unit: '',
      inputHint: t(
        '$H(2,1) = [[3.5, -1], [-1, 6]]$、右辺ベクトルは $(-2x_1^*, 0)^T = (-4, 0)^T$ となります。',
        'At $\\mathbf{x}^* = (2, 1)$, $H(2,1) = [[3.5, -1], [-1, 6]]$ and the RHS vector is $(-2x_1^*, 0)^T = (-4, 0)^T$.'
      ),
      hint: t(
        '$3.5 (dx_1^*/d\\theta) - (dx_2^*/d\\theta) = -4$ と $-(dx_1^*/d\\theta) + 6 (dx_2^*/d\\theta) = 0$ を連立します。$\\det(H) = 21 - 1 = 20$ です。',
        'Solve $3.5 (dx_1^*/d\\theta) - (dx_2^*/d\\theta) = -4$ and $-(dx_1^*/d\\theta) + 6 (dx_2^*/d\\theta) = 0$ with $\\det(H) = 21 - 1 = 20$.'
      ),
      steps: [
        {
          label: t(
            '一階条件の両辺を $\\theta$ で微分して連立方程式を作る',
            'Differentiate the first-order condition with respect to $\\theta$'
          ),
          math: '\\begin{pmatrix} 2\\theta + 6/x_1^2 & -1 \\\\ -1 & 4 + 2/x_2^2 \\end{pmatrix}\\begin{pmatrix} dx_1^*/d\\theta \\\\ dx_2^*/d\\theta \\end{pmatrix} = \\begin{pmatrix} -2x_1^* \\\\ 0 \\end{pmatrix}',
        },
        {
          label: t(
            '$\\theta = 1,\\; (x_1^*, x_2^*) = (2, 1)$ を代入して解く',
            'Substitute $\\theta = 1,\\; (x_1^*, x_2^*) = (2, 1)$ and solve'
          ),
          math: '\\begin{pmatrix} 7/2 & -1 \\\\ -1 & 6 \\end{pmatrix}\\begin{pmatrix} dx_1^*/d\\theta \\\\ dx_2^*/d\\theta \\end{pmatrix} = \\begin{pmatrix} -4 \\\\ 0 \\end{pmatrix} \\implies \\frac{dx_1^*}{d\\theta} = -\\frac{24}{20} = -1.2\\quad \\left(\\frac{dx_2^*}{d\\theta} = -0.2\\right)',
        },
      ],
      answerSummary: t(
        '$\\left.\\frac{dx_1^*}{d\\theta}\\right|_{\\theta=1} = -1.2$（$= -6/5$）',
        '$\\left.\\frac{dx_1^*}{d\\theta}\\right|_{\\theta=1} = -1.2$ ($= -6/5$)'
      ),
      onApplyPreset: () => applyPreset({ modelId: 'log-quad', theta: 1 }),
    },
    {
      id: 'nlp-ch2-q3',
      title: t(
        '問3：対数障壁モデルの最適値に対する包絡線定理（$\\left.\\frac{df^*}{d\\theta}\\right|_{\\theta=1}$）',
        'Q3: Envelope Theorem Sensitivity $df^*/d\\theta$ at $\\theta = 1$ for Log-Barrier Quadratic Model'
      ),
      category: t('包絡線定理の適用', 'Envelope Theorem Application'),
      difficulty: 'standard',
      intentTag: 'calculation',
      statement: t(
        'パラメータ付き狭義凸問題 $\\min f(x_1, x_2; \\theta) = \\theta x_1^2 + 2x_2^2 - 6\\ln x_1 - 2\\ln x_2 - x_1 x_2$ について、$\\theta = 1$ のときの最適解は $(x_1^*, x_2^*) = (2, 1)$ である。包絡線定理を用いて最適目的値の変化率 $\\left.\\frac{df^*}{d\\theta}\\right|_{\\theta=1}$ を求めよ。',
        'For parametric strictly convex model $f(x_1, x_2; \\theta) = \\theta x_1^2 + 2x_2^2 - 6\\ln x_1 - 2\\ln x_2 - x_1 x_2$, the optimum at $\\theta = 1$ is $(x_1^*, x_2^*) = (2, 1)$. Use the Envelope Theorem to compute $df^*/d\\theta$ at $\\theta = 1$.'
      ),
      mathContext: '\\frac{df^*}{d\\theta} = \\left.\\frac{\\partial f}{\\partial\\theta}\\right|_{\\mathbf{x}=\\mathbf{x}^*} = (x_1^*)^2',
      kind: 'numeric',
      expectedValue: 4,
      tolerance: 0.05,
      unit: '',
      inputHint: t('例: 4', 'e.g. 4'),
      hint: t(
        '最適点では $\\nabla_\\mathbf{x} f = \\mathbf{0}$ となるため、間接項 $\\nabla_\\mathbf{x} f \\cdot (d\\mathbf{x}^*/d\\theta)$ が消え、偏微分 $\\partial f / \\partial\\theta = x_1^2$ に $x_1^* = 2$ を代入するだけで求まります。',
        'At optimality $\\nabla_\\mathbf{x} f = \\mathbf{0}$ cancels indirect derivative terms, leaving $\\partial f / \\partial\\theta = (x_1^*)^2$ evaluated at $x_1^* = 2$.'
      ),
      steps: [
        {
          label: t('最適点の1階条件と包絡線定理から $df^*/d\\theta$ を算出する', 'Apply the Envelope Theorem at $(x_1^*, x_2^*) = (2, 1)$'),
          math: '\\left.\\frac{df^*}{d\\theta}\\right|_{\\theta=1} = \\frac{\\partial f}{\\partial\\theta}(2, 1; 1) = 2^2 = 4.0',
        },
      ],
      answerSummary: '$\\left.\\frac{df^*}{d\\theta}\\right|_{\\theta=1} = 4.0$',
      onApplyPreset: () => applyPreset({ modelId: 'log-quad', theta: 1 }),
    },
    {
      id: 'nlp-ch2-q4',
      title: t(
        '問4：インフラ維持配分モデル（$\\theta = 2$）における最適総コスト $f^*(2)$',
        'Q4: Optimal Total Cost $f^*(2)$ of the Strictly Convex Infrastructure Model'
      ),
      category: t('最適値の直接計算', 'Parametric Optimum Value'),
      difficulty: 'basic',
      intentTag: 'combined-application',
      statement: t(
        '狭義凸問題 $f(x_1, x_2; \\theta) = \\theta x_1 + 2x_2 + \\frac{8}{x_1} + \\frac{8}{x_2} + (x_1 - x_2)^2$ において $\\theta = 2$ のとき、勾配 $\\nabla f = \\mathbf{0}$ を満たす大域最適解は対称性より $(x_1^*, x_2^*) = (2, 2)$ となる。最小目的値 $f^*(2)$ を求めよ。',
        'For $f(x_1, x_2; \\theta) = \\theta x_1 + 2x_2 + \\frac{8}{x_1} + \\frac{8}{x_2} + (x_1 - x_2)^2$ with $\\theta = 2$, symmetry yields unique global minimizer $(x_1^*, x_2^*) = (2, 2)$. Compute the minimum objective $f^*(2)$.'
      ),
      mathContext: 'f^*(2) = 2(2) + 2(2) + \\frac{8}{2} + \\frac{8}{2} + (2 - 2)^2',
      kind: 'numeric',
      expectedValue: 16,
      tolerance: 0.1,
      unit: '',
      inputHint: t('例: 16', 'e.g. 16'),
      hint: t(
        '$x_1^* = x_2^* = 2$ では相互作用項 $(x_1 - x_2)^2 = 0$ になり、各単価項と逆数ペナルティ項がいずれも $4$ ずつ足されます。',
        'With $x_1^* = x_2^* = 2$, coupling term $(x_1 - x_2)^2 = 0$ and the four remaining terms each equal $4$.'
      ),
      steps: [
        {
          label: t('最適解 $(2, 2)$ を目的関数へ代入する', 'Substitute $(2, 2)$ into $f(x_1, x_2; 2)$'),
          math: 'f^*(2) = 4 + 4 + 4 + 4 + 0 = 16',
        },
      ],
      answerSummary: '$f^*(2) = 16$ ($x_1^* = x_2^* = 2$)',
      onApplyPreset: () => applyPreset({ modelId: 'infra-cost', theta: 2 }),
    },
    {
      id: 'nlp-ch2-q5',
      title: t(
        '問5：狭義凸性の大域最適保証と陰関数・包絡線定理の意味',
        'Q5: Uniqueness under Strict Convexity & Why Envelope Theorem Ignores $dx^*/d\\theta$'
      ),
      category: t('狭義凸性と感度理論', 'Convexity & Sensitivity Theory'),
      difficulty: 'exam',
      intentTag: 'concept',
      statement: t(
        '凸開領域上でヘッセ行列が常に正定値（狭義凸）となるパラメータ付き最小化問題 $\\min f(\\mathbf{x}; \\theta)$ の性質として正しいものはどれか。',
        'For a smooth parametric minimization problem $\\min f(\\mathbf{x}; \\theta)$ whose Hessian is strictly positive definite everywhere on a convex domain, which statement holds?'
      ),
      kind: 'choice',
      choices: [
        {
          id: 'unique-global-envelope',
          label: t(
            '停留点 $\\nabla f = \\mathbf{0}$ は存在すれば唯一の大域的最小点になり、その最適値のパラメータ感度 $df^*/d\\theta$ は最適解移動 $d\\mathbf{x}^*/d\\theta$ を解かなくても直接 $\\partial f / \\partial\\theta$ で求まる（包絡線定理）',
            'Any stationary point $\\nabla f = \\mathbf{0}$ is the unique global minimum, and parameter sensitivity $df^*/d\\theta$ equals $\\partial f/\\partial\\theta$ directly without solving for $d\\mathbf{x}^*/d\\theta$ (Envelope Theorem)'
          ),
        },
        {
          id: 'multiple-local-minima',
          label: t(
            '狭義凸関数であっても、離れた場所に別の局所最小点や鞍点が無数に存在し得る',
            'Even strictly convex functions frequently possess multiple distinct local minima and saddle points'
          ),
        },
        {
          id: 'envelope-requires-dx',
          label: t(
            '包絡線定理を使うには、常に逆ヘッセ行列を用いて設計変数感度 $d\\mathbf{x}^*/d\\theta$ を先に計算しなければならない',
            'Applying the Envelope Theorem strictly requires solving $-H^{-1}(\\partial\\nabla f/\\partial\\theta)$ for $d\\mathbf{x}^*/d\\theta$ first'
          ),
        },
      ],
      correctChoiceId: 'unique-global-envelope',
      hint: t(
        '連鎖律 $df^*/d\\theta = \\nabla_{\\mathbf{x}} f \\cdot (d\\mathbf{x}^*/d\\theta) + \\partial f/\\partial\\theta$ において最適条件 $\\nabla_{\\mathbf{x}} f(\\mathbf{x}^*) = \\mathbf{0}$ が第1項を消去します。',
        'By the chain rule, $\\nabla_{\\mathbf{x}} f(\\mathbf{x}^*) = \\mathbf{0}$ eliminates the $\\nabla f \\cdot (d\\mathbf{x}^*/d\\theta)$ term.'
      ),
      steps: [
        {
          label: t('狭義凸性と連鎖律の1階消去を確認する', 'Verify strict convexity uniqueness and envelope identity'),
          math: '\\frac{df^*}{d\\theta} = \\underbrace{\\nabla_{\\mathbf{x}} f(\\mathbf{x}^*)^T}_{=\\mathbf{0}}\\frac{d\\mathbf{x}^*}{d\\theta} + \\frac{\\partial f}{\\partial\\theta}(\\mathbf{x}^*;\\theta) = \\frac{\\partial f}{\\partial\\theta}(\\mathbf{x}^*;\\theta)',
        },
      ],
      answerSummary: t(
        '狭義凸なら停留点は唯一の大域最小点となり、包絡線定理により $df^*/d\\theta = \\partial f/\\partial\\theta$ と直接計算できる',
        'Strict convexity ensures a unique global minimum, and the Envelope Theorem gives $df^*/d\\theta = \\partial f/\\partial\\theta$ directly'
      ),
    },
  ];
}

export function buildNlpCh2ParametricTemplates(
  applyPreset: (preset: NlpCh2Preset) => void,
  t: TranslateFn
): ParametricExerciseTemplate[] {
  return [
    {
      id: 'nlp-ch2-var-envelope',
      label: t('包絡線定理感度類題', 'Envelope Theorem Sensitivity Variant'),
      difficulty: 'exam',
      build: (seed) => {
        const rng = createRng(seed);
        const theta = randStep(rng, 0.5, 4.0, 0.25);
        const opt = solveParametricOptimum('log-quad', theta);
        const x1Star = roundTo(opt.xStar[0], 4);
        const x2Star = roundTo(opt.xStar[1], 4);
        const ans = roundTo(opt.dFDtheta, 3);

        return {
          id: 'nlp-ch2-var-envelope',
          isGenerated: true,
          category: t('類題（包絡線定理）', 'Variant (Envelope Theorem)'),
          difficulty: 'exam',
          intentTag: 'calculation',
          title: t(
            `類題：包絡線定理による dF*/dθ（θ = ${theta}）`,
            `Variant: Envelope Derivative dF*/dtheta at theta = ${theta}`
          ),
          statement: t(
            `対数障壁・2次配分モデル $f(x_1, x_2; \\theta) = \\theta x_1^2 + 2x_2^2 - 6\\ln x_1 - 2\\ln x_2 - x_1 x_2$ において、$\\theta = ${theta}$ での数値最適解は $\\mathbf{x}^*(${theta}) \\approx (${x1Star}, ${x2Star})$ である。包絡線定理より最適値関数の微分係数 $\\left.\\frac{dF^*}{d\\theta}\\right|_{\\theta=${theta}}$ を求めよ。`,
            `For the log-barrier quadratic model $f(x_1, x_2; \\theta) = \\theta x_1^2 + 2x_2^2 - 6\\ln x_1 - 2\\ln x_2 - x_1 x_2$, the numerical optimum at $\\theta = ${theta}$ is $\\mathbf{x}^*(${theta}) \\approx (${x1Star}, ${x2Star})$. Using the Envelope Theorem, compute $\\left.\\frac{dF^*}{d\\theta}\\right|_{\\theta=${theta}}$.`
          ),
          mathContext: `\\frac{dF^*}{d\\theta}(\\theta) = \\left.\\frac{\\partial f}{\\partial\\theta}\\right|_{\\mathbf{x}=\\mathbf{x}^*(\\theta)} = \\left(x_1^*(\\theta)\\right)^2`,
          kind: 'numeric',
          expectedValue: ans,
          tolerance: 0.03,
          unit: '',
          inputHint: t(`例: ${ans.toFixed(2)}`, `e.g. ${ans.toFixed(2)}`),
          hint: t(
            '包絡線定理により間接微分項が消えるため、$f$ を $\\theta$ で偏微分した $x_1^2$ に $x_1^*$ を代入するだけで求まります。',
            'Because the Envelope Theorem eliminates the indirect chain-rule terms, simply square $x_1^*$ from $\\partial f / \\partial\\theta = x_1^2$.'
          ),
          steps: [
            {
              label: t('偏微分 $\\partial f / \\partial\\theta = x_1^2$ に $x_1^*$ を代入する', 'Substitute $x_1^*$ into $\\partial f / \\partial\\theta = x_1^2$'),
              math: `\\left.\\frac{dF^*}{d\\theta}\\right|_{\\theta=${theta}} = (${x1Star})^2 = ${ans}`,
            },
          ],
          answerSummary: `$dF^*/d\\theta = ${ans}$`,
          onApplyPreset: () =>
            applyPreset({
              modelId: 'log-quad',
              theta,
            }),
        };
      },
    },
  ];
}


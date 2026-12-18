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


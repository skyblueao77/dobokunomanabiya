import type { SignConvention } from '../../utils/continuumPhysics';
import type { Exercise } from '../../utils/exerciseUtils';
import type { TranslateFn } from '../../utils/i18n';

export interface Ch2CauchyPreset {
  convention: SignConvention;
  sxx: number;
  syy: number;
  txy: number;
  theta: number;
  tiltZ: number;
}

export function buildCh2CauchyTransformExercises(
  applyPreset: (preset: Ch2CauchyPreset) => void,
  t: TranslateFn
): Exercise[] {
  return [
    {
      id: 'ch2-q1',
      title: t(
        '問1：コーシーの公式による斜面の垂直応力 $\\sigma_n$',
        'Q1: Normal Stress $\\sigma_n$ on an Inclined Plane via Cauchy Formula'
      ),
      category: t('コーシーの公式', "Cauchy's Formula"),
      difficulty: 'standard',
      intentTag: 'calculation',
      statement: t(
        "2次元応力場（圧縮正）において $\\sigma_x = 160$ kPa, $\\sigma_y = 80$ kPa, $\\tau_{xy} = 30$ kPa であるとき、法線ベクトルが $x$ 軸から反時計回りに $\\theta = 30^\\circ$ をなす断面（$\\mathbf{n} = (\\cos 30^\\circ, \\sin 30^\\circ)$）に作用する垂直応力 $\\sigma_n$ ($= \\sigma_{x'}$) を求めよ。",
        "In a 2D compression-positive stress field ($\\sigma_x = 160$ kPa, $\\sigma_y = 80$ kPa, $\\tau_{xy} = 30$ kPa), compute the normal stress $\\sigma_n = \\sigma_{x'}$ (kPa) acting on a plane whose unit normal $\\mathbf{n} = (\\cos 30^\\circ, \\sin 30^\\circ)$ makes angle $\\theta = 30^\\circ$ CCW from the $x$-axis."
      ),
      kind: 'numeric',
      expectedValue: 165.98,
      tolerance: 0.6,
      unit: 'kPa',
      inputHint: t(
        '小数第1位または第2位まで入力（例: 142.5）',
        'Enter to 1 or 2 decimal places (e.g. 142.5)'
      ),
      hint: t(
        "$\\sigma_{x'} = \\frac{\\sigma_x+\\sigma_y}{2} + \\frac{\\sigma_x-\\sigma_y}{2}\\cos(2\\theta) + \\tau_{xy}\\sin(2\\theta)$ または $\\mathbf{n}^T \\boldsymbol{\\sigma} \\mathbf{n}$ を計算します。$2\\theta = 60^\\circ$ です。",
        "Compute $\\sigma_{x'} = \\frac{\\sigma_x+\\sigma_y}{2} + \\frac{\\sigma_x-\\sigma_y}{2}\\cos(2\\theta) + \\tau_{xy}\\sin(2\\theta)$ or $\\mathbf{n}^T \\boldsymbol{\\sigma} \\mathbf{n}$ with $2\\theta = 60^\\circ$."
      ),
      steps: [
        {
          label: t(
            '法線ベクトル $\\mathbf{n}$ とコーシーの公式 $\\mathbf{t} = \\boldsymbol{\\sigma}\\mathbf{n}$ を計算する',
            "Compute unit normal $\\mathbf{n}$ and traction vector $\\mathbf{t} = \\boldsymbol{\\sigma}\\mathbf{n}$"
          ),
          math: '\\mathbf{n} = \\begin{pmatrix} \\cos 30^\\circ \\\\ \\sin 30^\\circ \\end{pmatrix} = \\begin{pmatrix} 0.8660 \\\\ 0.5000 \\end{pmatrix},\\quad \\mathbf{t} = \\begin{pmatrix} 160 & 30 \\\\ 30 & 80 \\end{pmatrix}\\begin{pmatrix} 0.8660 \\\\ 0.5000 \\end{pmatrix} = \\begin{pmatrix} 153.56 \\\\ 65.98 \\end{pmatrix}',
        },
        {
          label: t(
            '垂直応力 $\\sigma_n = \\mathbf{n} \\cdot \\mathbf{t}$（または座標変換公式）を求める',
            'Compute normal stress $\\sigma_n = \\mathbf{n} \\cdot \\mathbf{t}$'
          ),
          math: '\\sigma_n = \\frac{160+80}{2} + \\frac{160-80}{2}\\cos 60^\\circ + 30\\sin 60^\\circ = 120 + 20 + 25.98 \\approx 165.98\\text{ kPa}',
        },
      ],
      answerSummary: '165.98 kPa',
      onApplyPreset: () =>
        applyPreset({
          convention: 'compression',
          sxx: 160,
          syy: 80,
          txy: 30,
          theta: 30,
          tiltZ: 0,
        }),
    },
    {
      id: 'ch2-q2',
      title: t(
        "問2：座標変換後のせん断応力 $\\tau_{x'y'}$",
        "Q2: Transformed Shear Stress $\\tau_{x'y'}$ After Coordinate Rotation"
      ),
      category: t('座標変換公式', 'Stress Transformation'),
      difficulty: 'standard',
      intentTag: 'sign-boundary',
      statement: t(
        "問1と同じ応力状態（$\\sigma_x = 160$ kPa, $\\sigma_y = 80$ kPa, $\\tau_{xy} = 30$ kPa）において、座標軸を反時計回りに $\\theta = 30^\\circ$ 回転した後のせん断応力 $\\tau_{x'y'}$ を求めよ（符号も含めて回答）。",
        "Using the same stress state as Q1 ($\\sigma_x = 160$ kPa, $\\sigma_y = 80$ kPa, $\\tau_{xy} = 30$ kPa), compute the transformed shear stress $\\tau_{x'y'}$ (including sign) after rotating axes CCW by $\\theta = 30^\\circ$."
      ),
      kind: 'numeric',
      expectedValue: -19.64,
      tolerance: 0.6,
      unit: 'kPa',
      inputHint: t(
        '負号が必要な場合は - を付けて入力してください（例: -24.5）。',
        'Include the minus sign if negative (e.g. -24.5).'
      ),
      hint: t(
        "$\\tau_{x'y'} = -\\frac{\\sigma_x - \\sigma_y}{2}\\sin(2\\theta) + \\tau_{xy}\\cos(2\\theta)$ を用います。",
        "Apply $\\tau_{x'y'} = -\\frac{\\sigma_x - \\sigma_y}{2}\\sin(2\\theta) + \\tau_{xy}\\cos(2\\theta)$."
      ),
      steps: [
        {
          label: t(
            '座標変換公式に $2\\theta = 60^\\circ$ を代入する',
            'Substitute $2\\theta = 60^\\circ$ into the shear transformation equation'
          ),
          math: "\\tau_{x'y'} = -\\frac{160-80}{2}\\sin(60^\\circ) + 30\\cos(60^\\circ)",
        },
        {
          label: t('数値を計算する', 'Evaluate numerically'),
          math: "\\tau_{x'y'} = -40 \\times \\frac{\\sqrt{3}}{2} + 30 \\times 0.5 = -34.64 + 15.00 \\approx -19.64\\text{ kPa}",
        },
      ],
      answerSummary: '-19.64 kPa',
      onApplyPreset: () =>
        applyPreset({
          convention: 'compression',
          sxx: 160,
          syy: 80,
          txy: 30,
          theta: 30,
          tiltZ: 0,
        }),
    },
  ];
}

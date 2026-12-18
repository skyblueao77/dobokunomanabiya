import type { PlaneElasticityLoadCase, PlaneElasticityMode } from '../../utils/matrixFemPhysics';
import type { Exercise } from '../../utils/exerciseUtils';
import type { TranslateFn } from '../../utils/i18n';

export interface FemCh4Preset {
  mode: PlaneElasticityMode;
  loadCase: PlaneElasticityLoadCase;
  height: number;
  poisson: number;
  loadMagnitude: number;
  field?: 'sigmaX' | 'vonMises' | 'tauXY';
}

export function buildFemCh4Exercises(
  applyPreset: (preset: FemCh4Preset) => void,
  t: TranslateFn
): Exercise[] {
  return [
    {
      id: 'fem-ch4-q1',
      kind: 'numeric',
      category: t('平面応力パッチテスト', 'Plane-Stress Patch Test'),
      difficulty: 'basic',
      intentTag: 'calculation',
      title: t(
        '問1：平面応力一様引張パッチテストの垂直応力 $\\sigma_x$',
        'Q1: Uniaxial Plane-Stress Patch Test Axial Stress $\\sigma_x$'
      ),
      statement: t(
        '断面高さ $H = 0.4\\text{ m}$、板厚 $t = 0.05\\text{ m}$（断面積 $A_c = H\\cdot t = 0.02\\text{ m}^2$）の平面応力板に、右端一様軸引張荷重合計 $P_x = 500\\text{ kN}$ を作用させる。すべての CST 要素で再現される一定垂直応力 $\\sigma_x$ (MPa) を求めよ。',
        'A plane-stress plate of height $H = 0.4\\text{ m}$ and thickness $t = 0.05\\text{ m}$ ($A_c = 0.02\\text{ m}^2$) carries a total uniform axial tension $P_x = 500\\text{ kN}$. Find the exact uniform stress $\\sigma_x$ (MPa) reproduced across every CST element.'
      ),
      mathContext:
        '\\sigma_x = \\frac{P_x}{H \\cdot t},\\qquad \\mathbf{\\sigma} = \\mathbf{D}\\mathbf{B}\\mathbf{u}_e',
      expectedValue: 25,
      tolerance: 0.2,
      unit: 'MPa',
      inputHint: t('例: 25.0', 'e.g. 25.0'),
      hint: t(
        '$P_x = 500\\text{ kN}$ を断面積 $A_c = 0.4\\times 0.05 = 0.02\\text{ m}^2$ で割ると $25{,}000\\text{ kPa} = 25\\text{ MPa}$ です。定ひずみ三角形要素は一定応力状態を厳密に再現する（パッチテスト合格）ことがわかります。',
        'Divide $P_x = 500\\text{ kN}$ by $A_c = 0.4\\times 0.05 = 0.02\\text{ m}^2$ to obtain $25{,}000\\text{ kPa} = 25\\text{ MPa}$. Constant-strain triangles pass the constant-stress patch test exactly.'
      ),
      steps: [
        {
          label: t('断面積と平均軸応力を計算する', 'Compute cross-sectional area and axial stress'),
          math: 'A_c = 0.4 \\times 0.05 = 0.02\\text{ m}^2,\\quad \\sigma_x = \\frac{500\\text{ kN}}{0.02\\text{ m}^2} = 25{,}000\\text{ kPa} = 25.0\\text{ MPa}',
        },
      ],
      answerSummary: '$\\sigma_x = 25.0\\text{ MPa}$',
      onApplyPreset: () =>
        applyPreset({
          mode: 'plane-stress',
          loadCase: 'uniaxial-tension',
          height: 0.4,
          poisson: 0.25,
          loadMagnitude: 500,
          field: 'sigmaX',
        }),
    },
    {
      id: 'fem-ch4-q2',
      kind: 'numeric',
      category: t('平面応力とポアソン効果', 'Plane Stress & Poisson Effect'),
      difficulty: 'standard',
      intentTag: 'sign-boundary',
      title: t(
        '問2：平面応力下における一軸引張時の横ひずみ比 $\\varepsilon_y / \\varepsilon_x$（ポアソン効果）',
        'Q2: Transverse-to-Axial Strain Ratio $\\varepsilon_y / \\varepsilon_x$ under Plane Stress'
      ),
      statement: t(
        'ポアソン比 $\\nu = 0.25$ の平面応力状態（$\\sigma_z = 0$）で一軸引張（$\\sigma_x = 25\\text{ MPa},\\; \\sigma_y = 0$）が作用するとき、ひずみ比 $\\varepsilon_y / \\varepsilon_x$ を符号付きで求めよ。',
        'Under plane stress ($\\sigma_z = 0$) with Poisson ratio $\\nu = 0.25$ and uniaxial tension ($\\sigma_x = 25\\text{ MPa}$, $\\sigma_y = 0$), find the signed strain ratio $\\varepsilon_y / \\varepsilon_x$.'
      ),
      mathContext:
        '\\varepsilon_x = \\frac{\\sigma_x}{E},\\qquad \\varepsilon_y = -\\frac{\\nu \\sigma_x}{E} \\implies \\frac{\\varepsilon_y}{\\varepsilon_x} = -\\nu',
      expectedValue: -0.25,
      tolerance: 0.01,
      unit: '',
      inputHint: t('例: -0.25', 'e.g. -0.25'),
      hint: t(
        '一軸引張では軸方向に伸びる（$\\varepsilon_x > 0$）と同時に横方向に縮む（$\\varepsilon_y < 0$）ため、比は負の値 $-\\nu$ になります。',
        'Axial elongation ($\\varepsilon_x > 0$) causes lateral Poisson contraction ($\\varepsilon_y < 0$), giving $-\\nu = -0.25$.'
      ),
      steps: [
        {
          label: t('平面応力フックの法則からひずみ比を求める', 'Evaluate ratio from plane-stress Hooke law'),
          math: '\\frac{\\varepsilon_y}{\\varepsilon_x} = \\frac{-\\nu\\sigma_x/E}{\\sigma_x/E} = -\\nu = -0.25',
        },
      ],
      answerSummary: '$\\varepsilon_y / \\varepsilon_x = -0.25$',
      onApplyPreset: () =>
        applyPreset({
          mode: 'plane-stress',
          loadCase: 'uniaxial-tension',
          poisson: 0.25,
          height: 0.4,
          loadMagnitude: 500,
        }),
    },
  ];
}

import type { ElasticVirtualWorkModel } from '../../utils/structuralEnergyPhysics';
import type { Exercise } from '../../utils/exerciseUtils';
import type { TranslateFn } from '../../utils/i18n';

export interface EnergyCh2Preset {
  model: ElasticVirtualWorkModel;
  span: number;
  pointLoad: number;
  udl: number;
  ei: number;
}

export function buildEnergyCh2Exercises(
  applyPreset: (preset: EnergyCh2Preset) => void,
  t: TranslateFn
): Exercise[] {
  return [
    {
      id: 'energy-ch2-q1',
      title: t(
        '問1：単位荷重法による片持ち梁の自由端たわみ $\\delta_B$',
        'Q1: Cantilever Tip Deflection $\\delta_B$ via Unit Load Method'
      ),
      category: t('単位荷重法（片持ち梁）', 'Unit Load Method (Cantilever)'),
      difficulty: 'basic',
      intentTag: 'calculation',
      statement: t(
        'スパン $L = 4$ m、曲げ剛性 $EI = 4000$ kN·m² の片持ち梁の自由端 B に集中荷重 $P = 15$ kN が作用する（$w = 0$）。単位荷重法 $\\delta_B = \\int_0^L \\frac{\\bar{M}(x)M(x)}{EI}\\,dx$ より、自由端たわみ $\\delta_B$ (mm) を求めよ。',
        'A cantilever beam of span $L = 4$ m and flexural rigidity $EI = 4000$ kN·m² carries a downward tip load $P = 15$ kN ($w = 0$). Using the unit load integral $\\delta_B = \\int_0^L \\frac{\\bar{M}(x)M(x)}{EI}\\,dx$, find the tip deflection $\\delta_B$ (mm).'
      ),
      mathContext: 'M(x) = -P(L - x),\\quad \\bar{M}(x) = -(L - x),\\quad \\delta_B = \\frac{P L^3}{3 E I}',
      kind: 'numeric',
      expectedValue: 80,
      tolerance: 0.5,
      unit: 'mm',
      inputHint: t('例: 80', 'e.g. 80'),
      hint: t(
        '$M(x) = -15(4 - x)$、先端に仮想単位荷重 $\\bar{P} = 1$ を載せたときのモーメントは $\\bar{M}(x) = -(4 - x)$ です。積 $\\bar{M}M$ は正になります。',
        'Real moment $M(x) = -15(4 - x)$ and virtual moment under $\\bar{P} = 1$ is $\\bar{M}(x) = -(4 - x)$, so $\\bar{M}M$ is positive.'
      ),
      steps: [
        {
          label: t('実モーメント $M(x)$ と仮想モーメント $\\bar{M}(x)$ の掛け算を積分', 'Integrate $\\bar{M}(x) M(x) / EI$ from $0$ to $L$'),
          math: '\\delta_B = \\int_0^L \\frac{(-(L-x))(-P(L-x))}{EI}\\,dx = \\frac{P L^3}{3 E I}',
        },
        {
          label: t('数値を代入して mm 換算する', 'Substitute values and convert to mm'),
          math: '\\delta_B = \\frac{15 \\times 4^3}{3 \\times 4000} = \\frac{960}{12000} = 0.080\\text{ m} = 80.0\\text{ mm}',
        },
      ],
      answerSummary: '$\\delta_B = 80.0\\text{ mm}$',
      onApplyPreset: () =>
        applyPreset({
          model: 'cantilever-tip-v',
          span: 4,
          pointLoad: 15,
          udl: 0,
          ei: 4000,
        }),
    },
    {
      id: 'energy-ch2-q2',
      title: t(
        '問2：弾性体の仮想仕事による単純梁の中央たわみ $\\delta_{\\text{mid}}$',
        'Q2: Simply Supported Midspan Deflection $\\delta_{\\text{mid}}$'
      ),
      category: t('単位荷重法（単純梁）', 'Unit Load Method (Simple Beam)'),
      difficulty: 'standard',
      intentTag: 'calculation',
      statement: t(
        'スパン $L = 6$ m、曲げ剛性 $EI = 9000$ kN·m² の単純梁の中央に集中荷重 $P = 40$ kN が作用する（$w = 0$）。弾性体の仮想仕事の原理より、スパン中央たわみ $\\delta_{\\text{mid}}$ (mm) を求めよ。',
        'A simply supported beam ($L = 6$ m, $EI = 9000$ kN·m²) carries a midspan point load $P = 40$ kN ($w = 0$). Using elastic virtual work, find the midspan deflection $\\delta_{\\text{mid}}$ (mm).'
      ),
      mathContext: '\\delta_{\\text{mid}} = 2\\int_0^{L/2} \\frac{(x/2)(Px/2)}{EI}\\,dx = \\frac{P L^3}{48 E I}',
      kind: 'numeric',
      expectedValue: 20,
      tolerance: 0.2,
      unit: 'mm',
      inputHint: t('例: 20', 'e.g. 20'),
      hint: t(
        '対称性を利用して $0$ から $L/2$ までの積分を2倍すると $\\delta_{\\text{mid}} = \\frac{P L^3}{48 E I}$ が導けます。',
        'Using symmetry, twice the integral over $[0, L/2]$ gives $\\delta_{\\text{mid}} = \\frac{P L^3}{48 E I}$.'
      ),
      steps: [
        {
          label: t('半スパン $[0, L/2]$ で $M(x) = Px/2$, $\\bar{M}(x) = x/2$', 'On $[0, L/2]$, $M(x) = Px/2$ and $\\bar{M}(x) = x/2$'),
          math: '\\delta_{\\text{mid}} = 2\\int_0^{L/2} \\frac{P x^2}{4 EI}\\,dx = \\frac{P L^3}{48 E I}',
        },
        {
          label: t('数値を代入して mm 換算する', 'Substitute values and convert to mm'),
          math: '\\delta_{\\text{mid}} = \\frac{40 \\times 6^3}{48 \\times 9000} = \\frac{8640}{432000} = 0.020\\text{ m} = 20.0\\text{ mm}',
        },
      ],
      answerSummary: '$\\delta_{\\text{mid}} = 20.0\\text{ mm}$',
      onApplyPreset: () =>
        applyPreset({
          model: 'simple-mid-v',
          span: 6,
          pointLoad: 40,
          udl: 0,
          ei: 9000,
        }),
    },
  ];
}

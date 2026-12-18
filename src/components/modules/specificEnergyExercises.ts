import {
  STANDARD_GRAVITY,
  calculateSpecificEnergyAndJump,
  type SpecificEnergyInputs,
} from '../../utils/civilPhysics';
import type { Exercise } from '../../utils/exerciseUtils';
import type { TranslateFn } from '../../utils/i18n';
import {
  createRng,
  pickOne,
  randStep,
  roundTo,
  type ParametricExerciseTemplate,
} from '../../utils/parametricEngine';

export interface EnergyPreset {
  label: string;
  labelEn: string;
  description: string;
  descriptionEn: string;
  values: SpecificEnergyInputs;
}

export const ENERGY_PRESETS: EnergyPreset[] = [
  {
    label: '振動跳水（標準）',
    labelEn: 'Oscillating Jump (Std)',
    description: 'Q = 6 m³/s, B = 3 m (q = 2), h₁ = 0.4 m → Fr₁ = 2.52',
    descriptionEn: 'Q = 6 m³/s, B = 3 m (q = 2), h₁ = 0.4 m → Fr₁ = 2.52',
    values: { discharge: 6, width: 3, depth1: 0.4 },
  },
  {
    label: '定常跳水（ダム減勢工）',
    labelEn: 'Steady Jump (Stilling Basin)',
    description: 'Q = 12 m³/s, B = 3 m (q = 4), h₁ = 0.35 m → 高フルード数',
    descriptionEn: 'Q = 12 m³/s, B = 3 m (q = 4), h₁ = 0.35 m → High Froude number',
    values: { discharge: 12, width: 3, depth1: 0.35 },
  },
  {
    label: '常流状態（交代水深確認）',
    labelEn: 'Subcritical (Alternate Depth)',
    description: 'Q = 4 m³/s, B = 2 m (q = 2), h₁ = 1.5 m → 跳水なし',
    descriptionEn: 'Q = 4 m³/s, B = 2 m (q = 2), h₁ = 1.5 m → No jump',
    values: { discharge: 4, width: 2, depth1: 1.5 },
  },
];

export function buildEnergyExercises(
  applyPreset: (next: SpecificEnergyInputs) => void,
  t: TranslateFn
): Exercise[] {
  return [
    {
      id: 'energy-q1',
      title: t(
        '問1：長方形水路の限界水深 $h_c$ と最小比エネルギー $E_{\\min}$',
        'Q1: Critical Depth $h_c$ and Minimum Specific Energy $E_{\\min}$'
      ),
      category: t('限界水深', 'Critical Depth'),
      difficulty: 'basic',
      intentTag: 'calculation',
      statement: t(
        '幅 $B = 3$ m の長方形水路に流量 $Q = 6$ m³/s（単位幅流量 $q = 2$ m²/s）が流れている。限界水深 $h_c$（m）を求めよ（$g = 9.80665$ m/s²）。',
        'Water flows at $Q = 6$ m³/s ($q = 2$ m²/s per unit width) in a rectangular channel of width $B = 3$ m. Compute the critical depth $h_c$ (m) using $g = 9.80665$ m/s².'
      ),
      mathContext: 'h_c = \\left(\\frac{q^2}{g}\\right)^{1/3}',
      kind: 'numeric',
      unit: 'm',
      inputHint: t('例: 0.85', 'e.g. 0.85'),
      expectedValue: 0.74,
      tolerance: 0.02,
      answerSummary: '$h_c = (2^2 / 9.80665)^{1/3} \\approx 0.74$ m ($E_{\\min} = 1.5 h_c \\approx 1.11$ m)',
      hint: t(
        '$q = Q/B = 6/3 = 2$ m²/s を求め、$q^2/g$ の立方根を取ります。',
        'First find unit discharge $q = Q/B = 6/3 = 2$ m²/s, then take the cube root of $q^2/g$.'
      ),
      steps: [
        {
          label: t('1. 単位幅流量 $q$', '1. Unit discharge $q$'),
          math: 'q = \\frac{Q}{B} = \\frac{6}{3} = 2.0\\text{ m}^2/\\text{s}',
        },
        {
          label: t(
            '2. 限界水深 $h_c$ と最小比エネルギー $E_{\\min}$',
            '2. Critical depth $h_c$ and $E_{\\min}$'
          ),
          math: 'h_c = \\left(\\frac{2^2}{9.80665}\\right)^{1/3} \\approx 0.74\\text{ m},\\quad E_{\\min} = \\frac{3}{2}h_c \\approx 1.11\\text{ m}',
        },
      ],
      onApplyPreset: () => applyPreset(ENERGY_PRESETS[0].values),
    },
    {
      id: 'energy-q2',
      title: t(
        '問2：ベランジェの跳水方程式による共役水深 $h_2$',
        'Q2: Sequent Depth $h_2$ via Belanger Hydraulic Jump Equation'
      ),
      category: t('跳水方程式', 'Hydraulic Jump Equation'),
      difficulty: 'standard',
      intentTag: 'calculation',
      statement: t(
        '$Q = 6$ m³/s, $B = 3$ m の長方形水路において、上流の射流水深が $h_1 = 0.40$ m（$v_1 = 5.0$ m/s, $Fr_1 \\approx 2.52$）である。跳水後の共役水深 $h_2$（m）を求めよ。',
        'In a rectangular channel ($Q = 6$ m³/s, $B = 3$ m), upstream supercritical flow has depth $h_1 = 0.40$ m ($v_1 = 5.0$ m/s, $Fr_1 \\approx 2.52$). Compute the post-jump sequent depth $h_2$ (m).'
      ),
      mathContext: 'h_2 = \\frac{h_1}{2}\\left(\\sqrt{1 + 8 Fr_1^2} - 1\\right)',
      kind: 'numeric',
      unit: 'm',
      inputHint: t('例: 1.50', 'e.g. 1.50'),
      expectedValue: 1.24,
      tolerance: 0.03,
      answerSummary: '$h_2 = 0.20 \\times (\\sqrt{1 + 8 \\times 2.52^2} - 1) \\approx 1.24$ m',
      hint: t(
        '$Fr_1 = v_1 / \\sqrt{g h_1} \\approx 2.52$ をベランジェの式に代入します。',
        "Substitute $Fr_1 = v_1 / \\sqrt{g h_1} \\approx 2.52$ into Belanger's equation."
      ),
      steps: [
        {
          label: t('1. 上流フルード数 $Fr_1$', '1. Upstream Froude number $Fr_1$'),
          math: 'v_1 = \\frac{2}{0.4} = 5.0\\text{ m/s},\\quad Fr_1 = \\frac{5.0}{\\sqrt{9.80665 \\times 0.4}} \\approx 2.52',
        },
        {
          label: t('2. 跳水後の共役水深 $h_2$', '2. Sequent depth $h_2$'),
          math: 'h_2 = \\frac{0.40}{2}\\left(\\sqrt{1 + 8(2.52)^2} - 1\\right) \\approx 1.24\\text{ m}',
        },
      ],
      onApplyPreset: () => applyPreset(ENERGY_PRESETS[0].values),
    },
    {
      id: 'energy-q3',
      title: t(
        '問3：跳水に伴うエネルギー損失 $\\Delta E$',
        'Q3: Specific Energy Head Loss $\\Delta E$ Across Hydraulic Jump'
      ),
      category: t('減勢損失', 'Energy Dissipation'),
      difficulty: 'exam',
      intentTag: 'calculation',
      statement: t(
        '問2の跳水（$h_1 = 0.40$ m $\\to h_2 = 1.24$ m）において失われる比エネルギー損失 $\\Delta E = (h_2 - h_1)^3 / (4 h_1 h_2)$（m）を求めよ。',
        'For the hydraulic jump in Q2 ($h_1 = 0.40$ m $\\to h_2 = 1.24$ m), compute the specific energy loss $\\Delta E = (h_2 - h_1)^3 / (4 h_1 h_2)$ (m).'
      ),
      mathContext: '\\Delta E = E_1 - E_2 = \\frac{(h_2 - h_1)^3}{4 h_1 h_2}',
      kind: 'numeric',
      unit: 'm',
      inputHint: t('例: 0.45', 'e.g. 0.45'),
      expectedValue: 0.3,
      tolerance: 0.03,
      answerSummary: t(
        '$\\Delta E \\approx (1.24 - 0.40)^3 / (4 \\times 0.40 \\times 1.24) \\approx 0.30$ m（約 18% 減勢）',
        '$\\Delta E \\approx (1.24 - 0.40)^3 / (4 \\times 0.40 \\times 1.24) \\approx 0.30$ m (~18% energy dissipation)'
      ),
      hint: t(
        '分子 $(h_2 - h_1)^3$ と分母 $4 h_1 h_2$ を計算するか、$E_1 - E_2$ から求めます。',
        'Evaluate $(h_2 - h_1)^3 / (4 h_1 h_2)$ directly or subtract $E_1 - E_2$.'
      ),
      steps: [
        {
          label: t(
            '1. 跳水前後の比エネルギー差',
            '1. Specific energy loss before & after the jump'
          ),
          math: '\\Delta E = \\frac{(1.24 - 0.40)^3}{4 \\times 0.40 \\times 1.24} = \\frac{0.593}{1.984} \\approx 0.30\\text{ m}',
        },
      ],
      onApplyPreset: () => applyPreset(ENERGY_PRESETS[0].values),
    },
  ];
}

export function buildEnergyParametricTemplates(
  applyPreset: (next: SpecificEnergyInputs) => void,
  t: TranslateFn
): ParametricExerciseTemplate[] {
  return [
    {
      id: 'energy-var-hc',
      label: t('限界水深 hc 類題', 'Critical Depth Variant'),
      difficulty: 'basic',
      build: (seed) => {
        const rng = createRng(seed);
        const width = randStep(rng, 2.0, 6.0, 0.5);
        const discharge = randStep(rng, 4.0, 24.0, 1.0);
        const depth1 = 0.5;
        const inputs: SpecificEnergyInputs = { discharge, width, depth1 };
        const res = calculateSpecificEnergyAndJump(inputs);
        const ans = roundTo(res.criticalDepth, 3);

        return {
          id: 'energy-var-hc',
          isGenerated: true,
          category: t('類題（限界水深）', 'Variant (Critical Depth)'),
          difficulty: 'basic',
          intentTag: 'calculation',
          title: t(
            `類題：長方形水路（B = ${width} m, Q = ${discharge} m³/s）の限界水深`,
            `Variant: Critical Depth in Rectangular Channel (B = ${width} m, Q = ${discharge} m³/s)`
          ),
          statement: t(
            `幅 $B = ${width}$ m の水平長方形開水路に流量 $Q = ${discharge}$ m³/s が流れている。重力加速度 $g = 9.80665\\text{ m/s}^2$ として、限界水深 $h_c$ (m) を求めよ。`,
            `A rectangular horizontal channel of width $B = ${width}$ m carries $Q = ${discharge}$ m³/s. Using $g = 9.80665\\text{ m/s}^2$, find the critical depth $h_c$ (m).`
          ),
          mathContext: `q = \\frac{Q}{B},\\quad h_c = \\left(\\frac{q^2}{g}\\right)^{1/3},\\quad g = 9.80665\\text{ m/s}^2`,
          kind: 'numeric',
          expectedValue: ans,
          tolerance: 0.02,
          unit: 'm',
          inputHint: t(`例: ${ans.toFixed(2)}`, `e.g. ${ans.toFixed(2)}`),
          hint: t(
            `単位幅流量 $q = Q/B = ${roundTo(res.unitDischarge, 3)}$ m²/s を用いて $h_c = (q^2 / 9.80665)^{1/3}$ を計算します。`,
            `Compute unit discharge $q = Q/B = ${roundTo(res.unitDischarge, 3)}$ m²/s and then $h_c = (q^2 / 9.80665)^{1/3}$.`
          ),
          steps: [
            {
              label: t('単位幅流量 $q$ を算出する', 'Compute unit discharge $q$'),
              math: `q = \\frac{${discharge}}{${width}} = ${roundTo(res.unitDischarge, 3)}\\text{ m}^2/\\text{s}`,
            },
            {
              label: t('限界水深 $h_c = (q^2/g)^{1/3}$ を計算する', 'Evaluate critical depth $h_c = (q^2/g)^{1/3}$'),
              math: `h_c = \\left(\\frac{${roundTo(res.unitDischarge, 3)}^2}{9.80665}\\right)^{1/3} = ${ans}\\text{ m}`,
            },
          ],
          answerSummary: `$h_c = ${ans}$ m`,
          onApplyPreset: () => applyPreset(inputs),
        };
      },
    },
    {
      id: 'energy-var-jump',
      label: t('跳水共役水深類題', 'Hydraulic Jump Variant'),
      difficulty: 'standard',
      build: (seed) => {
        const rng = createRng(seed + 53);
        const width = pickOne(rng, [2.0, 2.5, 3.0, 4.0]);
        const depth1 = pickOne(rng, [0.25, 0.3, 0.35, 0.4, 0.45]);
        const qMin = 1.5 * Math.sqrt(STANDARD_GRAVITY * depth1 ** 3);
        const dischargeMin = Math.ceil(qMin * width * 2) / 2;
        const discharge = roundTo(dischargeMin + randStep(rng, 0.5, 8.0, 0.5), 1);
        const inputs: SpecificEnergyInputs = { discharge, width, depth1 };
        const res = calculateSpecificEnergyAndJump(inputs);
        const h2 = res.sequentDepth ?? depth1;
        const ans = roundTo(h2, 3);

        return {
          id: 'energy-var-jump',
          isGenerated: true,
          category: t('類題（ベランジェの跳水）', 'Variant (Belanger Jump)'),
          difficulty: 'standard',
          intentTag: 'calculation',
          title: t(
            `類題：射流（h1 = ${depth1} m, Fr1 = ${roundTo(res.froude1, 2)}）に対する跳水後の共役水深`,
            `Variant: Sequent Depth After Hydraulic Jump (h1 = ${depth1} m, Fr1 = ${roundTo(res.froude1, 2)})`
          ),
          statement: t(
            `幅 $B = ${width}$ m の長方形水平水路で流量 $Q = ${discharge}$ m³/s、跳水前の射流水深が $h_1 = ${depth1}$ m である（$g = 9.80665\\text{ m/s}^2$）。ベランジェの跳水方程式より跳水後の共役水深 $h_2$ (m) を求めよ。`,
            `In a horizontal rectangular channel ($B = ${width}$ m, $Q = ${discharge}$ m³/s), supercritical flow arrives at $h_1 = ${depth1}$ m ($g = 9.80665\\text{ m/s}^2$). Using the Belanger equation, find the sequent depth $h_2$ (m).`
          ),
          mathContext: `Fr_1 = \\frac{v_1}{\\sqrt{g h_1}},\\quad \\frac{h_2}{h_1} = \\frac{1}{2}\\left(\\sqrt{1 + 8 Fr_1^2} - 1\\right)`,
          kind: 'numeric',
          expectedValue: ans,
          tolerance: 0.03,
          unit: 'm',
          inputHint: t(`例: ${ans.toFixed(2)}`, `e.g. ${ans.toFixed(2)}`),
          hint: t(
            `上流側フルード数 $Fr_1 = ${roundTo(res.froude1, 3)}$ を求め、ベランジェの共役水深比の式へ代入します。`,
            `Find upstream Froude number $Fr_1 = ${roundTo(res.froude1, 3)}$ and apply the Belanger sequent depth equation.`
          ),
          steps: [
            {
              label: t('跳水前流速 $v_1$ とフルード数 $Fr_1$ を求める', 'Compute approach velocity $v_1$ and $Fr_1$'),
              math: `v_1 = \\frac{${discharge}}{${width} \\times ${depth1}} = ${roundTo(discharge / (width * depth1), 3)}\\text{ m/s},\\quad Fr_1 = \\frac{v_1}{\\sqrt{9.80665 \\times ${depth1}}} = ${roundTo(res.froude1, 3)}`,
            },
            {
              label: t('ベランジェの式より $h_2$ を算出する', 'Calculate $h_2$ via Belanger equation'),
              math: `h_2 = \\frac{${depth1}}{2}\\left(\\sqrt{1 + 8(${roundTo(res.froude1, 3)})^2} - 1\\right) = ${ans}\\text{ m}`,
            },
          ],
          answerSummary: `$h_2 = ${ans}$ m`,
          onApplyPreset: () => applyPreset(inputs),
        };
      },
    },
  ];
}

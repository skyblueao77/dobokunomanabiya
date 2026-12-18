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
    {
      id: 'energy-q4',
      title: t(
        '問4：長方形水路における最小比エネルギー $E_{\\min} = \\frac{3}{2}h_c$ の算定',
        'Q4: Minimum Specific Energy $E_{\\min} = \\frac{3}{2}h_c$ in a Rectangular Channel'
      ),
      category: t('比エネルギー・限界流', 'Minimum Specific Energy'),
      difficulty: 'basic',
      intentTag: 'calculation',
      statement: t(
        '幅 $B = 3.0$ m の長方形開水路に流量 $Q = 12.0$ m³/s が流れている（$g = 9.80665\\text{ m/s}^2$）。この流量を流すのに必要な最小比エネルギー $E_{\\min}$ (m) を求めよ。',
        'A rectangular open channel ($B = 3.0$ m) conveys $Q = 12.0$ m³/s ($g = 9.80665\\text{ m/s}^2$). Find the minimum specific energy $E_{\\min}$ (m) required to pass this flow.'
      ),
      mathContext: 'q = \\frac{Q}{B},\\quad h_c = \\left(\\frac{q^2}{g}\\right)^{1/3},\\quad E_{\\min} = \\frac{3}{2} h_c',
      kind: 'numeric',
      expectedValue: 1.766,
      tolerance: 0.02,
      unit: 'm',
      inputHint: t('例: 1.77', 'e.g. 1.77'),
      hint: t(
        '単位幅流量 $q = 12/3 = 4.0$ m²/s から限界水深 $h_c = (16/9.80665)^{1/3} \\approx 1.177$ m を求め、$1.5$ 倍すると $E_{\\min}$ になります。',
        'Compute unit discharge $q = 4.0$ m²/s, critical depth $h_c \\approx 1.177$ m, and multiply by $1.5$.'
      ),
      steps: [
        {
          label: t('限界水深 $h_c$ を求める', 'Find critical depth $h_c$'),
          math: 'h_c = \\left(\\frac{4.0^2}{9.80665}\\right)^{1/3} \\approx 1.177\\text{ m}',
        },
        {
          label: t('長方形断面の最小比エネルギー関係 $E_{\\min} = 1.5 h_c$ を適用する', 'Apply rectangular minimum energy identity $E_{\\min} = 1.5 h_c$'),
          math: 'E_{\\min} = 1.5 \\times 1.1772 \\approx 1.766\\text{ m}',
        },
      ],
      answerSummary: '$E_{\\min} \\approx 1.77$ m',
      onApplyPreset: () => applyPreset({ discharge: 12, width: 3, depth1: 0.6 }),
    },
    {
      id: 'energy-q5',
      title: t(
        '問5：跳水前の上流側フルード数 $Fr_1$ の算定',
        'Q5: Upstream Approach Froude Number $Fr_1$ Before a Hydraulic Jump'
      ),
      category: t('跳水の分類・フルード数', 'Jump Froude Number'),
      difficulty: 'standard',
      intentTag: 'calculation',
      statement: t(
        '幅 $B = 2.0$ m の水平長方形水路において、流量 $Q = 8.0$ m³/s の射流が上流側水深 $h_1 = 0.50$ m で流入している（$g = 9.80665\\text{ m/s}^2$）。跳水前の上流側フルード数 $Fr_1$ を求めよ。',
        'In a horizontal rectangular channel ($B = 2.0$ m), supercritical flow of $Q = 8.0$ m³/s approaches at depth $h_1 = 0.50$ m ($g = 9.80665\\text{ m/s}^2$). Compute the upstream Froude number $Fr_1$.'
      ),
      mathContext: 'v_1 = \\frac{Q}{B h_1},\\quad Fr_1 = \\frac{v_1}{\\sqrt{g h_1}},\\quad g = 9.80665\\text{ m/s}^2',
      kind: 'numeric',
      expectedValue: 3.61,
      tolerance: 0.04,
      unit: '',
      inputHint: t('例: 3.61', 'e.g. 3.61'),
      hint: t(
        '$v_1 = 8.0 / (2.0 \\times 0.50) = 8.0$ m/s、$\\sqrt{9.80665 \\times 0.50} \\approx 2.214$ m/s より $Fr_1$ を計算します。',
        'Compute $v_1 = 8.0$ m/s and wave speed $c_1 = \\sqrt{9.80665 \\times 0.50} \\approx 2.214$ m/s.'
      ),
      steps: [
        {
          label: t('流速 $v_1$ とフルード数 $Fr_1$ を計算する', 'Calculate velocity $v_1$ and $Fr_1$'),
          math: 'v_1 = 8.0\\text{ m/s},\\quad Fr_1 = \\frac{8.0}{\\sqrt{9.80665 \\times 0.50}} \\approx 3.613',
        },
      ],
      answerSummary: t('$Fr_1 \\approx 3.61$（振動跳水）', '$Fr_1 \\approx 3.61$ (oscillating jump)'),
      onApplyPreset: () => applyPreset({ discharge: 8, width: 2, depth1: 0.5 }),
    },
    {
      id: 'energy-q6',
      title: t(
        '問6：限界水深 $h_c = 1.0$ m の計測値から流量 $Q$ を逆算する',
        'Q6: Inverse Calculation of Discharge $Q$ from Critical Depth $h_c = 1.0$ m'
      ),
      category: t('限界水深計測・逆算', 'Inverse Design'),
      difficulty: 'exam',
      intentTag: 'inverse-design',
      statement: t(
        '幅 $B = 4.0$ m の長方形開水路において、支配断面（堰の越流頂付近など）で限界水深 $h_c = 1.0$ m が観測された（$g = 9.80665\\text{ m/s}^2$）。この水路を流れる流量 $Q$ (m³/s) を求めよ。',
        'At a control section of a rectangular channel ($B = 4.0$ m), the critical flow depth is measured as $h_c = 1.0$ m ($g = 9.80665\\text{ m/s}^2$). Calculate the channel discharge $Q$ (m³/s).'
      ),
      mathContext: 'h_c^3 = \\frac{q^2}{g} \\implies q = \\sqrt{g h_c^3},\\quad Q = B q',
      kind: 'numeric',
      expectedValue: 12.53,
      tolerance: 0.1,
      unit: 'm³/s',
      inputHint: t('例: 12.53', 'e.g. 12.53'),
      hint: t(
        '限界流では $Fr_c = 1$ すなわち $v_c = \\sqrt{g h_c} = \\sqrt{9.80665} \\approx 3.132$ m/s となるため、これに断面積 $B h_c = 4.0$ m² を掛けます。',
        'At critical flow, $v_c = \\sqrt{g h_c} = \\sqrt{9.80665} \\approx 3.132$ m/s; multiply by area $B h_c = 4.0$ m².'
      ),
      steps: [
        {
          label: t('単位幅流量 $q$ と全流量 $Q$ を逆算する', 'Solve unit discharge $q$ and total $Q$'),
          math: 'q = \\sqrt{9.80665 \\times 1.0^3} \\approx 3.1316\\text{ m}^2/\\text{s} \\implies Q = 4.0 \\times 3.1316 \\approx 12.53\\text{ m}^3/\\text{s}',
        },
      ],
      answerSummary: '$Q \\approx 12.53$ m³/s',
      onApplyPreset: () => applyPreset({ discharge: 12.53, width: 4, depth1: 0.5 }),
    },
    {
      id: 'energy-q7',
      title: t(
        '問7：強い定常跳水における損失水頭 $\\Delta E$ の計算',
        'Q7: Hydraulic Jump Head Loss $\\Delta E$ in a Strong Steady Jump'
      ),
      category: t('ベランジェの跳水・損失水頭', 'Hydraulic Jump Energy Loss'),
      difficulty: 'standard',
      intentTag: 'combined-application',
      statement: t(
        '幅 $B = 2.0$ m の水平長方形水路で、流量 $Q = 10.0$ m³/s が射流水深 $h_1 = 0.40$ m（$Fr_1 \\approx 6.311$）で跳水を起こし、共役水深 $h_2 \\approx 3.376$ m の常流へ遷移した（$g = 9.80665\\text{ m/s}^2$）。この跳水で散逸するエネルギー損失 $\\Delta E$ (m) を求めよ。',
        'In a horizontal rectangular channel ($B = 2.0$ m), a flow of $Q = 10.0$ m³/s enters at $h_1 = 0.40$ m ($Fr_1 \\approx 6.311$) and undergoes a hydraulic jump to sequent depth $h_2 \\approx 3.376$ m ($g = 9.80665\\text{ m/s}^2$). Compute the jump head loss $\\Delta E$ (m).'
      ),
      mathContext: '\\Delta E = E_1 - E_2 = \\frac{(h_2 - h_1)^3}{4 h_1 h_2}',
      kind: 'numeric',
      expectedValue: 4.88,
      tolerance: 0.08,
      unit: 'm',
      inputHint: t('例: 4.88', 'e.g. 4.88'),
      hint: t(
        '分子 $(3.376 - 0.40)^3 \\approx 26.36$ を分母 $4 \\times 0.40 \\times 3.376 \\approx 5.402$ で割ります。',
        'Divide $(3.376 - 0.40)^3 \\approx 26.36$ by $4 \\times 0.40 \\times 3.376 \\approx 5.402$.'
      ),
      steps: [
        {
          label: t('跳水損失水頭の公式へ $h_1, h_2$ を代入する', 'Substitute $h_1$ and $h_2$ into jump loss equation'),
          math: '\\Delta E = \\frac{(3.376 - 0.40)^3}{4 \\times 0.40 \\times 3.376} = \\frac{26.36}{5.402} \\approx 4.88\\text{ m}',
        },
      ],
      answerSummary: '$\\Delta E \\approx 4.88$ m',
      onApplyPreset: () => applyPreset({ discharge: 10, width: 2, depth1: 0.4 }),
    },
    {
      id: 'energy-q8',
      title: t(
        '問8：交代水深（Alternate Depths）と跳水の共役水深（Sequent Depths）の物理的違い',
        'Q8: Physical Distinction Between Alternate Depths and Sequent Depths'
      ),
      category: t('比エネルギー・運動量保存則', 'Specific Energy & Momentum'),
      difficulty: 'basic',
      intentTag: 'concept',
      statement: t(
        '同一流量 $Q$ に対する比エネルギー曲線の 2 つの水深（交代水深）と、跳水の前後に生じる 2 つの水深（共役水深）に関する保存則の記述として正しいものはどれか。',
        'Which statement correctly distinguishes alternate depths on the specific energy curve from sequent (conjugate) depths across a hydraulic jump?'
      ),
      kind: 'choice',
      choices: [
        {
          id: 'energy-vs-momentum',
          label: t(
            '交代水深は比エネルギー E が等しい（摩擦なし理想遷移）ペアであるのに対し、跳水の共役水深は比力（運動量＋静水圧）M が保存しエネルギーは損失 ΔE > 0 を伴うペアである',
            'Alternate depths share equal specific energy E (ideal frictionless transition), whereas sequent depths conserve momentum/specific force M across a jump while dissipating energy (ΔE > 0)'
          ),
        },
        {
          id: 'jump-conserves-energy',
          label: t(
            '跳水では比エネルギー E1 = E2 が厳密に保存され、運動量 M が失われる',
            'A hydraulic jump strictly conserves specific energy E1 = E2 while losing momentum M'
          ),
        },
        {
          id: 'both-supercritical',
          label: t(
            '跳水は常流から射流への急激な遷移であり、h2 < h1 となる',
            'A hydraulic jump transitions abruptly from subcritical to supercritical flow with h2 < h1'
          ),
        },
      ],
      correctChoiceId: 'energy-vs-momentum',
      hint: t(
        '跳水内の激しい渦・乱流によるエネルギー散逸（$\\Delta E > 0$）と、水平床で外力なしのため比力 $M_1 = M_2$ が保存される点を対比します。',
        'Contrast turbulent energy dissipation ($\\Delta E > 0$) inside the jump against conservation of momentum plus hydrostatic thrust ($M_1 = M_2$).'
      ),
      steps: [
        {
          label: t('交代水深 vs 共役水深の保存則を比較する', 'Compare conservation laws for alternate vs. sequent depths'),
          math: t(
            '\\text{交代水深: } E_a = E_b\\; (M_a \\ne M_b),\\qquad \\text{共役水深（跳水）: } M_1 = M_2,\\; E_2 = E_1 - \\Delta E < E_1',
            '\\text{Alternate: } E_a = E_b\\; (M_a \\ne M_b),\\qquad \\text{Sequent (Jump): } M_1 = M_2,\\; E_2 = E_1 - \\Delta E < E_1'
          ),
        },
      ],
      answerSummary: t(
        '交代水深は比エネルギー E が等しく、共役水深は比力 M が保存して ΔE > 0 のエネルギーを失う',
        'Alternate depths have equal E; sequent depths conserve specific force M with energy loss ΔE > 0'
      ),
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

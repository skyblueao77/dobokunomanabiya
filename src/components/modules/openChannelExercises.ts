import {
  calculateOpenChannelFlow,
  type ChannelInputs,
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

export function buildOpenChannelExercises(
  applyPreset: (next: ChannelInputs) => void,
  t: TranslateFn
): Exercise[] {
  return [
    {
      id: 'channel-q1',
      category: t('長方形断面の径深', 'Hydraulic Radius (Rectangular)'),
      difficulty: 'basic',
      intentTag: 'calculation',
      title: t(
        '問1：長方形開水路の径深 $R$ を求める',
        'Q1: Hydraulic Radius $R$ of a Rectangular Channel'
      ),
      statement: t(
        '底幅 $B = 2.0$ m、水深 $h = 1.0$ m の長方形開水路（法面勾配 $m = 0$）において、径深 $R = A / P$（m）を求めよ。',
        'For a rectangular open channel of bottom width $B = 2.0$ m and depth $h = 1.0$ m ($m = 0$), compute the hydraulic radius $R = A / P$ (m).'
      ),
      kind: 'numeric',
      expectedValue: 0.5,
      tolerance: 0.02,
      unit: 'm',
      inputHint: t('例: 0.8', 'e.g. 0.8'),
      hint: t(
        '長方形断面では通水断面積 $A = B \\cdot h$、潤辺 $P = B + 2h$ です。',
        'For a rectangular section, flow area $A = B \\cdot h$ and wetted perimeter $P = B + 2h$.'
      ),
      steps: [
        {
          label: t(
            '通水断面積 $A$ と潤辺 $P$ を求める',
            'Compute flow area $A$ and wetted perimeter $P$'
          ),
          math: 'A = B \\cdot h = 2.0 \\times 1.0 = 2.0\\text{ m}^2,\\quad P = B + 2h = 2.0 + 2(1.0) = 4.0\\text{ m}',
        },
        {
          label: t('径深 $R = A / P$ を計算する', 'Compute hydraulic radius $R = A / P$'),
          math: 'R = \\frac{A}{P} = \\frac{2.0}{4.0} = 0.50\\text{ m}',
        },
      ],
      answerSummary: '$R = 0.50$ m',
      onApplyPreset: () =>
        applyPreset({
          bottomWidth: 2.0,
          depth: 1.0,
          sideSlope: 0,
          slopeRatio: 0.001,
          roughness: 0.015,
        }),
    },
    {
      id: 'channel-q2',
      category: t('台形断面の通水断面積', 'Trapezoidal Flow Area'),
      difficulty: 'basic',
      intentTag: 'calculation',
      title: t(
        '問2：台形開水路の通水断面積 $A$ を求める',
        'Q2: Flow Area $A$ of a Trapezoidal Channel'
      ),
      statement: t(
        '底幅 $B = 2.0$ m、水深 $h = 1.0$ m、法面勾配 $1:m$（$m = 1.0$）の台形開水路において、通水断面積 $A$（m²）を求めよ。',
        'For a trapezoidal open channel with bottom width $B = 2.0$ m, depth $h = 1.0$ m, and side slope $1:m$ ($m = 1.0$), compute the cross-sectional flow area $A$ (m²).'
      ),
      kind: 'numeric',
      expectedValue: 3.0,
      tolerance: 0.05,
      unit: 'm²',
      inputHint: t('例: 4.5', 'e.g. 4.5'),
      hint: t(
        '台形断面の上底（水面幅）は $T = B + 2mh$ なので、$A = (B + mh)h$ で求められます。',
        'With top width $T = B + 2mh$, the trapezoidal area is $A = (B + mh)h$.'
      ),
      steps: [
        {
          label: t(
            '台形断面の面積公式に代入する',
            'Substitute into the trapezoidal area formula'
          ),
          math: 'A = (B + mh)h = (2.0 + 1.0 \\times 1.0) \\times 1.0 = 3.0\\text{ m}^2',
        },
      ],
      answerSummary: '$A = 3.0$ m²',
      onApplyPreset: () =>
        applyPreset({
          bottomWidth: 2.0,
          depth: 1.0,
          sideSlope: 1.0,
          slopeRatio: 0.001,
          roughness: 0.015,
        }),
    },
    {
      id: 'channel-q3',
      category: t('フルード数と流況判定', 'Froude Number & Flow Regime'),
      difficulty: 'standard',
      intentTag: 'concept',
      title: t(
        '問3：急勾配水路における流況（常流／限界流／射流）の判定',
        'Q3: Flow Regime Classification in a Steep Channel'
      ),
      statement: t(
        '底幅 $B = 1.5$ m、水深 $h = 0.6$ m の長方形水路（$m = 0$）で、水路勾配 $I = 0.015$、粗度係数 $n = 0.013$ の等流が生じている。フルード数 $Fr$ に基づく流況として正しいものを選べ。',
        'Uniform flow occurs in a rectangular channel ($B = 1.5$ m, $h = 0.6$ m, $m = 0$) with downward bed slope $I = 0.015$ and Manning roughness $n = 0.013$. Select the correct Froude flow regime.'
      ),
      kind: 'choice',
      choices: [
        {
          id: 'sub',
          label: t(
            '常流（$Fr < 1$）：流速が波速より遅く、下流の影響が上流へ伝わる',
            'Subcritical ($Fr < 1$): flow slower than wave celerity; downstream controls upstream'
          ),
        },
        {
          id: 'crit',
          label: t(
            '限界流（$Fr \\approx 1$）：比エネルギーが最小となる遷移状態',
            'Critical ($Fr \\approx 1$): transitional state minimizing specific energy'
          ),
        },
        {
          id: 'super',
          label: t(
            '射流（$Fr > 1$）：流速が波速より速く、上流側が流れを支配する',
            'Supercritical ($Fr > 1$): flow faster than wave celerity; upstream controls flow'
          ),
        },
      ],
      correctChoiceId: 'super',
      hint: t(
        '$R = 0.9 / 2.7 = 1/3$ m より $v \\approx 4.53$ m/s、波速 $\\sqrt{gh} \\approx 2.43$ m/s なので $Fr$ を比較してみましょう。',
        '$R = 0.9 / 2.7 = 1/3$ m yields $v \\approx 4.53$ m/s, while gravity wave speed $\\sqrt{gh} \\approx 2.43$ m/s; compare the ratio $Fr$.'
      ),
      steps: [
        {
          label: t(
            'マニングの公式から平均流速 $v$ を求める',
            "Compute mean velocity $v$ from Manning's formula"
          ),
          math: 'R = \\frac{1.5 \\times 0.6}{1.5 + 1.2} = 0.33\\text{ m},\\quad v = \\frac{1}{0.013}R^{2/3}(0.015)^{1/2} \\approx 4.53\\text{ m/s}',
        },
        {
          label: t('フルード数 $Fr$ を算出して判定する', 'Compute Froude number $Fr$'),
          math: t(
            'Fr = \\frac{4.53}{\\sqrt{9.80665 \\times 0.6}} \\approx 1.87 > 1 \\implies \\text{射流 (Supercritical)}',
            'Fr = \\frac{4.53}{\\sqrt{9.80665 \\times 0.6}} \\approx 1.87 > 1 \\implies \\text{Supercritical}'
          ),
        },
      ],
      answerSummary: t('射流（$Fr \\approx 1.87 > 1$）', 'Supercritical ($Fr \\approx 1.87 > 1$)'),
      onApplyPreset: () =>
        applyPreset({
          bottomWidth: 1.5,
          depth: 0.6,
          sideSlope: 0,
          slopeRatio: 0.015,
          roughness: 0.013,
        }),
    },
  ];
}

export function buildOpenChannelParametricTemplates(
  applyPreset: (next: ChannelInputs) => void,
  t: TranslateFn
): ParametricExerciseTemplate[] {
  return [
    {
      id: 'channel-var-radius',
      label: t('径深 R 類題', 'Hydraulic Radius Variant'),
      difficulty: 'basic',
      build: (seed) => {
        const rng = createRng(seed);
        const bottomWidth = randStep(rng, 1.0, 5.0, 0.5);
        const depth = randStep(rng, 0.5, 2.5, 0.25);
        const sideSlope = pickOne(rng, [0, 0.5, 1.0, 1.5, 2.0]);
        const inputs: ChannelInputs = {
          bottomWidth,
          depth,
          sideSlope,
          slopeRatio: 0.001,
          roughness: 0.015,
        };
        const res = calculateOpenChannelFlow(inputs);
        const ans = roundTo(res.hydraulicRadius, 3);

        return {
          id: 'channel-var-radius',
          isGenerated: true,
          category: t('類題（開水路 径深）', 'Variant (Hydraulic Radius)'),
          difficulty: 'basic',
          intentTag: 'calculation',
          title: t(
            `類題：台形・長方形断面（B = ${bottomWidth} m, h = ${depth} m, m = ${sideSlope}）の径深 R`,
            `Variant: Hydraulic Radius R (B = ${bottomWidth} m, h = ${depth} m, m = ${sideSlope})`
          ),
          statement: t(
            `底幅 $B = ${bottomWidth}$ m、水深 $h = ${depth}$ m、法勾配 $m = ${sideSlope}$（1:$m$、ただし $m = 0$ は長方形）の開水路において、径深 $R = A / P$ (m) を求めよ。`,
            `An open channel has bottom width $B = ${bottomWidth}$ m, depth $h = ${depth}$ m, and side slope $m = ${sideSlope}$ ($1\\text{V}:m\\text{H}$; rectangular when $m = 0$). Compute the hydraulic radius $R = A / P$ (m).`
          ),
          mathContext: `A = (B + mh)h,\\quad P = B + 2h\\sqrt{1 + m^2},\\quad R = \\frac{A}{P}`,
          kind: 'numeric',
          expectedValue: ans,
          tolerance: 0.02,
          unit: 'm',
          inputHint: t(`例: ${ans.toFixed(2)}`, `e.g. ${ans.toFixed(2)}`),
          hint: t(
            `通水断面積 $A = ${roundTo(res.area, 3)}$ m²、潤辺 $P = ${roundTo(res.wettedPerimeter, 3)}$ m をそれぞれ求めて割ります。`,
            `Compute flow area $A = ${roundTo(res.area, 3)}$ m² and wetted perimeter $P = ${roundTo(res.wettedPerimeter, 3)}$ m, then divide.`
          ),
          steps: [
            {
              label: t('通水断面積 $A$ と潤辺 $P$ を計算する', 'Calculate flow area $A$ and wetted perimeter $P$'),
              math: `A = ${roundTo(res.area, 3)}\\text{ m}^2,\\quad P = ${roundTo(res.wettedPerimeter, 3)}\\text{ m}`,
            },
            {
              label: t('径深 $R = A / P$ を求める', 'Compute hydraulic radius $R = A / P$'),
              math: `R = \\frac{${roundTo(res.area, 3)}}{${roundTo(res.wettedPerimeter, 3)}} = ${ans}\\text{ m}`,
            },
          ],
          answerSummary: `$R = ${ans}$ m`,
          onApplyPreset: () => applyPreset(inputs),
        };
      },
    },
    {
      id: 'channel-var-discharge',
      label: t('マニング流量 Q 類題', "Manning's Q Variant"),
      difficulty: 'standard',
      build: (seed) => {
        const rng = createRng(seed + 41);
        const bottomWidth = randStep(rng, 1.5, 6.0, 0.5);
        const depth = randStep(rng, 0.6, 2.4, 0.2);
        const sideSlope = pickOne(rng, [0, 1.0, 1.5]);
        const slopeRatio = pickOne(rng, [0.0005, 0.001, 0.002, 0.004, 0.005]);
        const roughness = pickOne(rng, [0.012, 0.013, 0.015, 0.02, 0.025]);
        const inputs: ChannelInputs = {
          bottomWidth,
          depth,
          sideSlope,
          slopeRatio,
          roughness,
        };
        const res = calculateOpenChannelFlow(inputs);
        const ans = roundTo(res.discharge, 2);

        return {
          id: 'channel-var-discharge',
          isGenerated: true,
          category: t('類題（マニング公式）', "Variant (Manning's Formula)"),
          difficulty: 'standard',
          intentTag: 'calculation',
          title: t(
            `類題：マニングの公式による等流流量 Q の算定（n = ${roughness}）`,
            `Variant: Uniform-Flow Discharge Q via Manning's Formula (n = ${roughness})`
          ),
          statement: t(
            `底幅 $B = ${bottomWidth}$ m、水深 $h = ${depth}$ m、法勾配 $m = ${sideSlope}$、水路勾配 $I = ${slopeRatio}$、粗度係数 $n = ${roughness}$ の開水路等流において、マニングの公式より流量 $Q$ (m³/s) を求めよ（$g = 9.80665\\text{ m/s}^2$ 規約・下り勾配 $I > 0$）。`,
            `For uniform open-channel flow with $B = ${bottomWidth}$ m, $h = ${depth}$ m, side slope $m = ${sideSlope}$, slope $I = ${slopeRatio}$, and Manning's $n = ${roughness}$, find discharge $Q$ (m³/s).`
          ),
          mathContext: `v = \\frac{1}{n} R^{2/3} I^{1/2},\\quad Q = A v`,
          kind: 'numeric',
          expectedValue: ans,
          tolerance: Math.max(0.06, roundTo(ans * 0.02, 2)),
          unit: 'm³/s',
          inputHint: t(`例: ${ans.toFixed(2)}`, `e.g. ${ans.toFixed(2)}`),
          hint: t(
            `断面積 $A = ${roundTo(res.area, 3)}$ m²、径深 $R = ${roundTo(res.hydraulicRadius, 3)}$ m、平均流速 $v = ${roundTo(res.velocity, 3)}$ m/s を順に算出します。`,
            `Find area $A = ${roundTo(res.area, 3)}$ m², hydraulic radius $R = ${roundTo(res.hydraulicRadius, 3)}$ m, and velocity $v = ${roundTo(res.velocity, 3)}$ m/s.`
          ),
          steps: [
            {
              label: t('径深 $R$ と平均流速 $v$ を求める', 'Compute hydraulic radius $R$ and mean velocity $v$'),
              math: `R = ${roundTo(res.hydraulicRadius, 3)}\\text{ m},\\quad v = \\frac{1}{${roughness}} (${roundTo(res.hydraulicRadius, 3)})^{2/3} (${slopeRatio})^{1/2} = ${roundTo(res.velocity, 3)}\\text{ m/s}`,
            },
            {
              label: t('流量 $Q = A v$ を算出する', 'Compute discharge $Q = A v$'),
              math: `Q = ${roundTo(res.area, 3)} \\times ${roundTo(res.velocity, 3)} = ${ans}\\text{ m}^3/\\text{s}`,
            },
          ],
          answerSummary: `$Q = ${ans}$ m³/s`,
          onApplyPreset: () => applyPreset(inputs),
        };
      },
    },
  ];
}

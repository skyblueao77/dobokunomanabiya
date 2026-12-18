import type { ChannelInputs } from '../../utils/civilPhysics';
import type { Exercise } from '../../utils/exerciseUtils';
import type { TranslateFn } from '../../utils/i18n';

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

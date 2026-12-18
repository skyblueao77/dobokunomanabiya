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
    {
      id: 'channel-q4',
      title: t(
        '問4：長方形開水路における等流流速とフルード数 Fr の算定',
        'Q4: Uniform Flow Velocity and Froude Number Fr in a Rectangular Channel'
      ),
      category: t('フルード数と流況', 'Froude Number & Flow Regime'),
      difficulty: 'standard',
      intentTag: 'calculation',
      statement: t(
        '底幅 $B = 4.0$ m、水深 $h = 1.0$ m の長方形開水路（$m = 0$）において、水路勾配 $I = 0.002$、マニング粗度係数 $n = 0.015$ で等流が生じている（$g = 9.80665\\text{ m/s}^2$）。このときのフルード数 $Fr$ を求めよ。',
        'Steady uniform flow occurs in a rectangular channel ($B = 4.0$ m, $h = 1.0$ m, $m = 0$) with slope $I = 0.002$ and Manning coefficient $n = 0.015$ ($g = 9.80665\\text{ m/s}^2$). Compute the Froude number $Fr$.'
      ),
      mathContext: 'v = \\frac{1}{n} R^{2/3} I^{1/2},\\quad Fr = \\frac{v}{\\sqrt{g h}},\\quad g = 9.80665\\text{ m/s}^2',
      kind: 'numeric',
      expectedValue: 0.727,
      tolerance: 0.015,
      unit: '',
      inputHint: t('例: 0.727', 'e.g. 0.727'),
      hint: t(
        '径深 $R = 4/6 = 0.6667$ m、平均流速 $v = (1/0.015)(2/3)^{2/3}\\sqrt{0.002} \\approx 2.275$ m/s を求め、$\\sqrt{9.80665 \\times 1.0} \\approx 3.132$ m/s で割ります。',
        'Compute hydraulic radius $R = 4/6$ m and velocity $v \\approx 2.275$ m/s, then divide by $\\sqrt{9.80665 \\times 1.0} \\approx 3.132$ m/s.'
      ),
      steps: [
        {
          label: t('径深 $R$ とマニング流速 $v$ を求める', 'Compute hydraulic radius $R$ and Manning velocity $v$'),
          math: 'R = \\frac{4\\times 1}{4 + 2} = \\frac{2}{3}\\text{ m},\\quad v = \\frac{(2/3)^{2/3}\\sqrt{0.002}}{0.015} \\approx 2.275\\text{ m/s}',
        },
        {
          label: t('フルード数 $Fr$ を算出する（$Fr < 1$ で常流）', 'Evaluate Froude number $Fr$ ($< 1$, subcritical)'),
          math: 'Fr = \\frac{2.275}{\\sqrt{9.80665 \\times 1.0}} \\approx 0.727',
        },
      ],
      answerSummary: t('$Fr \\approx 0.727$（常流）', '$Fr \\approx 0.727$ (subcritical)'),
      onApplyPreset: () =>
        applyPreset({
          bottomWidth: 4.0,
          depth: 1.0,
          sideSlope: 0,
          slopeRatio: 0.002,
          roughness: 0.015,
        }),
    },
    {
      id: 'channel-q5',
      title: t(
        '問5：水理学的有利断面（最良断面 B = 2h）における長方形水路の径深 R',
        'Q5: Hydraulic Radius R of the Most Efficient Rectangular Section (B = 2h)'
      ),
      category: t('水理学的有利断面', 'Hydraulically Optimal Section'),
      difficulty: 'basic',
      intentTag: 'calculation',
      statement: t(
        '断面積一定のもとで潤辺が最小（流量最大）となる水理学的有利長方形断面では $B = 2h$ が成り立つ。水深 $h = 1.8$ m、底幅 $B = 3.6$ m（$m = 0$）のときの径深 $R$ (m) を求めよ。',
        'For a hydraulically most efficient rectangular channel section ($B = 2h$), let depth $h = 1.8$ m and bottom width $B = 3.6$ m ($m = 0$). Compute its hydraulic radius $R$ (m).'
      ),
      mathContext: 'A = 2 h^2,\\quad P = 4 h,\\quad R = \\frac{A}{P} = \\frac{h}{2}',
      kind: 'numeric',
      expectedValue: 0.9,
      tolerance: 0.01,
      unit: 'm',
      inputHint: t('例: 0.90', 'e.g. 0.90'),
      hint: t(
        '有利長方形断面 $B = 2h$ では必ず $R = h / 2$ となります。',
        'Whenever $B = 2h$ in a rectangular channel, $R$ simplifies identically to $h / 2$.'
      ),
      steps: [
        {
          label: t('断面積 $A$ と潤辺 $P$ から径深 $R$ を求める', 'Compute $A$, $P$, and $R = A/P$'),
          math: 'A = 3.6 \\times 1.8 = 6.48\\text{ m}^2,\\quad P = 3.6 + 2(1.8) = 7.2\\text{ m} \\implies R = \\frac{6.48}{7.2} = 0.90\\text{ m}',
        },
      ],
      answerSummary: '$R = 0.90$ m ($= h/2$)',
      onApplyPreset: () =>
        applyPreset({
          bottomWidth: 3.6,
          depth: 1.8,
          sideSlope: 0,
          slopeRatio: 0.001,
          roughness: 0.015,
        }),
    },
    {
      id: 'channel-q6',
      title: t(
        '問6：台形開水路の等流流量 Q の算定（マニングの公式）',
        "Q6: Trapezoidal Channel Uniform Discharge Q via Manning's Formula"
      ),
      category: t('台形水路の等流計算', 'Trapezoidal Uniform Flow'),
      difficulty: 'standard',
      intentTag: 'combined-application',
      statement: t(
        '底幅 $B = 2.0$ m、水深 $h = 1.2$ m、法勾配 $m = 1.5$（1:1.5）の台形開水路において、水路勾配 $I = 0.001$、粗度係数 $n = 0.020$ とするとき、マニングの公式による流量 $Q$ (m³/s) を求めよ。',
        "A trapezoidal channel has bottom width $B = 2.0$ m, depth $h = 1.2$ m, side slope $m = 1.5$ ($1\\text{V}:1.5\\text{H}$), slope $I = 0.001$, and Manning's $n = 0.020$. Calculate the uniform discharge $Q$ (m³/s)."
      ),
      mathContext: 'A = (B + mh)h,\\quad P = B + 2h\\sqrt{1 + m^2},\\quad Q = \\frac{1}{n} A R^{2/3} I^{1/2}',
      kind: 'numeric',
      expectedValue: 5.8,
      tolerance: 0.08,
      unit: 'm³/s',
      inputHint: t('例: 5.80', 'e.g. 5.80'),
      hint: t(
        '面積 $A = (2.0 + 1.5\\times 1.2)\\times 1.2 = 4.56$ m²、潤辺 $P = 2.0 + 2.4\\sqrt{3.25} \\approx 6.327$ m より $R \\approx 0.721$ m となります。',
        'Area $A = 4.56$ m² and perimeter $P = 2.0 + 2.4\\sqrt{3.25} \\approx 6.327$ m yield $R \\approx 0.721$ m.'
      ),
      steps: [
        {
          label: t('断面諸量 $A, P, R$ を求める', 'Calculate geometric properties $A, P, R$'),
          math: 'A = 4.56\\text{ m}^2,\\quad P \\approx 6.327\\text{ m},\\quad R \\approx 0.7208\\text{ m}',
        },
        {
          label: t('マニング式から流量 $Q$ を算出する', "Compute discharge $Q$ from Manning's equation"),
          math: 'Q = \\frac{1}{0.020} \\times 4.56 \\times (0.7208)^{2/3} \\times \\sqrt{0.001} \\approx 5.80\\text{ m}^3/\\text{s}',
        },
      ],
      answerSummary: '$Q \\approx 5.80$ m³/s',
      onApplyPreset: () =>
        applyPreset({
          bottomWidth: 2.0,
          depth: 1.2,
          sideSlope: 1.5,
          slopeRatio: 0.001,
          roughness: 0.02,
        }),
    },
    {
      id: 'channel-q7',
      title: t(
        '問7：設計流速 v = 2.0 m/s を満たす水路勾配 I の逆算設計',
        'Q7: Inverse Design of Channel Bed Slope I for Target Velocity v = 2.0 m/s'
      ),
      category: t('水路設計・逆算', 'Inverse Channel Design'),
      difficulty: 'exam',
      intentTag: 'inverse-design',
      statement: t(
        '底幅 $B = 4.0$ m、水深 $h = 2.0$ m（$m = 0$、よって径深 $R = 1.0$ m）、粗度係数 $n = 0.015$ の長方形コンクリート水路で、目標平均流速 $v = 2.0$ m/s を得るために必要な下り水路勾配 $I$（小数表記）を求めよ。',
        "In a rectangular concrete channel ($B = 4.0$ m, $h = 2.0$ m, $m = 0$, giving $R = 1.0$ m) with Manning's $n = 0.015$, find the required downward bed slope $I$ (decimal) to achieve velocity $v = 2.0$ m/s."
      ),
      mathContext: 'v = \\frac{1}{n} R^{2/3} I^{1/2} \\implies I = \\left(\\frac{n v}{R^{2/3}}\\right)^2',
      kind: 'numeric',
      expectedValue: 0.0009,
      tolerance: 0.00005,
      unit: '',
      inputHint: t('小数で入力（例: 0.0009）', 'Enter as decimal (e.g. 0.0009)'),
      hint: t(
        '$R = 8/8 = 1.0$ m なので $R^{2/3} = 1.0$ です。$I = (n v)^2 = (0.015 \\times 2.0)^2$ を計算します。',
        'Since $R = 8/8 = 1.0$ m, $R^{2/3} = 1.0$ and $I = (n v)^2 = (0.015 \\times 2.0)^2$.'
      ),
      steps: [
        {
          label: t('径深 $R = 1.0$ m を確認し、マニング式を $I$ について解く', 'Verify $R = 1.0$ m and invert Manning formula for $I$'),
          math: 'I^{1/2} = \\frac{0.015 \\times 2.0}{1.0^{2/3}} = 0.030 \\implies I = 0.030^2 = 0.0009',
        },
      ],
      answerSummary: '$I = 0.0009$ ($1/1111$)',
      onApplyPreset: () =>
        applyPreset({
          bottomWidth: 4.0,
          depth: 2.0,
          sideSlope: 0,
          slopeRatio: 0.0009,
          roughness: 0.015,
        }),
    },
    {
      id: 'channel-q8',
      title: t(
        '問8：開水路等流における勾配符号規約と常流・射流の判定基準',
        'Q8: Slope Sign Convention & Subcritical vs. Supercritical Flow Criterion'
      ),
      category: t('水理学の定義と規約', 'Hydraulics Definitions'),
      difficulty: 'basic',
      intentTag: 'concept',
      statement: t(
        '開水路水理学の標準規約における水路床勾配 $I$ の符号定義と、常流・限界流・射流の判定基準の組み合わせとして正しいものはどれか（$g = 9.80665\\text{ m/s}^2$）。',
        'Which pair of statements accurately defines open-channel slope sign conventions and the Froude-number flow regime classification ($g = 9.80665\\text{ m/s}^2$)?'
      ),
      kind: 'choice',
      choices: [
        {
          id: 'downhill-froude',
          label: t(
            '下流に向かって下がる勾配（下り勾配 I > 0）を正にとり、Fr < 1 が常流（緩流）、Fr = 1 が限界流、Fr > 1 が射流（急流）である',
            'Downward downstream slope (I > 0) is positive; Fr < 1 is subcritical, Fr = 1 is critical, and Fr > 1 is supercritical flow'
          ),
        },
        {
          id: 'uphill-froude',
          label: t(
            '上り勾配を I > 0 と定義し、Fr > 1 が常流（緩流）となる',
            'Adverse upward slope is positive I > 0, and Fr > 1 corresponds to subcritical flow'
          ),
        },
        {
          id: 'roughness-increases-v',
          label: t(
            '粗度係数 n が大きい（粗い水路ほど）同一勾配での等流流速 v は速くなる',
            'Larger roughness coefficient n leads to faster uniform velocity at the same slope'
          ),
        },
      ],
      correctChoiceId: 'downhill-froude',
      hint: t(
        '流れの駆動力となる下り勾配を正とし、重力波伝播速度 $\\sqrt{gD}$ との比 $Fr = v/\\sqrt{gD}$ が 1 未満か超過かで流況を分類します。',
        'Downhill flow drives positive slope $I > 0$, while $Fr = v/\\sqrt{gD} < 1$ vs. $> 1$ separates subcritical from supercritical flow.'
      ),
      steps: [
        {
          label: t('水理学標準規約（下り勾配 $I > 0$・$Fr$ 判定）を整理する', 'Confirm downhill slope convention and $Fr$ threshold'),
          math: t(
            'I > 0\\text{ (下り勾配)},\\quad Fr < 1\\text{（常流）},\\quad Fr = 1\\text{（限界流）},\\quad Fr > 1\\text{（射流）}',
            'I > 0\\text{ (downhill)},\\quad Fr < 1\\text{ (subcritical)},\\quad Fr = 1\\text{ (critical)},\\quad Fr > 1\\text{ (supercritical)}'
          ),
        },
      ],
      answerSummary: t(
        '下り勾配 I > 0 が正で、Fr < 1 が常流・Fr > 1 が射流となる',
        'Downhill slope I > 0 is positive; Fr < 1 is subcritical and Fr > 1 is supercritical'
      ),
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

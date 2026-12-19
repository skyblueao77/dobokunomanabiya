import type { Exercise } from '../../utils/exerciseUtils';
import type { TranslateFn } from '../../utils/i18n';

export interface Ch5GroundStressPreset {
  subMode: 'equilibrium' | 'boussinesq' | 'superposition';
  loadP?: number;
  evalR?: number;
  evalZB?: number;
  stripQ?: number;
  stripB?: number;
  stripX?: number;
  stripZ?: number;
  divisions?: number;
}

export function buildCh5ElasticGroundStressExercises(
  applyPreset: (preset: Ch5GroundStressPreset) => void,
  t: TranslateFn
): Exercise[] {
  return [
    {
      id: 'ch5-q1',
      title: t(
        '問1：Boussinesq の解による集中荷重直下の鉛直応力増分 $\\Delta\\sigma_z$',
        'Q1: Vertical Stress Increment $\\Delta\\sigma_z$ Beneath Point Load (Boussinesq)'
      ),
      category: t('Boussinesq 集中荷重解', 'Boussinesq Point Load Solution'),
      difficulty: 'basic',
      intentTag: 'calculation',
      statement: t(
        '半無限弾性地盤の地表面に集中荷重 $P = 1000$ kN が作用している。荷重点の直下（水平距離 $r = 0$ m）、深さ $z = 2.0$ m の位置における鉛直応力増分 $\\Delta\\sigma_z$ を求めよ。',
        'A concentrated load $P = 1000$ kN acts on the surface of a semi-infinite elastic ground. Find the vertical stress increment $\\Delta\\sigma_z$ directly beneath the load (horizontal distance $r = 0$ m) at depth $z = 2.0$ m.'
      ),
      kind: 'numeric',
      expectedValue: 119.37,
      tolerance: 1.0,
      unit: 'kPa',
      inputHint: t(
        '$r = 0$ より $R = z$ となり、影響係数は $\\frac{3}{2\\pi} \\approx 0.4775$ になります。',
        'With $r = 0$, $R = z$ and the influence factor is $\\frac{3}{2\\pi} \\approx 0.4775$.'
      ),
      hint: t(
        '$\\Delta\\sigma_z = \\frac{3P}{2\\pi z^2}\\left[1 + (r/z)^2\\right]^{-5/2}$ に $r = 0, z = 2.0, P = 1000$ を代入します。',
        'Substitute $r = 0, z = 2.0, P = 1000$ into $\\Delta\\sigma_z = \\frac{3P}{2\\pi z^2}\\left[1 + (r/z)^2\\right]^{-5/2}$.'
      ),
      steps: [
        {
          label: t(
            '$r = 0$ における Boussinesq の公式を整理する',
            'Simplify the Boussinesq formula at $r = 0$'
          ),
          math: '\\Delta\\sigma_z = \\frac{3P}{2\\pi z^2}\\left[1 + \\left(\\frac{r}{z}\\right)^2\\right]^{-5/2} = \\frac{3P}{2\\pi z^2}',
        },
        {
          label: t(
            '$P = 1000$ kN, $z = 2.0$ m を代入する',
            'Substitute $P = 1000$ kN and $z = 2.0$ m'
          ),
          math: '\\Delta\\sigma_z = \\frac{3 \\times 1000}{2\\pi \\times 2.0^2} = \\frac{3000}{8\\pi} \\approx 119.37\\text{ kPa}',
        },
      ],
      answerSummary: '119.37 kPa',
      onApplyPreset: () =>
        applyPreset({
          subMode: 'boussinesq',
          loadP: 1000,
          evalR: 0,
          evalZB: 2.0,
        }),
    },
    {
      id: 'ch5-q2',
      title: t(
        '問2：線荷重の積分（重ね合わせ）で得られる帯荷重中心直下の $\\Delta\\sigma_z$',
        'Q2: $\\Delta\\sigma_z$ Beneath Center of Strip Load via Line-Load Superposition'
      ),
      category: t('重ね合わせと帯荷重解', 'Superposition & Strip Load Solution'),
      difficulty: 'standard',
      intentTag: 'calculation',
      statement: t(
        '地表面に幅 $B = 4.0$ m の帯状等分布荷重 $q = 100$ kPa が作用している。中心軸上（$x = 0$ m）、深さ $z = 2.0$ m における鉛直応力増分 $\\Delta\\sigma_z$ を求めよ。',
        'A uniform strip load $q = 100$ kPa of width $B = 4.0$ m acts on the ground surface. Find the vertical stress increment $\\Delta\\sigma_z$ along the centerline ($x = 0$ m) at depth $z = 2.0$ m.'
      ),
      kind: 'numeric',
      expectedValue: 81.83,
      tolerance: 1.0,
      unit: 'kPa',
      inputHint: t(
        '中心軸上 $x=0$ では見込み角 $\\alpha = 2\\arctan((B/2)/z)$ となります。',
        'Along the centerline $x=0$, the subtended angle is $\\alpha = 2\\arctan((B/2)/z)$.'
      ),
      hint: t(
        '$z = 2$ m, $b = B/2 = 2$ m より見込み半角 $\\beta = \\arctan(2/2) = 45^\\circ$ ($= \\pi/4$ rad) です。$\\Delta\\sigma_z = \\frac{q}{\\pi}(2\\beta + \\sin 2\\beta)$ に代入します。',
        'With $z = 2$ m and $b = B/2 = 2$ m, the half-angle is $\\beta = \\arctan(2/2) = 45^\\circ$ ($= \\pi/4$ rad). Substitute into $\\Delta\\sigma_z = \\frac{q}{\\pi}(2\\beta + \\sin 2\\beta)$.'
      ),
      steps: [
        {
          label: t(
            '見込み角 $\\alpha = 2\\beta$ と方向角 $\\delta$ を求める',
            'Find subtended angle $\\alpha = 2\\beta$ and direction angle $\\delta$'
          ),
          math: '\\beta = \\arctan\\left(\\frac{B/2}{z}\\right) = \\arctan(1) = \\frac{\\pi}{4}\\text{ rad},\\quad \\alpha = 2\\beta = \\frac{\\pi}{2},\\quad \\delta = 0',
        },
        {
          label: t(
            '帯荷重の積分公式に代入する',
            'Substitute into the strip load integral formula'
          ),
          math: '\\Delta\\sigma_z = \\frac{q}{\\pi}\\left(\\alpha + \\sin\\alpha\\cos 2\\delta\\right) = \\frac{100}{\\pi}\\left(\\frac{\\pi}{2} + \\sin\\frac{\\pi}{2}\\right) = 50 + \\frac{100}{\\pi} \\approx 81.83\\text{ kPa}',
        },
      ],
      answerSummary: '81.83 kPa',
      onApplyPreset: () =>
        applyPreset({
          subMode: 'superposition',
          stripQ: 100,
          stripB: 4.0,
          stripX: 0,
          stripZ: 2.0,
          divisions: 20,
        }),
    },
    {
      id: 'ch5-q3',
      title: t(
        '問3：水平距離 $r = z$ におけるオフアクシス Boussinesq 鉛直応力増分 $\\Delta\\sigma_z$',
        'Q3: Off-Axis Boussinesq Vertical Stress $\\Delta\\sigma_z$ at Radial Distance $r = z$'
      ),
      category: t('Boussinesq 影響係数の減衰', 'Boussinesq Radial Attenuation'),
      difficulty: 'standard',
      intentTag: 'calculation',
      statement: t(
        '半無限弾性地盤の表面に集中荷重 $P = 800$ kN が作用している。水平離隔距離 $r = 2.0$ m、深さ $z = 2.0$ m（$r/z = 1.0$）における鉛直応力増分 $\\Delta\\sigma_z$（kPa）を求めよ。',
        'A point load $P = 800$ kN acts on a semi-infinite elastic half-space. Compute the vertical stress increment $\\Delta\\sigma_z$ (kPa) at radial offset $r = 2.0$ m and depth $z = 2.0$ m ($r/z = 1.0$).'
      ),
      kind: 'numeric',
      expectedValue: 16.88,
      tolerance: 0.4,
      unit: 'kPa',
      inputHint: t('数値を入力', 'Enter a number'),
      hint: t(
        '$r/z = 1$ のとき $[1 + (r/z)^2]^{-5/2} = 2^{-2.5} = 1/(4\\sqrt{2}) \\approx 0.17678$ となります。',
        'At $r/z = 1$, $[1 + (r/z)^2]^{-5/2} = 2^{-2.5} = 1/(4\\sqrt{2}) \\approx 0.17678$.'
      ),
      steps: [
        {
          label: t('$r = z = 2.0$ m を Boussinesq の式に代入する', 'Substitute $r = z = 2.0$ m into the Boussinesq formula'),
          math: '\\Delta\\sigma_z = \\frac{3 \\times 800}{2\\pi \\times 2.0^2}\\left(1 + 1^2\\right)^{-5/2} = \\frac{300}{\\pi}\\cdot\\frac{1}{4\\sqrt{2}} \\approx 16.88\\text{ kPa}',
        },
      ],
      answerSummary: '$\\Delta\\sigma_z \\approx 16.88$ kPa',
      onApplyPreset: () =>
        applyPreset({
          subMode: 'boussinesq',
          loadP: 800,
          evalR: 2.0,
          evalZB: 2.0,
        }),
    },
    {
      id: 'ch5-q4',
      title: t(
        '問4：地下構造物直上の許容応力増分から求める最大基礎集中荷重 $P_{\\max}$',
        'Q4: Inverse Design of Maximum Surface Point Load $P_{\\max}$ Above Buried Pipe'
      ),
      category: t('応力伝播の逆算設計', 'Inverse Design'),
      difficulty: 'exam',
      intentTag: 'inverse-design',
      statement: t(
        '深さ $z = 4.0$ m に埋設された地下管路の直上（$r = 0$ m）における Boussinesq 鉛直応力増分 $\\Delta\\sigma_z$ を $30$ kPa 以下に抑えたい。地表面に許される最大集中荷重 $P_{\\max}$（kN）を求めよ。',
        'To limit the Boussinesq vertical stress increment above a buried utility at depth $z = 4.0$ m ($r = 0$ m) to $\\Delta\\sigma_z \\le 30$ kPa, compute the maximum allowable surface point load $P_{\\max}$ (kN).'
      ),
      kind: 'numeric',
      expectedValue: 1005.31,
      tolerance: 3.0,
      unit: 'kN',
      inputHint: t('例: 1005.3', 'e.g. 1005.3'),
      hint: t(
        '$r = 0$ より $\\Delta\\sigma_z = \\frac{3P}{2\\pi z^2} \\le 30$ を $P$ について解き、$P_{\\max} = \\frac{2\\pi z^2 \\Delta\\sigma_z}{3}$ を計算します。',
        'Since $r = 0$, solve $\\Delta\\sigma_z = \\frac{3P}{2\\pi z^2} \\le 30$ to obtain $P_{\\max} = \\frac{2\\pi z^2 \\Delta\\sigma_z}{3}$.'
      ),
      steps: [
        {
          label: t('Boussinesq 直下公式を $P$ について逆算する', 'Invert the centerline Boussinesq equation for $P$'),
          math: 'P_{\\max} = \\frac{2\\pi \\times 4.0^2 \\times 30}{3} = 320\\pi \\approx 1005.31\\text{ kN}',
        },
      ],
      answerSummary: '$P_{\\max} = 320\\pi \\approx 1005.31$ kN',
      onApplyPreset: () =>
        applyPreset({
          subMode: 'boussinesq',
          loadP: 1005,
          evalR: 0,
          evalZB: 4.0,
        }),
    },
    {
      id: 'ch5-q5',
      title: t(
        '問5：Boussinesq 集中荷重解・Flamant 線荷重解・帯荷重の減衰比較',
        'Q5: Stress Bulb Attenuation & Superposition for Point vs. Strip Loads'
      ),
      category: t('弾性地盤内応力の性質', 'Elastic Ground Stress Properties'),
      difficulty: 'basic',
      intentTag: 'concept',
      statement: t(
        '半無限線形弾性地盤における Boussinesq 集中荷重解と帯状荷重（線形重ね合わせ）の特徴として正しいものはどれか。',
        'Which statement correctly describes Boussinesq point-load stresses and linear superposition for strip loads on a homogeneous half-space?'
      ),
      kind: 'choice',
      choices: [
        {
          id: 'linear-superposition-bulb',
          label: t(
            '線形弾性の重ね合わせの原理が成り立つため、帯状等分布荷重は微小線荷重 (Flamant 解) の積分に一致し、直下の応力増分 $\\Delta\\sigma_z$ は集中荷重（$\\propto 1/z^2$）より帯荷重（遠方で $\\propto 1/z$）のほうが深部まで伝わりやすい',
            'By linearity, strip loads equal the integral of Flamant line loads; $\\Delta\\sigma_z$ beneath a strip attenuates slower with depth ($\\propto 1/z$ far field) than beneath a point load ($\\propto 1/z^2$)'
          ),
        },
        {
          id: 'point-independent-nu',
          label: t(
            'Boussinesq の鉛直応力 $\\Delta\\sigma_z$ だけでなく、水平応力 $\\Delta\\sigma_r$ や接線応力 $\\Delta\\sigma_\\theta$ もポアソン比 $\\nu$ に一切依存しない',
            'Not only $\\Delta\\sigma_z$, but also radial stress $\\Delta\\sigma_r$ and hoop stress $\\Delta\\sigma_\\theta$ are completely independent of Poisson’s ratio $\\nu$'
          ),
        },
        {
          id: 'strip-faster-decay',
          label: t(
            '帯状等分布荷重の幅 $B$ が大きくなるほど、同じ深さ $z$ における中心軸直下の応力比 $\\Delta\\sigma_z / q$ は小さくなる',
            'Widening strip width $B$ at fixed depth $z$ reduces the centerline stress ratio $\\Delta\\sigma_z / q$'
          ),
        },
      ],
      correctChoiceId: 'linear-superposition-bulb',
      hint: t(
        '$\\Delta\\sigma_z$ は $\\nu$ に非依存ですが $\\Delta\\sigma_r$ には $(1-2\\nu)$ 項が含まれ、載荷幅 $B$ が大きいほど応力球根（stress bulb）は深くまで届きます。',
        'Note $\\Delta\\sigma_r$ contains $(1 - 2\\nu)$, and wider footings propagate the $0.1q$ stress bulb deeper ($z \\approx 2B$–$4B$).'
      ),
      steps: [
        {
          label: t('重ね合わせと深さ方向減衰の次数を確認する', 'Confirm linear superposition and depth-decay orders'),
          math: '\\Delta\\sigma_{z,\\text{point}} \\propto \\frac{P}{z^2},\\qquad \\Delta\\sigma_{z,\\text{strip}} = \\int_{-B/2}^{B/2} d\\sigma_{z,\\text{line}} \\propto \\frac{qB}{z}\\;(z \\gg B)',
        },
      ],
      answerSummary: t(
        '線形弾性の重ね合わせが厳密に成り立ち、幅を持つ帯荷重は集中荷重より深部まで応力が伝わる',
        'Linear superposition holds strictly, and wider strip loads propagate stress deeper than single point loads'
      ),
    },
  ];
}

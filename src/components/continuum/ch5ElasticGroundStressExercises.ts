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
  ];
}

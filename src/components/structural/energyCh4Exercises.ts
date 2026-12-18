import type { Exercise } from '../../utils/exerciseUtils';
import type { TranslateFn } from '../../utils/i18n';

export interface EnergyCh4Preset {
  span: number;
  udl: number;
  pointLoad: number;
  loadPosA?: number;
  ei: number;
  trialRb: number;
}

export function buildEnergyCh4Exercises(
  applyPreset: (preset: EnergyCh4Preset) => void,
  t: TranslateFn
): Exercise[] {
  return [
    {
      id: 'energy-ch4-q1',
      title: t(
        '問1：最小仕事の原理による1次不静定梁（一端固定・他端支持）の反力 $R_B$',
        'Q1: Propped Cantilever Roller Reaction $R_B$ via Principle of Least Work'
      ),
      category: t('最小仕事の原理', 'Principle of Least Work'),
      difficulty: 'standard',
      intentTag: 'calculation',
      statement: t(
        'スパン $L = 8$ m の一端固定（A端）・他端ローラー支持（B端）の等断面梁に、全スパン等分布荷重 $w = 12$ kN/m が作用する（$P = 0$）。不静定反力 $R_B$ を余力として最小仕事の原理 $\\frac{\\partial U}{\\partial R_B} = 0$ を解いたとき、$R_B$ (kN) はいくらか。',
        'A propped cantilever beam ($L = 8$ m, constant $EI$, fixed at A, roller at B) carries a full-span UDL $w = 12$ kN/m ($P = 0$). Using the Principle of Least Work $\\frac{\\partial U}{\\partial R_B} = 0$, find the roller reaction $R_B$ (kN).'
      ),
      mathContext: 'M(s) = R_B s - \\frac{w s^2}{2},\\quad \\frac{\\partial U}{\\partial R_B} = \\int_0^L \\frac{M(s)}{EI}\\,s\\,ds = 0 \\implies R_B = \\frac{3}{8} w L',
      kind: 'numeric',
      expectedValue: 36,
      tolerance: 0.1,
      unit: 'kN',
      inputHint: t('例: 36', 'e.g. 36'),
      hint: t(
        'B端からの距離を $s$ とおくと $M(s) = R_B s - w s^2/2$。$\\int_0^L s(R_B s - w s^2/2)\\,ds = R_B L^3/3 - wL^4/8 = 0$ より $R_B = \\frac{3}{8}wL$ となります。',
        'With distance $s$ from roller B, $M(s) = R_B s - w s^2/2$. Solving $\\int_0^L s(R_B s - w s^2/2)\\,ds = R_B L^3/3 - wL^4/8 = 0$ yields $R_B = \\frac{3}{8}wL$.'
      ),
      steps: [
        {
          label: t('最小仕事の原理（カステリアーノ第2定理で $\\delta_B = 0$）を積分する', 'Apply $\\partial U / \\partial R_B = \\delta_B = 0$'),
          math: '\\frac{1}{EI}\\left(\\frac{R_B L^3}{3} - \\frac{w L^4}{8}\\right) = 0 \\implies R_B = \\frac{3}{8} w L',
        },
        {
          label: t('数値を代入する', 'Substitute $w = 12$ kN/m and $L = 8$ m'),
          math: 'R_B = \\frac{3}{8} \\times 12 \\times 8 = 36.0\\text{ kN}',
        },
      ],
      answerSummary: '$R_B = 36.0\\text{ kN}$',
      onApplyPreset: () =>
        applyPreset({
          span: 8,
          udl: 12,
          pointLoad: 0,
          ei: 10000,
          trialRb: 36,
        }),
    },
    {
      id: 'energy-ch4-q2',
      title: t(
        '問2：中間集中荷重を受ける一端固定・他端支持梁の固定端モーメント $|M_A|$',
        'Q2: Fixed-End Moment $|M_A|$ Under Midspan Point Load'
      ),
      category: t('カステリアーノの第2定理', "Castigliano's 2nd Theorem"),
      difficulty: 'exam',
      intentTag: 'combined-application',
      statement: t(
        'スパン $L = 6$ m の一端固定（A）・他端ローラー支持（B）の梁において、スパン中央 $a = 3$ m に集中荷重 $P = 32$ kN が作用する（$w = 0$）。不静定反力 $R_B$ を求めた上で、固定端 A の曲げモーメントの大きさ $|M_A|$ (kN·m) を求めよ。',
        'A propped cantilever ($L = 6$ m, fixed at A, roller at B) carries a midspan point load $P = 32$ kN at $a = 3$ m ($w = 0$). After finding $R_B$, compute the fixed-end bending moment magnitude $|M_A|$ (kN·m).'
      ),
      mathContext: 'R_B = \\frac{5}{16} P,\\quad M_A = R_B L - P\\frac{L}{2} = -\\frac{3}{16} P L',
      kind: 'numeric',
      expectedValue: 36,
      tolerance: 0.2,
      unit: 'kN·m',
      inputHint: t('例: 36', 'e.g. 36'),
      hint: t(
        'カステリアーノの定理より $R_B = \\frac{5}{16}P = 10$ kN。したがって $M_A = 10 \\times 6 - 32 \\times 3 = -36$ kN·m です。',
        "By Castigliano's theorem, $R_B = \\frac{5}{16}P = 10$ kN. Then $M_A = 10 \\times 6 - 32 \\times 3 = -36$ kN·m."
      ),
      steps: [
        {
          label: t('最小仕事からローラー反力 $R_B$ を求める', 'Solve redundant reaction $R_B$ from Least Work'),
          math: 'R_B = \\frac{P a^2 (3L - a)}{2 L^3} = \\frac{5}{16} P = \\frac{5}{16} \\times 32 = 10.0\\text{ kN}',
        },
        {
          label: t('A端のモーメントつり合いから $|M_A|$ を求める', 'Compute fixed-end moment from equilibrium'),
          math: 'M_A = R_B L - P a = 10 \\times 6 - 32 \\times 3 = -36\\text{ kN}\\cdot\\text{m} \\implies |M_A| = 36.0\\text{ kN}\\cdot\\text{m}',
        },
      ],
      answerSummary: '$|M_A| = 36.0\\text{ kN}\\cdot\\text{m}$',
      onApplyPreset: () =>
        applyPreset({
          span: 6,
          udl: 0,
          pointLoad: 32,
          loadPosA: 3,
          ei: 10000,
          trialRb: 10,
        }),
    },
  ];
}

import type { CantileverInputs } from '../../utils/civilPhysics';
import type { Exercise } from '../../utils/exerciseUtils';
import type { TranslateFn } from '../../utils/i18n';

export interface CantileverPreset {
  label: string;
  labelEn: string;
  description: string;
  descriptionEn: string;
  values: CantileverInputs;
}

export const CANTILEVER_PRESETS: CantileverPreset[] = [
  {
    label: '自由端集中荷重（基本）',
    labelEn: 'Tip Point Load (Basic)',
    description: 'L=4m, P=20kN (先端), RC断面 300×500mm',
    descriptionEn: 'L=4m, P=20kN (tip), RC section 300×500mm',
    values: {
      span: 4,
      pointLoad: 20,
      loadPos: 4,
      udl: 0,
      endMoment: 0,
      elasticModulusGPa: 25,
      sectionWidth: 0.3,
      sectionHeight: 0.5,
    },
  },
  {
    label: '全スパン等分布荷重',
    labelEn: 'Full-Span UDL',
    description: 'L=4m, w=10kN/m, 固定端モーメント -wL²/2, たわみ wL⁴/(8EI)',
    descriptionEn: 'L=4m, w=10kN/m, fixed-end moment -wL²/2, deflection wL⁴/(8EI)',
    values: {
      span: 4,
      pointLoad: 0,
      loadPos: 2,
      udl: 10,
      endMoment: 0,
      elasticModulusGPa: 25,
      sectionWidth: 0.3,
      sectionHeight: 0.5,
    },
  },
  {
    label: '複合載荷（中間P＋等分布＋M0）',
    labelEn: 'Combined (Mid P + UDL + M0)',
    description: 'L=5m, P=15kN (a=3m), w=6kN/m, M0=10kN·m',
    descriptionEn: 'L=5m, P=15kN (a=3m), w=6kN/m, M0=10kN·m',
    values: {
      span: 5,
      pointLoad: 15,
      loadPos: 3,
      udl: 6,
      endMoment: 10,
      elasticModulusGPa: 25,
      sectionWidth: 0.3,
      sectionHeight: 0.5,
    },
  },
];

export function buildCantileverExercises(
  applyPreset: (next: CantileverInputs) => void,
  t: TranslateFn
): Exercise[] {
  return [
    {
      id: 'cantilever-q1',
      title: t(
        '問1：自由端集中荷重による固定端曲げモーメント $|M_A|$',
        'Q1: Fixed-End Moment $|M_A|$ Under Tip Point Load'
      ),
      category: t('固定端反力', 'Fixed-End Reactions'),
      difficulty: 'basic',
      intentTag: 'calculation',
      statement: t(
        'スパン $L = 4$ m の片持ち梁の自由端（$a = 4$ m）に集中荷重 $P = 20$ kN が作用する（$w = 0, M_0 = 0$）。固定端 A の曲げモーメントの大きさ $|M_A|$ (kN·m) を求めよ。',
        'A cantilever beam of span $L = 4$ m carries a point load $P = 20$ kN at the free end ($a = 4$ m; $w = 0, M_0 = 0$). Compute the magnitude $|M_A|$ (kN·m) of the fixed-end bending moment at support A.'
      ),
      mathContext: '|M_A| = P L',
      kind: 'numeric',
      unit: 'kN·m',
      inputHint: t('例: 65', 'e.g. 65'),
      expectedValue: 80,
      tolerance: 0.2,
      answerSummary: t(
        '$|M_A| = 20 \\times 4 = 80$ kN·m（下側引張正では $M_A = -80$ kN·m）',
        '$|M_A| = 20 \\times 4 = 80$ kN·m ($M_A = -80$ kN·m under tension-side positive BMD)'
      ),
      hint: t(
        '固定端回りのモーメントのつり合いより、腕の長さ $a = L = 4$ m を掛けます。',
        'From moment equilibrium about the fixed support, multiply $P$ by lever arm $a = L = 4$ m.'
      ),
      steps: [
        {
          label: t('1. 固定端反力とモーメントのつり合い', '1. Fixed-end equilibrium equations'),
          math: 'R_A = P = 20\\text{ kN},\\quad M_A = -P\\cdot a = -20 \\times 4 = -80\\text{ kN}\\cdot\\text{m}',
        },
        {
          label: t('2. 大きさの読み取り', '2. Magnitude'),
          math: '|M_A| = 80\\text{ kN}\\cdot\\text{m}',
        },
      ],
      onApplyPreset: () => applyPreset(CANTILEVER_PRESETS[0].values),
    },
    {
      id: 'cantilever-q2',
      title: t(
        '問2：等分布荷重を受ける片持ち梁の自由端たわみ $\\delta_{\\max}$',
        'Q2: Tip Deflection $\\delta_{\\max}$ Under Uniformly Distributed Load'
      ),
      category: t('弾性曲線・たわみ', 'Elastic Deflection'),
      difficulty: 'standard',
      intentTag: 'calculation',
      statement: t(
        'スパン $L = 4$ m、RC矩形断面 $b = 0.30$ m, $h = 0.50$ m, $E = 25$ GPa（$EI = 78,125$ kN·m²）の片持ち梁に、等分布荷重 $w = 10$ kN/m のみが作用する。自由端たわみ $\\delta_{\\max}$ (mm) を求めよ。',
        'A cantilever beam ($L = 4$ m, RC rectangular section $b = 0.30$ m, $h = 0.50$ m, $E = 25$ GPa, $EI = 78,125$ kN·m²) carries a UDL $w = 10$ kN/m only. Compute the free-end deflection $\\delta_{\\max}$ (mm).'
      ),
      mathContext: '\\delta_{\\max} = \\frac{w L^4}{8 E I}',
      kind: 'numeric',
      unit: 'mm',
      inputHint: t('例: 2.5', 'e.g. 2.5'),
      expectedValue: 4.1,
      tolerance: 0.1,
      answerSummary: '$\\delta_{\\max} = 10 \\times 4^4 / (8 \\times 78125) = 0.004096$ m $\\approx 4.10$ mm',
      hint: t(
        '$I = bh^3/12 = 0.003125$ m⁴、$1\\text{ GPa} = 10^6$ kN/m² より $EI = 78,125$ kN·m²。m を mm に換算（$\\times 1000$）します。',
        '$I = bh^3/12 = 0.003125$ m⁴ and $1\\text{ GPa} = 10^6$ kN/m², giving $EI = 78,125$ kN·m². Multiply meters by $1000$ for mm.'
      ),
      steps: [
        {
          label: t('1. 断面二次モーメントと曲げ剛性', '1. Second moment of area and flexural rigidity'),
          math: 'I = \\frac{0.30 \\times 0.50^3}{12} = 0.003125\\text{ m}^4,\\quad EI = 25\\times 10^6 \\times 0.003125 = 78125\\text{ kN}\\cdot\\text{m}^2',
        },
        {
          label: t('2. 自由端たわみ（$wL^4 / (8EI)$）', '2. Tip deflection ($wL^4 / (8EI)$)'),
          math: '\\delta_{\\max} = \\frac{10 \\times 4^4}{8 \\times 78125} = 0.004096\\text{ m} \\approx 4.10\\text{ mm}',
        },
      ],
      onApplyPreset: () => applyPreset(CANTILEVER_PRESETS[1].values),
    },
    {
      id: 'cantilever-q3',
      title: t(
        '問3：中間集中荷重＋先端モーメントの固定端モーメント $|M_A|$',
        'Q3: Fixed-End Moment $|M_A|$ Under Mid Point Load + Tip Couple'
      ),
      category: t('重ね合わせ', 'Superposition'),
      difficulty: 'exam',
      intentTag: 'combined-application',
      statement: t(
        'スパン $L = 4$ m の片持ち梁において、$x = 2$ m に集中荷重 $P = 30$ kN、自由端 $x = 4$ m に時計回りモーメント $M_0 = 15$ kN·m が作用する（$w = 0$）。固定端曲げモーメントの大きさ $|M_A|$ (kN·m) を求めよ。',
        'A cantilever beam ($L = 4$ m) carries a point load $P = 30$ kN at $x = 2$ m and a clockwise end moment $M_0 = 15$ kN·m at $x = 4$ m ($w = 0$). Compute the fixed-end bending moment magnitude $|M_A|$ (kN·m).'
      ),
      mathContext: '|M_A| = P a + M_0',
      kind: 'numeric',
      unit: 'kN·m',
      inputHint: t('例: 55', 'e.g. 55'),
      expectedValue: 75,
      tolerance: 0.2,
      answerSummary: '$|M_A| = 30 \\times 2 + 15 = 75$ kN·m',
      hint: t(
        '集中モーメント $M_0$ は作用位置によらず梁全体（$0 \\le x \\le L$）に一定の曲げモーメント $-M_0$ を加えます。',
        'The tip couple $M_0$ adds a constant negative (hogging) bending moment $-M_0$ along the entire beam ($0 \\le x \\le L$).'
      ),
      steps: [
        {
          label: t('1. 集中荷重による寄与', '1. Contribution from point load $P$'),
          math: 'M_{A,P} = -P a = -30 \\times 2 = -60\\text{ kN}\\cdot\\text{m}',
        },
        {
          label: t('2. 先端モーメントとの重ね合わせ', '2. Superposition with tip moment $M_0$'),
          math: 'M_A = -60 - 15 = -75\\text{ kN}\\cdot\\text{m} \\implies |M_A| = 75\\text{ kN}\\cdot\\text{m}',
        },
      ],
      onApplyPreset: () =>
        applyPreset({
          span: 4,
          pointLoad: 30,
          loadPos: 2,
          udl: 0,
          endMoment: 15,
          elasticModulusGPa: 25,
          sectionWidth: 0.3,
          sectionHeight: 0.5,
        }),
    },
  ];
}

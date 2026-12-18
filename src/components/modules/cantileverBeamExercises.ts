import {
  calculateCantileverBeam,
  type CantileverInputs,
} from '../../utils/civilPhysics';
import type { Exercise } from '../../utils/exerciseUtils';
import type { TranslateFn } from '../../utils/i18n';
import {
  createRng,
  pickOne,
  randInt,
  randStep,
  roundTo,
  type ParametricExerciseTemplate,
} from '../../utils/parametricEngine';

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

export function buildCantileverParametricTemplates(
  applyPreset: (next: CantileverInputs) => void,
  t: TranslateFn
): ParametricExerciseTemplate[] {
  return [
    {
      id: 'cantilever-var-moment',
      label: t('固定端モーメント類題', 'Fixed Moment Variant'),
      difficulty: 'basic',
      build: (seed) => {
        const rng = createRng(seed);
        const span = randStep(rng, 2.5, 6.0, 0.5);
        const loadPos = randStep(rng, 1.0, span, 0.5);
        const pointLoad = randInt(rng, 2, 10) * 5;
        const udl = pickOne(rng, [0, 4, 6, 8, 10]);
        const endMoment = pickOne(rng, [0, 5, 10, 15, 20]);
        const inputs: CantileverInputs = {
          span,
          pointLoad,
          loadPos,
          udl,
          endMoment,
          elasticModulusGPa: 25,
          sectionWidth: 0.3,
          sectionHeight: 0.5,
        };
        const res = calculateCantileverBeam(inputs);
        const ans = roundTo(Math.abs(res.reactionMoment), 2);

        return {
          id: 'cantilever-var-moment',
          isGenerated: true,
          category: t('類題（片持ち梁 固定端モーメント）', 'Variant (Fixed-End Moment)'),
          difficulty: 'basic',
          intentTag: 'calculation',
          title: t(
            `類題：複合荷重を受ける片持ち梁（L = ${span} m）の固定端曲げモーメント $|M_A|$`,
            `Variant: Fixed-End Moment Magnitude $|M_A|$ of Cantilever (L = ${span} m)`
          ),
          statement: t(
            `スパン $L = ${span}$ m の左端固定（A）・右端自由の片持ち梁に、固定端 A から距離 $a = ${loadPos}$ m の下向き集中荷重 $P = ${pointLoad}$ kN、全スパン等分布荷重 $w = ${udl}$ kN/m、自由端集中モーメント $M_0 = ${endMoment}$ kN·m（下側圧縮・時計回り）が作用している。固定端 A の曲げモーメントの大きさ $|M_A|$ (kN·m) を求めよ。`,
            `A left-fixed cantilever ($L = ${span}$ m) carries a downward point load $P = ${pointLoad}$ kN at $a = ${loadPos}$ m from fixed end A, a full-span UDL $w = ${udl}$ kN/m, and a clockwise tip moment $M_0 = ${endMoment}$ kN·m. Find the fixed-end bending moment magnitude $|M_A|$ (kN·m).`
          ),
          mathContext: `|M_A| = P a + \\frac{w L^2}{2} + M_0`,
          kind: 'numeric',
          expectedValue: ans,
          tolerance: 0.25,
          unit: 'kN·m',
          inputHint: t(`例: ${ans.toFixed(1)}`, `e.g. ${ans.toFixed(1)}`),
          hint: t(
            '集中荷重・等分布荷重・自由端モーメントの3つがすべて固定端に同じ向き（上側引張＝負のモーメント）を生じるため、大きさをそのまま合計できます。',
            'All three loads produce hogging tension on the top fiber at support A, so sum their moment magnitudes directly.'
          ),
          steps: [
            {
              label: t('各項の寄与を合算して $|M_A|$ を求める', 'Sum the three hogging moment contributions'),
              math: `|M_A| = ${pointLoad} \\times ${loadPos} + \\frac{${udl} \\times ${span}^2}{2} + ${endMoment} = ${ans}\\text{ kN}\\cdot\\text{m}`,
            },
          ],
          answerSummary: `$|M_A| = ${ans}$ kN·m`,
          onApplyPreset: () => applyPreset(inputs),
        };
      },
    },
    {
      id: 'cantilever-var-defl',
      label: t('自由端たわみ類題', 'Tip Deflection Variant'),
      difficulty: 'standard',
      build: (seed) => {
        const rng = createRng(seed + 31);
        const span = pickOne(rng, [2.5, 3.0, 3.5, 4.0, 4.5, 5.0]);
        const pointLoad = randInt(rng, 2, 8) * 5;
        const udl = pickOne(rng, [0, 4, 8, 12]);
        const elasticModulusGPa = pickOne(rng, [20, 25, 30, 35]);
        const sectionWidth = pickOne(rng, [0.25, 0.3, 0.35, 0.4]);
        const sectionHeight = pickOne(rng, [0.35, 0.4, 0.45, 0.5]);
        const inputs: CantileverInputs = {
          span,
          pointLoad,
          loadPos: span,
          udl,
          endMoment: 0,
          elasticModulusGPa,
          sectionWidth,
          sectionHeight,
        };
        const res = calculateCantileverBeam(inputs);
        const ans = roundTo(res.tipDeflectionMm, 2);

        return {
          id: 'cantilever-var-defl',
          isGenerated: true,
          category: t('類題（片持ち梁 たわみ）', 'Variant (Cantilever Deflection)'),
          difficulty: 'standard',
          intentTag: 'calculation',
          title: t(
            `類題：片持ち梁（L = ${span} m）の自由端たわみ $\\delta_B$`,
            `Variant: Cantilever Tip Deflection $\\delta_B$ (L = ${span} m)`
          ),
          statement: t(
            `スパン $L = ${span}$ m の矩形断面片持ち梁（幅 $b = ${sectionWidth}$ m、高さ $h = ${sectionHeight}$ m、ヤング率 $E = ${elasticModulusGPa}$ GPa）の自由端に下向き集中荷重 $P = ${pointLoad}$ kN、全スパンに等分布荷重 $w = ${udl}$ kN/m が作用する（$M_0 = 0$）。自由端の下向き最大たわみ $\\delta_B$ (mm) を求めよ。`,
            `A rectangular cantilever ($L = ${span}$ m, width $b = ${sectionWidth}$ m, depth $h = ${sectionHeight}$ m, $E = ${elasticModulusGPa}$ GPa) carries a downward tip load $P = ${pointLoad}$ kN and a full-span UDL $w = ${udl}$ kN/m ($M_0 = 0$). Compute the tip deflection $\\delta_B$ (mm).`
          ),
          mathContext: `I = \\frac{b h^3}{12},\\quad \\delta_B = \\frac{P L^3}{3 E I} + \\frac{w L^4}{8 E I}`,
          kind: 'numeric',
          expectedValue: ans,
          tolerance: Math.max(0.15, roundTo(ans * 0.015, 2)),
          unit: 'mm',
          inputHint: t(`例: ${ans.toFixed(2)}`, `e.g. ${ans.toFixed(2)}`),
          hint: t(
            `まず曲げ剛性 $EI = ${roundTo(res.flexuralRigidity, 1)}$ kN·m² を求め、先端集中荷重と等分布荷重による自由端たわみを重ね合わせて mm 換算（$\\times 1000$）します。`,
            `First compute $EI = ${roundTo(res.flexuralRigidity, 1)}$ kN·m², superpose point-load and UDL tip deflections, and multiply by 1000 to convert m to mm.`
          ),
          steps: [
            {
              label: t('断面二次モーメント $I$ と曲げ剛性 $EI$ を求める', 'Compute moment of inertia $I$ and $EI$'),
              math: `I = \\frac{${sectionWidth} \\times ${sectionHeight}^3}{12},\\quad EI = ${elasticModulusGPa}\\times 10^6 \\times I = ${roundTo(res.flexuralRigidity, 1)}\\text{ kN}\\cdot\\text{m}^2`,
            },
            {
              label: t('先端たわみの重ね合わせ公式を計算する', 'Evaluate superposed tip deflection in mm'),
              math: `\\delta_B = \\left(\\frac{${pointLoad} \\times ${span}^3}{3 EI} + \\frac{${udl} \\times ${span}^4}{8 EI}\\right) \\times 1000 = ${ans}\\text{ mm}`,
            },
          ],
          answerSummary: `$\\delta_B = ${ans}$ mm`,
          onApplyPreset: () => applyPreset(inputs),
        };
      },
    },
  ];
}

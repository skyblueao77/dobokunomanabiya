import {
  classifyGvfProfile,
  solveRectNormalDepth,
  type GvfClassificationInputs,
} from '../../../utils/hydraulicsGvfPhysics';
import type { Exercise } from '../../../utils/exerciseUtils';
import type { TranslateFn } from '../../../utils/i18n';
import {
  createRng,
  pickOne,
  roundTo,
  type ParametricExerciseTemplate,
} from '../../../utils/parametricEngine';

export function buildGvfCh1Exercises(
  applyPreset: (next: GvfClassificationInputs) => void,
  t: TranslateFn
): Exercise[] {
  const ref: GvfClassificationInputs = {
    discharge: 6,
    width: 3,
    roughness: 0.015,
    bedSlope: 0.001,
    depth: 1.8,
  };
  const cls = classifyGvfProfile(ref);
  const h0 = roundTo(solveRectNormalDepth(6, 3, 0.015, 0.001)!, 2);
  const hc = roundTo(cls.criticalDepth, 2);

  return [
    {
      id: 'gvf-ch1-q1',
      category: t('限界水深と等流水深', 'Critical & Normal Depth'),
      difficulty: 'basic',
      intentTag: 'calculation',
      title: t(
        '問1：長方形水路の限界水深 $h_c$（不等流の基準水深）',
        'Q1: Critical Depth $h_c$ as a GVF Reference'
      ),
      statement: t(
        '幅 $B = 3.0$ m、流量 $Q = 6.0$ m³/s（単位幅流量 $q = 2.0$ m²/s）の長方形開水路における限界水深 $h_c$（m）を求めよ（$g = 9.80665$ m/s²）。',
        'For a rectangular open channel of width $B = 3.0$ m and discharge $Q = 6.0$ m³/s ($q = 2.0$ m²/s), compute the critical depth $h_c$ (m) using $g = 9.80665$ m/s².'
      ),
      mathContext: 'h_c = \\left(\\frac{q^2}{g}\\right)^{1/3}',
      kind: 'numeric',
      expectedValue: hc,
      tolerance: 0.02,
      unit: 'm',
      inputHint: t('例: 0.75', 'e.g. 0.75'),
      hint: t(
        '$q = 6/3 = 2$ m²/s を代入し、$4 / 9.80665$ の立方根を求めます。',
        'Substitute $q = 6/3 = 2$ m²/s and take the cube root of $4 / 9.80665$.'
      ),
      steps: [
        {
          label: t('1. 限界水深の算定', '1. Evaluate critical depth'),
          math: `h_c = \\left(\\frac{2^2}{9.80665}\\right)^{1/3} \\approx ${hc}\\text{ m}`,
        },
      ],
      answerSummary: `$h_c \\approx ${hc}$ m`,
      onApplyPreset: () => applyPreset(ref),
    },
    {
      id: 'gvf-ch1-q2',
      category: t('漸変流基礎方程式', 'GVF Governing Equation'),
      difficulty: 'standard',
      intentTag: 'concept',
      title: t(
        '問2：不等流のエネルギー勾配 $I_e$ と水路床勾配 $I_0$ が等しいとき',
        'Q2: Condition When $I_e = I_0$ in the GVF Equation'
      ),
      statement: t(
        '漸変流の基礎方程式 $\\frac{dh}{dx} = \\frac{I_0 - I_e}{1 - Fr^2}$ において、$I_e = I_0$（かつ $Fr \\ne 1$）が成り立つ流れはどれか。',
        'In the GVF governing equation $\\frac{dh}{dx} = \\frac{I_0 - I_e}{1 - Fr^2}$, what type of flow occurs when $I_e = I_0$ (with $Fr \\ne 1$)?'
      ),
      kind: 'choice',
      choices: [
        { id: 'a', label: t('等流（$dh/dx = 0$、水深 $h = h_0$ が一定）', 'Uniform flow ($dh/dx = 0$, constant normal depth $h = h_0$)') },
        { id: 'b', label: t('跳水（不連続な水深急増）', 'Hydraulic jump (discontinuous depth rise)') },
        { id: 'c', label: t('必ず射流になる', 'Must always be supercritical') },
        { id: 'd', label: t('逆勾配水路の流れ', 'Flow in an adverse-slope channel') },
      ],
      correctChoiceId: 'a',
      hint: t(
        '分子 $I_0 - I_e = 0$ ならば水面勾配 $dh/dx = 0$ となります。',
        'When the numerator $I_0 - I_e = 0$, water depth does not vary with $x$.'
      ),
      steps: [
        {
          label: t('1. 等流条件の確認', '1. Verify uniform flow condition'),
          math: 'I_0 = I_e \\Rightarrow \\frac{dh}{dx} = 0 \\Rightarrow h = h_0',
        },
      ],
      answerSummary: t(
        `正解: a（等流、この断面では $h_0 \\approx ${h0}$ m）`,
        `Correct: a (uniform flow, $h_0 \\approx ${h0}$ m for this channel)`
      ),
    },
    {
      id: 'gvf-ch1-q3',
      category: t('特異点 $Fr = 1$', 'Critical Singularity'),
      difficulty: 'exam',
      intentTag: 'sign-boundary',
      title: t(
        '問3：基礎方程式の分母 $1 - Fr^2 \\to 0$ が意味する現象',
        'Q3: Physical Meaning of $1 - Fr^2 \\to 0$ in the GVF Equation'
      ),
      statement: t(
        '漸変流の基礎方程式 $\\frac{dh}{dx} = \\frac{I_0 - I_e}{1 - Fr^2}$ において、$I_0 \\ne I_e$ のまま水深が限界水深 $h_c$（$Fr \\to 1$）に近づくと、理論上 $dh/dx$ はどうなるか。',
        'In $\\frac{dh}{dx} = \\frac{I_0 - I_e}{1 - Fr^2}$, if $I_0 \\ne I_e$ and depth approaches critical depth $h_c$ ($Fr \\to 1$), what happens theoretically to $dh/dx$?'
      ),
      kind: 'choice',
      choices: [
        { id: 'a', label: t('$|dh/dx| \\to \\infty$（水面が鉛直に近づき、静水圧近似が破綻する）', '$|dh/dx| \\to \\infty$ (steep curvature where the hydrostatic GVF assumption breaks down)') },
        { id: 'b', label: t('$dh/dx \\to 0$（完全に水平な水面になる）', '$dh/dx \\to 0$ (perfectly flat water surface)') },
        { id: 'c', label: t('$dh/dx = I_0$ に一致する', '$dh/dx$ equals $I_0$') },
        { id: 'd', label: t('常に $dh/dx = 1$ になる', 'Always equals $1$') },
      ],
      correctChoiceId: 'a',
      hint: t(
        '分母がゼロへ近づくため勾配の絶対値が発散します。実際には鉛直加速度が無視できなくなる急変流になります。',
        'The denominator vanishes, causing $|dh/dx|$ to diverge; flow transitions into rapidly varied flow.'
      ),
      steps: [
        {
          label: t('1. 特異点の評価', '1. Singularity limit'),
          math: '\\lim_{Fr \\to 1} \\left|\\frac{I_0 - I_e}{1 - Fr^2}\\right| = \\infty',
        },
      ],
      answerSummary: t(
        '正解: a（$|dh/dx| \\to \\infty$、静水圧仮定の破綻）',
        'Correct: a ($|dh/dx| \\to \\infty$, hydrostatic assumption breaks down)'
      ),
    },
  ];
}

export function buildGvfCh1ParametricTemplates(
  applyPreset: (next: GvfClassificationInputs) => void,
  t: TranslateFn
): ParametricExerciseTemplate[] {
  return [
    {
      id: 'gvf-ch1-gen',
      label: t('限界水深・基準比較ドリル', 'Critical Depth Reference Drill'),
      difficulty: 'basic',
      build: (seed: number) => {
        const rng = createRng(seed);
        const B = pickOne(rng, [2, 3, 4, 5]);
        const q = pickOne(rng, [1.5, 2.0, 2.5, 3.0, 4.0]);
        const Q = roundTo(B * q, 1);
        const cls = classifyGvfProfile({
          discharge: Q,
          width: B,
          roughness: 0.015,
          bedSlope: 0.001,
          depth: 1.5,
        });
        const hc = roundTo(cls.criticalDepth, 2);

        return {
          id: `gvf-ch1-gen-${seed}`,
          isGenerated: true,
          category: t('類題ドリル', 'Generated Drill'),
          difficulty: 'basic',
          intentTag: 'calculation',
          title: t(`類題（Seed ${seed}）：長方形水路の限界水深`, `Drill (Seed ${seed}): Critical Depth`),
          statement: t(
            `幅 $B = ${B}$ m・流量 $Q = ${Q}$ m³/s の長方形水路における限界水深 $h_c$（m）を求めよ（$g = 9.80665$ m/s²）。`,
            `Compute critical depth $h_c$ (m) for a rectangular channel with $B = ${B}$ m and $Q = ${Q}$ m³/s ($g = 9.80665$ m/s²).`
          ),
          mathContext: 'h_c = (q^2 / g)^{1/3}',
          kind: 'numeric',
          expectedValue: hc,
          tolerance: 0.02,
          unit: 'm',
          inputHint: t('例: 0.80', 'e.g. 0.80'),
          hint: t('$q = Q/B$ から $(q^2 / 9.80665)^{1/3}$ を計算します。', 'Find $q = Q/B$, then compute $(q^2 / 9.80665)^{1/3}$.'),
          steps: [
            {
              label: t('1. 限界水深の算定', '1. Critical depth'),
              math: `h_c = \\left(\\frac{${q}^2}{9.80665}\\right)^{1/3} \\approx ${hc}\\text{ m}`,
            },
          ],
          answerSummary: `$h_c \\approx ${hc}$ m`,
          onApplyPreset: () =>
            applyPreset({ discharge: Q, width: B, roughness: 0.015, bedSlope: 0.001, depth: 1.5 }),
        };
      },
    },
  ];
}

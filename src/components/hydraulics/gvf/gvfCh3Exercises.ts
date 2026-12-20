import {
  evalRectSpecificEnergy,
  type GvfComputationInputs,
} from '../../../utils/hydraulicsGvfPhysics';
import type { Exercise } from '../../../utils/exerciseUtils';
import type { TranslateFn } from '../../../utils/i18n';
import {
  createRng,
  pickOne,
  roundTo,
  type ParametricExerciseTemplate,
} from '../../../utils/parametricEngine';

export function buildGvfCh3Exercises(
  applyPreset: (next: GvfComputationInputs) => void,
  t: TranslateFn
): Exercise[] {
  const m1: GvfComputationInputs = {
    discharge: 6,
    width: 3,
    roughness: 0.015,
    bedSlope: 0.001,
    boundaryDepth: 1.8,
    reachLength: 300,
  };

  const e1 = evalRectSpecificEnergy(2, 1.8);
  const e2 = evalRectSpecificEnergy(2, 1.6);
  const ie1 = (0.015 ** 2 * (2 / 1.8) ** 2) / Math.pow((3 * 1.8) / (3 + 3.6), 4 / 3);
  const ie2 = (0.015 ** 2 * (2 / 1.6) ** 2) / Math.pow((3 * 1.6) / (3 + 3.2), 4 / 3);
  const ieAvg = 0.5 * (ie1 + ie2);
  const dxExact = Math.abs((e2 - e1) / (0.001 - ieAvg));

  return [
    {
      id: 'gvf-ch3-q1',
      category: t('境界条件と追跡方向', 'Control & Marching Direction'),
      difficulty: 'basic',
      intentTag: 'concept',
      title: t(
        '問1：直接ステップ法で常流と射流を追跡する正しい方向',
        'Q1: Correct Marching Direction for Subcritical vs. Supercritical Flow'
      ),
      statement: t(
        '開水路不等流の数値計算（直接ステップ法）において、常流（$Fr < 1$）と射流（$Fr > 1$）はそれぞれどちらから追跡する必要があるか。',
        'In the direct step method for gradually varied flow, from which boundary must subcritical ($Fr < 1$) and supercritical ($Fr > 1$) profiles be marched?'
      ),
      kind: 'choice',
      choices: [
        { id: 'a', label: t('常流は下流から上流へ、射流は上流から下流へ追跡する', 'Subcritical upstream from downstream control; supercritical downstream from upstream control') },
        { id: 'b', label: t('常流・射流ともに必ず上流から下流へ追跡する', 'Both always march downstream from upstream') },
        { id: 'c', label: t('常流は上流から下流へ、射流は下流から上流へ追跡する', 'Subcritical downstream; supercritical upstream') },
        { id: 'd', label: t('常流・射流ともに必ず下流から上流へ追跡する', 'Both always march upstream from downstream') },
      ],
      correctChoiceId: 'a',
      hint: t(
        '長波の伝播方向（支配断面の位置）に沿って追跡しないと、数値誤差が指数関数的に増幅します。',
        'Marching opposite to the hydraulic control causes numerical errors to amplify exponentially.'
      ),
      steps: [
        {
          label: t('1. 支配断面の原則', '1. Control-section principle'),
          math: 'Fr < 1:\\text{ downstream control} \\to \\text{march upstream},\\quad Fr > 1:\\text{ upstream control} \\to \\text{march downstream}',
        },
      ],
      answerSummary: t(
        '正解: a（常流=下流→上流、射流=上流→下流）',
        'Correct: a (subcritical upstream, supercritical downstream)'
      ),
      onApplyPreset: () => applyPreset(m1),
    },
    {
      id: 'gvf-ch3-q2',
      category: t('直接ステップ法の1区間計算', 'Single Direct Step'),
      difficulty: 'standard',
      intentTag: 'calculation',
      title: t(
        '問2：直接ステップ法による M1 背水曲線の区間距離 $|\\Delta x|$',
        'Q2: Direct-Step Reach Length $|\\Delta x|$ for an M1 Backwater Step'
      ),
      statement: t(
        `幅 $B = 3$ m・流量 $Q = 6$ m³/s・$n = 0.015$・$I_0 = 0.001$ の緩勾配水路で、下流水深 $h_1 = 1.80$ m から上流水深 $h_2 = 1.60$ m へ減少する1区間の距離 $|\\Delta x|$（m）を求めよ（$g = 9.80665$ m/s²、$E_1 \\approx ${roundTo(e1, 3)}$ m、$E_2 \\approx ${roundTo(e2, 3)}$ m、$\\bar{I}_e \\approx ${ieAvg.toFixed(5)}$）。`,
        `In a mild channel ($B = 3$ m, $Q = 6$ m³/s, $n = 0.015$, $I_0 = 0.001$), compute the reach length $|\\Delta x|$ (m) as depth decreases upstream from $h_1 = 1.80$ m to $h_2 = 1.60$ m ($E_1 \\approx ${roundTo(e1, 3)}$ m, $E_2 \\approx ${roundTo(e2, 3)}$ m, $\\bar{I}_e \\approx ${ieAvg.toFixed(5)}$).`
      ),
      mathContext: '\\Delta x = \\frac{E_2 - E_1}{I_0 - \\bar{I}_e}',
      kind: 'numeric',
      expectedValue: roundTo(dxExact, 1),
      tolerance: 12,
      unit: 'm',
      inputHint: t('例: 265', 'e.g. 265'),
      hint: t(
        '分子 $E_2 - E_1$ と分母 $I_0 - \\bar{I}_e$ の比の絶対値を求めます。',
        'Compute the absolute ratio $|(E_2 - E_1) / (I_0 - \\bar{I}_e)|$.'
      ),
      steps: [
        {
          label: t('1. 直接ステップ式へ代入', '1. Substitute into direct-step formula'),
          math: `|\\Delta x| = \\left|\\frac{${roundTo(e2, 4)} - ${roundTo(e1, 4)}}{0.001 - ${ieAvg.toFixed(5)}}\\right| \\approx ${roundTo(dxExact, 1)}\\text{ m}`,
        },
      ],
      answerSummary: `$|\\Delta x| \\approx ${roundTo(dxExact, 1)}$ m`,
      onApplyPreset: () => applyPreset(m1),
    },
    {
      id: 'gvf-ch3-q3',
      category: t('直接ステップ法の長所', 'Advantage of Direct Step'),
      difficulty: 'exam',
      intentTag: 'concept',
      title: t(
        '問3：角柱状水路で直接ステップ法が扱いやすい理由',
        'Q3: Why the Direct Step Method Is Convenient in Prismatic Channels'
      ),
      statement: t(
        '一様断面（角柱状）の開水路において、水深 $h$ を与えて距離 $\\Delta x$ を求める直接ステップ法が標準逐次計算法に比べて計算しやすい理由はどれか。',
        'Why is the direct step method (specifying $h$, solving for $\\Delta x$) simpler than the standard step method in prismatic uniform-section channels?'
      ),
      kind: 'choice',
      choices: [
        { id: 'a', label: t('各断面の $E(h)$ と $I_e(h)$ が既知となり、反復計算なしで $\\Delta x$ を直接算出できるため', '$E(h)$ and $I_e(h)$ are known explicitly so $\\Delta x$ is solved without iteration') },
        { id: 'b', label: t('限界水深を跳び越えて跳水を自動計算できるため', 'It automatically jumps across critical depth to compute hydraulic jumps') },
        { id: 'c', label: t('粗度係数 $n$ を入力する必要がないため', 'It eliminates Manning roughness $n$') },
        { id: 'd', label: t('非定常洪水追跡をそのまま解けるため', 'It directly solves unsteady flood routing') },
      ],
      correctChoiceId: 'a',
      hint: t(
        '標準逐次計算法は位置 $x$ を固定して未知水深 $h$ を反復探索するのに対し、直接ステップ法は $h$ を先に指定します。',
        'Standard step iterates to solve unknown depth $h$ at fixed $x$; direct step prescribes $h$ explicitly.'
      ),
      steps: [
        {
          label: t('1. 陽解法の構造', '1. Explicit structure'),
          math: '\\Delta x = \\frac{\\Delta E}{I_0 - \\bar{I}_e} \\quad (\\text{no iteration required})',
        },
      ],
      answerSummary: t(
        '正解: a（反復計算なしで陽に $\\Delta x$ を算定可能）',
        'Correct: a (explicit non-iterative calculation of $\\Delta x$)'
      ),
    },
  ];
}

export function buildGvfCh3ParametricTemplates(
  applyPreset: (next: GvfComputationInputs) => void,
  t: TranslateFn
): ParametricExerciseTemplate[] {
  return [
    {
      id: 'gvf-ch3-gen',
      label: t('直接ステップ区間距離ドリル', 'Direct-Step Interval Drill'),
      difficulty: 'standard',
      build: (seed: number) => {
        const rng = createRng(seed);
        const h1 = pickOne(rng, [1.6, 1.8, 2.0, 2.2]);
        const h2 = roundTo(h1 - pickOne(rng, [0.15, 0.2, 0.25]), 2);
        const q = 2.0;
        const B = 3.0;
        const n = 0.015;
        const I0 = 0.001;
        const e1 = evalRectSpecificEnergy(q, h1);
        const e2 = evalRectSpecificEnergy(q, h2);
        const ie1 = (n * n * (q / h1) ** 2) / Math.pow((B * h1) / (B + 2 * h1), 4 / 3);
        const ie2 = (n * n * (q / h2) ** 2) / Math.pow((B * h2) / (B + 2 * h2), 4 / 3);
        const ieAvg = 0.5 * (ie1 + ie2);
        const dx = roundTo(Math.abs((e2 - e1) / (I0 - ieAvg)), 1);

        return {
          id: `gvf-ch3-gen-${seed}`,
          isGenerated: true,
          category: t('類題ドリル', 'Generated Drill'),
          difficulty: 'standard',
          intentTag: 'calculation',
          title: t(`類題（Seed ${seed}）：直接ステップ法の区間距離`, `Drill (Seed ${seed}): Direct-Step Reach Length`),
          statement: t(
            `幅 $B = 3$ m・$Q = 6$ m³/s・$n = 0.015$・$I_0 = 0.001$ で、水深が $h_1 = ${h1}$ m から $h_2 = ${h2}$ m へ変化するとき（$E_1 \\approx ${roundTo(e1, 3)}$ m、$E_2 \\approx ${roundTo(e2, 3)}$ m、$\\bar{I}_e \\approx ${ieAvg.toFixed(5)}$）、区間距離 $|\\Delta x|$（m）を求めよ。`,
            `With $B = 3$ m, $Q = 6$ m³/s, $n = 0.015$, $I_0 = 0.001$, compute $|\\Delta x|$ (m) between $h_1 = ${h1}$ m and $h_2 = ${h2}$ m ($E_1 \\approx ${roundTo(e1, 3)}$ m, $E_2 \\approx ${roundTo(e2, 3)}$ m, $\\bar{I}_e \\approx ${ieAvg.toFixed(5)}$).`
          ),
          mathContext: '|\\Delta x| = \\left|\\frac{E_2 - E_1}{I_0 - \\bar{I}_e}\\right|',
          kind: 'numeric',
          expectedValue: dx,
          tolerance: Math.max(8, dx * 0.05),
          unit: 'm',
          inputHint: t('例: 260', 'e.g. 260'),
          hint: t('$|E_2 - E_1| / |I_0 - \\bar{I}_e|$ を計算します。', 'Evaluate $|E_2 - E_1| / |I_0 - \\bar{I}_e|$.'),
          steps: [
            {
              label: t('1. 直接ステップ計算', '1. Direct step evaluation'),
              math: `|\\Delta x| = \\left|\\frac{${roundTo(e2, 3)} - ${roundTo(e1, 3)}}{0.001 - ${ieAvg.toFixed(5)}}\\right| \\approx ${dx}\\text{ m}`,
            },
          ],
          answerSummary: `$|\\Delta x| \\approx ${dx}$ m`,
          onApplyPreset: () =>
            applyPreset({
              discharge: 6,
              width: 3,
              roughness: 0.015,
              bedSlope: 0.001,
              boundaryDepth: h1,
              reachLength: Math.max(200, Math.round(dx * 1.5)),
            }),
        };
      },
    },
  ];
}

import {
  calculateContinuity1D,
  type NavierStokesScaleInputs,
} from '../../../utils/hydraulicsFluidPhysics';
import type { Exercise } from '../../../utils/exerciseUtils';
import type { TranslateFn } from '../../../utils/i18n';
import {
  createRng,
  pickOne,
  randStep,
  roundTo,
  type ParametricExerciseTemplate,
} from '../../../utils/parametricEngine';

export interface FluidCh1Preset extends NavierStokesScaleInputs {
  diameter1?: number;
  diameter2?: number;
  pipeVel1?: number;
}

export function buildFluidCh1Exercises(
  applyPreset: (next: FluidCh1Preset) => void,
  t: TranslateFn
): Exercise[] {
  return [
    {
      id: 'fluid-ch1-q1',
      category: t('連続の式', 'Continuity Equation'),
      difficulty: 'basic',
      intentTag: 'calculation',
      title: t(
        '問1：円管縮径部での平均流速 $v_2$',
        'Q1: Mean Velocity $v_2$ in a Contracting Pipe'
      ),
      statement: t(
        '非圧縮性流体が定常で流れる水平円管において、上流側管径 $D_1 = 0.20$ m・平均流速 $v_1 = 1.0$ m/s のとき、下流側管径 $D_2 = 0.10$ m での平均流速 $v_2$（m/s）を求めよ。',
        'In a steady incompressible horizontal circular pipe, upstream diameter is $D_1 = 0.20$ m with mean velocity $v_1 = 1.0$ m/s. Compute the downstream mean velocity $v_2$ (m/s) where diameter narrows to $D_2 = 0.10$ m.'
      ),
      mathContext: 'A_1 v_1 = A_2 v_2 \\quad \\left(A = \\frac{\\pi D^2}{4}\\right)',
      kind: 'numeric',
      expectedValue: 4.0,
      tolerance: 0.05,
      unit: 'm/s',
      inputHint: t('例: 3.5', 'e.g. 3.5'),
      hint: t(
        '断面積は直径の2乗に比例するため、$v_2 = v_1 (D_1 / D_2)^2$ です。',
        'Cross-sectional area scales with $D^2$, so $v_2 = v_1 (D_1 / D_2)^2$.'
      ),
      steps: [
        {
          label: t('1. 連続の式より面積比を流速比へ換算', '1. Express velocity ratio via diameter ratio'),
          math: 'v_2 = v_1 \\frac{A_1}{A_2} = v_1 \\left(\\frac{D_1}{D_2}\\right)^2 = 1.0 \\times \\left(\\frac{0.20}{0.10}\\right)^2 = 4.0\\text{ m/s}',
        },
      ],
      answerSummary: '$v_2 = 4.00$ m/s',
      onApplyPreset: () =>
        applyPreset({
          velocity: 1.0,
          length: 0.2,
          kinematicViscosity: 1.0e-6,
          pressureDiff: 7500,
          diameter1: 0.2,
          diameter2: 0.1,
          pipeVel1: 1.0,
        }),
    },
    {
      id: 'fluid-ch1-q2',
      category: t('レイノルズ数', 'Reynolds Number'),
      difficulty: 'basic',
      intentTag: 'calculation',
      title: t(
        '問2：無次元化ナビエ・ストークス式のレイノルズ数 $Re$',
        'Q2: Reynolds Number $Re$ from Nondimensionalization'
      ),
      statement: t(
        '代表流速 $U = 0.04$ m/s、代表長さ $L = 0.05$ m、動粘性係数 $\\nu = 1.0 \\times 10^{-6}$ m²/s の流れについて、レイノルズ数 $Re = UL / \\nu$ を求めよ。',
        'For a flow with characteristic velocity $U = 0.04$ m/s, length scale $L = 0.05$ m, and kinematic viscosity $\\nu = 1.0 \\times 10^{-6}$ m²/s, compute the Reynolds number $Re = UL / \\nu$.'
      ),
      mathContext: 'Re = \\frac{U L}{\\nu}',
      kind: 'numeric',
      expectedValue: 2000,
      tolerance: 10,
      unit: '-',
      inputHint: t('例: 1800', 'e.g. 1800'),
      hint: t(
        '$0.04 \\times 0.05 = 2.0 \\times 10^{-3}$ を $1.0 \\times 10^{-6}$ で割ります。',
        'Divide $0.04 \\times 0.05 = 2.0 \\times 10^{-3}$ by $1.0 \\times 10^{-6}$.'
      ),
      steps: [
        {
          label: t('1. 慣性項と粘性項の比 $Re$ を算定', '1. Evaluate the inertia-to-viscous ratio $Re$'),
          math: 'Re = \\frac{U L}{\\nu} = \\frac{0.04 \\times 0.05}{1.0 \\times 10^{-6}} = 2000',
        },
        {
          label: t('2. 流況の目安確認', '2. Check laminar regime threshold'),
          math: 'Re = 2000 \\le 2100 \\Rightarrow \\text{Laminar regime}',
        },
      ],
      answerSummary: '$Re = 2000$ ($\\le 2100$)',
      onApplyPreset: () =>
        applyPreset({
          velocity: 0.04,
          length: 0.05,
          kinematicViscosity: 1.0e-6,
          pressureDiff: 10,
        }),
    },
    {
      id: 'fluid-ch1-q3',
      category: t('オイラーとN–Sの対比', 'Euler vs. Navier-Stokes'),
      difficulty: 'standard',
      intentTag: 'concept',
      title: t(
        '問3：オイラー方程式とナビエ・ストークス方程式の決定的な違い',
        'Q3: Key Difference Between Euler and Navier–Stokes Equations'
      ),
      statement: t(
        '非圧縮性・等温流れを仮定したとき、オイラー方程式では無視され、ナビエ・ストークス方程式で導入される物理項はどれか。',
        'For steady or unsteady incompressible isothermal flow, which physical term is omitted in the Euler equation and included in the Navier–Stokes equation?'
      ),
      kind: 'choice',
      choices: [
        { id: 'a', label: t('移流加速度項 $(\\mathbf{u}\\cdot\\nabla)\\mathbf{u}$', 'Convective acceleration term $(\\mathbf{u}\\cdot\\nabla)\\mathbf{u}$') },
        { id: 'b', label: t('圧力勾配項 $-\\frac{1}{\\rho}\\nabla p$', 'Pressure gradient term $-\\frac{1}{\\rho}\\nabla p$') },
        { id: 'c', label: t('粘性力項 $\\nu \\nabla^2 \\mathbf{u}$', 'Viscous diffusion term $\\nu \\nabla^2 \\mathbf{u}$') },
        { id: 'd', label: t('重力などの体積力項 $\\mathbf{g}$', 'Body-force (gravity) term $\\mathbf{g}$') },
      ],
      correctChoiceId: 'c',
      hint: t(
        'オイラー方程式は完全流体（非粘性流体）の運動方程式です。',
        'The Euler equation describes an inviscid (frictionless) ideal fluid.'
      ),
      steps: [
        {
          label: t('1. 両方程式の比較', '1. Compare governing equations'),
          math: '\\frac{\\partial \\mathbf{u}}{\\partial t} + (\\mathbf{u}\\cdot\\nabla)\\mathbf{u} = -\\frac{1}{\\rho}\\nabla p + \\mathbf{g} + \\underbrace{\\nu \\nabla^2 \\mathbf{u}}_{\\text{viscous term}}',
        },
        {
          label: t('2. 無次元化での意味', '2. Dimensionless interpretation'),
          math: '\\frac{1}{Re} \\nabla^{*2}\\mathbf{u}^* \\to 0 \\quad (Re \\to \\infty \\text{ inviscid limit})',
        },
      ],
      answerSummary: t(
        '正解: c（粘性力項 $\\nu \\nabla^2 \\mathbf{u}$）',
        'Correct: c (viscous diffusion term $\\nu \\nabla^2 \\mathbf{u}$)'
      ),
    },
    {
      id: 'fluid-ch1-q4',
      category: t('オイラー数・圧力変化', 'Euler Number & Pressure'),
      difficulty: 'exam',
      intentTag: 'combined-application',
      title: t(
        '問4：無粘性水平管の圧力降下 $\\Delta p = p_1 - p_2$',
        'Q4: Inviscid Horizontal Pipe Pressure Drop $\\Delta p = p_1 - p_2$'
      ),
      statement: t(
        '水（$\\rho = 1000$ kg/m³）が非粘性・定常で水平円管を流れる。$D_1 = 0.20$ m・$v_1 = 1.0$ m/s から $D_2 = 0.10$ m へ縮径するとき、オイラー方程式（ベルヌーイ式）による圧力降下 $\\Delta p = p_1 - p_2$（kPa）を求めよ。',
        'Water ($\\rho = 1000$ kg/m³) flows steadily and inviscidly in a horizontal circular pipe contracting from $D_1 = 0.20$ m ($v_1 = 1.0$ m/s) to $D_2 = 0.10$ m. Compute the pressure drop $\\Delta p = p_1 - p_2$ (kPa) from the Euler/Bernoulli equation.'
      ),
      mathContext: 'p_1 - p_2 = \\frac{1}{2}\\rho\\left(v_2^2 - v_1^2\\right)',
      kind: 'numeric',
      expectedValue: 7.5,
      tolerance: 0.1,
      unit: 'kPa',
      inputHint: t('例: 6.0', 'e.g. 6.0'),
      hint: t(
        '問1より $v_2 = 4.0$ m/s です。Pa で求めてから 1000 で割って kPa に換算します。',
        'From Q1, $v_2 = 4.0$ m/s. Compute in Pa and divide by 1000 to convert to kPa.'
      ),
      steps: [
        {
          label: t('1. 下流流速 $v_2$ の算定', '1. Compute downstream velocity $v_2$'),
          math: 'v_2 = 1.0 \\times \\left(\\frac{0.20}{0.10}\\right)^2 = 4.0\\text{ m/s}',
        },
        {
          label: t('2. ベルヌーイ式で圧力降下を算定', '2. Compute pressure drop via Bernoulli'),
          math: '\\Delta p = \\frac{1}{2}(1000)(4.0^2 - 1.0^2) = 7500\\text{ Pa} = 7.5\\text{ kPa}',
        },
      ],
      answerSummary: '$\\Delta p = 7.50$ kPa',
      onApplyPreset: () =>
        applyPreset({
          velocity: 4.0,
          length: 0.1,
          kinematicViscosity: 1.0e-6,
          pressureDiff: 7500,
          diameter1: 0.2,
          diameter2: 0.1,
          pipeVel1: 1.0,
        }),
    },
  ];
}

export function buildFluidCh1ParametricTemplates(
  applyPreset: (next: FluidCh1Preset) => void,
  t: TranslateFn
): ParametricExerciseTemplate[] {
  return [
    {
      id: 'fluid-ch1-gen',
      label: t('連続の式・圧力降下ドリル', 'Continuity & Bernoulli Drill'),
      difficulty: 'standard',
      build: (seed: number) => {
        const rng = createRng(seed);
        const d1 = pickOne(rng, [0.16, 0.2, 0.24, 0.3]);
        const ratio = pickOne(rng, [1.5, 2.0]);
        const d2 = roundTo(d1 / ratio, 2);
        const v1 = randStep(rng, 0.6, 1.8, 0.2);
        const res = calculateContinuity1D(d1, d2, v1, 1000);
        const dpKpa = roundTo(res.dynamicPressureDelta / 1000, 2);

        return {
          id: `fluid-ch1-gen-${seed}`,
          isGenerated: true,
          category: t('類題ドリル', 'Generated Drill'),
          difficulty: 'standard',
          intentTag: 'calculation',
          title: t(
            `類題（Seed ${seed}）：水平縮径管の圧力降下`,
            `Drill (Seed ${seed}): Pressure Drop in Contracting Pipe`
          ),
          statement: t(
            `水平円管を水（$\\rho = 1000$ kg/m³）が非粘性・定常で流れる。$D_1 = ${d1}$ m・$v_1 = ${v1}$ m/s から $D_2 = ${d2}$ m へ縮径するとき、ベルヌーイ式による圧力降下 $p_1 - p_2$（kPa）を求めよ。`,
            `Water ($\\rho = 1000$ kg/m³) flows steadily and inviscidly through a horizontal contracting pipe from $D_1 = ${d1}$ m ($v_1 = ${v1}$ m/s) to $D_2 = ${d2}$ m. Compute the pressure drop $p_1 - p_2$ (kPa).`
          ),
          mathContext: 'v_2 = v_1 (D_1/D_2)^2,\\quad p_1 - p_2 = \\frac{1}{2}\\rho(v_2^2 - v_1^2)',
          kind: 'numeric',
          expectedValue: dpKpa,
          tolerance: Math.max(0.05, Math.abs(dpKpa) * 0.02),
          unit: 'kPa',
          inputHint: t('例: 5.2', 'e.g. 5.2'),
          hint: t(
            'まず連続の式で $v_2$ を求め、次に動圧差を kPa に換算します。',
            'First solve $v_2$ from continuity, then compute the dynamic pressure difference in kPa.'
          ),
          steps: [
            {
              label: t('1. 下流流速 $v_2$', '1. Downstream velocity $v_2$'),
              math: `v_2 = ${v1} \\times \\left(\\frac{${d1}}{${d2}}\\right)^2 = ${roundTo(res.velocity2, 3)}\\text{ m/s}`,
            },
            {
              label: t('2. 圧力降下 $\\Delta p$', '2. Pressure drop $\\Delta p$'),
              math: `p_1 - p_2 = \\frac{1}{2}(1000)(${roundTo(res.velocity2, 3)}^2 - ${v1}^2) \\div 1000 = ${dpKpa}\\text{ kPa}`,
            },
          ],
          answerSummary: `$p_1 - p_2 = ${dpKpa}$ kPa`,
          onApplyPreset: () =>
            applyPreset({
              velocity: roundTo(res.velocity2, 2),
              length: d2,
              kinematicViscosity: 1.0e-6,
              pressureDiff: Math.round(res.dynamicPressureDelta),
              diameter1: d1,
              diameter2: d2,
              pipeVel1: v1,
            }),
        };
      },
    },
  ];
}

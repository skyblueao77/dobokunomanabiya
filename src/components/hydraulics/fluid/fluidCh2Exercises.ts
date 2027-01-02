import {
  calculateParallelPlateFlow,
  type ParallelPlateInputs,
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

export function buildFluidCh2Exercises(
  applyPreset: (next: ParallelPlateInputs) => void,
  t: TranslateFn
): Exercise[] {
  return [
    {
      id: 'fluid-ch2-q1',
      category: t('クエット流れ', 'Couette Flow'),
      difficulty: 'basic',
      intentTag: 'calculation',
      title: t(
        '問1：純粋なクエット流れの壁面せん断応力 $\\tau$',
        'Q1: Wall Shear Stress $\\tau$ in Pure Couette Flow'
      ),
      statement: t(
        '間隔 $h = 0.01$ m の平行平板間を油（$\\rho = 900$ kg/m³、$\\nu = 1.0 \\times 10^{-4}$ m²/s、すなわち $\\mu = 0.09$ Pa·s）が満たしている。圧力勾配 $dp/dx = 0$ のもとで上板を $U = 0.20$ m/s で動かすとき、せん断応力 $\\tau$（Pa）を求めよ。',
        'Oil ($\\rho = 900$ kg/m³, $\\nu = 1.0 \\times 10^{-4}$ m²/s, $\\mu = 0.09$ Pa·s) fills a gap $h = 0.01$ m between parallel plates. With $dp/dx = 0$ and upper plate speed $U = 0.20$ m/s, compute the uniform shear stress $\\tau$ (Pa).'
      ),
      mathContext: '\\tau = \\mu \\frac{U}{h}',
      kind: 'numeric',
      expectedValue: 1.8,
      tolerance: 0.05,
      unit: 'Pa',
      inputHint: t('例: 1.5', 'e.g. 1.5'),
      hint: t(
        '純クエット流れでは速度分布が直線のため、せん断応力は全断面で一定です。',
        'In pure Couette flow, the velocity profile is linear and shear stress is uniform across the gap.'
      ),
      steps: [
        {
          label: t('1. 粘性係数 $\\mu = \\rho \\nu$ の確認', '1. Verify dynamic viscosity $\\mu = \\rho \\nu$'),
          math: '\\mu = 900 \\times 1.0\\times 10^{-4} = 0.09\\text{ Pa}\\cdot\\text{s}',
        },
        {
          label: t('2. せん断応力 $\\tau$ を計算', '2. Compute shear stress $\\tau$'),
          math: '\\tau = 0.09 \\times \\frac{0.20}{0.01} = 1.80\\text{ Pa}',
        },
      ],
      answerSummary: '$\\tau = 1.80$ Pa',
      onApplyPreset: () =>
        applyPreset({
          gapHeight: 0.01,
          upperVelocity: 0.2,
          pressureGradient: 0,
          kinematicViscosity: 1.0e-4,
          density: 900,
        }),
    },
    {
      id: 'fluid-ch2-q2',
      category: t('平板間ポアズイユ流れ', 'Plane Poiseuille Flow'),
      difficulty: 'standard',
      intentTag: 'calculation',
      title: t(
        '問2：平板間ポアズイユ流れの最大流速 $u_{\\max}$',
        'Q2: Maximum Velocity $u_{\\max}$ in Plane Poiseuille Flow'
      ),
      statement: t(
        '両板固定（$U = 0$）、間隔 $h = 0.02$ m の平行平板間を $\\rho = 1000$ kg/m³、$\\nu = 1.0 \\times 10^{-5}$ m²/s（$\\mu = 0.01$ Pa·s）の流体が圧力勾配 $dp/dx = -60$ Pa/m で流れるとき、中央（$y = h/2$）の最大流速 $u_{\\max}$（m/s）を求めよ。',
        'Fluid ($\\rho = 1000$ kg/m³, $\\nu = 1.0 \\times 10^{-5}$ m²/s, $\\mu = 0.01$ Pa·s) flows between fixed plates ($U = 0$, $h = 0.02$ m) under pressure gradient $dp/dx = -60$ Pa/m. Compute the centerline maximum velocity $u_{\\max}$ (m/s).'
      ),
      mathContext: 'u_{\\max} = \\frac{h^2}{8\\mu}\\left(-\\frac{dp}{dx}\\right)',
      kind: 'numeric',
      expectedValue: 0.3,
      tolerance: 0.01,
      unit: 'm/s',
      inputHint: t('例: 0.25', 'e.g. 0.25'),
      hint: t(
        '放物線分布の最大値は $y/h = 1/2$ のとき $(y/h)(1 - y/h) = 1/4$ から係数 $1/8$ が現れます。',
        'At $y/h = 1/2$, $(y/h)(1 - y/h) = 1/4$, yielding $u_{\\max} = h^2(-dp/dx)/(8\\mu)$.'
      ),
      steps: [
        {
          label: t('1. 最大流速公式に代入', '1. Substitute into the maximum velocity formula'),
          math: 'u_{\\max} = \\frac{(0.02)^2}{8 \\times 0.01} \\times 60 = \\frac{0.0004 \\times 60}{0.08} = 0.30\\text{ m/s}',
        },
        {
          label: t('2. 平均流速との比（参考）', '2. Relation to mean velocity'),
          math: 'v_{\\text{avg}} = \\frac{2}{3}u_{\\max} = 0.20\\text{ m/s}',
        },
      ],
      answerSummary: '$u_{\\max} = 0.30$ m/s',
      onApplyPreset: () =>
        applyPreset({
          gapHeight: 0.02,
          upperVelocity: 0,
          pressureGradient: -60,
          kinematicViscosity: 1.0e-5,
          density: 1000,
        }),
    },
    {
      id: 'fluid-ch2-q3',
      category: t('逆圧力勾配と逆流', 'Adverse Gradient & Backflow'),
      difficulty: 'standard',
      intentTag: 'sign-boundary',
      title: t(
        '問3：クエット・ポアズイユ流れで下板付近に逆流が生じる圧力勾配の符号',
        'Q3: Sign of Pressure Gradient Causing Backflow Near the Fixed Plate'
      ),
      statement: t(
        '上板が $+x$ 方向（$U > 0$）に移動する平行平板間の流れで、下板（$y = 0$）付近に $-x$ 方向の逆流（$u(y) < 0$）が生じ得るのは、どの条件のときか。',
        'When the upper plate moves in the $+x$ direction ($U > 0$), which pressure-gradient condition can cause reverse flow ($u(y) < 0$) near the fixed lower plate?'
      ),
      kind: 'choice',
      choices: [
        { id: 'a', label: t('層流ではいかなる圧力勾配でも逆流しない', 'Backflow never occurs in laminar flow') },
        { id: 'b', label: t('$dp/dx < 0$（順圧力勾配）が十分大きいとき', 'Sufficiently strong favorable gradient $dp/dx < 0$') },
        { id: 'c', label: t('$dp/dx = 0$（圧力勾配なし）のとき', 'Zero pressure gradient $dp/dx = 0$') },
        { id: 'd', label: t('$dp/dx > 0$（逆圧力勾配）が十分大きいとき', 'Sufficiently strong adverse gradient $dp/dx > 0$') },
      ],
      correctChoiceId: 'd',
      hint: t(
        '下流側の圧力が高い（$dp/dx > 0$）と、流体は上板に引かれつつも逆方向へ押し戻されます。',
        'When downstream pressure is higher ($dp/dx > 0$), pressure forces oppose the $+x$ motion.'
      ),
      steps: [
        {
          label: t('1. 下板（$y = 0$）での速度勾配条件', '1. Velocity gradient condition at $y = 0$'),
          math: '\\left.\\frac{du}{dy}\\right|_{y=0} = \\frac{U}{h} - \\frac{h}{2\\mu}\\frac{dp}{dx} < 0 \\iff \\frac{dp}{dx} > \\frac{2\\mu U}{h^2} > 0',
        },
      ],
      answerSummary: t(
        '正解: d（$dp/dx > 2\\mu U / h^2$ のとき逆流発生）',
        'Correct: d (backflow occurs when $dp/dx > 2\\mu U / h^2$)'
      ),
      onApplyPreset: () =>
        applyPreset({
          gapHeight: 0.01,
          upperVelocity: 0.1,
          pressureGradient: 1200,
          kinematicViscosity: 1.0e-4,
          density: 1000,
        }),
    },
    {
      id: 'fluid-ch2-q4',
      category: t('単位幅流量', 'Unit-Width Discharge'),
      difficulty: 'exam',
      intentTag: 'calculation',
      title: t(
        '問4：合成クエット・ポアズイユ流れの単位幅流量 $q$',
        'Q4: Unit-Width Flow Rate $q$ in Combined Couette–Poiseuille Flow'
      ),
      statement: t(
        '間隔 $h = 0.02$ m、上板速度 $U = 0.10$ m/s、圧力勾配 $dp/dx = -60$ Pa/m、$\\rho = 1000$ kg/m³、$\\nu = 1.0 \\times 10^{-5}$ m²/s（$\\mu = 0.01$ Pa·s）のとき、単位幅流量 $q$（L/(s·m)、すなわち $10^{-3}$ m²/s 単位）を求めよ。',
        'With $h = 0.02$ m, $U = 0.10$ m/s, $dp/dx = -60$ Pa/m, $\\rho = 1000$ kg/m³, and $\\nu = 1.0 \\times 10^{-5}$ m²/s ($\\mu = 0.01$ Pa·s), compute the flow rate per unit width $q$ in L/(s·m) ($10^{-3}$ m²/s).'
      ),
      mathContext: 'q = \\frac{Uh}{2} - \\frac{h^3}{12\\mu}\\frac{dp}{dx}',
      kind: 'numeric',
      expectedValue: 5.0,
      tolerance: 0.08,
      unit: 'L/(s·m)',
      inputHint: t('例: 4.5', 'e.g. 4.5'),
      hint: t(
        'クエット成分 $Uh/2$ とポアズイユ成分 $-h^3(dp/dx)/(12\\mu)$ の和を求め、1000倍します。',
        'Sum the Couette term $Uh/2$ and Poiseuille term $-h^3(dp/dx)/(12\\mu)$, then multiply by 1000.'
      ),
      steps: [
        {
          label: t('1. クエット寄与とポアズイユ寄与を計算', '1. Evaluate Couette and Poiseuille contributions'),
          math: 'q_C = \\frac{0.10 \\times 0.02}{2} = 1.0\\times 10^{-3}\\text{ m}^2/\\text{s},\\quad q_P = \\frac{(0.02)^3 \\times 60}{12 \\times 0.01} = 4.0\\times 10^{-3}\\text{ m}^2/\\text{s}',
        },
        {
          label: t('2. 合算して単位換算', '2. Sum and convert to L/(s·m)'),
          math: 'q = q_C + q_P = 5.0 \\times 10^{-3}\\text{ m}^2/\\text{s} = 5.0\\text{ L/(s}\\cdot\\text{m)}',
        },
      ],
      answerSummary: '$q = 5.00$ L/(s·m)',
      onApplyPreset: () =>
        applyPreset({
          gapHeight: 0.02,
          upperVelocity: 0.1,
          pressureGradient: -60,
          kinematicViscosity: 1.0e-5,
          density: 1000,
        }),
    },
  ];
}

export function buildFluidCh2ParametricTemplates(
  applyPreset: (next: ParallelPlateInputs) => void,
  t: TranslateFn
): ParametricExerciseTemplate[] {
  return [
    {
      id: 'fluid-ch2-gen',
      label: t('平行平板ポアズイユ流量ドリル', 'Parallel-Plate Flow Rate Drill'),
      difficulty: 'standard',
      build: (seed: number) => {
        const rng = createRng(seed);
        const h = pickOne(rng, [0.01, 0.015, 0.02]);
        const U = randStep(rng, 0.05, 0.25, 0.05);
        const dpdx = -randStep(rng, 20, 100, 20);
        const nu = 1.0e-5;
        const rho = 1000;
        const res = calculateParallelPlateFlow({
          gapHeight: h,
          upperVelocity: U,
          pressureGradient: dpdx,
          kinematicViscosity: nu,
          density: rho,
        });
        const qLs = roundTo(res.flowRatePerWidth * 1000, 2);

        return {
          id: `fluid-ch2-gen-${seed}`,
          isGenerated: true,
          category: t('類題ドリル', 'Generated Drill'),
          difficulty: 'standard',
          intentTag: 'calculation',
          title: t(
            `類題（Seed ${seed}）：平行平板間の単位幅流量`,
            `Drill (Seed ${seed}): Parallel-Plate Unit Flow Rate`
          ),
          statement: t(
            `間隔 $h = ${h}$ m、上板速度 $U = ${U}$ m/s、圧力勾配 $dp/dx = ${dpdx}$ Pa/m（$\\rho = 1000$ kg/m³、$\\nu = 1.0 \\times 10^{-5}$ m²/s）のとき、単位幅流量 $q$（L/(s·m)）を求めよ。`,
            `For gap $h = ${h}$ m, upper plate speed $U = ${U}$ m/s, $dp/dx = ${dpdx}$ Pa/m ($\\rho = 1000$ kg/m³, $\\nu = 1.0 \\times 10^{-5}$ m²/s), compute $q$ in L/(s·m).`
          ),
          mathContext: 'q = \\frac{Uh}{2} - \\frac{h^3}{12\\mu}\\frac{dp}{dx}',
          kind: 'numeric',
          expectedValue: qLs,
          tolerance: Math.max(0.05, Math.abs(qLs) * 0.02),
          unit: 'L/(s·m)',
          inputHint: t('例: 3.2', 'e.g. 3.2'),
          hint: t(
            'クエット項とポアズイユ項を m²/s で足し、1000倍します。',
            'Add the Couette and Poiseuille terms in m²/s, then multiply by 1000.'
          ),
          steps: [
            {
              label: t('1. 公式へ代入して単位換算', '1. Substitute and convert to L/(s·m)'),
              math: `q = \\left(\\frac{${U}\\times${h}}{2} + \\frac{${h}^3 \\times ${-dpdx}}{12 \\times 0.01}\\right)\\times 1000 = ${qLs}\\text{ L/(s}\\cdot\\text{m)}`,
            },
          ],
          answerSummary: `$q = ${qLs}$ L/(s·m)`,
          onApplyPreset: () =>
            applyPreset({
              gapHeight: h,
              upperVelocity: U,
              pressureGradient: dpdx,
              kinematicViscosity: nu,
              density: rho,
            }),
        };
      },
    },
  ];
}

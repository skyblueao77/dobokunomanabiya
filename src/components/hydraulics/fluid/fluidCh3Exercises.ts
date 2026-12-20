import {
  calculateHagenPoiseuillePipe,
  type HagenPoiseuilleInputs,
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

export function buildFluidCh3Exercises(
  applyPreset: (next: HagenPoiseuilleInputs) => void,
  t: TranslateFn
): Exercise[] {
  return [
    {
      id: 'fluid-ch3-q1',
      category: t('流速分布の比', 'Velocity Profile Ratio'),
      difficulty: 'basic',
      intentTag: 'definition',
      title: t(
        '問1：ハーゲン・ポアズイユ流れにおける最大流速と平均流速の比',
        'Q1: Ratio of Maximum to Mean Velocity in Hagen–Poiseuille Flow'
      ),
      statement: t(
        '円管内の層流（ハーゲン・ポアズイユ流れ）が完全に発達したとき、管中心の最大流速 $u_{\\max}$ と断面平均流速 $v_{\\text{avg}}$ の比 $u_{\\max} / v_{\\text{avg}}$ を答えよ。',
        'In fully developed laminar flow inside a circular pipe (Hagen–Poiseuille flow), what is the exact ratio $u_{\\max} / v_{\\text{avg}}$ of centerline velocity to cross-sectional mean velocity?'
      ),
      mathContext: 'u(r) = u_{\\max}\\left(1 - \\frac{r^2}{R^2}\\right)',
      kind: 'numeric',
      expectedValue: 2.0,
      tolerance: 0.01,
      unit: '-',
      inputHint: t('例: 1.5', 'e.g. 1.5'),
      hint: t(
        '放物回転体の体積は外接円柱の体積の半分です。',
        'The volume of a paraboloid is half that of its circumscribing cylinder.'
      ),
      steps: [
        {
          label: t('1. 断面積分による平均流速の導出', '1. Integrate profile over circular cross section'),
          math: 'v_{\\text{avg}} = \\frac{1}{\\pi R^2}\\int_0^R u_{\\max}\\left(1-\\frac{r^2}{R^2}\\right)2\\pi r\\,dr = \\frac{1}{2}u_{\\max}',
        },
        {
          label: t('2. 比を算定', '2. Compute ratio'),
          math: '\\frac{u_{\\max}}{v_{\\text{avg}}} = 2.0',
        },
      ],
      answerSummary: '$u_{\\max} / v_{\\text{avg}} = 2.0$',
      onApplyPreset: () =>
        applyPreset({
          diameter: 0.02,
          length: 10,
          pressureDrop: 500,
          kinematicViscosity: 1.0e-5,
          density: 1000,
        }),
    },
    {
      id: 'fluid-ch3-q2',
      category: t('壁面せん断応力', 'Wall Shear Stress'),
      difficulty: 'basic',
      intentTag: 'calculation',
      title: t(
        '問2：円管層流の壁面せん断応力 $\\tau_0$',
        'Q2: Wall Shear Stress $\\tau_0$ in Laminar Pipe Flow'
      ),
      statement: t(
        '内径 $D = 0.02$ m、管長 $L = 10$ m の水平円管の両端に圧力差 $\\Delta p = 500$ Pa が作用するとき、管壁面のせん断応力 $\\tau_0$（Pa）を求めよ。',
        'A pressure drop $\\Delta p = 500$ Pa acts across a horizontal circular pipe of inner diameter $D = 0.02$ m and length $L = 10$ m. Compute the wall shear stress $\\tau_0$ (Pa).'
      ),
      mathContext: '\\tau_0 = \\frac{\\Delta p \\, D}{4 L}',
      kind: 'numeric',
      expectedValue: 0.25,
      tolerance: 0.01,
      unit: 'Pa',
      inputHint: t('例: 0.4', 'e.g. 0.4'),
      hint: t(
        '円柱流体要素の圧力差による推力 $\\Delta p (\\pi D^2/4)$ と壁面せん断力 $\\tau_0 (\\pi D L)$ がつり合います。',
        'Force balance equates pressure force $\\Delta p(\\pi D^2/4)$ with wall shear force $\\tau_0(\\pi DL)$.'
      ),
      steps: [
        {
          label: t('1. 力のつり合い式に代入', '1. Substitute into the wall-shear force balance'),
          math: '\\tau_0 = \\frac{500 \\times 0.02}{4 \\times 10} = 0.25\\text{ Pa}',
        },
      ],
      answerSummary: '$\\tau_0 = 0.25$ Pa',
      onApplyPreset: () =>
        applyPreset({
          diameter: 0.02,
          length: 10,
          pressureDrop: 500,
          kinematicViscosity: 1.0e-5,
          density: 1000,
        }),
    },
    {
      id: 'fluid-ch3-q3',
      category: t('摩擦損失係数', 'Friction Factor'),
      difficulty: 'standard',
      intentTag: 'calculation',
      title: t(
        '問3：レイノルズ数とダルシー摩擦損失係数 $f = 64 / Re$',
        'Q3: Darcy Friction Factor $f = 64 / Re$'
      ),
      statement: t(
        '内径 $D = 0.02$ m、管長 $L = 10$ m、$\\Delta p = 500$ Pa、$\\rho = 1000$ kg/m³、$\\nu = 1.0 \\times 10^{-5}$ m²/s の円管層流において、平均流速 $v_{\\text{avg}} = 0.0625$ m/s、$Re = 125$ である。摩擦損失係数 $f$ を求めよ。',
        'For laminar pipe flow with $D = 0.02$ m, $L = 10$ m, $\\Delta p = 500$ Pa, $\\rho = 1000$ kg/m³, and $\\nu = 1.0 \\times 10^{-5}$ m²/s, we obtain $v_{\\text{avg}} = 0.0625$ m/s and $Re = 125$. Compute the Darcy friction factor $f$.'
      ),
      mathContext: 'f = \\frac{64}{Re}',
      kind: 'numeric',
      expectedValue: 0.512,
      tolerance: 0.005,
      unit: '-',
      inputHint: t('例: 0.256', 'e.g. 0.256'),
      hint: t(
        'ハーゲン・ポアズイユの式をダルシー・ワイズバッハの式と比較すると $f = 64 / Re$ が得られます。',
        'Equating Hagen–Poiseuille head loss with Darcy–Weisbach gives $f = 64 / Re$.'
      ),
      steps: [
        {
          label: t('1. 摩擦損失係数を計算', '1. Compute laminar friction factor'),
          math: 'f = \\frac{64}{125} = 0.512',
        },
        {
          label: t('2. 損失水頭で検算 ($g = 9.80665$ m/s²)', '2. Check head loss ($g = 9.80665$ m/s²)'),
          math: 'h_f = f\\frac{L}{D}\\frac{v^2}{2g} = 0.512\\times\\frac{10}{0.02}\\times\\frac{0.0625^2}{2\\times 9.80665} \\approx 0.0510\\text{ m} = \\frac{500}{1000\\times 9.80665}',
        },
      ],
      answerSummary: '$f = 0.512$',
      onApplyPreset: () =>
        applyPreset({
          diameter: 0.02,
          length: 10,
          pressureDrop: 500,
          kinematicViscosity: 1.0e-5,
          density: 1000,
        }),
    },
    {
      id: 'fluid-ch3-q4',
      category: t('管径の4乗則', 'Fourth-Power Law'),
      difficulty: 'exam',
      intentTag: 'inverse-design',
      title: t(
        '問4：同じ圧力勾配のもとで管径を2倍にしたときの流量倍率',
        'Q4: Discharge Scaling When Pipe Diameter Doubles'
      ),
      statement: t(
        'ハーゲン・ポアズイユ流れにおいて、粘性係数 $\\mu$ と圧力勾配 $\\Delta p / L$ を一定に保ったまま管径 $D$ を2倍にすると、流量 $Q$ は何倍になるか。',
        'In Hagen–Poiseuille laminar flow, if viscosity $\\mu$ and pressure gradient $\\Delta p / L$ are held constant while pipe diameter $D$ is doubled, by what factor does discharge $Q$ increase?'
      ),
      mathContext: 'Q = \\frac{\\pi D^4 \\Delta p}{128 \\mu L}',
      kind: 'choice',
      choices: [
        { id: 'a', label: t('4倍', '4×') },
        { id: 'b', label: t('8倍', '8×') },
        { id: 'c', label: t('16倍', '16×') },
        { id: 'd', label: t('32倍', '32×') },
      ],
      correctChoiceId: 'c',
      hint: t(
        '断面積が $D^2$、平均流速が $D^2$ に比例するため、積の流量 $Q$ は $D^4$ に比例します。',
        'Both cross-sectional area and mean velocity scale with $D^2$, so $Q = A v$ scales with $D^4$.'
      ),
      steps: [
        {
          label: t('1. 流量の管径依存性', '1. Diameter scaling of discharge'),
          math: '\\frac{Q(2D)}{Q(D)} = \\left(\\frac{2D}{D}\\right)^4 = 2^4 = 16',
        },
      ],
      answerSummary: t('正解: c（16倍）', 'Correct: c (16×)'),
    },
  ];
}

export function buildFluidCh3ParametricTemplates(
  applyPreset: (next: HagenPoiseuilleInputs) => void,
  t: TranslateFn
): ParametricExerciseTemplate[] {
  return [
    {
      id: 'fluid-ch3-gen',
      label: t('円管層流・損失係数ドリル', 'Hagen–Poiseuille Pipe Drill'),
      difficulty: 'standard',
      build: (seed: number) => {
        const rng = createRng(seed);
        const D = pickOne(rng, [0.015, 0.02, 0.025, 0.03]);
        const L = pickOne(rng, [5, 10, 15]);
        const dp = randStep(rng, 200, 800, 100);
        const nu = 1.0e-5;
        const rho = 1000;
        const res = calculateHagenPoiseuillePipe({
          diameter: D,
          length: L,
          pressureDrop: dp,
          kinematicViscosity: nu,
          density: rho,
        });
        const tau0 = roundTo(res.wallShearStress, 3);

        return {
          id: `fluid-ch3-gen-${seed}`,
          isGenerated: true,
          category: t('類題ドリル', 'Generated Drill'),
          difficulty: 'standard',
          intentTag: 'calculation',
          title: t(
            `類題（Seed ${seed}）：円管層流の壁面せん断応力`,
            `Drill (Seed ${seed}): Laminar Pipe Wall Shear Stress`
          ),
          statement: t(
            `内径 $D = ${D}$ m、管長 $L = ${L}$ m の水平円管に圧力差 $\\Delta p = ${dp}$ Pa が作用するとき、壁面せん断応力 $\\tau_0$（Pa）を求めよ。`,
            `A pressure drop $\\Delta p = ${dp}$ Pa acts across a horizontal pipe of diameter $D = ${D}$ m and length $L = ${L}$ m. Compute the wall shear stress $\\tau_0$ (Pa).`
          ),
          mathContext: '\\tau_0 = \\frac{\\Delta p \\, D}{4 L}',
          kind: 'numeric',
          expectedValue: tau0,
          tolerance: Math.max(0.01, tau0 * 0.02),
          unit: 'Pa',
          inputHint: t('例: 0.25', 'e.g. 0.25'),
          hint: t(
            '$\\tau_0 = \\Delta p \\cdot D / (4L)$ を計算します。',
            'Compute $\\tau_0 = \\Delta p \\cdot D / (4L)$.'
          ),
          steps: [
            {
              label: t('1. 力のつり合いから $\\tau_0$ を算定', '1. Compute $\\tau_0$ from force balance'),
              math: `\\tau_0 = \\frac{${dp} \\times ${D}}{4 \\times ${L}} = ${tau0}\\text{ Pa}`,
            },
          ],
          answerSummary: `$\\tau_0 = ${tau0}$ Pa`,
          onApplyPreset: () =>
            applyPreset({
              diameter: D,
              length: L,
              pressureDrop: dp,
              kinematicViscosity: nu,
              density: rho,
            }),
        };
      },
    },
  ];
}

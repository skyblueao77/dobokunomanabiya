import {
  calculatePipeFrictionLoss,
  solveColebrookWhite,
  type PipeFrictionInputs,
} from '../../../utils/hydraulicsPipePhysics';
import type { Exercise } from '../../../utils/exerciseUtils';
import type { TranslateFn } from '../../../utils/i18n';
import {
  createRng,
  pickOne,
  roundTo,
  type ParametricExerciseTemplate,
} from '../../../utils/parametricEngine';

export function buildPipeCh2Exercises(
  applyPreset: (next: PipeFrictionInputs) => void,
  t: TranslateFn
): Exercise[] {
  const refCase = calculatePipeFrictionLoss({
    diameter: 0.2,
    length: 100,
    discharge: 0.05,
    kinematicViscosity: 1.0e-6,
    roughnessMm: 0.2,
    upstreamEgl: 20,
  });
  const refF = roundTo(refCase.frictionFactor!, 4);
  const refHf = roundTo(refCase.headLoss, 2);
  const refV = roundTo(refCase.velocity, 3);
  const refRe = Math.round(refCase.reynoldsNumber);

  return [
    {
      id: 'pipe-ch2-q1',
      category: t('相対粗度', 'Relative Roughness'),
      difficulty: 'basic',
      intentTag: 'calculation',
      title: t(
        '問1：管径と絶対粗度から相対粗度 $\\varepsilon / D$ を求める',
        'Q1: Relative Roughness $\\varepsilon / D$'
      ),
      statement: t(
        '内径 $D = 0.20$ m（200 mm）、絶対粗度 $\\varepsilon = 0.20$ mm の鋼管の相対粗度 $\\varepsilon / D$（無次元）を求めよ。',
        'A steel pipe has inner diameter $D = 0.20$ m (200 mm) and absolute roughness $\\varepsilon = 0.20$ mm. Compute the dimensionless relative roughness $\\varepsilon / D$.'
      ),
      mathContext: '\\frac{\\varepsilon}{D} = \\frac{\\varepsilon\\text{ [m]}}{D\\text{ [m]}}',
      kind: 'numeric',
      expectedValue: 0.001,
      tolerance: 0.0001,
      unit: '-',
      inputHint: t('例: 0.002', 'e.g. 0.002'),
      hint: t(
        '分子と分母を同じ単位（m または mm）に揃えて割ります。',
        'Convert both $\\varepsilon$ and $D$ to the same unit (mm or m) before dividing.'
      ),
      steps: [
        {
          label: t('1. 単位を mm に揃えて除算', '1. Divide in consistent mm units'),
          math: '\\frac{\\varepsilon}{D} = \\frac{0.20\\text{ mm}}{200\\text{ mm}} = 0.001',
        },
      ],
      answerSummary: '$\\varepsilon / D = 0.001$',
      onApplyPreset: () =>
        applyPreset({
          diameter: 0.2,
          length: 100,
          discharge: 0.05,
          kinematicViscosity: 1.0e-6,
          roughnessMm: 0.2,
          upstreamEgl: 20,
        }),
    },
    {
      id: 'pipe-ch2-q2',
      category: t('ダルシー・ワイズバッハ式', 'Darcy–Weisbach Equation'),
      difficulty: 'standard',
      intentTag: 'calculation',
      title: t(
        '問2：摩擦損失係数 $f$ から損失水頭 $h_f$ を算定',
        'Q2: Friction Head Loss $h_f$ via Darcy–Weisbach'
      ),
      statement: t(
        `内径 $D = 0.20$ m、管長 $L = 100$ m の管路に流量 $Q = 0.05$ m³/s（$v \\approx ${refV}$ m/s、$\\nu = 1.0 \\times 10^{-6}$ m²/s、$Re \\approx ${refRe}$）が流れ、コールブルック・ホワイト式より $f \\approx ${refF}$ である。損失水頭 $h_f$（m）を求めよ（$g = 9.80665$ m/s²）。`,
        `Water flows at $Q = 0.05$ m³/s ($v \\approx ${refV}$ m/s, $\\nu = 1.0 \\times 10^{-6}$ m²/s, $Re \\approx ${refRe}$) through a pipe of $D = 0.20$ m and $L = 100$ m. Given Colebrook–White friction factor $f \\approx ${refF}$, compute the head loss $h_f$ (m) using $g = 9.80665$ m/s².`
      ),
      mathContext: 'h_f = f \\frac{L}{D} \\frac{v^2}{2g}',
      kind: 'numeric',
      expectedValue: refHf,
      tolerance: 0.08,
      unit: 'm',
      inputHint: t('例: 1.25', 'e.g. 1.25'),
      hint: t(
        '速度水頭 $v^2/(2g)$ に $f \\cdot (L/D)$ を掛けます。',
        'Multiply velocity head $v^2/(2g)$ by $f \\cdot (L/D)$.'
      ),
      steps: [
        {
          label: t('1. 速度水頭の算定', '1. Compute velocity head'),
          math: `\\frac{v^2}{2g} = \\frac{${refV}^2}{2 \\times 9.80665} \\approx ${roundTo(refCase.velocityHead, 4)}\\text{ m}`,
        },
        {
          label: t('2. ダルシー・ワイズバッハ式へ代入', '2. Substitute into Darcy–Weisbach'),
          math: `h_f = ${refF} \\times \\frac{100}{0.20} \\times ${roundTo(refCase.velocityHead, 4)} \\approx ${refHf}\\text{ m}`,
        },
      ],
      answerSummary: `$h_f \\approx ${refHf}$ m`,
      onApplyPreset: () =>
        applyPreset({
          diameter: 0.2,
          length: 100,
          discharge: 0.05,
          kinematicViscosity: 1.0e-6,
          roughnessMm: 0.2,
          upstreamEgl: 20,
        }),
    },
    {
      id: 'pipe-ch2-q3',
      category: t('ムーディ線図・完全乱流', 'Moody Chart & Fully Rough'),
      difficulty: 'standard',
      intentTag: 'concept',
      title: t(
        '問3：ムーディ線図における完全乱流域（粗面管）の特徴',
        'Q3: Friction Factor Behavior in the Fully Rough Turbulent Zone'
      ),
      statement: t(
        '相対粗度 $\\varepsilon / D > 0$ の管路でレイノルズ数 $Re$ が非常に大きくなったとき（ムーディ線図右側の完全乱流域）、摩擦損失係数 $f$ はどのように振る舞うか。',
        'For a rough pipe ($\\varepsilon / D > 0$) at very high Reynolds number $Re$ (the fully rough zone on the right side of the Moody chart), how does the friction factor $f$ behave?'
      ),
      kind: 'choice',
      choices: [
        { id: 'a', label: t('$Re$ にほぼ依存せず、相対粗度 $\\varepsilon / D$ のみで決まる一定値に漸近する', 'Approaches a constant depending only on $\\varepsilon / D$, independent of $Re$') },
        { id: 'b', label: t('$f = 64 / Re$ に従ってゼロへ近づく', 'Decreases toward zero following $f = 64 / Re$') },
        { id: 'c', label: t('$Re$ の2乗に比例して発散する', 'Increases proportionally to $Re^2$') },
        { id: 'd', label: t('粗度に関係なく常に $f = 0.02$ に収束する', 'Always converges to $f = 0.02$ regardless of roughness') },
      ],
      correctChoiceId: 'a',
      hint: t(
        'コールブルック・ホワイト式で $Re \\to \\infty$ の極限を取ると第2項が消えます。',
        'Take the limit $Re \\to \\infty$ in the Colebrook–White equation.'
      ),
      steps: [
        {
          label: t('1. コールブルック式の高 $Re$ 極限', '1. High-$Re$ limit of Colebrook–White'),
          math: '\\frac{1}{\\sqrt{f}} = -2\\log_{10}\\left(\\frac{\\varepsilon/D}{3.7} + \\underbrace{\\frac{2.51}{Re\\sqrt{f}}}_{\\to 0}\\right)',
        },
      ],
      answerSummary: t(
        '正解: a（$\\varepsilon / D$ のみに依存して水平に漸近）',
        'Correct: a (asymptotes horizontally depending only on $\\varepsilon / D$)'
      ),
    },
    {
      id: 'pipe-ch2-q4',
      category: t('HGL と EGL の関係', 'HGL vs. EGL'),
      difficulty: 'exam',
      intentTag: 'definition',
      title: t(
        '問4：一様断面の管路におけるエネルギー線 (EGL) と動水勾配線 (HGL) の鉛直差',
        'Q4: Vertical Difference Between EGL and HGL'
      ),
      statement: t(
        '定常流が流れる円管の任意断面において、エネルギー線（EGL）と動水勾配線（HGL）の鉛直高さの差は常に何に等しいか。',
        'At any cross section of a circular pipe carrying steady flow, what does the vertical gap between the Energy Grade Line (EGL) and Hydraulic Grade Line (HGL) always equal?'
      ),
      kind: 'choice',
      choices: [
        { id: 'a', label: t('速度水頭 $\\frac{v^2}{2g}$', 'Velocity head $\\frac{v^2}{2g}$') },
        { id: 'b', label: t('圧力水頭 $\\frac{p}{\\rho g}$', 'Pressure head $\\frac{p}{\\rho g}$') },
        { id: 'c', label: t('位置水頭 $z$', 'Elevation head $z$') },
        { id: 'd', label: t('摩擦損失水頭 $h_f$', 'Friction head loss $h_f$') },
      ],
      correctChoiceId: 'a',
      hint: t(
        '全水頭 $H = z + p/(\\rho g) + v^2/(2g)$ とピエゾ水頭 $z + p/(\\rho g)$ の差を取ります。',
        'Subtract piezometric head $z + p/(\\rho g)$ from total head $H$.'
      ),
      steps: [
        {
          label: t('1. EGL と HGL の定義の差', '1. Definition difference'),
          math: '\\text{EGL} - \\text{HGL} = \\left(z + \\frac{p}{\\rho g} + \\frac{v^2}{2g}\\right) - \\left(z + \\frac{p}{\\rho g}\\right) = \\frac{v^2}{2g}',
        },
      ],
      answerSummary: t(
        '正解: a（速度水頭 $v^2 / (2g)$）',
        'Correct: a (velocity head $v^2 / (2g)$)'
      ),
    },
    {
      id: 'pipe-ch2-q5',
      category: t('管径と損失水頭', 'Diameter Scaling'),
      difficulty: 'exam',
      intentTag: 'inverse-design',
      title: t(
        '問5：一定流量下で管径が小さくなった場合の摩擦損失水頭の変化',
        'Q5: Head-Loss Sensitivity to Diameter Reduction'
      ),
      statement: t(
        '同一流量 $Q$・管長 $L$・摩擦係数 $f$ がほぼ一定のとき、管径 $D$ を半分にすると損失水頭 $h_f$ はおおよそ何倍になるか。',
        'At constant discharge $Q$, pipe length $L$, and nearly constant friction factor $f$, halving the pipe diameter $D$ multiplies the friction head loss $h_f$ by approximately what factor?'
      ),
      mathContext: 'h_f = f\\frac{L}{D}\\frac{(Q / (\\pi D^2/4))^2}{2g} \\propto D^{-5}',
      kind: 'numeric',
      expectedValue: 32,
      tolerance: 0.5,
      unit: '-',
      inputHint: t('例: 16', 'e.g. 16'),
      hint: t(
        '流速 $v \\propto D^{-2}$ なので $v^2 \\propto D^{-4}$、さらに $L/D$ の因子で $D^{-5}$ に比例します。',
        'Since $v \\propto D^{-2}$, we have $h_f \\propto (1/D) v^2 \\propto D^{-5}$.'
      ),
      steps: [
        {
          label: t('1. $D^{-5}$ 則から倍率を計算', '1. Evaluate $D^{-5}$ scaling'),
          math: '\\frac{h_f(D/2)}{h_f(D)} = \\left(\\frac{1}{1/2}\\right)^5 = 2^5 = 32',
        },
      ],
      answerSummary: '$32$',
    },
  ];
}

export function buildPipeCh2ParametricTemplates(
  applyPreset: (next: PipeFrictionInputs) => void,
  t: TranslateFn
): ParametricExerciseTemplate[] {
  return [
    {
      id: 'pipe-ch2-gen',
      label: t('ダルシー・ワイズバッハ損失ドリル', 'Darcy–Weisbach Head Loss Drill'),
      difficulty: 'standard',
      build: (seed: number) => {
        const rng = createRng(seed);
        const D = pickOne(rng, [0.15, 0.2, 0.25, 0.3]);
        const L = pickOne(rng, [50, 100, 150, 200]);
        const Q = pickOne(rng, [0.03, 0.05, 0.08, 0.1]);
        const epsMm = pickOne(rng, [0.05, 0.15, 0.2, 0.5]);
        const nu = 1.0e-6;
        const res = calculatePipeFrictionLoss({
          diameter: D,
          length: L,
          discharge: Q,
          kinematicViscosity: nu,
          roughnessMm: epsMm,
        });
        const fShow = roundTo(solveColebrookWhite(res.reynoldsNumber, res.relativeRoughness).f!, 4);
        const hf = roundTo(res.headLoss, 2);

        return {
          id: `pipe-ch2-gen-${seed}`,
          isGenerated: true,
          category: t('類題ドリル', 'Generated Drill'),
          difficulty: 'standard',
          intentTag: 'calculation',
          title: t(
            `類題（Seed ${seed}）：管路摩擦損失水頭`,
            `Drill (Seed ${seed}): Pipe Friction Head Loss`
          ),
          statement: t(
            `内径 $D = ${D}$ m、管長 $L = ${L}$ m、流量 $Q = ${Q}$ m³/s（$v \\approx ${roundTo(res.velocity, 3)}$ m/s）、摩擦損失係数 $f \\approx ${fShow}$ の管路について、損失水頭 $h_f$（m）を求めよ（$g = 9.80665$ m/s²）。`,
            `For a pipe of $D = ${D}$ m, $L = ${L}$ m, $Q = ${Q}$ m³/s ($v \\approx ${roundTo(res.velocity, 3)}$ m/s), and $f \\approx ${fShow}$, compute the friction head loss $h_f$ (m) using $g = 9.80665$ m/s².`
          ),
          mathContext: 'h_f = f \\frac{L}{D} \\frac{v^2}{2g}',
          kind: 'numeric',
          expectedValue: hf,
          tolerance: Math.max(0.05, hf * 0.03),
          unit: 'm',
          inputHint: t('例: 1.50', 'e.g. 1.50'),
          hint: t(
            '速度水頭 $v^2/(2g)$ と $f(L/D)$ を掛け合わせます。',
            'Multiply $f(L/D)$ by the velocity head $v^2/(2g)$.'
          ),
          steps: [
            {
              label: t('1. ダルシー・ワイズバッハ式', '1. Darcy–Weisbach calculation'),
              math: `h_f = ${fShow} \\times \\frac{${L}}{${D}} \\times \\frac{${roundTo(res.velocity, 3)}^2}{2 \\times 9.80665} \\approx ${hf}\\text{ m}`,
            },
          ],
          answerSummary: `$h_f \\approx ${hf}$ m`,
          onApplyPreset: () =>
            applyPreset({
              diameter: D,
              length: L,
              discharge: Q,
              kinematicViscosity: nu,
              roughnessMm: epsMm,
            }),
        };
      },
    },
  ];
}

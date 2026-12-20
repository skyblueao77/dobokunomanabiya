import {
  calculateReynoldsStress,
  type ReynoldsStressInputs,
} from '../../../utils/hydraulicsPipePhysics';
import type { Exercise } from '../../../utils/exerciseUtils';
import type { TranslateFn } from '../../../utils/i18n';
import {
  createRng,
  pickOne,
  randStep,
  roundTo,
  type ParametricExerciseTemplate,
} from '../../../utils/parametricEngine';

export function buildPipeCh1Exercises(
  applyPreset: (next: ReynoldsStressInputs) => void,
  t: TranslateFn
): Exercise[] {
  return [
    {
      id: 'pipe-ch1-q1',
      category: t('レイノルズ応力', 'Reynolds Shear Stress'),
      difficulty: 'basic',
      intentTag: 'calculation',
      title: t(
        '問1：乱流せん断応力（レイノルズ応力）$\\tau_t = -\\rho \\overline{u\'v\'}$',
        'Q1: Reynolds Shear Stress $\\tau_t = -\\rho \\overline{u\'v\'}$'
      ),
      statement: t(
        '水（$\\rho = 1000$ kg/m³）の乱流において、流速変動の共分散が $\\overline{u\'v\'} = -0.002$ m²/s²（$u\'_{\\text{rms}} = 0.10$ m/s、$v\'_{\\text{rms}} = 0.05$ m/s、相関係数 $r_{uv} = -0.40$）のとき、レイノルズせん断応力 $\\tau_t$（Pa）を求めよ。',
        'In turbulent water flow ($\\rho = 1000$ kg/m³), the velocity fluctuation covariance is $\\overline{u\'v\'} = -0.002$ m²/s² ($u\'_{\\text{rms}} = 0.10$ m/s, $v\'_{\\text{rms}} = 0.05$ m/s, $r_{uv} = -0.40$). Compute the Reynolds shear stress $\\tau_t$ (Pa).'
      ),
      mathContext: "\\tau_t = -\\rho \\overline{u'v'} = -\\rho\\, r_{uv}\\, u'_{\\text{rms}}\\, v'_{\\text{rms}}",
      kind: 'numeric',
      expectedValue: 2.0,
      tolerance: 0.05,
      unit: 'Pa',
      inputHint: t('例: 1.5', 'e.g. 1.5'),
      hint: t(
        '負号を忘れずに $-1000 \\times (-0.002)$ を計算します。',
        'Remember the minus sign: compute $-1000 \\times (-0.002)$.'
      ),
      steps: [
        {
          label: t('1. レイノルズ応力式へ代入', '1. Substitute into Reynolds stress definition'),
          math: "\\tau_t = -1000 \\times (-0.002) = 2.00\\text{ Pa}",
        },
      ],
      answerSummary: '$\\tau_t = 2.00$ Pa',
      onApplyPreset: () =>
        applyPreset({
          density: 1000,
          meanVelocity: 1.0,
          uPrimeRms: 0.1,
          vPrimeRms: 0.05,
          correlationCoeff: -0.4,
          kinematicViscosity: 1.0e-6,
          meanShearRate: 20,
        }),
    },
    {
      id: 'pipe-ch1-q2',
      category: t('乱流強度', 'Turbulence Intensity'),
      difficulty: 'basic',
      intentTag: 'calculation',
      title: t(
        '問2：乱流強度 $I = u\'_{\\text{rms}} / \\bar{u}$',
        'Q2: Turbulence Intensity $I = u\'_{\\text{rms}} / \\bar{u}$'
      ),
      statement: t(
        '時間平均流速が $\\bar{u} = 1.0$ m/s、主流方向変動速度の RMS 値が $u\'_{\\text{rms}} = 0.10$ m/s のとき、乱流強度 $I$（%）を求めよ。',
        'When time-mean velocity is $\\bar{u} = 1.0$ m/s and streamwise RMS fluctuation is $u\'_{\\text{rms}} = 0.10$ m/s, compute the turbulence intensity $I$ (%).'
      ),
      mathContext: "I = \\frac{u'_{\\text{rms}}}{\\bar{u}} \\times 100\\%",
      kind: 'numeric',
      expectedValue: 10,
      tolerance: 0.5,
      unit: '%',
      inputHint: t('例: 8', 'e.g. 8'),
      hint: t(
        '比 $0.10 / 1.0$ をパーセント表記に変換します。',
        'Convert the ratio $0.10 / 1.0$ into a percentage.'
      ),
      steps: [
        {
          label: t('1. 定義式で算出', '1. Evaluate turbulence intensity'),
          math: 'I = \\frac{0.10}{1.0} \\times 100\\% = 10\\%',
        },
      ],
      answerSummary: '$I = 10\\%$',
      onApplyPreset: () =>
        applyPreset({
          density: 1000,
          meanVelocity: 1.0,
          uPrimeRms: 0.1,
          vPrimeRms: 0.05,
          correlationCoeff: -0.4,
          kinematicViscosity: 1.0e-6,
          meanShearRate: 20,
        }),
    },
    {
      id: 'pipe-ch1-q3',
      category: t('レイノルズ分解', 'Reynolds Decomposition'),
      difficulty: 'standard',
      intentTag: 'concept',
      title: t(
        '問3：レイノルズ分解の時間平均操作でゼロになる項',
        'Q3: Term That Vanishes Under Time Averaging'
      ),
      statement: t(
        '瞬時流速を $u = \\bar{u} + u\'$ と分解して定常乱流の時間平均を取るとき、必ずゼロになるものはどれか。',
        'Under steady Reynolds decomposition $u = \\bar{u} + u\'$, which time-averaged quantity always equals zero?'
      ),
      kind: 'choice',
      choices: [
        { id: 'a', label: t('$\\overline{u\'}$（変動成分の時間平均）', "$\\overline{u'}$ (time mean of fluctuation)") },
        { id: 'b', label: t("$\\overline{u'^2}$（変動成分の2乗平均）", "$\\overline{u'^2}$ (mean square of fluctuation)") },
        { id: 'c', label: t("$\\overline{u'v'}$（異なる成分の共分散）", "$\\overline{u'v'}$ (cross-covariance)") },
        { id: 'd', label: t('$\\overline{u^2} - \\bar{u}^2$', '$\\overline{u^2} - \\bar{u}^2$') },
      ],
      correctChoiceId: 'a',
      hint: t(
        '変動成分は平均からのズレとして定義されます。2乗平均や相関のある共分散は一般に非ゼロです。',
        'Fluctuations are defined as deviations from the mean, whereas variances and correlated covariances are nonzero.'
      ),
      steps: [
        {
          label: t('1. 平均操作の線形性', '1. Linearity of time averaging'),
          math: "\\overline{u'} = \\overline{u - \\bar{u}} = \\bar{u} - \\bar{u} = 0",
        },
        {
          label: t('2. レイノルズ応力が生じる理由', '2. Origin of Reynolds stress'),
          math: "\\overline{u'v'} \\ne 0 \\Rightarrow \\tau_t = -\\rho\\overline{u'v'}",
        },
      ],
      answerSummary: t(
        "正解: a（$\\overline{u'} = 0$）",
        "Correct: a ($\\overline{u'} = 0$)"
      ),
    },
    {
      id: 'pipe-ch1-q4',
      category: t('円管の流況分類', 'Pipe Regime Thresholds'),
      difficulty: 'standard',
      intentTag: 'sign-boundary',
      title: t(
        '問4：円管流れにおける遷移域の目安',
        'Q4: Typical Transitional Reynolds Number Range in Pipes'
      ),
      statement: t(
        '土木水理学で円管流れをレイノルズ数 $Re = vD/\\nu$ によって分類するとき、層流・遷移域・乱流の一般的な境界として最も適切なものはどれか。',
        'When classifying circular pipe flow by Reynolds number $Re = vD/\\nu$ in civil hydraulics, which range represents the typical transitional regime?'
      ),
      kind: 'choice',
      choices: [
        { id: 'a', label: t('$2100 < Re < 4000$', '$2100 < Re < 4000$') },
        { id: 'b', label: t('$1 < Re < 10$', '$1 < Re < 10$') },
        { id: 'c', label: t('$100 < Re < 500$', '$100 < Re < 500$') },
        { id: 'd', label: t('$Re > 10^6$', '$Re > 10^6$') },
      ],
      correctChoiceId: 'a',
      hint: t(
        '層流の臨界上限はおおよそ $Re \\approx 2100$、完全発達した乱流の開始目安は $Re \\approx 4000$ です。',
        'Laminar flow typically holds up to $Re \\approx 2100$, while turbulent formulas apply for $Re \\ge 4000$.'
      ),
      steps: [
        {
          label: t('1. 一般的な分類基準', '1. Standard pipe-flow classification'),
          math: 'Re \\le 2100\\text{: laminar},\\quad 2100 < Re < 4000\\text{: transitional},\\quad Re \\ge 4000\\text{: turbulent}',
        },
      ],
      answerSummary: t(
        '正解: a（$2100 < Re < 4000$）',
        'Correct: a ($2100 < Re < 4000$)'
      ),
    },
  ];
}

export function buildPipeCh1ParametricTemplates(
  applyPreset: (next: ReynoldsStressInputs) => void,
  t: TranslateFn
): ParametricExerciseTemplate[] {
  return [
    {
      id: 'pipe-ch1-gen',
      label: t('レイノルズ応力ドリル', 'Reynolds Stress Drill'),
      difficulty: 'standard',
      build: (seed: number) => {
        const rng = createRng(seed);
        const uRms = pickOne(rng, [0.08, 0.1, 0.12, 0.15]);
        const vRms = pickOne(rng, [0.04, 0.05, 0.06, 0.08]);
        const rUv = -randStep(rng, 0.3, 0.5, 0.05);
        const res = calculateReynoldsStress({
          density: 1000,
          meanVelocity: 1.0,
          uPrimeRms: uRms,
          vPrimeRms: vRms,
          correlationCoeff: rUv,
          kinematicViscosity: 1.0e-6,
          meanShearRate: 20,
        });
        const tauT = roundTo(res.reynoldsStress, 2);

        return {
          id: `pipe-ch1-gen-${seed}`,
          isGenerated: true,
          category: t('類題ドリル', 'Generated Drill'),
          difficulty: 'standard',
          intentTag: 'calculation',
          title: t(
            `類題（Seed ${seed}）：レイノルズせん断応力`,
            `Drill (Seed ${seed}): Reynolds Shear Stress`
          ),
          statement: t(
            `水（$\\rho = 1000$ kg/m³）の乱流で $u'_{\\text{rms}} = ${uRms}$ m/s、$v'_{\\text{rms}} = ${vRms}$ m/s、相関係数 $r_{uv} = ${rUv}$ のとき、レイノルズ応力 $\\tau_t = -\\rho r_{uv} u'_{\\text{rms}} v'_{\\text{rms}}$（Pa）を求めよ。`,
            `For turbulent water ($\\rho = 1000$ kg/m³) with $u'_{\\text{rms}} = ${uRms}$ m/s, $v'_{\\text{rms}} = ${vRms}$ m/s, and $r_{uv} = ${rUv}$, compute the Reynolds shear stress $\\tau_t$ (Pa).`
          ),
          mathContext: "\\tau_t = -\\rho\\, r_{uv}\\, u'_{\\text{rms}}\\, v'_{\\text{rms}}",
          kind: 'numeric',
          expectedValue: tauT,
          tolerance: Math.max(0.05, Math.abs(tauT) * 0.02),
          unit: 'Pa',
          inputHint: t('例: 2.0', 'e.g. 2.0'),
          hint: t(
            '$-1000 \\times r_{uv} \\times u\'_{\\text{rms}} \\times v\'_{\\text{rms}}$ を計算します。',
            "Compute $-1000 \\times r_{uv} \\times u'_{\\text{rms}} \\times v'_{\\text{rms}}$."
          ),
          steps: [
            {
              label: t('1. レイノルズ応力の算出', '1. Evaluate Reynolds shear stress'),
              math: `\\tau_t = -1000 \\times (${rUv}) \\times ${uRms} \\times ${vRms} = ${tauT}\\text{ Pa}`,
            },
          ],
          answerSummary: `$\\tau_t = ${tauT}$ Pa`,
          onApplyPreset: () =>
            applyPreset({
              density: 1000,
              meanVelocity: 1.0,
              uPrimeRms: uRms,
              vPrimeRms: vRms,
              correlationCoeff: rUv,
              kinematicViscosity: 1.0e-6,
              meanShearRate: 20,
            }),
        };
      },
    },
  ];
}

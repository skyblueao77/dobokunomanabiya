import {
  calculateDirectShearResponse,
  type DirectShearBoundary,
  type SoilDensityState,
} from '../../utils/soilShearPhysics';
import type { Exercise } from '../../utils/exerciseUtils';
import type { TranslateFn } from '../../utils/i18n';
import {
  createRng,
  pickOne,
  randInt,
  roundTo,
  type ParametricExerciseTemplate,
} from '../../utils/parametricEngine';

export interface SoilShearCh3Preset {
  boundary: DirectShearBoundary;
  density: SoilDensityState;
  sigma0Kpa?: number;
  phiCvDeg?: number;
  cKpa: number;
  deltaMm: number;
}

export function buildSoilShearCh3Exercises(
  applyPreset: (preset: SoilShearCh3Preset) => void,
  t: TranslateFn
): Exercise[] {
  return [
    {
      id: 'shear-ch3-q1',
      title: t(
        '問1：一面せん断における定圧条件 vs 等体積条件の応答予測',
        'Q1: Constant-Pressure vs. Constant-Volume Direct Shear Response'
      ),
      category: t('一面せん断の境界条件', 'Direct Shear Boundary Conditions'),
      difficulty: 'standard',
      intentTag: 'concept',
      statement: t(
        '密な砂（正のダイレイタンシー傾向）を「定圧条件（$\\sigma = \\text{const.}$）」および「等体積条件（$e = \\text{const.}$）」でそれぞれ一面せん断したとき、大きなせん断変位領域における体積変化 $\\Delta V$ と垂直応力変化 $\\Delta\\sigma$ の組み合わせとして最も適切なものはどれか。',
        'When dense sand (positive dilatancy) is tested in direct shear under constant pressure ($\\sigma = \\text{const.}$) vs. constant volume ($e = \\text{const.}$), which pair of large-displacement responses ($\\Delta V$, $\\Delta\\sigma$) occurs?'
      ),
      kind: 'choice',
      choices: [
        {
          id: 'a',
          label: t(
            '定圧条件では膨張（$\\Delta V > 0$）し、等体積条件では膨張が拘束されて垂直応力が増加（$\\Delta\\sigma > 0$）する',
            'Under constant pressure it dilates ($\\Delta V > 0$); under constant volume dilation is suppressed, increasing normal stress ($\\Delta\\sigma > 0$)'
          ),
        },
        {
          id: 'b',
          label: t(
            '定圧条件では収縮（$\\Delta V < 0$）し、等体積条件では垂直応力が減少（$\\Delta\\sigma < 0$）する',
            'Under constant pressure it contracts ($\\Delta V < 0$); under constant volume normal stress decreases ($\\Delta\\sigma < 0$)'
          ),
        },
        {
          id: 'c',
          label: t(
            '定圧条件では膨張（$\\Delta V > 0$）し、等体積条件では垂直応力が減少（$\\Delta\\sigma < 0$）する',
            'Under constant pressure it dilates ($\\Delta V > 0$); under constant volume normal stress decreases ($\\Delta\\sigma < 0$)'
          ),
        },
        {
          id: 'd',
          label: t(
            'どちらの条件でも体積・垂直応力ともに一切変化しない',
            'Neither volume nor normal stress changes under either boundary condition'
          ),
        },
      ],
      correctChoiceId: 'a',
      hint: t(
        '密な砂はせん断されると膨張したい（正のダイレイタンシー）性質を持ちます。等体積条件で高さを固定すると、膨張しようとする力を抑え込むために垂直荷重が増加します。',
        'Dense sand tends to dilate upon shearing. Locking specimen height in constant-volume mode forces the vertical load cell reaction to rise to hold the volume fixed.'
      ),
      steps: [
        {
          label: t('定圧条件（$\\sigma =$ 一定）での応答', 'Constant-pressure ($\\sigma =$ const.) response'),
          math: t(
            '\\text{密な砂の正のダイレイタンシー} \\implies \\text{上箱/載荷板が押し上げられ体積膨張 } (\\Delta V > 0)',
            '\\text{Positive dilatancy of dense sand} \\implies \\text{Upper plate lifted, dilation } (\\Delta V > 0)'
          ),
        },
        {
          label: t('等体積条件（$e =$ 一定, $\\Delta H = 0$）での応答', 'Constant-volume ($e =$ const., $\\Delta H = 0$) response'),
          math: t(
            '\\text{体積膨張を拘束} \\implies \\text{垂直荷重計の反力が増大 } (\\Delta \\sigma > 0)',
            '\\text{Dilation suppressed} \\implies \\text{Normal load reaction increases } (\\Delta \\sigma > 0)'
          ),
        },
      ],
      answerSummary: t(
        '定圧条件では体積膨張（$\\Delta V > 0$）、等体積条件では垂直応力増加（$\\Delta\\sigma > 0$）',
        'Constant pressure: dilation ($\\Delta V > 0$); Constant volume: normal stress rises ($\\Delta\\sigma > 0$)'
      ),
      onApplyPreset: () =>
        applyPreset({
          boundary: 'constant-volume',
          density: 'dense',
          cKpa: 0,
          deltaMm: 4.0,
        }),
    },
    {
      id: 'shear-ch3-q2',
      title: t(
        '問2：クーロンの破壊規準によるせん断強度 $\\tau_f$ の算定',
        'Q2: Computing Shear Strength $\\tau_f$ via Coulomb Failure Criterion'
      ),
      category: t('クーロンの破壊規準', 'Coulomb Failure Criterion'),
      difficulty: 'basic',
      intentTag: 'calculation',
      statement: t(
        '一面せん断試験（定圧条件）より、粘着力 $c = 10$ kPa、内部摩擦角 $\\phi = 30^\\circ$ が得られた。垂直応力 $\\sigma = 100$ kPa のときのせん断強度 $\\tau_f$ (kPa) を小数第1位まで求めよ（$\\tan 30^\\circ \\approx 0.5774$）。',
        'A constant-pressure direct shear test yields cohesion $c = 10$ kPa and friction angle $\\phi = 30^\\circ$. Find the shear strength $\\tau_f$ (kPa, to one decimal place) at normal stress $\\sigma = 100$ kPa ($\\tan 30^\\circ \\approx 0.5774$).'
      ),
      kind: 'numeric',
      expectedValue: 67.7,
      tolerance: 0.6,
      unit: 'kPa',
      inputHint: t(
        'クーロンの破壊規準 $\\tau_f = c + \\sigma \\tan\\phi$ に数値を代入します。',
        'Substitute into the Coulomb criterion $\\tau_f = c + \\sigma \\tan\\phi$.'
      ),
      hint: t(
        '$\\tau_f = 10 + 100 \\times \\tan 30^\\circ \\approx 10 + 57.74$ となります。',
        '$\\tau_f = 10 + 100 \\times \\tan 30^\\circ \\approx 10 + 57.74$.'
      ),
      steps: [
        {
          label: t('クーロンの破壊規準を確認する', 'Recall the Coulomb failure criterion'),
          math: '\\tau_f = c + \\sigma \\tan\\phi',
        },
        {
          label: t('$c = 10$ kPa, $\\sigma = 100$ kPa, $\\phi = 30^\\circ$ を代入する', 'Substitute $c = 10$ kPa, $\\sigma = 100$ kPa, and $\\phi = 30^\\circ$'),
          math: '\\tau_f = 10 + 100 \\times \\tan 30^\\circ \\approx 10 + 57.74 = 67.7\\text{ kPa}',
        },
      ],
      answerSummary: '67.7 kPa',
      onApplyPreset: () =>
        applyPreset({
          boundary: 'constant-pressure',
          density: 'loose',
          sigma0Kpa: 100,
          phiCvDeg: 30,
          cKpa: 10,
          deltaMm: 8.0,
        }),
    },
    {
      id: 'shear-ch3-q3',
      title: t(
        '問3：円形せん断箱（直径 60 mm）の水平変位に伴う有効接触面積率 $A(\\delta)/A_0$',
        'Q3: Effective Contact Area Ratio $A(\\delta)/A_0$ in a 60 mm Circular Shear Box'
      ),
      category: t('接触面積補正', 'Contact Area Correction'),
      difficulty: 'standard',
      intentTag: 'calculation',
      statement: t(
        '内径 $D = 60$ mm の標準一面せん断試験において、水平せん断変位 $\\delta = 6.0$ mm（$\\delta/D = 0.10$）が生じたときの残存有効接触面積率 $A(\\delta)/A_0$（%）を求めよ。',
        'In a standard circular direct shear box of diameter $D = 60$ mm, compute the remaining effective contact area ratio $A(\\delta)/A_0$ (%) at horizontal shear displacement $\\delta = 6.0$ mm.'
      ),
      kind: 'numeric',
      expectedValue: 87.29,
      tolerance: 0.4,
      unit: '%',
      inputHint: t('例: 87.29', 'e.g. 87.29'),
      hint: t(
        '円形上下箱の重なり面積式 $\\frac{A(\\delta)}{A_0} = \\frac{2}{\\pi}\\left(\\arccos\\frac{\\delta}{D} - \\frac{\\delta}{D}\\sqrt{1 - (\\frac{\\delta}{D})^2}\\right)$ に $\\delta / D = 0.1$ を代入します。',
        'Substitute $\\delta/D = 0.1$ into $\\frac{A(\\delta)}{A_0} = \\frac{2}{\\pi}\\left(\\arccos\\frac{\\delta}{D} - \\frac{\\delta}{D}\\sqrt{1 - (\\delta/D)^2}\\right)$.'
      ),
      steps: [
        {
          label: t('無次元変位比 $\\delta/D = 0.10$ を円形重なり面積比公式へ代入する', 'Evaluate circular overlap formula at $\\delta / D = 0.10$'),
          math: '\\frac{A}{A_0} = \\frac{2}{\\pi}\\left(\\arccos(0.1) - 0.1\\sqrt{1 - 0.01}\\right) \\approx 0.8729 = 87.29\\%',
        },
      ],
      answerSummary: '$A(\\delta)/A_0 \\approx 87.29\\%$ ($\\delta = 6.0$ mm)',
      onApplyPreset: () =>
        applyPreset({
          boundary: 'constant-pressure',
          density: 'loose',
          sigma0Kpa: 120,
          phiCvDeg: 30,
          cKpa: 0,
          deltaMm: 6.0,
        }),
    },
    {
      id: 'shear-ch3-q4',
      title: t(
        '問4：一面せん断試験での密な砂のダイレイタンシー起因・見かけのピーク粘着力 $c_{\\text{app}}$',
        'Q4: Apparent Peak Cohesion $c_{\\text{app}}$ of Dense Sand in Direct Shear'
      ),
      category: t('定圧一面せん断のピーク特性', 'Dense Sand Peak Shear Behavior'),
      difficulty: 'exam',
      intentTag: 'combined-application',
      statement: t(
        '真の粘着力が $c = 0$ kPa・限界状態摩擦角が $\\phi_{cv} = 30^\\circ$ の密な砂を定圧一面せん断試験（垂直応力 $\\sigma_0 = 100$ kPa）でせん断した。ダイレイタンシーによる噛み合わせ効果（本教材モデル $\\Delta c = 12$ kPa, $\\psi = 10^\\circ$）がピーク強度で発揮されるとき、大ひずみ時の真の粘着力 $c$ と比較した見かけの粘着力 $c_{\\text{app}}$（kPa）を求めよ。',
        'Dense sand ($c = 0$ kPa, $\\phi_{cv} = 30^\\circ$) undergoes constant-pressure direct shear at $\\sigma_0 = 100$ kPa. When interlocking dilatancy adds the model apparent cohesion offset ($+12$ kPa) at peak, what is the apparent cohesion $c_{\\text{app}}$ (kPa)?'
      ),
      kind: 'numeric',
      expectedValue: 12,
      tolerance: 0.2,
      unit: 'kPa',
      inputHint: t('例: 12', 'e.g. 12'),
      hint: t(
        '密な砂では粒子の噛み合わせ（正のダイレイタンシー）を乗り越える余分な抵抗により、低応力域の包絡線が上方に張り出して見かけの粘着力 $c_{\\text{app}} = c + 12$ kPa（$= 12$ kPa）が現れます。',
        'Particle interlocking dilates the specimen and generates an apparent cohesion intercept $c_{\\text{app}} = c + 12 = 12$ kPa.'
      ),
      steps: [
        {
          label: t('密な砂の見かけの粘着力寄与を評価する', 'Evaluate apparent cohesion from dense interlocking'),
          math: 'c_{\\text{app}} = c + \\Delta c_{\\text{dilatancy}} = 0 + 12 = 12.0\\text{ kPa}',
        },
      ],
      answerSummary: t('$c_{\\text{app}} = 12.0$ kPa（残留状態では真の $c = 0$ へ軟化）', '$c_{\\text{app}} = 12.0$ kPa (softens toward true $c = 0$ at large strain)'),
      onApplyPreset: () =>
        applyPreset({
          boundary: 'constant-pressure',
          density: 'dense',
          sigma0Kpa: 100,
          phiCvDeg: 30,
          cKpa: 0,
          deltaMm: 1.6,
        }),
    },
    {
      id: 'shear-ch3-q5',
      title: t(
        '問5：定体積一面せん断試験における垂直応力 $\\sigma$ の増減メカニズム',
        'Q5: Normal Stress Evolution in Constant-Volume Direct Shear Tests'
      ),
      category: t('定圧 vs 定体積境界条件', 'Constant-Pressure vs. Constant-Volume'),
      difficulty: 'basic',
      intentTag: 'concept',
      statement: t(
        '一面せん断試験において供試体高さを一定に保つ「定体積条件（$\\Delta H = 0$）」でせん断を行ったとき、密な砂と緩い砂の垂直応力 $\\sigma$ の変化として正しいものはどれか。',
        'During a constant-volume direct shear test ($\\Delta H = 0$), how does the vertical normal stress $\\sigma$ evolve in dense vs. loose sand?'
      ),
      kind: 'choice',
      choices: [
        {
          id: 'dense-up-loose-down',
          label: t(
            '密な砂は膨張を抑え込まれる反作用として $\\sigma$ が増加（非排水での負の $\\Delta u$ に相当）し、緩い砂は収縮を抑えられるため $\\sigma$ が減少（正の $\\Delta u$ に相当）する',
            'Dense sand pushes against the fixed platen so $\\sigma$ increases (equivalent to negative $\\Delta u$), whereas loose sand tries to contract so $\\sigma$ drops (equivalent to positive $\\Delta u$)'
          ),
        },
        {
          id: 'both-constant-sigma',
          label: t(
            '定体積条件では上下の変位を止めるため垂直応力 $\\sigma$ も初期値 $\\sigma_0$ から一切変化しない',
            'Because height is fixed, normal stress $\\sigma$ also remains strictly equal to initial $\\sigma_0$'
          ),
        },
        {
          id: 'dense-drops-loose-rises',
          label: t(
            '密な砂ほど供試体が潰れやすいため $\\sigma$ が急減し、緩い砂ほど $\\sigma$ が急増する',
            'Dense sand collapses so $\\sigma$ drops sharply, whereas loose sand pushes upward so $\\sigma$ rises'
          ),
        },
      ],
      correctChoiceId: 'dense-up-loose-down',
      hint: t(
        '完全飽和土の非排水試験では $\\Delta\\sigma\' = -\\Delta u$ となるため、定体積一面せん断の $\\sigma$ 変化がそのまま有効垂直応力経路を表します。',
        'In saturated undrained tests $\\Delta\\sigma\' = -\\Delta u$, so changing $\\sigma$ in constant-volume shear directly mirrors effective normal stress.'
      ),
      steps: [
        {
          label: t('膨張/収縮抑制に伴う $\\sigma$ の応答を整理する', 'Summarize normal stress response under $\\Delta H = 0$'),
          math: '\\text{Dense (dilative)}: \\sigma \\uparrow \\;(\\Delta u < 0\\text{ eq.}),\\qquad \\text{Loose (contractive)}: \\sigma \\downarrow \\;(\\Delta u > 0\\text{ eq.})',
        },
      ],
      answerSummary: t(
        '定体積せん断では密な砂で $\\sigma$ が増加し、緩い砂で $\\sigma$ が減少する',
        'Under constant volume, $\\sigma$ rises for dense sand and drops for loose sand'
      ),
    },
  ];
}

export function buildSoilShearCh3ParametricTemplates(
  applyPreset: (preset: SoilShearCh3Preset) => void,
  t: TranslateFn
): ParametricExerciseTemplate[] {
  return [
    {
      id: 'shear-ch3-var-coulomb',
      label: t('クーロン破壊規準類題', 'Coulomb Shear Strength Variant'),
      difficulty: 'basic',
      build: (seed) => {
        const rng = createRng(seed);
        const sigma0Kpa = randInt(rng, 4, 13) * 20;
        const phiCvDeg = pickOne(rng, [28, 30, 32, 34, 36]);
        const cKpa = pickOne(rng, [0, 5, 10, 15, 20]);
        const res = calculateDirectShearResponse({
          boundary: 'constant-pressure',
          density: 'loose',
          sigma0Kpa,
          phiCvDeg,
          cKpa,
          deltaMm: 8.0,
        });
        const coulombTau = cKpa + sigma0Kpa * Math.tan((phiCvDeg * Math.PI) / 180);
        const ans = roundTo(coulombTau, 1);
        const tol = Math.max(0.8, roundTo(Math.abs(ans - res.tauPeakKpa) + 0.5, 1));

        return {
          id: 'shear-ch3-var-coulomb',
          isGenerated: true,
          category: t('類題（定圧一面せん断・クーロン式）', 'Variant (Coulomb Failure Criterion)'),
          difficulty: 'basic',
          intentTag: 'calculation',
          title: t(
            `類題：定圧一面せん断（σ = ${sigma0Kpa} kPa, φ = ${phiCvDeg}°）の破壊せん断強度`,
            `Variant: Direct Shear Failure Strength (sigma = ${sigma0Kpa} kPa, phi = ${phiCvDeg} deg)`
          ),
          statement: t(
            `粘着力 $c = ${cKpa}$ kPa、限界状態内部摩擦角 $\\phi_{cv} = ${phiCvDeg}^\\circ$ の緩い土供試体を、定圧一面せん断試験において垂直応力 $\\sigma = ${sigma0Kpa}$ kPa（全応力・圧縮正）のもとでせん断したときの破壊せん断応力 $\\tau_f$ (kPa) を求めよ。`,
            `A loose soil with cohesion $c = ${cKpa}$ kPa and critical-state friction angle $\\phi_{cv} = ${phiCvDeg}^\\circ$ undergoes constant-pressure direct shear under normal stress $\\sigma = ${sigma0Kpa}$ kPa (compression positive). Compute the shear strength $\\tau_f$ (kPa).`
          ),
          mathContext: `\\tau_f = c + \\sigma \\tan\\phi_{cv}`,
          kind: 'numeric',
          expectedValue: ans,
          tolerance: tol,
          unit: 'kPa',
          inputHint: t(`例: ${ans.toFixed(1)}`, `e.g. ${ans.toFixed(1)}`),
          hint: t(
            '緩い砂の定圧試験ではピーク膨張項がないため、モールのクーロン破壊規準 $\\tau_f = c + \\sigma \\tan\\phi_{cv}$ をそのまま適用します。',
            'In loose soil under constant pressure without dilation peak, apply the Coulomb failure law $\\tau_f = c + \\sigma \\tan\\phi_{cv}$ directly.'
          ),
          steps: [
            {
              label: t('クーロンの破壊規準へ数値を代入する', 'Substitute $c$, $\\sigma$, and $\\phi_{cv}$ into Coulomb criterion'),
              math: `\\tau_f = ${cKpa} + ${sigma0Kpa} \\tan(${phiCvDeg}^\\circ) = ${ans}\\text{ kPa}`,
            },
          ],
          answerSummary: `$\\tau_f = ${ans}$ kPa`,
          onApplyPreset: () =>
            applyPreset({
              boundary: 'constant-pressure',
              density: 'loose',
              sigma0Kpa,
              phiCvDeg,
              cKpa,
              deltaMm: 8.0,
            }),
        };
      },
    },
  ];
}


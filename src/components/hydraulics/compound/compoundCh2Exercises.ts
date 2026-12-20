import {
  calculateEquivalentRoughness,
  type EquivalentRoughnessInputs,
} from '../../../utils/hydraulicsCompoundPhysics';
import type { Exercise } from '../../../utils/exerciseUtils';
import type { TranslateFn } from '../../../utils/i18n';
import {
  createRng,
  pickOne,
  roundTo,
  type ParametricExerciseTemplate,
} from '../../../utils/parametricEngine';

export function buildCompoundCh2Exercises(
  applyPreset: (next: EquivalentRoughnessInputs) => void,
  t: TranslateFn
): Exercise[] {
  const ref2: EquivalentRoughnessInputs = {
    segments: [
      { perimeter: 4, roughness: 0.015 },
      { perimeter: 4, roughness: 0.04 },
    ],
    area: 8,
    slope: 0.001,
  };
  const ref2Res = calculateEquivalentRoughness(ref2);
  const refNe = roundTo(ref2Res.equivalentRoughness, 4);

  const ref3: EquivalentRoughnessInputs = {
    segments: [
      { perimeter: 5, roughness: 0.015 },
      { perimeter: 2, roughness: 0.025 },
      { perimeter: 3, roughness: 0.035 },
    ],
    area: 10,
    slope: 0.001,
  };
  const ref3Res = calculateEquivalentRoughness(ref3);

  return [
    {
      id: 'compound-ch2-q1',
      category: t('等価粗度の算出', 'Equivalent Roughness'),
      difficulty: 'basic',
      intentTag: 'calculation',
      title: t(
        '問1：2種類の粗度からなる潤辺の Horton–Einstein 等価粗度 $n_e$',
        'Q1: Horton–Einstein Equivalent Roughness $n_e$ (2 Materials)'
      ),
      statement: t(
        '河床（潤辺 $P_1 = 4.0$ m、粗度 $n_1 = 0.015$）と護岸（潤辺 $P_2 = 4.0$ m、粗度 $n_2 = 0.040$）からなる水路において、Horton–Einstein 式による等価粗度 $n_e$ を求めよ（小数第3〜4位）。',
        'A channel perimeter consists of concrete bed ($P_1 = 4.0$ m, $n_1 = 0.015$) and vegetated banks ($P_2 = 4.0$ m, $n_2 = 0.040$). Compute the Horton–Einstein equivalent roughness $n_e$.'
      ),
      mathContext: 'n_e = \\left(\\frac{\\sum P_i n_i^{3/2}}{\\sum P_i}\\right)^{2/3}',
      kind: 'numeric',
      expectedValue: refNe,
      tolerance: 0.001,
      unit: '-',
      inputHint: t('例: 0.028', 'e.g. 0.028'),
      hint: t(
        '各 $n_i$ を $1.5$ 乗して潤辺重み平均をとり、最後に $2/3$ 乗します。',
        'Take the perimeter-weighted average of $n_i^{3/2}$, then raise to the $2/3$ power.'
      ),
      steps: [
        {
          label: t('1. Horton–Einstein 式へ代入', '1. Substitute into Horton–Einstein formula'),
          math: `n_e = \\left(\\frac{4\\times 0.015^{1.5} + 4\\times 0.040^{1.5}}{8}\\right)^{2/3} \\approx ${refNe}`,
        },
      ],
      answerSummary: `$n_e \\approx ${refNe}$`,
      onApplyPreset: () => applyPreset(ref2),
    },
    {
      id: 'compound-ch2-q2',
      category: t('算術平均との比較', 'Comparison vs Arithmetic Mean'),
      difficulty: 'standard',
      intentTag: 'concept',
      title: t(
        '問2：Horton–Einstein 等価粗度 $n_e$ と潤辺重み算術平均の大小関係',
        'Q2: Horton–Einstein $n_e$ vs. Weighted Arithmetic Mean'
      ),
      statement: t(
        '潤辺に沿って異なる粗度係数 $n_i$ が分布しているとき、Horton–Einstein 式の等価粗度 $n_e$ と潤辺重み算術平均 $\\bar{n} = \\sum P_i n_i / P$ の大小関係として正しいものはどれか。',
        'When roughness $n_i$ varies along the wetted perimeter, how does the Horton–Einstein equivalent roughness $n_e$ compare with the perimeter-weighted arithmetic mean $\\bar{n} = \\sum P_i n_i / P$?'
      ),
      kind: 'choice',
      choices: [
        { id: 'a', label: t('常に $n_e \\ge \\bar{n}$（粗い領域の影響がより強く表れる）', 'Always $n_e \\ge \\bar{n}$ (rougher segments carry greater weight)') },
        { id: 'b', label: t('常に $n_e \\le \\bar{n}$', 'Always $n_e \\le \\bar{n}$') },
        { id: 'c', label: t('常に $n_e = \\bar{n}$', 'Always $n_e = \\bar{n}$') },
        { id: 'd', label: t('水路勾配 $I$ の大小によって逆転する', 'Reverses depending on bed slope $I$') },
      ],
      correctChoiceId: 'a',
      hint: t(
        '$x^{3/2}$ は凸関数であるため、べき平均の不等式（$p=1.5 > 1$）が成り立ちます。',
        'Because $x^{3/2}$ is strictly convex, the power-mean inequality holds for $p = 1.5 > 1$.'
      ),
      steps: [
        {
          label: t('1. べき平均の性質', '1. Power-mean inequality'),
          math: '\\left(\\frac{\\sum P_i n_i^{3/2}}{P}\\right)^{2/3} \\ge \\frac{\\sum P_i n_i}{P}',
        },
      ],
      answerSummary: t(
        '正解: a（常に $n_e \\ge \\bar{n}$）',
        'Correct: a (always $n_e \\ge \\bar{n}$)'
      ),
    },
    {
      id: 'compound-ch2-q3',
      category: t('3区分水路の等価粗度', 'Three-Segment Equivalent n'),
      difficulty: 'standard',
      intentTag: 'calculation',
      title: t(
        '問3：3種類の壁面（底面・側壁・植生帯）の合成粗度係数 $n_e$',
        'Q3: Equivalent Roughness $n_e$ for 3 Perimeter Zones'
      ),
      statement: t(
        '潤辺が底面（$P_1 = 5$ m, $n_1 = 0.015$）、側壁（$P_2 = 2$ m, $n_2 = 0.025$）、植生帯（$P_3 = 3$ m, $n_3 = 0.035$）からなる水路の等価粗度 $n_e$ を求めよ。',
        'Compute the equivalent roughness $n_e$ for a perimeter with bed ($P_1 = 5$ m, $n_1 = 0.015$), bank ($P_2 = 2$ m, $n_2 = 0.025$), and vegetated zone ($P_3 = 3$ m, $n_3 = 0.035$).'
      ),
      mathContext: 'n_e = \\left(\\frac{P_1 n_1^{3/2} + P_2 n_2^{3/2} + P_3 n_3^{3/2}}{P_1 + P_2 + P_3}\\right)^{2/3}',
      kind: 'numeric',
      expectedValue: roundTo(ref3Res.equivalentRoughness, 4),
      tolerance: 0.001,
      unit: '-',
      inputHint: t('例: 0.023', 'e.g. 0.023'),
      hint: t(
        '全潤辺 $P = 10$ m で割り、$2/3$ 乗します。',
        'Divide the weighted sum by total perimeter $P = 10$ m, then raise to $2/3$.'
      ),
      steps: [
        {
          label: t('1. Horton–Einstein 計算', '1. Horton–Einstein evaluation'),
          math: `n_e = \\left(\\frac{5(0.015)^{1.5} + 2(0.025)^{1.5} + 3(0.035)^{1.5}}{10}\\right)^{2/3} \\approx ${roundTo(ref3Res.equivalentRoughness, 4)}`,
        },
      ],
      answerSummary: `$n_e \\approx ${roundTo(ref3Res.equivalentRoughness, 4)}$`,
      onApplyPreset: () => applyPreset(ref3),
    },
    {
      id: 'compound-ch2-q4',
      category: t('等価粗度による流量換算', 'Discharge with Equivalent n'),
      difficulty: 'exam',
      intentTag: 'combined-application',
      title: t(
        '問4：等価粗度 $n_e$ を用いた断面流量 $Q$ の算出',
        'Q4: Discharge $Q$ Using Equivalent Roughness $n_e$'
      ),
      statement: t(
        `問1の断面（$A = 8.0$ m²、$P = 8.0$ m、すなわち $R = 1.0$ m、$n_e \\approx ${refNe}$）において水路勾配 $I = 0.001$ のとき、流量 $Q$（m³/s）を求めよ。`,
        `For the channel in Q1 ($A = 8.0$ m², $P = 8.0$ m, so $R = 1.0$ m, $n_e \\approx ${refNe}$) with slope $I = 0.001$, compute the discharge $Q$ (m³/s).`
      ),
      mathContext: 'Q = \\frac{A}{n_e} R^{2/3} I^{1/2}',
      kind: 'numeric',
      expectedValue: roundTo(ref2Res.discharge, 2),
      tolerance: 0.25,
      unit: 'm³/s',
      inputHint: t('例: 8.8', 'e.g. 8.8'),
      hint: t(
        '$R = 1.0$ m のため $R^{2/3} = 1.0$ です。$A \\sqrt{I} / n_e$ を計算します。',
        'Since $R = 1.0$ m, $R^{2/3} = 1.0$. Evaluate $A \\sqrt{I} / n_e$.'
      ),
      steps: [
        {
          label: t('1. マニング公式へ代入', '1. Substitute into Manning formula'),
          math: `Q = \\frac{8.0}{${refNe}} (1.0)^{2/3} \\sqrt{0.001} \\approx ${roundTo(ref2Res.discharge, 2)}\\text{ m}^3/\\text{s}`,
        },
      ],
      answerSummary: `$Q \\approx ${roundTo(ref2Res.discharge, 2)}$ m³/s`,
      onApplyPreset: () => applyPreset(ref2),
    },
  ];
}

export function buildCompoundCh2ParametricTemplates(
  applyPreset: (next: EquivalentRoughnessInputs) => void,
  t: TranslateFn
): ParametricExerciseTemplate[] {
  return [
    {
      id: 'compound-ch2-gen',
      label: t('Horton–Einstein 等価粗度ドリル', 'Horton–Einstein Roughness Drill'),
      difficulty: 'standard',
      build: (seed: number) => {
        const rng = createRng(seed);
        const p1 = pickOne(rng, [3, 4, 5, 6]);
        const p2 = pickOne(rng, [2, 3, 4]);
        const n1 = pickOne(rng, [0.013, 0.015, 0.018]);
        const n2 = pickOne(rng, [0.03, 0.035, 0.04, 0.05]);
        const inputs: EquivalentRoughnessInputs = {
          segments: [
            { perimeter: p1, roughness: n1 },
            { perimeter: p2, roughness: n2 },
          ],
          area: p1 + p2,
          slope: 0.001,
        };
        const res = calculateEquivalentRoughness(inputs);
        const ne = roundTo(res.equivalentRoughness, 4);

        return {
          id: `compound-ch2-gen-${seed}`,
          isGenerated: true,
          category: t('類題ドリル', 'Generated Drill'),
          difficulty: 'standard',
          intentTag: 'calculation',
          title: t(
            `類題（Seed ${seed}）：2区分潤辺の等価粗度`,
            `Drill (Seed ${seed}): Two-Zone Equivalent Roughness`
          ),
          statement: t(
            `潤辺 $P_1 = ${p1}$ m（$n_1 = ${n1}$）と $P_2 = ${p2}$ m（$n_2 = ${n2}$）のとき、Horton–Einstein 等価粗度 $n_e$ を求めよ。`,
            `For wetted perimeter segments $P_1 = ${p1}$ m ($n_1 = ${n1}$) and $P_2 = ${p2}$ m ($n_2 = ${n2}$), compute the Horton–Einstein equivalent roughness $n_e$.`
          ),
          mathContext: 'n_e = \\left(\\frac{P_1 n_1^{3/2} + P_2 n_2^{3/2}}{P_1 + P_2}\\right)^{2/3}',
          kind: 'numeric',
          expectedValue: ne,
          tolerance: 0.001,
          unit: '-',
          inputHint: t('例: 0.025', 'e.g. 0.025'),
          hint: t(
            '$n^{1.5}$ の重み平均を $2/3$ 乗します。',
            'Raise the perimeter-weighted mean of $n^{1.5}$ to $2/3$.'
          ),
          steps: [
            {
              label: t('1. Horton–Einstein 算定', '1. Evaluate Horton–Einstein'),
              math: `n_e = \\left(\\frac{${p1}(${n1})^{1.5} + ${p2}(${n2})^{1.5}}{${p1 + p2}}\\right)^{2/3} \\approx ${ne}`,
            },
          ],
          answerSummary: `$n_e \\approx ${ne}$`,
          onApplyPreset: () => applyPreset(inputs),
        };
      },
    },
  ];
}

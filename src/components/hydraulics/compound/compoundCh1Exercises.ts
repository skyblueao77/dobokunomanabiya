import {
  calculateCompoundChannelFlow,
  type CompoundChannelInputs,
} from '../../../utils/hydraulicsCompoundPhysics';
import type { Exercise } from '../../../utils/exerciseUtils';
import type { TranslateFn } from '../../../utils/i18n';
import {
  createRng,
  pickOne,
  roundTo,
  type ParametricExerciseTemplate,
} from '../../../utils/parametricEngine';

export function buildCompoundCh1Exercises(
  applyPreset: (next: CompoundChannelInputs) => void,
  t: TranslateFn
): Exercise[] {
  const stdInputs: CompoundChannelInputs = {
    mainWidth: 4,
    bankHeight: 1.5,
    floodWidthLeft: 6,
    floodWidthRight: 6,
    depth: 2.5,
    slope: 0.001,
    mainRoughness: 0.025,
    floodRoughness: 0.04,
  };
  const stdRes = calculateCompoundChannelFlow(stdInputs);

  return [
    {
      id: 'compound-ch1-q1',
      category: t('分割潤辺の原則', 'Dividing Interface Rule'),
      difficulty: 'basic',
      intentTag: 'calculation',
      title: t(
        '問1：越流時の低水路潤辺 $P_1$ の算出（境界面除外）',
        'Q1: Main-Channel Wetted Perimeter $P_1$ During Overbank Flow'
      ),
      statement: t(
        '低水路幅 $B_1 = 4.0$ m、河岸高 $h_b = 1.5$ m、左右高水敷幅 $B_f = 6.0$ m の複断面水路に水深 $h = 2.5$ m が流れている。低水路領域の潤辺 $P_1$（m）を求めよ（仮想鉛直境界面は潤辺に含めない）。',
        'A compound rectangular channel has main width $B_1 = 4.0$ m, bank height $h_b = 1.5$ m, and floodplain widths $B_f = 6.0$ m on each side. At depth $h = 2.5$ m, compute the main-channel wetted perimeter $P_1$ (m), excluding imaginary vertical dividing interfaces.'
      ),
      mathContext: 'P_1 = B_1 + 2 h_b \\quad (h > h_b)',
      kind: 'numeric',
      expectedValue: 7.0,
      tolerance: 0.05,
      unit: 'm',
      inputHint: t('例: 8.0', 'e.g. 8.0'),
      hint: t(
        '水深 $h = 2.5$ m のうち高水敷より上（1.0 m）は水同士が接する境界面のため潤辺に含めません。',
        'The upper 1.0 m above the bank top is a fluid-to-fluid interface and is excluded from $P_1$.'
      ),
      steps: [
        {
          label: t('1. 固体壁面のみを合算', '1. Sum solid-water contact lengths only'),
          math: 'P_1 = B_1 + 2 h_b = 4.0 + 2(1.5) = 7.0\\text{ m}',
        },
      ],
      answerSummary: '$P_1 = 7.0$ m',
      onApplyPreset: () => applyPreset(stdInputs),
    },
    {
      id: 'compound-ch1-q2',
      category: t('低水路の断面積と流量', 'Main Sub-Section Discharge'),
      difficulty: 'standard',
      intentTag: 'calculation',
      title: t(
        '問2：複断面水路の合成全流量 $Q = Q_1 + Q_L + Q_R$',
        'Q2: Total Compound-Channel Discharge $Q = Q_1 + Q_L + Q_R$'
      ),
      statement: t(
        '問1と同じ断面（$B_1 = 4$ m、$h_b = 1.5$ m、$B_{fL} = B_{fR} = 6$ m、$h = 2.5$ m）で、勾配 $I = 0.001$、低水路粗度 $n_1 = 0.025$、高水敷粗度 $n_2 = 0.040$ のとき、合成全流量 $Q$（m³/s）を求めよ。',
        'For the same section ($B_1 = 4$ m, $h_b = 1.5$ m, $B_{fL} = B_{fR} = 6$ m, $h = 2.5$ m) with slope $I = 0.001$, $n_1 = 0.025$, and $n_2 = 0.040$, compute the total discharge $Q$ (m³/s).'
      ),
      mathContext: 'Q = \\sum_i A_i \\frac{1}{n_i} R_i^{2/3} I^{1/2}',
      kind: 'numeric',
      expectedValue: roundTo(stdRes.totalDischarge, 2),
      tolerance: 0.4,
      unit: 'm³/s',
      inputHint: t('例: 20.5', 'e.g. 20.5'),
      hint: t(
        '低水路（$A_1=10, P_1=7$）と左右高水敷（各 $A_f=6, P_f=7$）の流量を別々に計算して合算します。',
        'Compute discharge separately for main ($A_1=10, P_1=7$) and each floodplain ($A_f=6, P_f=7$), then sum.'
      ),
      steps: [
        {
          label: t('1. 低水路流量 $Q_1$', '1. Main-channel discharge $Q_1$'),
          math: `Q_1 = ${roundTo(stdRes.main.area, 2)} \\times \\frac{1}{0.025}\\left(\\frac{10}{7}\\right)^{2/3}\\sqrt{0.001} \\approx ${roundTo(stdRes.main.discharge, 2)}\\text{ m}^3/\\text{s}`,
        },
        {
          label: t('2. 左右高水敷流量と合算', '2. Floodplains and total sum'),
          math: `Q_L = Q_R \\approx ${roundTo(stdRes.left.discharge, 2)}\\text{ m}^3/\\text{s},\\quad Q \\approx ${roundTo(stdRes.totalDischarge, 2)}\\text{ m}^3/\\text{s}`,
        },
      ],
      answerSummary: `$Q \\approx ${roundTo(stdRes.totalDischarge, 2)}$ m³/s`,
      onApplyPreset: () => applyPreset(stdInputs),
    },
    {
      id: 'compound-ch1-q3',
      category: t('エネルギー補正係数', 'Coriolis Coefficient α'),
      difficulty: 'standard',
      intentTag: 'concept',
      title: t(
        '問3：複断面水路におけるエネルギー補正係数 $\\alpha$ の範囲',
        'Q3: Range of Energy Correction Coefficient $\\alpha$'
      ),
      statement: t(
        '低水路と高水敷で流速差が大きい複断面水路において、エネルギー補正係数 $\\alpha = \\frac{\\sum Q_i v_i^2}{Q \\bar{v}^2}$ について常に成り立つ性質はどれか。',
        'For a compound channel with pronounced velocity differences between main channel and floodplains, which property always holds for the Coriolis energy correction coefficient $\\alpha = \\frac{\\sum Q_i v_i^2}{Q \\bar{v}^2}$?'
      ),
      kind: 'choice',
      choices: [
        { id: 'a', label: t('常に $\\alpha \\ge 1$ であり、流速差が大きいほど 1 より大きくなる', 'Always $\\alpha \\ge 1$, increasing further with larger velocity contrast') },
        { id: 'b', label: t('常に $\\alpha < 1$', 'Always $\\alpha < 1$') },
        { id: 'c', label: t('常に $\\alpha = 1$', 'Always $\\alpha = 1$') },
        { id: 'd', label: t('高水敷が広いほど負の値になる', 'Becomes negative for wide floodplains') },
      ],
      correctChoiceId: 'a',
      hint: t(
        '3乗平均は平均の3乗以上（イェンセンの不等式）になるためです。',
        'By Jensen/Hölder inequality, mean of $v^3$ is always at least $(\\bar{v})^3$.'
      ),
      steps: [
        {
          label: t('1. 不等式の確認', '1. Inequality confirmation'),
          math: '\\alpha = \\frac{\\int_A v^3\\,dA}{A\\bar{v}^3} \\ge 1',
        },
      ],
      answerSummary: t(
        '正解: a（常に $\\alpha \\ge 1$）',
        'Correct: a (always $\\alpha \\ge 1$)'
      ),
    },
    {
      id: 'compound-ch1-q4',
      category: t('断面分割の物理的意味', 'Why Sub-Divide Sections'),
      difficulty: 'exam',
      intentTag: 'concept',
      title: t(
        '問4：複断面を単一断面としてそのまま扱うと誤差が生じる理由',
        'Q4: Why Treating a Compound Channel as One Section Causes Error'
      ),
      statement: t(
        '河岸高をわずかに越えて広い高水敷へ越流した直後に、断面分割をせず単一の径深 $R = A / P$ を計算すると何が起きるか。',
        'Just as water slightly overtops the bank onto wide floodplains, what happens if you naively compute a single hydraulic radius $R = A / P$ without dividing the cross section?'
      ),
      kind: 'choice',
      choices: [
        { id: 'a', label: t('潤辺 $P$ が急増して径深 $R$ が見かけ上激減し、全流量を過小評価する', 'Wetted perimeter $P$ jumps sharply, artificially collapsing $R$ and underestimating discharge') },
        { id: 'b', label: t('径深 $R$ が無限大に発散する', 'Hydraulic radius $R$ diverges to infinity') },
        { id: 'c', label: t('低水路の流速がゼロになる', 'Main-channel velocity drops to zero') },
        { id: 'd', label: t('単一断面でも分割計算と必ず厳密一致する', 'Single-section calculation always matches divided calculation exactly') },
      ],
      correctChoiceId: 'a',
      hint: t(
        '薄い水深が高水敷全体に広がると、$A$ の増分は小さいのに $P$ が一気に増えます。',
        'Shallow overbank flow adds huge wetted perimeter $P$ with very little added area $A$.'
      ),
      steps: [
        {
          label: t('1. 越流直後の径深の急変', '1. Sudden drop in composite $R$'),
          math: 'R = \\frac{A_1 + \\Delta A}{P_1 + B_f} \\ll R_1',
        },
      ],
      answerSummary: t(
        '正解: a（見かけの径深急減による過小評価）',
        'Correct: a (underestimation from sudden artificial drop in $R$)'
      ),
    },
  ];
}

export function buildCompoundCh1ParametricTemplates(
  applyPreset: (next: CompoundChannelInputs) => void,
  t: TranslateFn
): ParametricExerciseTemplate[] {
  return [
    {
      id: 'compound-ch1-gen',
      label: t('複断面合成流量ドリル', 'Compound Channel Discharge Drill'),
      difficulty: 'standard',
      build: (seed: number) => {
        const rng = createRng(seed);
        const mainWidth = pickOne(rng, [3, 4, 5]);
        const bankHeight = pickOne(rng, [1.2, 1.5, 2.0]);
        const bf = pickOne(rng, [4, 6, 8]);
        const depth = roundTo(bankHeight + pickOne(rng, [0.5, 0.8, 1.0]), 1);
        const inputs: CompoundChannelInputs = {
          mainWidth,
          bankHeight,
          floodWidthLeft: bf,
          floodWidthRight: bf,
          depth,
          slope: 0.001,
          mainRoughness: 0.025,
          floodRoughness: 0.04,
        };
        const res = calculateCompoundChannelFlow(inputs);
        const qTot = roundTo(res.totalDischarge, 2);

        return {
          id: `compound-ch1-gen-${seed}`,
          isGenerated: true,
          category: t('類題ドリル', 'Generated Drill'),
          difficulty: 'standard',
          intentTag: 'calculation',
          title: t(
            `類題（Seed ${seed}）：複断面水路の全流量`,
            `Drill (Seed ${seed}): Compound Channel Total Discharge`
          ),
          statement: t(
            `低水路幅 $B_1 = ${mainWidth}$ m・河岸高 $h_b = ${bankHeight}$ m・左右高水敷幅 $B_f = ${bf}$ m・水深 $h = ${depth}$ m・勾配 $I = 0.001$（$n_1 = 0.025$、$n_2 = 0.040$）のとき、分割計算法による合成流量 $Q$（m³/s）を求めよ。`,
            `Compute total discharge $Q$ (m³/s) using sub-section division for $B_1 = ${mainWidth}$ m, $h_b = ${bankHeight}$ m, $B_f = ${bf}$ m (each side), $h = ${depth}$ m, $I = 0.001$, $n_1 = 0.025$, $n_2 = 0.040$.`
          ),
          mathContext: 'Q = Q_1 + Q_L + Q_R',
          kind: 'numeric',
          expectedValue: qTot,
          tolerance: Math.max(0.25, qTot * 0.03),
          unit: 'm³/s',
          inputHint: t('例: 18.5', 'e.g. 18.5'),
          hint: t(
            '境界面を潤辺に含めず $P_1 = B_1 + 2h_b$、$P_f = B_f + (h - h_b)$ とします。',
            'Exclude dividing planes: $P_1 = B_1 + 2h_b$ and $P_f = B_f + (h - h_b)$.'
          ),
          steps: [
            {
              label: t('1. 各領域の合計流量', '1. Sum of sub-section discharges'),
              math: `Q_1 \\approx ${roundTo(res.main.discharge, 2)},\\ Q_L = Q_R \\approx ${roundTo(res.left.discharge, 2)}\\Rightarrow Q \\approx ${qTot}\\text{ m}^3/\\text{s}`,
            },
          ],
          answerSummary: `$Q \\approx ${qTot}$ m³/s`,
          onApplyPreset: () => applyPreset(inputs),
        };
      },
    },
  ];
}

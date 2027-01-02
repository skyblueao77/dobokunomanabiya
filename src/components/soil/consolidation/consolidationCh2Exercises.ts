import type { Exercise } from '../../../utils/exerciseUtils';
import type { TranslateFn } from '../../../utils/i18n';
import {
  computeMilestoneTimes,
  computeUltimateSettlementMv,
  type DrainageCondition,
  type SettlementMethod,
} from '../../../utils/soilConsolidationPhysics';
import {
  createRng,
  pickOne,
  randInt,
  roundTo,
  type ParametricExerciseTemplate,
} from '../../../utils/parametricEngine';

export interface ConsolidationCh2Preset {
  layerThicknessM?: number;
  drainage?: DrainageCondition;
  cvM2PerDay?: number;
  timeDays?: number;
  method?: SettlementMethod;
  mvM2PerKn?: number;
  initialVoidRatio?: number;
  compressionIndex?: number;
  sigmaV0PrimeKpa?: number;
  deltaSigmaKpa?: number;
}

export function buildConsolidationCh2Exercises(
  t: TranslateFn,
  applyPreset?: (patch: ConsolidationCh2Preset) => void
): Exercise[] {
  return [
    {
      id: 'consol-ch2-q1',
      category: t('時間係数 Tv', 'Time Factor Tv'),
      difficulty: 'basic',
      intentTag: 'calculation',
      title: t(
        '問1：圧密条件から時間係数 $T_v$ を求める',
        'Q1: Calculating the Dimensionless Time Factor $T_v$'
      ),
      statement: t(
        '層厚 $H = 6.0$ m・両面排水条件の飽和粘土層（圧密係数 $c_v = 0.050$ m²/day）において、載荷から $t = 36$ 日経過したときの時間係数 $T_v$ を求めよ。',
        'A double-drained saturated clay layer has thickness $H = 6.0$ m and coefficient of consolidation $c_v = 0.050$ m²/day. Compute the dimensionless time factor $T_v$ at $t = 36$ days after loading.'
      ),
      mathContext: 'T_v = \\frac{c_v\\, t}{H_d^2}',
      kind: 'numeric',
      expectedValue: 0.2,
      tolerance: 0.005,
      unit: '',
      inputHint: t('例: 0.25', 'e.g. 0.25'),
      hint: t(
        '両面排水なので最大排水距離は $H_d = H/2 = 3.0$ m です。$H_d^2 = 9.0$ m² で割るのを忘れないでください。',
        'Because drainage is double-sided, $H_d = H/2 = 3.0$ m. Make sure to divide by $H_d^2 = 9.0$ m² rather than $H^2$.'
      ),
      steps: [
        {
          label: t('1. 最大排水距離を特定', '1. Determine drainage path length'),
          math: 'H_d = \\frac{H}{2} = \\frac{6.0}{2} = 3.0\\text{ m}',
        },
        {
          label: t('2. 時間係数の定義式に代入', '2. Substitute into time factor equation'),
          math: 'T_v = \\frac{0.050 \\times 36}{3.0^2} = \\frac{1.80}{9.0} = 0.20',
        },
      ],
      answerSummary: '$T_v = 0.20$',
      onApplyPreset: applyPreset ? () => applyPreset({ layerThicknessM: 6, drainage: 'double', cvM2PerDay: 0.05, timeDays: 36 }) : undefined,
    },
    {
      id: 'consol-ch2-q2',
      category: t('平均圧密度 U', 'Degree of Consolidation U'),
      difficulty: 'standard',
      intentTag: 'calculation',
      title: t(
        '問2：小時間係数域の Casagrande 近似式で圧密度 $U$ を算出',
        'Q2: Degree of Consolidation $U$ via Small-$T_v$ Approximation'
      ),
      statement: t(
        '時間係数が $T_v = 0.10$（$U < 60\\%$ の範囲）のとき、平均圧密度 $U$（%）を求めよ。',
        'When the time factor is $T_v = 0.10$ (within the $U < 60\\%$ range), calculate the average degree of consolidation $U$ (%).'
      ),
      mathContext:
        'U \\approx \\sqrt{\\frac{4 T_v}{\\pi}} \\quad (T_v \\le 0.283,\\; U \\le 60\\%)',
      kind: 'numeric',
      expectedValue: 35.7,
      tolerance: 0.5,
      unit: '%',
      inputHint: t('例: 35.5', 'e.g. 35.5'),
      hint: t(
        '小時間係数域の近似式 $U = \\sqrt{4 T_v / \\pi}$ は厳密フーリエ級数と高い精度で一致します。得られた小数を 100 倍して % 表示にしてください。',
        'The small-$T_v$ approximation $U = \\sqrt{4 T_v / \\pi}$ closely matches the exact Fourier series. Multiply the decimal ratio by 100 to express as a percentage.'
      ),
      steps: [
        {
          label: t('1. 小時間係数域の近似式を適用', '1. Apply small-Tv approximation'),
          math: 'U \\approx \\sqrt{\\frac{4 \\times 0.10}{\\pi}} = \\sqrt{0.12732} \\approx 0.3568',
        },
        {
          label: t('2. 百分率に換算（厳密値とも一致）', '2. Convert to percentage (matches exact series)'),
          math: 'U \\approx 35.7\\%',
        },
      ],
      answerSummary: t(
        '$U \\approx 35.7\\%$（厳密値 $35.68\\%$）',
        '$U \\approx 35.7\\%$ (exact series: $35.68\\%$)'
      ),
      onApplyPreset: applyPreset ? () => applyPreset({ layerThicknessM: 6, drainage: 'double', cvM2PerDay: 0.05, timeDays: 18 }) : undefined,
    },
    {
      id: 'consol-ch2-q3',
      category: t('圧密時間の予測', 'Consolidation Time Prediction'),
      difficulty: 'standard',
      intentTag: 'inverse-design',
      title: t(
        '問3：50% 圧密到達時間 $t_{50}$ の予測',
        'Q3: Predicting Time to 50% Consolidation ($t_{50}$)'
      ),
      statement: t(
        '層厚 $H = 6.0$ m・両面排水・圧密係数 $c_v = 0.050$ m²/day の粘土層が、平均圧密度 $U = 50\\%$（$T_{v50} \\approx 0.197$）に達するまでの経過日数 $t_{50}$（日）を求めよ。',
        'A double-drained clay layer has $H = 6.0$ m and $c_v = 0.050$ m²/day. Using $T_{v50} \\approx 0.197$, predict the elapsed time $t_{50}$ (days) required to reach $U = 50\\%$ consolidation.'
      ),
      mathContext: 't_{50} = \\frac{T_{v50}\\, H_d^2}{c_v}',
      kind: 'numeric',
      expectedValue: 35.4,
      tolerance: 0.8,
      unit: t('日', 'days'),
      inputHint: t('例: 35.5', 'e.g. 35.5'),
      hint: t(
        '両面排水なので $H_d$ の取り方に注意し、$t_{50} = T_{v50} H_d^2 / c_v$ へ単位を揃えて代入します。',
        'For double drainage, determine $H_d$ first and substitute into $t_{50} = T_{v50} H_d^2 / c_v$ with consistent units.'
      ),
      steps: [
        {
          label: t('1. 最大排水距離を算出', '1. Determine drainage path length'),
          math: 'H_d = \\frac{6.0}{2} = 3.0\\text{ m}',
        },
        {
          label: t('2. 到達日数 $t_{50}$ を計算', '2. Solve for $t_{50}$'),
          math: 't_{50} = \\frac{0.1967 \\times 3.0^2}{0.050} \\approx 35.4\\text{ days}\\quad (T_{v50}=0.197:\\; 35.5\\text{ days})',
        },
      ],
      answerSummary: t(
        '$t_{50} \\approx 35.4$ 日（$T_{v50}=0.197$ 使用時 $35.5$ 日）',
        '$t_{50} \\approx 35.4$ days ($35.5$ days with $T_{v50}=0.197$)'
      ),
      onApplyPreset: applyPreset ? () => applyPreset({ layerThicknessM: 6, drainage: 'double', cvM2PerDay: 0.05, timeDays: 35.4 }) : undefined,
    },
    {
      id: 'consol-ch2-q4',
      category: t('排水条件と 4 倍則', '4× Drainage Time Ratio'),
      difficulty: 'standard',
      intentTag: 'concept',
      title: t(
        '問4：両面排水と片面排水の $t_{90}$ 比較（4倍則）',
        'Q4: Comparing $t_{90}$ for Single vs. Double Drainage (4× Rule)'
      ),
      statement: t(
        '同じ層厚 $H = 6.0$ m・圧密係数 $c_v = 0.050$ m²/day の粘土層において、両面排水では $U = 90\\%$（$T_{v90} \\approx 0.848$）に到達するのに $t_{90} \\approx 152.7$ 日を要する。もし下面が不透水層（片面排水）だった場合、同じ 90% 圧密に到達するのに必要な日数 $t_{90}$ はおよそ何日か。',
        'For a clay layer with $H = 6.0$ m and $c_v = 0.050$ m²/day, double drainage reaches $U = 90\\%$ ($T_{v90} \\approx 0.848$) in $t_{90} \\approx 152.7$ days. If the bottom boundary were impermeable (single drainage), approximately how many days would it take to reach $U = 90\\%$?'
      ),
      kind: 'choice',
      choices: [
        { id: 'a', label: t('約 152.7 日（変わらない）', 'Approx. 152.7 days (unchanged)') },
        { id: 'b', label: t('約 610.6 日（4 倍）', 'Approx. 610.6 days (4×)') },
        { id: 'c', label: t('約 305.3 日（2 倍）', 'Approx. 305.3 days (2×)') },
        { id: 'd', label: t('約 38.2 日（1/4 倍）', 'Approx. 38.2 days (1/4×)') },
      ],
      correctChoiceId: 'b',
      hint: t(
        '圧密時間 $t = T_v H_d^2 / c_v$ は最大排水距離の 2 乗に比例します。両面（$H/2$）から片面（$H$）になると $H_d$ が 2 倍になります。',
        'Because $t = T_v H_d^2 / c_v$, time scales with the square of the drainage path length. Switching from $H/2$ to $H$ doubles $H_d$.'
      ),
      steps: [
        {
          label: t('1. 排水距離の比を 2 乗', '1. Square the drainage path ratio'),
          math: '\\frac{t_{90,\\text{single}}}{t_{90,\\text{double}}} = \\left(\\frac{H}{H/2}\\right)^2 = 2^2 = 4',
        },
        {
          label: t('2. 片面排水の $t_{90}$ を算出', '2. Compute single-drainage $t_{90}$'),
          math: 't_{90,\\text{single}} = 4 \\times 152.66 \\approx 610.6\\text{ days}',
        },
      ],
      answerSummary: t(
        '正解: b（約 610.6 日：排水距離が 2 倍のため所要時間は 4 倍）',
        'Correct: b (approx. 610.6 days: 2× drainage path means 4× time)'
      ),
      onApplyPreset: applyPreset ? () => applyPreset({ layerThicknessM: 6, drainage: 'single', cvM2PerDay: 0.05, timeDays: 610.6 }) : undefined,
    },
    {
      id: 'consol-ch2-q5',
      category: t('体積圧縮係数 mv 法', 'mv Settlement Method'),
      difficulty: 'basic',
      intentTag: 'calculation',
      title: t(
        '問5：$m_v$ 法による最終圧密沈下量 $S_{\\infty}$',
        'Q5: Ultimate Consolidation Settlement $S_{\\infty}$ ($m_v$ Method)'
      ),
      statement: t(
        '層厚 $H = 6.0$ m、体積圧縮係数 $m_v = 5.0 \\times 10^{-4}$ m²/kN（$= 0.0005$ m²/kN）の飽和粘土層に、有効応力増分 $\\Delta\\sigma^{\\prime} = 100$ kPa（圧縮正）が加わるときの最終圧密沈下量 $S_{\\infty}$（cm）を求めよ。',
        'A saturated clay layer of thickness $H = 6.0$ m has coefficient of volume compressibility $m_v = 5.0 \\times 10^{-4}$ m²/kN ($0.0005$ m²/kN). Under an effective stress increment $\\Delta\\sigma^{\\prime} = 100$ kPa (compression positive), compute the ultimate consolidation settlement $S_{\\infty}$ (cm).'
      ),
      mathContext: 'S_{\\infty} = m_v\\, H\\, \\Delta\\sigma^{\\prime}',
      kind: 'numeric',
      expectedValue: 30,
      tolerance: 0.3,
      unit: 'cm',
      inputHint: t('例: 28', 'e.g. 28'),
      hint: t(
        'まずメートル単位で $S_{\\infty} = 0.0005 \\times 6.0 \\times 100$ を計算し、最後に $100$ 倍して cm に変換してください。',
        'Compute $S_{\\infty} = 0.0005 \\times 6.0 \\times 100$ in meters first, then multiply by $100$ to convert to centimeters.'
      ),
      steps: [
        {
          label: t('1. mv 法で最終沈下量（m）を算出', '1. Evaluate ultimate settlement in meters'),
          math: 'S_{\\infty} = (5.0 \\times 10^{-4}) \\times 6.0 \\times 100 = 0.30\\text{ m}',
        },
        {
          label: t('2. cm 単位へ換算', '2. Convert to centimeters'),
          math: 'S_{\\infty} = 0.30 \\times 100 = 30.0\\text{ cm}',
        },
      ],
      answerSummary: '$S_{\\infty} = 30.0\\text{ cm}$ ($0.30\\text{ m}$)',
      onApplyPreset: applyPreset ? () => applyPreset({ method: 'mv', layerThicknessM: 6, mvM2PerKn: 0.0005, deltaSigmaKpa: 100 }) : undefined,
    },
    {
      id: 'consol-ch2-q6',
      category: t('$C_c$・$e_0$ 法と部分沈下量', '$C_c$–$e_0$ Method & $S(t)$'),
      difficulty: 'exam',
      intentTag: 'combined-application',
      title: t(
        '問6：$C_c$・$e_0$ 法と大時間係数域の圧密度による沈下量 $S(t)$',
        'Q6: Settlement $S(t)$ Using $C_c$–$e_0$ Method and Large-$T_v$ Degree $U$'
      ),
      statement: t(
        '層厚 $H = 5.0$ m、初期間隙比 $e_0 = 1.0$、圧縮指数 $C_c = 0.40$ の正規圧密粘土層（初期有効上載圧 $\\sigma^{\\prime}_{v0} = 100$ kPa）に有効応力増分 $\\Delta\\sigma^{\\prime} = 100$ kPa が作用する。時間係数が $T_v = 0.50$（$U > 60\\%$ の範囲）に達した時点の圧密沈下量 $S(t)$（cm）を求めよ（$\\log_{10} 2 \\approx 0.3010$）。',
        'A normally consolidated clay layer has $H = 5.0$ m, initial void ratio $e_0 = 1.0$, compression index $C_c = 0.40$, and initial effective overburden stress $\\sigma^{\\prime}_{v0} = 100$ kPa. A stress increment $\\Delta\\sigma^{\\prime} = 100$ kPa is applied. Compute the consolidation settlement $S(t)$ (cm) when the time factor reaches $T_v = 0.50$ (in the $U > 60\\%$ regime; $\\log_{10} 2 \\approx 0.3010$).'
      ),
      mathContext:
        'S_{\\infty} = H\\,\\frac{C_c}{1+e_0}\\,\\log_{10}\\!\\left(\\frac{\\sigma^{\\prime}_{v0} + \\Delta\\sigma^{\\prime}}{\\sigma^{\\prime}_{v0}}\\right),\\quad U \\approx 1 - 10^{-(T_v + 0.085)/0.933},\\quad S(t) = U\\,S_{\\infty}',
      kind: 'numeric',
      expectedValue: 23.0,
      tolerance: 0.5,
      unit: 'cm',
      inputHint: t('例: 23.0', 'e.g. 23.0'),
      hint: t(
        'まず $C_c$・$e_0$ 法で最終沈下量 $S_{\\infty}$ を求め（単位換算 m → cm に注意）、次に大時間係数域の近似式から $U(T_v)$ を出して掛け合わせます。',
        'Compute ultimate settlement $S_{\\infty}$ using the $C_c$–$e_0$ formula (watching m → cm), then evaluate $U(T_v)$ in the large-$T_v$ range and multiply.'
      ),
      steps: [
        {
          label: t('1. $C_c$・$e_0$ 法による最終圧密沈下量', '1. Ultimate settlement via $C_c$–$e_0$ method'),
          math: 'S_{\\infty} = 5.0 \\times \\frac{0.40}{1 + 1.0} \\times \\log_{10}\\!\\left(\\frac{100 + 100}{100}\\right) = 1.0 \\times 0.30103 = 0.3010\\text{ m}\\;(30.10\\text{ cm})',
        },
        {
          label: t('2. 大時間係数域の平均圧密度 U(0.50)', '2. Degree of consolidation at Tv = 0.50'),
          math: 'U \\approx 1 - 10^{-(0.50 + 0.085)/0.933} = 1 - 10^{-0.6270} \\approx 0.7640\\;(76.4\\%)',
        },
        {
          label: t('3. 時刻 t における圧密沈下量', '3. Partial settlement at time t'),
          math: 'S(t) = 0.7640 \\times 30.10\\text{ cm} \\approx 23.0\\text{ cm}',
        },
      ],
      answerSummary: t(
        '$S(t) \\approx 23.0\\text{ cm}$（$S_{\\infty} = 30.1\\text{ cm}$, $U \\approx 76.4\\%$）',
        '$S(t) \\approx 23.0\\text{ cm}$ ($S_{\\infty} = 30.1\\text{ cm}$, $U \\approx 76.4\\%$)'
      ),
      onApplyPreset: applyPreset ? () => applyPreset({ method: 'cc', layerThicknessM: 5, drainage: 'double', cvM2PerDay: 0.05, timeDays: 62.5, initialVoidRatio: 1.0, compressionIndex: 0.4, sigmaV0PrimeKpa: 100, deltaSigmaKpa: 100 }) : undefined,
    },
  ];
}

export function buildConsolidationCh2ParametricTemplates(
  t: TranslateFn,
  applyPreset: (patch: ConsolidationCh2Preset) => void
): ParametricExerciseTemplate[] {
  return [
    {
      id: 'consol-ch2-var-settlement',
      label: t('圧密沈下量と到達日数類題', 'Settlement & Consolidation Time Variant'),
      difficulty: 'standard',
      build: (seed) => {
        const rng = createRng(seed);
        const layerThicknessM = pickOne(rng, [4, 5, 6, 8, 10]);
        const drainage: DrainageCondition = pickOne(rng, ['double', 'single']);
        const cvM2PerDay = pickOne(rng, [0.04, 0.05, 0.08, 0.1]);
        const mvUnits = randInt(rng, 2, 8); // x 10^-4 m^2/kN
        const mvM2PerKn = roundTo(mvUnits * 1e-4, 5);
        const deltaSigmaKpa = randInt(rng, 4, 15) * 10;
        const milestones = computeMilestoneTimes(cvM2PerDay, layerThicknessM, drainage);
        const sInfCm = roundTo(
          computeUltimateSettlementMv({ layerThicknessM, mvM2PerKn, deltaSigmaKpa }) * 100,
          1
        );
        const t50Days = roundTo(milestones.t50Days, 1);

        return {
          id: 'consol-ch2-var-settlement',
          isGenerated: true,
          category: t('類題（mv 法による最終沈下量）', 'Variant (Ultimate Settlement via mv)'),
          difficulty: 'standard',
          intentTag: 'calculation',
          title: t(
            `類題：mv 法による最終圧密沈下量（H=${layerThicknessM} m, Δσ′=${deltaSigmaKpa} kPa）`,
            `Variant: Ultimate Settlement via mv (H=${layerThicknessM} m, Δσ′=${deltaSigmaKpa} kPa)`
          ),
          statement: t(
            `層厚 $H = ${layerThicknessM}$ m、体積圧縮係数 $m_v = ${mvUnits}.0 \\times 10^{-4}$ m²/kN の飽和粘土層に、有効応力増分 $\\Delta\\sigma^{\\prime} = ${deltaSigmaKpa}$ kPa（圧縮正）が加わるときの最終圧密沈下量 $S_{\\infty}$（cm）を求めよ。`,
            `A saturated clay layer of thickness $H = ${layerThicknessM}$ m has coefficient of volume compressibility $m_v = ${mvUnits}.0 \\times 10^{-4}$ m²/kN. Under an effective stress increment $\\Delta\\sigma^{\\prime} = ${deltaSigmaKpa}$ kPa (compression positive), compute the ultimate consolidation settlement $S_{\\infty}$ (cm).`
          ),
          mathContext: 'S_{\\infty} = m_v H \\Delta\\sigma^{\\prime} \\times 100\\;(\\text{cm})',
          kind: 'numeric',
          expectedValue: sInfCm,
          tolerance: Math.max(0.3, sInfCm * 0.02),
          unit: 'cm',
          inputHint: t('数値を入力', 'Enter a number'),
          hint: t(
            `まず m 単位で $S_{\\infty} = (${mvUnits}\\times 10^{-4})\\times ${layerThicknessM}\\times ${deltaSigmaKpa}$ を計算し、100倍して cm に換算します（参考：$t_{50} \\approx ${t50Days}$ 日）。`,
            `Evaluate $S_{\\infty}$ in meters first and multiply by 100 for cm (for reference, $t_{50} \\approx ${t50Days}$ days).`
          ),
          steps: [
            {
              label: t('1. 最終沈下量を m 単位で算出', '1. Compute ultimate settlement in meters'),
              math: `S_{\\infty} = (${mvUnits}.0 \\times 10^{-4}) \\times ${layerThicknessM} \\times ${deltaSigmaKpa} = ${roundTo(sInfCm / 100, 4)}\\text{ m}`,
            },
            {
              label: t('2. cm 単位へ換算', '2. Convert to centimeters'),
              math: `S_{\\infty} = ${sInfCm}\\text{ cm}`,
            },
          ],
          answerSummary: `$S_{\\infty} = ${sInfCm}$ cm`,
          onApplyPreset: () =>
            applyPreset({
              method: 'mv',
              layerThicknessM,
              drainage,
              cvM2PerDay,
              timeDays: t50Days,
              mvM2PerKn,
              deltaSigmaKpa,
            }),
        };
      },
    },
  ];
}

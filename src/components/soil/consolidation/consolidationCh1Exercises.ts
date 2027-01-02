import type { Exercise } from '../../../utils/exerciseUtils';
import type { TranslateFn } from '../../../utils/i18n';
import {
  computePorePressureRatio,
  computeTimeFactor,
  type ConsolidationInput,
  type DrainageCondition,
} from '../../../utils/soilConsolidationPhysics';
import {
  createRng,
  pickOne,
  randInt,
  roundTo,
  type ParametricExerciseTemplate,
} from '../../../utils/parametricEngine';

export function buildConsolidationCh1Exercises(
  t: TranslateFn,
  applyPreset?: (patch: Partial<ConsolidationInput>) => void
): Exercise[] {
  return [
    {
      id: 'consol-ch1-q1',
      category: t('有効応力への移行', 'Effective Stress Transfer'),
      difficulty: 'basic',
      intentTag: 'sign-boundary',
      title: t(
        '問1：過剰間隙水圧の消散に伴う有効応力増分 Δσ′',
        'Q1: Effective Stress Increment Δσ′ During Pore Pressure Dissipation'
      ),
      statement: t(
        '飽和粘土層（圧縮正・引張負の規約）に鉛直等分布荷重 Δσ = 80 kPa を瞬間的に載荷した（初期過剰間隙水圧 $u_0 = 80$ kPa）。ある時刻・深さにおいて過剰間隙水圧が $u = 30$ kPa まで消散したとき、土骨格が受け持つ有効応力増分 $\\Delta\\sigma^{\\prime}$（kPa）を求めよ。',
        'A uniform vertical surcharge Δσ = 80 kPa is applied instantaneously to a saturated clay layer (compression positive, tension negative), creating initial excess pore water pressure $u_0 = 80$ kPa. At an intermediate time and depth where $u = 30$ kPa remains, compute the effective stress increment $\\Delta\\sigma^{\\prime}$ (kPa) carried by the soil skeleton.'
      ),
      mathContext: '\\Delta\\sigma^{\\prime}(z, t) = u_0 - u(z, t)',
      kind: 'numeric',
      expectedValue: 50,
      tolerance: 0.2,
      unit: 'kPa',
      inputHint: t('例: 45', 'e.g. 45'),
      hint: t(
        '載荷直後（$t = 0^{+}$）は全応力増分を間隙水が受け持つため $u = u_0$・$\\Delta\\sigma^{\\prime} = 0$ です。その後、間隙水圧が消散した分だけ有効応力増分に移行します。',
        'Right after loading ($t = 0^{+}$), pore water carries the full increment ($u = u_0$, $\\Delta\\sigma^{\\prime} = 0$). Every kPa of dissipated pore pressure transfers directly into effective stress.'
      ),
      steps: [
        {
          label: t('1. テルツァーギの有効応力原理（圧縮正）', '1. Terzaghi effective stress principle (compression positive)'),
          math: '\\Delta\\sigma = \\Delta\\sigma^{\\prime} + u = u_0',
        },
        {
          label: t('2. 有効応力増分を算出', '2. Compute transferred effective stress increment'),
          math: '\\Delta\\sigma^{\\prime} = u_0 - u = 80 - 30 = 50\\text{ kPa}',
        },
      ],
      answerSummary: '$\\Delta\\sigma^{\\prime} = 50\\text{ kPa}$',
      onApplyPreset: applyPreset ? () => applyPreset({ initialExcessPorePressureKpa: 80 }) : undefined,
    },
    {
      id: 'consol-ch1-q2',
      category: t('最大排水距離', 'Drainage Path Length'),
      difficulty: 'basic',
      intentTag: 'definition',
      title: t(
        '問2：両面排水条件における最大排水距離 $H_d$',
        'Q2: Maximum Drainage Path Length $H_d$ for Double Drainage'
      ),
      statement: t(
        '層厚 $H = 8.0$ m の飽和粘土層の上下両側が透水性の高い砂層に挟まれている（両面排水）。Terzaghi の一次元圧密理論で用いる最大排水距離 $H_d$（m）を求めよ。',
        'A saturated clay layer of thickness $H = 8.0$ m is sandwiched between permeable sand layers above and below (double drainage). Determine the maximum drainage path length $H_d$ (m) used in Terzaghi 1D consolidation theory.'
      ),
      mathContext:
        'H_d = \\begin{cases} H/2 & \\text{(double drainage)} \\\\ H & \\text{(single drainage)} \\end{cases}',
      kind: 'numeric',
      expectedValue: 4.0,
      tolerance: 0.05,
      unit: 'm',
      inputHint: t('例: 3.5', 'e.g. 3.5'),
      hint: t(
        '両面排水では上・下の境界から水が抜けるため、層中央（$z = H/2$）の水粒子が排水面まで移動する距離が最大排水距離になります。',
        'With permeable boundaries on both sides, pore water drains upward and downward from the mid-plane ($z = H/2$), so the longest travel distance is half the layer thickness.'
      ),
      steps: [
        {
          label: t('1. 排水条件を判定', '1. Identify drainage boundary condition'),
          math: '\\text{Top \\& Bottom permeable} \\Rightarrow \\text{Double drainage}',
        },
        {
          label: t('2. 最大排水距離を計算', '2. Compute drainage path length'),
          math: 'H_d = \\frac{H}{2} = \\frac{8.0}{2} = 4.0\\text{ m}',
        },
      ],
      answerSummary: '$H_d = 4.0\\text{ m}$',
      onApplyPreset: applyPreset ? () => applyPreset({ layerThicknessM: 8, drainage: 'double' }) : undefined,
    },
    {
      id: 'consol-ch1-q3',
      category: t('等時曲線の読み取り', 'Isochrone Reading'),
      difficulty: 'standard',
      intentTag: 'calculation',
      title: t(
        '問3：両面排水・層中央における過剰間隙水圧比 $u / u_0$',
        'Q3: Excess Pore Pressure Ratio $u / u_0$ at Mid-Layer (Double Drainage)'
      ),
      statement: t(
        '両面排水条件の飽和粘土層において、時間係数 $T_v = 0.20$ のときの層中央（$z = H/2$, $Z = z/H_d = 1$）における過剰間隙水圧比 $u / u_0$ を求めよ（フーリエ級数の第1項 $m = 0$ のみによる近似値または厳密級数値のいずれでも可）。',
        'For a saturated clay layer under double drainage at time factor $T_v = 0.20$, calculate the excess pore water pressure ratio $u / u_0$ at the mid-layer ($z = H/2$, $Z = z/H_d = 1$). Either the exact Fourier series value or the leading $m = 0$ term approximation is accepted.'
      ),
      mathContext:
        '\\frac{u(z, T_v)}{u_0} = \\sum_{m=0}^{\\infty} \\frac{2}{M} \\sin(M Z)\\, e^{-M^2 T_v},\\quad M = \\frac{(2m+1)\\pi}{2}',
      kind: 'numeric',
      expectedValue: 0.772,
      tolerance: 0.01,
      unit: '',
      inputHint: t('例: 0.77', 'e.g. 0.77'),
      hint: t(
        '$Z = 1$ で $\\sin(M_m Z)$ がどう変化するか確認し、まず $m = 0$ の第1項（$M_0 = \\pi/2$）を評価します。第2項以降が急激に減衰する点にも着目します。',
        'Check $\\sin(M_m Z)$ at $Z = 1$ and evaluate the dominant $m = 0$ term ($M_0 = \\pi/2$). Notice how rapidly higher terms decay.'
      ),
      steps: [
        {
          label: t('1. 第1項（m = 0）の計算', '1. Leading term (m = 0)'),
          math: 'M_0 = \\frac{\\pi}{2},\\quad \\frac{2}{M_0}\\sin(M_0)\\,e^{-M_0^2 T_v} = \\frac{4}{\\pi}\\,e^{-(\\pi^2/4)\\times 0.20} \\approx 0.7773',
        },
        {
          label: t('2. 第2項（m = 1）で補正した厳密値', '2. Exact value with m = 1 correction'),
          math: 'M_1 = \\frac{3\\pi}{2},\\quad -\\frac{4}{3\\pi}\\,e^{-(9\\pi^2/4)\\times 0.20} \\approx -0.0050 \\Rightarrow \\frac{u}{u_0} \\approx 0.772',
        },
      ],
      answerSummary: t(
        '$u / u_0 \\approx 0.772$（$m=0$ 近似では $0.777$）',
        '$u / u_0 \\approx 0.772$ ($0.777$ using $m=0$ only)'
      ),
      onApplyPreset: applyPreset ? () => applyPreset({ layerThicknessM: 6, drainage: 'double', cvM2PerDay: 0.05, timeDays: 36, initialExcessPorePressureKpa: 100 }) : undefined,
    },
    {
      id: 'consol-ch1-q4',
      category: t('載荷直後の応力分担', 'Instantaneous Loading'),
      difficulty: 'basic',
      intentTag: 'concept',
      title: t(
        '問4：載荷直後（$t = 0^{+}$）の飽和粘土内部の状態',
        'Q4: Stress State Immediately After Loading ($t = 0^{+}$)'
      ),
      statement: t(
        '透水性の低い飽和粘土層（圧縮正の規約）に等分布荷重 $\\Delta\\sigma > 0$ を瞬間的に載荷した直後（$t = 0^{+}$、排水がまだ生じていない内部領域）の過剰間隙水圧 $u$ と有効応力増分 $\\Delta\\sigma^{\\prime}$ の組み合わせとして正しいものはどれか。',
        'Immediately after applying a uniform surcharge $\\Delta\\sigma > 0$ to a low-permeability saturated clay layer ($t = 0^{+}$, interior before drainage starts; compression positive), which combination of excess pore water pressure $u$ and effective stress increment $\\Delta\\sigma^{\\prime}$ holds?'
      ),
      kind: 'choice',
      choices: [
        {
          id: 'a',
          label: t('$u = -\\Delta\\sigma,\\; \\Delta\\sigma^{\\prime} = 2\\Delta\\sigma$', '$u = -\\Delta\\sigma,\\; \\Delta\\sigma^{\\prime} = 2\\Delta\\sigma$'),
        },
        {
          id: 'b',
          label: t('$u = 0,\\; \\Delta\\sigma^{\\prime} = \\Delta\\sigma$', '$u = 0,\\; \\Delta\\sigma^{\\prime} = \\Delta\\sigma$'),
        },
        {
          id: 'c',
          label: t('$u = \\Delta\\sigma/2,\\; \\Delta\\sigma^{\\prime} = \\Delta\\sigma/2$', '$u = \\Delta\\sigma/2,\\; \\Delta\\sigma^{\\prime} = \\Delta\\sigma/2$'),
        },
        {
          id: 'd',
          label: t('$u = \\Delta\\sigma,\\; \\Delta\\sigma^{\\prime} = 0$', '$u = \\Delta\\sigma,\\; \\Delta\\sigma^{\\prime} = 0$'),
        },
      ],
      correctChoiceId: 'd',
      hint: t(
        '瞬間載荷直後は間隙水が抜けられず体積変化がゼロのため、土骨格の有効応力はまだ増加できません。',
        'Before pore water escapes, volumetric strain is zero in saturated clay, so the soil skeleton cannot yet take the extra compressive load.'
      ),
      steps: [
        {
          label: t('1. 非排水条件（$t = 0^{+}$）', '1. Undrained condition at $t = 0^{+}$'),
          math: '\\Delta V = 0 \\Rightarrow \\Delta\\sigma^{\\prime} = 0',
        },
        {
          label: t('2. 有効応力原理による水圧発生', '2. Excess pore pressure from effective stress principle'),
          math: 'u_0 = \\Delta\\sigma - \\Delta\\sigma^{\\prime} = \\Delta\\sigma',
        },
      ],
      answerSummary: t(
        '正解: d（載荷直後は全増分が過剰間隙水圧 $u_0 = \\Delta\\sigma$ として発生）',
        'Correct: d (initially all surcharge becomes excess pore water pressure $u_0 = \\Delta\\sigma$)'
      ),
      onApplyPreset: applyPreset ? () => applyPreset({ timeDays: 0 }) : undefined,
    },
    {
      id: 'consol-ch1-q5',
      category: t('境界条件と対称性', 'Boundary Conditions & Symmetry'),
      difficulty: 'standard',
      intentTag: 'sign-boundary',
      title: t(
        '問5：片面排水・両面排水の等時曲線の境界条件',
        'Q5: Isochrone Boundary Conditions for Single vs. Double Drainage'
      ),
      statement: t(
        '上面（$z = 0$）が透水性砂層、下面（$z = H$）が不透水性岩盤である片面排水の粘土層について、任意の時刻 $t > 0$ における過剰間隙水圧 $u(z, t)$ の等時曲線の性質として最も適切なものはどれか。',
        'Consider a single-drained clay layer with a permeable sand boundary at the top ($z = 0$) and an impermeable rock base at the bottom ($z = H$). For any time $t > 0$, which statement correctly describes the excess pore pressure isochrone $u(z, t)$?'
      ),
      kind: 'choice',
      choices: [
        {
          id: 'a',
          label: t(
            '$u(0, t) = 0$ かつ下面で勾配 $\\partial u/\\partial z|_{z=H} = 0$（最大値は下面 $z = H$）',
            '$u(0, t) = 0$ and zero gradient $\\partial u/\\partial z|_{z=H} = 0$ (maximum $u$ at bottom $z = H$)'
          ),
        },
        {
          id: 'b',
          label: t(
            '$u(0, t) = u(H, t) = 0$ かつ層中央 $z = H/2$ について対称',
            '$u(0, t) = u(H, t) = 0$ and symmetric about mid-layer $z = H/2$'
          ),
        },
        {
          id: 'c',
          label: t(
            '$u(H, t) = 0$ かつ上面 $z = 0$ で最大値をとる',
            '$u(H, t) = 0$ and maximum $u$ occurs at the top surface $z = 0$'
          ),
        },
        {
          id: 'd',
          label: t(
            '下面では排水できないため常に $u(H, t) = u_0$ のままで変化しない',
            'Because the bottom is impermeable, $u(H, t) = u_0$ remains unchanged forever'
          ),
        },
      ],
      correctChoiceId: 'a',
      hint: t(
        'ダルシー則より流速 $v_z = -(k/\\gamma_w)(\\partial u/\\partial z)$ です。不透水境界では流速ゼロなので水圧の深さ方向勾配がゼロ（鉛直に交わる）になります。',
        'By Darcy’s law, vertical flow velocity is proportional to $\\partial u/\\partial z$. Zero flux at the impermeable base forces the slope to be zero, while upward drainage still gradually lowers $u(H, t)$.'
      ),
      steps: [
        {
          label: t('1. 上面排水境界（z = 0）', '1. Top permeable boundary (z = 0)'),
          math: 'u(0, t) = 0',
        },
        {
          label: t('2. 下面不透水境界（z = H）', '2. Bottom impermeable boundary (z = H)'),
          math: 'v_z(H, t) = 0 \\Rightarrow \\left.\\frac{\\partial u}{\\partial z}\\right|_{z=H} = 0',
        },
        {
          label: t('3. 両面排水との対比', '3. Contrast with double drainage'),
          math: '\\text{Double drainage: } u(0,t)=u(H,t)=0,\\quad u(z,t)=u(H-z,t)',
        },
      ],
      answerSummary: t(
        '正解: a（上面で $u=0$、下面で勾配 $\\partial u/\\partial z = 0$ かつ最大値）',
        'Correct: a ($u=0$ at top, $\\partial u/\\partial z = 0$ and peak $u$ at bottom)'
      ),
      onApplyPreset: applyPreset ? () => applyPreset({ drainage: 'single', timeDays: 36 }) : undefined,
    },
    {
      id: 'consol-ch1-q6',
      category: t('等時曲線と有効応力', 'Isochrone & Effective Stress'),
      difficulty: 'exam',
      intentTag: 'combined-application',
      title: t(
        '問6：時間係数 $T_v = 0.50$ における層中央の有効応力増分 $\\Delta\\sigma^{\\prime}$',
        'Q6: Mid-Layer Effective Stress Increment $\\Delta\\sigma^{\\prime}$ at $T_v = 0.50$'
      ),
      statement: t(
        '両面排水の飽和粘土層（$u_0 = 100$ kPa）において、バーチカルドレーンや挟在砂層による排水促進により時間係数が $T_v = 0.50$ に到達したとする。このとき層中央（$z = H/2$, $Z = 1$）における有効応力増分 $\\Delta\\sigma^{\\prime}$（kPa）を求めよ（$m = 0$ の第1項のみで十分な精度が得られる）。',
        'In a double-drained saturated clay layer ($u_0 = 100$ kPa), accelerated drainage brings the time factor to $T_v = 0.50$. Compute the transferred effective stress increment $\\Delta\\sigma^{\\prime}$ (kPa) at the mid-layer ($z = H/2$, $Z = 1$). The leading $m = 0$ term already provides high accuracy.'
      ),
      mathContext:
        '\\frac{u(H/2, T_v)}{u_0} \\approx \\frac{4}{\\pi}\\,e^{-(\\pi^2/4)T_v},\\quad \\Delta\\sigma^{\\prime} = u_0 - u',
      kind: 'numeric',
      expectedValue: 62.9,
      tolerance: 0.8,
      unit: 'kPa',
      inputHint: t('例: 63', 'e.g. 63'),
      hint: t(
        '第1項で層中央の過剰間隙水圧比 $u/u_0$ を求め、消散した割合（$1 - u/u_0$）を初期水圧 $u_0$ に掛けて有効応力増分へ換算します。',
        'Use the leading term to find the remaining pore pressure ratio $u/u_0$, then multiply the dissipated fraction $(1 - u/u_0)$ by $u_0$.'
      ),
      steps: [
        {
          label: t('1. 層中央の過剰間隙水圧比（$T_v = 0.50$）', '1. Mid-layer pore pressure ratio at $T_v = 0.50$'),
          math: '\\frac{u}{u_0} \\approx \\frac{4}{\\pi}\\,e^{-2.4674 \\times 0.50} \\approx 1.2732 \\times 0.2912 \\approx 0.3708',
        },
        {
          label: t('2. 過剰間隙水圧と有効応力増分', '2. Excess pore pressure and effective stress increment'),
          math: 'u \\approx 37.1\\text{ kPa},\\quad \\Delta\\sigma^{\\prime} = 100 - 37.1 = 62.9\\text{ kPa}',
        },
      ],
      answerSummary: '$\\Delta\\sigma^{\\prime} \\approx 62.9\\text{ kPa}$',
      onApplyPreset: applyPreset ? () => applyPreset({ layerThicknessM: 6, drainage: 'double', cvM2PerDay: 0.05, timeDays: 90, initialExcessPorePressureKpa: 100 }) : undefined,
    },
  ];
}

export function buildConsolidationCh1ParametricTemplates(
  t: TranslateFn,
  applyPreset: (patch: Partial<ConsolidationInput>) => void
): ParametricExerciseTemplate[] {
  return [
    {
      id: 'consol-ch1-var-effective',
      label: t('過剰間隙水圧消散と有効応力類題', 'Excess Pore Pressure & Effective Stress Variant'),
      difficulty: 'standard',
      build: (seed) => {
        const rng = createRng(seed);
        const drainage: DrainageCondition = pickOne(rng, ['double', 'single']);
        const layerThicknessM = pickOne(rng, [4, 6, 8, 10]);
        const cvM2PerDay = pickOne(rng, [0.04, 0.05, 0.08, 0.1]);
        const timeDays = pickOne(rng, [30, 45, 60, 90, 120, 180]);
        const initialExcessPorePressureKpa = randInt(rng, 4, 16) * 10;
        const hdM = drainage === 'double' ? layerThicknessM / 2 : layerThicknessM;
        const tv = computeTimeFactor(cvM2PerDay, timeDays, layerThicknessM, drainage);
        const zNorm = drainage === 'double' ? 0.5 : 1.0;
        const ratio = computePorePressureRatio(zNorm, tv, drainage);
        const uKpa = initialExcessPorePressureKpa * ratio;
        const ans = roundTo(initialExcessPorePressureKpa - uKpa, 1);

        const posLabelJa = drainage === 'double' ? '層中央（z = H/2）' : '下面（z = H）';
        const posLabelEn = drainage === 'double' ? 'mid-layer (z = H/2)' : 'bottom (z = H)';
        const drainLabelJa = drainage === 'double' ? '両面排水' : '片面排水';
        const drainLabelEn = drainage === 'double' ? 'double drainage' : 'single drainage';

        return {
          id: 'consol-ch1-var-effective',
          isGenerated: true,
          category: t('類題（有効応力移行）', 'Variant (Effective Stress Transfer)'),
          difficulty: 'standard',
          intentTag: 'calculation',
          title: t(
            `類題：${drainLabelJa}（H=${layerThicknessM} m, t=${timeDays}日）の有効応力増分`,
            `Variant: Effective Stress Increment (${drainLabelEn}, H=${layerThicknessM} m, t=${timeDays} d)`
          ),
          statement: t(
            `層厚 $H = ${layerThicknessM}$ m、${drainLabelJa}、圧密係数 $c_v = ${cvM2PerDay}$ m²/day の飽和粘土層（圧縮正）に初期過剰間隙水圧 $u_0 = ${initialExcessPorePressureKpa}$ kPa を瞬間載荷した。経過時間 $t = ${timeDays}$ 日における${posLabelJa}での有効応力増分 $\\Delta\\sigma^{\\prime}$ (kPa) を求めよ。`,
            `A saturated clay layer ($H = ${layerThicknessM}$ m, ${drainLabelEn}, $c_v = ${cvM2PerDay}$ m²/day, compression positive) receives an instantaneous excess pore pressure $u_0 = ${initialExcessPorePressureKpa}$ kPa. Compute the effective stress increment $\\Delta\\sigma^{\\prime}$ (kPa) at the ${posLabelEn} after $t = ${timeDays}$ days.`
          ),
          mathContext: `T_v = \\frac{c_v t}{H_d^2},\\quad \\Delta\\sigma^{\\prime} = u_0\\left(1 - \\frac{u}{u_0}\\right)`,
          kind: 'numeric',
          expectedValue: ans,
          tolerance: Math.max(0.8, Math.abs(ans) * 0.03),
          unit: 'kPa',
          inputHint: t('数値を入力', 'Enter a number'),
          hint: t(
            `最大排水距離 $H_d = ${hdM}$ m から $T_v = ${roundTo(tv, 3)}$ を求め、等時曲線の水圧比 $u/u_0 = ${roundTo(ratio, 3)}$ を使って $\\Delta\\sigma^{\\prime} = u_0 - u$ を算出します。`,
            `Compute $T_v = ${roundTo(tv, 3)}$ from $H_d = ${hdM}$ m, read $u/u_0 = ${roundTo(ratio, 3)}$, and evaluate $\\Delta\\sigma^{\\prime} = u_0 - u$.`
          ),
          steps: [
            {
              label: t('1. 最大排水距離と時間係数 $T_v$', '1. Drainage path and time factor $T_v$'),
              math: `H_d = ${hdM}\\text{ m},\\quad T_v = \\frac{${cvM2PerDay}\\times ${timeDays}}{${hdM}^2} = ${roundTo(tv, 4)}`,
            },
            {
              label: t('2. 過剰間隙水圧比と有効応力増分', '2. Pore pressure ratio and effective stress increment'),
              math: `\\frac{u}{u_0} \\approx ${roundTo(ratio, 4)},\\quad \\Delta\\sigma^{\\prime} = ${initialExcessPorePressureKpa}\\times(1 - ${roundTo(ratio, 4)}) \\approx ${ans}\\text{ kPa}`,
            },
          ],
          answerSummary: `$\\Delta\\sigma^{\\prime} \\approx ${ans}$ kPa`,
          onApplyPreset: () =>
            applyPreset({
              layerThicknessM,
              drainage,
              cvM2PerDay,
              timeDays,
              initialExcessPorePressureKpa,
            }),
        };
      },
    },
  ];
}

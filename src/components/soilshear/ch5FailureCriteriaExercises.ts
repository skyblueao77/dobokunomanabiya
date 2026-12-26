import type { Exercise } from '../../utils/exerciseUtils';
import type { TranslateFn } from '../../utils/i18n';

export interface SoilShearCh5Preset {
  phiPrimeDeg: number;
  cPrimeKpa: number;
  pPrimeKpa: number;
  cuKpa: number;
  bParam: number;
  peakDeltaPhiDeg?: number;
  dpMatch?: 'compression' | 'extension';
}

export function buildSoilShearCh5Exercises(
  applyPreset: (preset: SoilShearCh5Preset) => void,
  t: TranslateFn
): Exercise[] {
  return [
    {
      id: 'shear-ch5-q1',
      title: t(
        '問1：三軸圧縮・伸張における破壊線勾配 $M_c$ と $M_e$ の算出',
        'Q1: Computing Triaxial Compression ($M_c$) and Extension ($M_e$) Slopes'
      ),
      category: t('有効応力破壊線', 'Effective-Stress Failure Line'),
      difficulty: 'standard',
      intentTag: 'calculation',
      statement: t(
        "有効内部摩擦角が $\\phi' = 30^\\circ$、有効粘着力が $c' = 0$ kPa の土に対し、圧縮正規約（$\\sigma'_1 \\ge \\sigma'_2 \\ge \\sigma'_3$）における $p'-q$ 平面上の三軸伸張側の破壊線勾配 $M_e = \\frac{6\\sin\\phi'}{3 + \\sin\\phi'}$ を小数第3位まで求めよ。",
        "For a soil with effective friction angle $\\phi' = 30^\\circ$ and $c' = 0$ kPa under the compression-positive convention ($\\sigma'_1 \\ge \\sigma'_2 \\ge \\sigma'_3$), compute the triaxial extension failure-line slope $M_e = \\frac{6\\sin\\phi'}{3 + \\sin\\phi'}$ on the $p'-q$ plane (to 3 decimal places)."
      ),
      kind: 'numeric',
      expectedValue: 0.857,
      tolerance: 0.01,
      unit: '',
      inputHint: t(
        '$\\sin 30^\\circ = 0.5$ を $M_e = 6\\sin\\phi\' / (3 + \\sin\\phi\')$ に代入します。',
        'Substitute $\\sin 30^\\circ = 0.5$ into $M_e = 6\\sin\\phi\' / (3 + \\sin\\phi\')$.'
      ),
      hint: t(
        '三軸圧縮では $M_c = 3 / 2.5 = 1.200$ となるのに対し、三軸伸張では分母が $3 + 0.5 = 3.5$ と大きくなるため $M_e = 3 / 3.5 < M_c$ です。',
        'Compression gives $M_c = 3 / 2.5 = 1.200$, while extension has a larger denominator $3 + 0.5 = 3.5$, so $M_e = 3 / 3.5 < M_c$.'
      ),
      steps: [
        {
          label: t(
            '三軸圧縮の勾配 $M_c$ と対比して三軸伸張の式を立てる',
            'Formulate $M_e$ alongside the compression slope $M_c$'
          ),
          math: "M_c = \\frac{6\\sin\\phi'}{3 - \\sin\\phi'},\\qquad M_e = \\frac{6\\sin\\phi'}{3 + \\sin\\phi'}",
        },
        {
          label: t(
            '$\\phi\' = 30^\\circ$（$\\sin 30^\\circ = 0.5$）を代入する',
            'Substitute $\\phi\' = 30^\\circ$ ($\\sin 30^\\circ = 0.5$)'
          ),
          math: 'M_e = \\frac{6 \\times 0.5}{3 + 0.5} = \\frac{3}{3.5} = \\frac{6}{7} \\approx 0.857',
        },
      ],
      answerSummary: t(
        '$M_e = 0.857$（$M_c = 1.200$ より小さい）',
        '$M_e = 0.857$ (smaller than $M_c = 1.200$)'
      ),
      onApplyPreset: () =>
        applyPreset({
          phiPrimeDeg: 30,
          cPrimeKpa: 0,
          pPrimeKpa: 120,
          cuKpa: 72,
          bParam: 1.0,
          dpMatch: 'compression',
        }),
    },
    {
      id: 'shear-ch5-q2',
      title: t(
        '問2：全応力表示（$\\phi_u = 0$ 条件）における非排水せん断強度 $c_u$',
        'Q2: Undrained Shear Strength $c_u$ under Total-Stress $\\phi_u = 0$ Condition'
      ),
      category: t('非排水破壊規準', 'Undrained Failure Criterion'),
      difficulty: 'basic',
      intentTag: 'calculation',
      statement: t(
        '飽和粘土供試体の非圧密非排水（UU）三軸圧縮試験で、破壊時の主応力差が $q_f = \\sigma_1 - \\sigma_3 = 96$ kPa であった。$\\phi_u = 0$ 条件の破壊規準 $\\tau_f = c_u$ を適用したとき、非排水せん断強度 $c_u$（kPa）を求めよ。',
        'A saturated clay specimen reaches a deviator stress of $q_f = \\sigma_1 - \\sigma_3 = 96$ kPa at failure in an unconsolidated-undrained (UU) triaxial compression test. Applying the total-stress $\\phi_u = 0$ criterion ($\\tau_f = c_u$), compute the undrained shear strength $c_u$ (kPa).'
      ),
      kind: 'numeric',
      expectedValue: 48,
      tolerance: 0.5,
      unit: 'kPa',
      inputHint: t(
        'モール円の半径 $R = (\\sigma_1 - \\sigma_3) / 2 = q_f / 2$ が $c_u$ に一致します。',
        'The radius of the Mohr circle $R = (\\sigma_1 - \\sigma_3)/2 = q_f/2$ equals $c_u$.'
      ),
      hint: t(
        '水平な破壊包絡線 $\\tau_f = c_u$ がモール円の頂点に接するため、$c_u = q_f / 2$ です。',
        'Because the horizontal envelope $\\tau_f = c_u$ is tangent to the top of Mohr\'s circle, $c_u = q_f / 2$.'
      ),
      steps: [
        {
          label: t(
            '$\\phi_u = 0$ 包絡線とモールの応力円の接点条件を使う',
            'Apply tangency between horizontal envelope $\\phi_u = 0$ and Mohr circle'
          ),
          math: 'c_u = s_u = \\tau_{\\max} = \\frac{\\sigma_1 - \\sigma_3}{2} = \\frac{q_f}{2}',
        },
        {
          label: t('数値を代入する', 'Substitute the measured $q_f$'),
          math: 'c_u = \\frac{96}{2} = 48.0\\text{ kPa}',
        },
      ],
      answerSummary: t(
        '$c_u = 48.0$ kPa（$p-q$ 面では水平線 $q_f = 2c_u = 96$ kPa）',
        '$c_u = 48.0$ kPa (horizontal line $q_f = 2c_u = 96$ kPa in $p-q$ space)'
      ),
      onApplyPreset: () =>
        applyPreset({
          phiPrimeDeg: 28,
          cPrimeKpa: 0,
          pPrimeKpa: 100,
          cuKpa: 48,
          bParam: 0,
        }),
    },
    {
      id: 'shear-ch5-q3',
      title: t(
        '問3：ピーク強度（$\\phi\'_p$）と限界状態強度（$\\phi\'_{cv}$）の物理的違い',
        'Q3: Physical Distinction Between Peak ($\\phi\'_p$) and Critical-State ($\\phi\'_{cv}$) Angles'
      ),
      category: t('強度パラメータの区別', 'Strength Parameter Distinction'),
      difficulty: 'standard',
      intentTag: 'concept',
      statement: t(
        '密な砂を排水せん断した際に得られるピーク内部摩擦角 $\\phi\'_p$ と、大変形後の限界状態（定体積状態）における内部摩擦角 $\\phi\'_{cv}$ の関係として最も適切なものはどれか。',
        'Which statement best describes the relationship between the peak friction angle $\\phi\'_p$ and the critical-state (constant-volume) friction angle $\\phi\'_{cv}$ during drained shear of dense sand?'
      ),
      kind: 'choice',
      choices: [
        {
          id: 'a',
          label: t(
            '密な砂では粒子の噛み合いと正のダイレイタンシーが加わるため $\\phi\'_p > \\phi\'_{cv}$ となり、大変形後は体積変化が止まって $\\phi\'_{cv}$ に近づく',
            'Interlocking and positive dilatancy yield $\\phi\'_p > \\phi\'_{cv}$; at large strain, volume change ceases and strength settles toward $\\phi\'_{cv}$'
          ),
        },
        {
          id: 'b',
          label: t(
            '拘束圧が高いほど粒子の噛み合いが強まり、$\\phi\'_p$ は $\\phi\'_{cv}$ より常に小さくなる',
            'Higher confining pressure strengthens interlocking, making $\\phi\'_p$ always smaller than $\\phi\'_{cv}$'
          ),
        },
        {
          id: 'c',
          label: t(
            '$\\phi\'_{cv}$ は初期の間隙比 $e_0$ に大きく依存するが、$\\phi\'_p$ は粒子鉱物だけで決まる定数である',
            '$\\phi\'_{cv}$ depends heavily on initial void ratio $e_0$, whereas $\\phi\'_p$ is fixed solely by grain mineralogy'
          ),
        },
        {
          id: 'd',
          label: t(
            '非排水条件の $\\phi_u$ は有効応力定数 $\\phi\'_{cv}$ と常に同じ値をとる',
            'The undrained parameter $\\phi_u$ always equals the effective constant-volume angle $\\phi\'_{cv}$'
          ),
        },
      ],
      correctChoiceId: 'a',
      hint: t(
        '密に詰まった粒子がすべるには互いを乗り越える（膨張する）仕事が必要であり、その上乗せ分が $\\phi\'_p - \\phi\'_{cv}$ として現れます。',
        'Dense grains must ride over each other (dilate) to shear; the extra work appears as the difference $\\phi\'_p - \\phi\'_{cv}$.'
      ),
      steps: [
        {
          label: t('強度成分の分解', 'Decompose shear resistance'),
          math: "\\phi'_p = \\phi'_{cv} + \\Delta\\phi'_{\\text{dilatancy}}",
        },
        {
          label: t('大変形時の収束挙動', 'Large-strain convergence'),
          math: t(
            "\\text{定体積到達 } (\\dot{\\varepsilon}_v = 0) \\implies \\phi'_{\\text{mob}} \\to \\phi'_{cv}",
            "\\text{Constant volume } (\\dot{\\varepsilon}_v = 0) \\implies \\phi'_{\\text{mob}} \\to \\phi'_{cv}"
          ),
        },
      ],
      answerSummary: t(
        '噛み合いとダイレイタンシーの寄与により $\\phi\'_p > \\phi\'_{cv}$ となり、大変形後は $\\phi\'_{cv}$ に収束する',
        'Interlocking and dilatancy give $\\phi\'_p > \\phi\'_{cv}$, converging to $\\phi\'_{cv}$ at critical state'
      ),
      onApplyPreset: () =>
        applyPreset({
          phiPrimeDeg: 32,
          cPrimeKpa: 0,
          pPrimeKpa: 120,
          cuKpa: 75,
          bParam: 0,
          peakDeltaPhiDeg: 8,
        }),
    },
    {
      id: 'shear-ch5-q4',
      title: t(
        '問4：偏差面（$\\pi$ 平面）におけるモール・クーロン半径比 $\\rho_{\\text{MC},e} / \\rho_{\\text{MC},c}$',
        'Q4: Mohr–Coulomb $\\pi$-Plane Radius Ratio $\\rho_{\\text{MC},e} / \\rho_{\\text{MC},c}$'
      ),
      category: t('3次元破壊曲面', '3D Failure Surfaces'),
      difficulty: 'exam',
      intentTag: 'calculation',
      statement: t(
        "有効内部摩擦角 $\\phi' = 30^\\circ$、$c' = 0$ kPa、一定平均有効応力 $p' = 150$ kPa における偏差面（$\\pi$ 平面）上で、モール・クーロン不等辺六角形の三軸伸張頂点半径 $\\rho_{\\text{MC},e}$ と三軸圧縮頂点半径 $\\rho_{\\text{MC},c}$ の比 $\\rho_{\\text{MC},e} / \\rho_{\\text{MC},c}$ を小数第3位まで求めよ。",
        "On the deviatoric ($\\pi$) plane at constant $p' = 150$ kPa for a soil with $\\phi' = 30^\\circ$ and $c' = 0$ kPa, compute the ratio of the triaxial extension vertex radius $\\rho_{\\text{MC},e}$ to the triaxial compression vertex radius $\\rho_{\\text{MC},c}$ of the Mohr–Coulomb hexagon (to 3 decimal places)."
      ),
      kind: 'numeric',
      expectedValue: 0.714,
      tolerance: 0.01,
      unit: '',
      inputHint: t(
        '$\\pi$ 平面上の半径比は $M_e / M_c = (3 - \\sin\\phi\') / (3 + \\sin\\phi\')$ に一致します。',
        'The $\\pi$-plane radius ratio equals $M_e / M_c = (3 - \\sin\\phi\') / (3 + \\sin\\phi\')$.'
      ),
      hint: t(
        '$\\sin 30^\\circ = 0.5$ を代入すると $(3 - 0.5) / (3 + 0.5) = 2.5 / 3.5 = 5 / 7$ になります。',
        'Substituting $\\sin 30^\\circ = 0.5$ gives $(3 - 0.5) / (3 + 0.5) = 2.5 / 3.5 = 5/7$.'
      ),
      steps: [
        {
          label: t('偏差面半径と $q_f$ の比例関係を用いる', 'Use proportionality between $\\rho$ and $q_f$'),
          math: '\\rho_{\\text{MC},c} = \\sqrt{\\frac{2}{3}} M_c p\',\\qquad \\rho_{\\text{MC},e} = \\sqrt{\\frac{2}{3}} M_e p\'',
        },
        {
          label: t('半径比を算出する', 'Compute the vertex radius ratio'),
          math: "\\frac{\\rho_{\\text{MC},e}}{\\rho_{\\text{MC},c}} = \\frac{M_e}{M_c} = \\frac{3 - \\sin 30^\\circ}{3 + \\sin 30^\\circ} = \\frac{2.5}{3.5} = \\frac{5}{7} \\approx 0.714",
        },
      ],
      answerSummary: t(
        '$\\rho_{\\text{MC},e} / \\rho_{\\text{MC},c} = 5/7 \\approx 0.714$（圧縮頂点が伸張頂点より大きい不等辺六角形）',
        '$\\rho_{\\text{MC},e} / \\rho_{\\text{MC},c} = 5/7 \\approx 0.714$ (irregular hexagon larger in compression than extension)'
      ),
      onApplyPreset: () =>
        applyPreset({
          phiPrimeDeg: 30,
          cPrimeKpa: 0,
          pPrimeKpa: 150,
          cuKpa: 80,
          bParam: 1.0,
          dpMatch: 'compression',
        }),
    },
    {
      id: 'shear-ch5-q5',
      title: t(
        '問5：4つの3次元破壊規準の中間主応力・静水圧依存性の比較',
        'Q5: Comparing Intermediate Principal Stress & Mean Stress Dependence Across 4 Criteria'
      ),
      category: t('3D破壊規準の比較', '3D Criterion Comparison'),
      difficulty: 'exam',
      intentTag: 'concept',
      statement: t(
        '3次元主応力空間における代表的な4つの破壊規準（Mohr–Coulomb, Tresca, von Mises, Drucker–Prager）の特徴の組み合わせとして正しいものはどれか。',
        'Which statement correctly classifies the four classic 3D failure criteria (Mohr–Coulomb, Tresca, von Mises, Drucker–Prager) by mean-stress and intermediate principal stress ($\\sigma\'_2$) dependence?'
      ),
      kind: 'choice',
      choices: [
        {
          id: 'a',
          label: t(
            'Mohr–Coulomb と Tresca は $\\sigma\'_2$ に依存しない。また Drucker–Prager と Mohr–Coulomb は静水圧 $p\'$ に依存する',
            'Mohr–Coulomb and Tresca ignore $\\sigma\'_2$; Drucker–Prager and Mohr–Coulomb depend on mean stress $p\'$'
          ),
        },
        {
          id: 'b',
          label: t(
            'Tresca と von Mises はどちらも静水圧 $p\'$ の増大に伴ってせん断強度が直線的に増大する',
            'Both Tresca and von Mises predict linear shear-strength growth with increasing mean stress $p\'$'
          ),
        },
        {
          id: 'c',
          label: t(
            'Drucker–Prager の $\\pi$ 平面断面は不等辺六角形であり、圧縮頂点と伸張頂点の半径が異なる',
            'The Drucker–Prager $\\pi$-plane section is an irregular hexagon with unequal compression and extension radii'
          ),
        },
        {
          id: 'd',
          label: t(
            'von Mises の $\\pi$ 平面断面は正六角形であり、中間主応力 $\\sigma\'_2$ の影響を一切受けない',
            'The von Mises $\\pi$-plane section is a regular hexagon completely unaffected by $\\sigma\'_2$'
          ),
        },
      ],
      correctChoiceId: 'a',
      hint: t(
        '最大・最小主応力の差のみを使う規準（MC・Tresca）は $\\sigma\'_2$ に依存せず、$J_2$ を使う規準（von Mises・DP）は $\\pi$ 平面上で円となり $\\sigma\'_2$ を含みます。',
        'Criteria using only $\\sigma\'_1$ and $\\sigma\'_3$ (MC, Tresca) ignore $\\sigma\'_2$, whereas $J_2$-based criteria (von Mises, DP) are circular on the $\\pi$ plane and depend on $\\sigma\'_2$.'
      ),
      steps: [
        {
          label: t('静水圧（$p\'$）依存性の整理', 'Classify mean-stress ($p\'$) dependence'),
          math: t(
            '\\text{依存: MC, DP} \\quad / \\quad \\text{非依存 (}\\phi_u = 0\\text{): Tresca, von Mises}',
            '\\text{Dep.: MC, DP} \\quad / \\quad \\text{Indep. (}\\phi_u = 0\\text{): Tresca, von Mises}'
          ),
        },
        {
          label: t('中間主応力（$\\sigma\'_2$）依存性と $\\pi$ 平面形状', 'Classify $\\sigma\'_2$ dependence and $\\pi$-plane shape'),
          math: t(
            "\\sigma'_2 \\text{ 非依存: MC (不等辺六角), Tresca (正六角)} \\quad / \\quad \\text{依存: DP (円), von Mises (円)}",
            "\\sigma'_2 \\text{ indep.: MC (irreg. hex.), Tresca (reg. hex.)} \\quad / \\quad \\text{dep.: DP (circle), von Mises (circle)}"
          ),
        },
      ],
      answerSummary: t(
        '静水圧依存＝MC・DP、非依存＝Tresca・von Mises；$\\sigma\'_2$ 依存＝DP・von Mises（円）、非依存＝MC・Tresca（六角形）',
        'Mean-stress dependent: MC & DP; independent: Tresca & von Mises. $\\sigma\'_2$-dependent circles: DP & von Mises; independent hexagons: MC & Tresca.'
      ),
      onApplyPreset: () =>
        applyPreset({
          phiPrimeDeg: 32,
          cPrimeKpa: 10,
          pPrimeKpa: 120,
          cuKpa: 75,
          bParam: 0.5,
          dpMatch: 'compression',
        }),
    },
  ];
}

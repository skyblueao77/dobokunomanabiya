import type { TriaxialSoilHistory, TriaxialTestType } from '../../utils/soilShearPhysics';
import type { Exercise } from '../../utils/exerciseUtils';
import type { TranslateFn } from '../../utils/i18n';

export interface SoilShearCh4Preset {
  testType: TriaxialTestType;
  soilHistory: TriaxialSoilHistory;
  sigmaCPrimeKpa?: number;
  backPressureKpa?: number;
  phiPrimeDeg?: number;
  skemptonB?: number;
  skemptonAf: number;
  loadPct: number;
}

export function buildSoilShearCh4Exercises(
  applyPreset: (preset: SoilShearCh4Preset) => void,
  t: TranslateFn
): Exercise[] {
  return [
    {
      id: 'shear-ch4-q1',
      title: t(
        '問1：側圧一定非排水三軸試験からのスケンプトン係数 $A$ と有効主応力算出',
        'Q1: Skempton Parameter $A$ & Effective Principal Stresses in CŪ Test'
      ),
      category: t('スケンプトンの間隙水圧係数', "Skempton's Pore Pressure Parameters"),
      difficulty: 'standard',
      intentTag: 'calculation',
      statement: t(
        '完全飽和粘土（$B = 1.0, \\phi\' = 30^\\circ$）の側圧一定 CŪ 試験において、等方圧密状態（$\\sigma_r = 100$ kPa, $u_0 = 0$ kPa）から側圧を保ったまま軸圧を $\\sigma_a = 180$ kPa まで増加させたところ、過剰間隙水圧が $\\Delta u = 60$ kPa 発生して破壊に至った。このときのスケンプトン係数 $A$ を求めよ。',
        'In a constant-cell-pressure CŪ triaxial test on fully saturated clay ($B = 1.0, \\phi\' = 30^\\circ$), isotropic consolidation starts at $\\sigma_r = 100$ kPa ($u_0 = 0$ kPa). Axial stress is increased to $\\sigma_a = 180$ kPa while cell pressure stays constant, generating excess pore pressure $\\Delta u = 60$ kPa at failure. Find Skempton\'s parameter $A$.'
      ),
      kind: 'numeric',
      expectedValue: 0.75,
      tolerance: 0.02,
      unit: '',
      inputHint: t(
        '$B = 1.0$、$\\Delta\\sigma_3 = 0$ より $A = \\Delta u / \\Delta\\sigma_1$ で算出します。',
        'With $B = 1.0$ and $\\Delta\\sigma_3 = 0$, compute $A = \\Delta u / \\Delta\\sigma_1$.'
      ),
      hint: t(
        '$\\Delta\\sigma_1 = \\sigma_a - \\sigma_r = 180 - 100 = 80$ kPa であり、$A = \\Delta u / \\Delta\\sigma_1 = 60 / 80$ となります。また有効主応力は $\\sigma\'_1 = 120$ kPa, $\\sigma\'_3 = 40$ kPa です。',
        '$\\Delta\\sigma_1 = \\sigma_a - \\sigma_r = 180 - 100 = 80$ kPa, so $A = 60 / 80$. Effective principal stresses are $\\sigma\'_1 = 120$ kPa and $\\sigma\'_3 = 40$ kPa.'
      ),
      steps: [
        {
          label: t(
            '軸応力増分 $\\Delta\\sigma_1$（側圧一定 $\\Delta\\sigma_3 = 0$）を求める',
            'Compute axial stress increment $\\Delta\\sigma_1$ (constant cell pressure $\\Delta\\sigma_3 = 0$)'
          ),
          math: '\\Delta\\sigma_1 = \\sigma_a - \\sigma_r = 180 - 100 = 80\\text{ kPa},\\qquad \\Delta\\sigma_3 = 0',
        },
        {
          label: t(
            'スケンプトンの式から係数 $A$ を算出する',
            "Calculate parameter $A$ using Skempton's equation"
          ),
          math: '\\Delta u = B[\\Delta\\sigma_3 + A(\\Delta\\sigma_1 - \\Delta\\sigma_3)] \\implies A = \\frac{\\Delta u}{\\Delta\\sigma_1} = \\frac{60}{80} = 0.75',
        },
        {
          label: t("有効主応力 $\\sigma'_1, \\sigma'_3$ を確認する", "Verify effective principal stresses $\\sigma'_1, \\sigma'_3$"),
          math: '\\sigma\'_1 = 180 - 60 = 120\\text{ kPa},\\qquad \\sigma\'_3 = 100 - 60 = 40\\text{ kPa}',
        },
      ],
      answerSummary: t(
        '$A = 0.75$（有効主応力 $\\sigma\'_1 = 120$ kPa, $\\sigma\'_3 = 40$ kPa）',
        "$A = 0.75$ (effective stresses $\\sigma'_1 = 120$ kPa, $\\sigma'_3 = 40$ kPa)"
      ),
      onApplyPreset: () =>
        applyPreset({
          testType: 'CU-bar',
          soilHistory: 'nc-loose',
          sigmaCPrimeKpa: 100,
          backPressureKpa: 0,
          phiPrimeDeg: 30,
          skemptonB: 1.0,
          skemptonAf: 0.75,
          loadPct: 100,
        }),
    },
    {
      id: 'shear-ch4-q2',
      title: t(
        '問2：非排水せん断（CŪ 試験）における過剰間隙水圧と有効応力経路',
        'Q2: Excess Pore Pressure & Effective Stress Path in CŪ Shear'
      ),
      category: t('有効応力経路とダイレイタンシー', 'Effective Stress Path & Dilatancy'),
      difficulty: 'exam',
      intentTag: 'concept',
      statement: t(
        '負のダイレイタンシー傾向を持つ緩い飽和砂（または正規圧密粘土）に対して側圧一定の非排水三軸圧縮試験（CŪ）を行うと、せん断中にどのような応答が生じるか。',
        'What response occurs during a constant-cell-pressure undrained triaxial compression test (CŪ) on contractive loose saturated sand (or normally consolidated clay)?'
      ),
      kind: 'choice',
      choices: [
        {
          id: 'a',
          label: t(
            '体積収縮が拘束されて正の過剰間隙水圧（$\\Delta u > 0$）が発生し、有効平均応力 $p\'$ が減少して有効応力経路が左上方へ曲がる',
            'Prevented contraction generates positive excess pore pressure ($\\Delta u > 0$), reducing $p\'$ and bending the effective stress path up and to the left'
          ),
        },
        {
          id: 'b',
          label: t(
            '負の過剰間隙水圧（$\\Delta u < 0$）が発生し、有効応力経路が右側へ大きく張り出す',
            'Negative excess pore pressure ($\\Delta u < 0$) develops, bending the effective stress path far to the right'
          ),
        },
        {
          id: 'c',
          label: t(
            '$\\Delta u = 0$ となり、有効応力経路は常に勾配 $\\Delta q/\\Delta p\' = 3$ の直線になる',
            '$\\Delta u = 0$ holds and the effective stress path stays a straight line with slope $\\Delta q/\\Delta p\' = 3$'
          ),
        },
        {
          id: 'd',
          label: t(
            '排水バルブを開放してビュレット水位の上昇を計測する',
            'The drainage valve is opened to record burette water level rise'
          ),
        },
      ],
      correctChoiceId: 'a',
      hint: t(
        '排水できない状態で粒子が隙間に落ち込もうとするため、間隙水が押し出されて水圧が上昇（$\\Delta u > 0$）し、有効応力が減少します。これが液状化の素因です。',
        'Because water cannot drain as grains try to collapse into voids, pore water pressure rises ($\\Delta u > 0$) and effective stress drops—the key mechanism behind liquefaction.'
      ),
      steps: [
        {
          label: t('非排水条件下でのダイレイタンシーの「裏返し」', 'Inverse effect of dilatancy under undrained conditions'),
          math: t(
            '\\text{収縮したいが排水不可 } (\\varepsilon_v = 0) \\implies \\Delta u > 0',
            '\\text{Contractive tendency, no drainage } (\\varepsilon_v = 0) \\implies \\Delta u > 0'
          ),
        },
        {
          label: t("有効平均応力 $p'$ への影響", "Effect on mean effective stress $p'$"),
          math: t(
            'p\' = p - (u_0 + \\Delta u) \\text{ が全応力より小さくなり、有効応力円が左へ移動して低い } q_f \\text{ で破壊}',
            'p\' = p - (u_0 + \\Delta u) \\text{ falls below total stress; circle shifts left, failing at lower } q_f'
          ),
        },
      ],
      answerSummary: t(
        '$\\Delta u > 0$ が発生して $p\'$ が減少し、有効応力経路が左上方へ曲がる',
        '$\\Delta u > 0$ decreases $p\'$, bending the effective stress path upward to the left'
      ),
      onApplyPreset: () =>
        applyPreset({
          testType: 'CU-bar',
          soilHistory: 'nc-loose',
          skemptonAf: 0.8,
          loadPct: 90,
        }),
    },
    {
      id: 'shear-ch4-q3',
      title: t(
        '問3：砂質土の圧密排水三軸圧縮試験（CD 試験）における破壊軸差応力 $q_f$',
        'Q3: Deviator Stress at Failure $q_f$ in a Consolidated-Drained (CD) Triaxial Test'
      ),
      category: t('CD 試験の破壊強度', 'CD Failure Strength'),
      difficulty: 'standard',
      intentTag: 'calculation',
      statement: t(
        '粘着力 $c\' = 0$ kPa、有効内部摩擦角 $\\phi\' = 30^\\circ$ の砂質土を拘束圧 $\\sigma\'_c = 120$ kPa（$u_0 = 0$ kPa）で等方圧密した後、側圧一定のまま排水条件（CD 試験、$\\Delta u = 0$）で軸圧を載荷した。破壊時の主応力差 $q_f = \\sigma\'_1 - \\sigma\'_3$（kPa）を求めよ。',
        'Cohesionless sand ($c\' = 0, \\phi\' = 30^\\circ$) is isotropically consolidated to $\\sigma\'_c = 120$ kPa ($u_0 = 0$) and sheared in a drained triaxial compression test (CD, $\\Delta u = 0$). Compute the deviator stress at failure $q_f = \\sigma\'_1 - \\sigma\'_3$ (kPa).'
      ),
      kind: 'numeric',
      expectedValue: 240,
      tolerance: 1.0,
      unit: 'kPa',
      inputHint: t('数値を入力', 'Enter a number'),
      hint: t(
        '$\\Delta\\sigma\'_3 = 0$ より $\\sigma\'_3 = 120$ kPa であり、モール・クーロンの破壊式から $q_f = \\frac{2\\sigma\'_c\\sin\\phi\'}{1 - \\sin\\phi\'}$ となります。',
        'With $\\sigma\'_3 = 120$ kPa constant, Mohr-Coulomb gives $q_f = \\frac{2\\sigma\'_c\\sin\\phi\'}{1 - \\sin\\phi\'}$.'
      ),
      steps: [
        {
          label: t('CD 破壊軸差応力の閉形式解へ数値を代入する', 'Substitute CD values into Mohr-Coulomb failure formula'),
          math: 'q_f = \\frac{2 \\times 120 \\times \\sin(30^\\circ)}{1 - \\sin(30^\\circ)} = \\frac{120}{0.5} = 240.0\\text{ kPa}\\quad (\\sigma\'_1 = 360\\text{ kPa})',
        },
      ],
      answerSummary: '$q_f = 240.0$ kPa ($\\sigma\'_1 = 360$ kPa, $\\sigma\'_3 = 120$ kPa)',
      onApplyPreset: () =>
        applyPreset({
          testType: 'CD',
          soilHistory: 'nc-loose',
          sigmaCPrimeKpa: 120,
          backPressureKpa: 0,
          phiPrimeDeg: 30,
          skemptonB: 1.0,
          skemptonAf: 0.75,
          loadPct: 100,
        }),
    },
    {
      id: 'shear-ch4-q4',
      title: t(
        '問4：CŪ 試験における過剰間隙水圧連成を考慮した破壊軸差応力 $q_f$',
        'Q4: CŪ Failure Deviator Stress $q_f$ Coupled with Skempton Pore Pressure'
      ),
      category: t('有効応力連動の破壊計算', 'Coupled Effective-Stress Failure'),
      difficulty: 'exam',
      intentTag: 'combined-application',
      statement: t(
        '飽和正規圧密土（$B = 1.0, A_f = 0.50, c\' = 0, \\phi\' = 30^\\circ$）を $\\sigma\'_c = 100$ kPa（$u_0 = 0$）に圧密した後に CŪ せん断を行った。破壊時に $\\Delta u = B A_f q_f$ が発生するときの破壊主応力差 $q_f$（kPa）を求めよ。',
        'Saturated soil ($B = 1.0, A_f = 0.50, c\' = 0, \\phi\' = 30^\\circ$) is consolidated to $\\sigma\'_c = 100$ kPa ($u_0 = 0$) and sheared undrained (CŪ) with $\\Delta u = B A_f q_f$. Compute failure deviator stress $q_f$ (kPa).'
      ),
      kind: 'numeric',
      expectedValue: 100,
      tolerance: 1.0,
      unit: 'kPa',
      inputHint: t('数値を入力', 'Enter a number'),
      hint: t(
        '有効最小主応力が $\\sigma\'_3 = \\sigma\'_c - B A_f q_f$ へ低下するため、$q_f = \\frac{2\\sigma\'_c\\sin\\phi\'}{1 + (2 B A_f - 1)\\sin\\phi\'}$ となります。',
        'Since $\\sigma\'_3 = \\sigma\'_c - B A_f q_f$, failure satisfies $q_f = \\frac{2\\sigma\'_c\\sin\\phi\'}{1 + (2 B A_f - 1)\\sin\\phi\'}$.'
      ),
      steps: [
        {
          label: t('$B = 1.0, A_f = 0.5, \\sin 30^\\circ = 0.5$ を代入して $q_f$ を解く', 'Solve for $q_f$ using $B = 1.0$, $A_f = 0.5$, $\\sin 30^\\circ = 0.5$'),
          math: 'q_f = \\frac{2 \\times 100 \\times 0.5}{1 + (2(1.0)(0.5) - 1)(0.5)} = \\frac{100}{1.0} = 100.0\\text{ kPa}\\quad (\\Delta u_f = 50\\text{ kPa})',
        },
      ],
      answerSummary: '$q_f = 100.0$ kPa ($\\Delta u_f = 50$ kPa, $\\sigma\'_3 = 50$ kPa)',
      onApplyPreset: () =>
        applyPreset({
          testType: 'CU-bar',
          soilHistory: 'nc-loose',
          sigmaCPrimeKpa: 100,
          backPressureKpa: 0,
          phiPrimeDeg: 30,
          skemptonB: 1.0,
          skemptonAf: 0.5,
          loadPct: 100,
        }),
    },
    {
      id: 'shear-ch4-q5',
      title: t(
        '問5：三軸圧縮試験（CD / CŪ / UU）の排水条件・強度の違い',
        'Q5: Contrasting Drainage Boundaries and Strength Parameters in CD / CŪ / UU Tests'
      ),
      category: t('三軸試験種類の比較', 'Triaxial Test Comparison'),
      difficulty: 'basic',
      intentTag: 'definition',
      statement: t(
        '飽和粘性土に対する4種類の三軸試験のうち代表的な3区分、圧密排水（CD）・間隙水圧測定付き圧密非排水（CŪ）・非圧密非排水（UU）の正しい特徴はどれか。',
        'Which statement accurately distinguishes the three primary saturated triaxial compression test patterns (CD, CŪ, and UU) among the four JGS test types?'
      ),
      kind: 'choice',
      choices: [
        {
          id: 'uu-phi-zero',
          label: t(
            'CD と CŪ（間隙水圧測定あり）からは有効応力強度定数 $c\', \\phi\'$ が得られ、完全飽和土の UU 試験では圧密しないため拘束圧を変えても有効応力が不変となり $\\phi_u = 0$（$q_f = 2c_u$ 一定）を示す',
            'CD and CŪ (with pore pressure) yield effective parameters $c\', \\phi\'$, whereas saturated UU allows no consolidation so effective stress stays constant across cell pressures, yielding $\\phi_u = 0$ ($q_f = 2c_u$ constant)'
          ),
        },
        {
          id: 'uu-gives-phi-prime',
          label: t(
            'UU 試験は最も短時間で行えるため、砂質土の有効内部摩擦角 $\\phi\'$ を最も正確に測定できる標準試験である',
            'Because UU is fastest, it directly measures drained effective friction angle $\\phi\'$ more accurately than CD'
          ),
        },
        {
          id: 'cd-high-pore-pressure',
          label: t(
            'CD 試験ではせん断中の排水コックを完全に閉じるため、大きな過剰間隙水圧 $\\Delta u$ が蓄積する',
            'In a CD test, the drainage valve stays tightly closed during shear, accumulating large excess pore pressure $\\Delta u$'
          ),
        },
      ],
      correctChoiceId: 'uu-phi-zero',
      hint: t(
        '「圧密するかどうか (C / U)」と「せん断時に排水するかどうか (D / U)」に加え、UU で $B = 1.0$ なら全側圧増分が水圧に受け持たれる点に着目します。',
        'Distinguish consolidation stage (C vs. U), shear drainage (D vs. U), and how $B = 1.0$ in UU puts all confining increases into pore water.'
      ),
      steps: [
        {
          label: t('3試験の有効応力・強度定数を整理する', 'Summarize effective stress and parameters across CD, CŪ, UU'),
          math: '\\text{CD/CŪ}: (c\', \\phi\'),\\qquad \\text{UU (saturated, } B=1\\text{)}: \\Delta u = \\Delta\\sigma_3 \\implies \\phi_u = 0,\\; q_f = 2c_u',
        },
      ],
      answerSummary: t(
        'CD・CŪ は有効応力パラメータ $(c\', \\phi\')$ を与え、飽和 UU 試験では圧密なしのため $\\phi_u = 0$・$q_f = 2c_u$ 一定となる',
        'CD & CŪ yield effective $(c\', \\phi\')$, while saturated UU shows $\\phi_u = 0$ with constant $q_f = 2c_u$'
      ),
    },
  ];
}

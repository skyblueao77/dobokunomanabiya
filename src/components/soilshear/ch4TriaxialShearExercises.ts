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
  ];
}

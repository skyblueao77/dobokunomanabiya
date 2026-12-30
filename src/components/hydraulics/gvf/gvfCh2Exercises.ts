import {
  classifyGvfProfile,
  type GvfClassificationInputs,
} from '../../../utils/hydraulicsGvfPhysics';
import type { Exercise } from '../../../utils/exerciseUtils';
import type { TranslateFn } from '../../../utils/i18n';
import {
  createRng,
  pickOne,
  roundTo,
  type ParametricExerciseTemplate,
} from '../../../utils/parametricEngine';

export function buildGvfCh2Exercises(
  applyPreset: (next: GvfClassificationInputs) => void,
  t: TranslateFn
): Exercise[] {
  const m1Input: GvfClassificationInputs = {
    discharge: 6,
    width: 3,
    roughness: 0.015,
    bedSlope: 0.001,
    depth: 1.8,
  };
  const m1Cls = classifyGvfProfile(m1Input);

  return [
    {
      id: 'gvf-ch2-q1',
      category: t('緩勾配水面形', 'Mild-Slope Profiles'),
      difficulty: 'basic',
      intentTag: 'concept',
      title: t(
        '問1：ダムや堰の上流に現れる背水曲線（せき上げ曲線）の分類',
        'Q1: Classification of a Backwater Curve Upstream of a Weir'
      ),
      statement: t(
        '緩勾配水路（$h_0 > h_c$）の下流に堰が設けられ、堰上流の水深が $h > h_0 > h_c$ となっているとき、水面形の分類名はどれか。',
        'On a mild-slope channel ($h_0 > h_c$), a weir raises the upstream water depth so that $h > h_0 > h_c$. Which water-surface profile forms?'
      ),
      kind: 'choice',
      choices: [
        { id: 'a', label: t('S1（急勾配のせき上げ曲線）', 'S1 (steep backwater curve)') },
        { id: 'b', label: t('M2（低下曲線・低下背水）', 'M2 (drawdown curve)') },
        { id: 'c', label: t('M3（射流のせき上げ曲線）', 'M3 (supercritical rising curve)') },
        { id: 'd', label: t('M1（せき上げ曲線・背水曲線）', 'M1 (backwater curve)') },
      ],
      correctChoiceId: 'd',
      hint: t(
        'まず $h_0$ と $h_c$ の大小関係から勾配分類（M/S/C）を決め、次に $h$ が 2 つの基準水深の上・間・下のどの領域にあるかを確認します。',
        'First classify the bed slope by comparing $h_0$ and $h_c$, then identify whether $h$ lies above, between, or below those two reference depths.'
      ),
      steps: [
        {
          label: t('1. 符号判定', '1. Sign check'),
          math: 'h > h_0 > h_c \\Rightarrow I_0 > I_e,\\ Fr < 1 \\Rightarrow \\frac{dh}{dx} > 0\\ (\\text{M1})',
        },
      ],
      answerSummary: t(
        `正解: d（M1 曲線、例：$h_0 \\approx ${roundTo(m1Cls.normalDepth!, 2)}$ m）`,
        `Correct: d (M1 profile, e.g. $h_0 \\approx ${roundTo(m1Cls.normalDepth!, 2)}$ m)`
      ),
      onApplyPreset: () => applyPreset(m1Input),
    },
    {
      id: 'gvf-ch2-q2',
      category: t('低下曲線', 'Drawdown Curve'),
      difficulty: 'standard',
      intentTag: 'concept',
      title: t(
        '問2：緩勾配水路の自由落下端直上流に現れる水面形',
        'Q2: Profile Upstream of a Free Overfall on a Mild Slope'
      ),
      statement: t(
        '緩勾配水路（$h_0 > h_c$）の下流端が自由落下となっており、$h_0 > h > h_c$ の範囲で下流へ向かって水深が低下する水面形はどれか。',
        'On a mild-slope channel ($h_0 > h_c$) ending in a free overfall, water depth decreases toward critical depth within $h_0 > h > h_c$. Which profile is this?'
      ),
      kind: 'choice',
      choices: [
        { id: 'a', label: t('M2（低下曲線）', 'M2 (drawdown curve)') },
        { id: 'b', label: t('M1（せき上げ曲線）', 'M1 (backwater curve)') },
        { id: 'c', label: t('S2（急勾配の低下曲線）', 'S2 (steep drawdown curve)') },
        { id: 'd', label: t('H3（水平水路の射流曲線）', 'H3 (horizontal supercritical curve)') },
      ],
      correctChoiceId: 'a',
      hint: t(
        '勾配分類の文字と、$h$ が $h_0$・$h_c$ の間にあるときに割り当てられる領域番号を組み合わせて考えます。',
        'Combine the slope-class letter with the zone number assigned to depths falling between $h_0$ and $h_c$.'
      ),
      steps: [
        {
          label: t('1. 符号判定', '1. Sign check'),
          math: 'h_0 > h > h_c \\Rightarrow I_0 < I_e,\\ Fr < 1 \\Rightarrow \\frac{dh}{dx} < 0\\ (\\text{M2})',
        },
      ],
      answerSummary: t('正解: a（M2 曲線）', 'Correct: a (M2 profile)'),
      onApplyPreset: () => applyPreset({ ...m1Input, depth: 0.9 }),
    },
    {
      id: 'gvf-ch2-q3',
      category: t('急勾配水面形', 'Steep-Slope Profiles'),
      difficulty: 'exam',
      intentTag: 'sign-boundary',
      title: t(
        '問3：水平水路（$I_0 = 0$）・逆勾配水路（$I_0 < 0$）で存在しない領域',
        'Q3: Missing Zone in Horizontal ($I_0 = 0$) and Adverse ($I_0 < 0$) Channels'
      ),
      statement: t(
        '水平水路（H）や逆勾配水路（A）では等流水深 $h_0$ が有限値として存在しないため、第1・2・3領域のうちどの番号の水面形が存在しないか。',
        'Because finite normal depth $h_0$ does not exist on horizontal (H) or adverse (A) slopes, which zone number is absent from their profile classifications?'
      ),
      kind: 'choice',
      choices: [
        { id: 'a', label: t('第2領域（H2・A2 は存在しない）', 'Zone 2 (H2 and A2 do not exist)') },
        { id: 'b', label: t('第1領域（H1・A1 は存在しない）', 'Zone 1 (H1 and A1 do not exist)') },
        { id: 'c', label: t('第3領域（H3・A3 は存在しない）', 'Zone 3 (H3 and A3 do not exist)') },
        { id: 'd', label: t('すべて存在する', 'All three zones exist') },
      ],
      correctChoiceId: 'b',
      hint: t(
        '等流水深 $h_0$ が無限大へ発散したとき、3つの水深領域（$h > \\max$, 中間, $h < \\min$）のうちどれが有限水深で成り立たなくなるかを確認します。',
        'Check which of the three depth zones cannot be satisfied by any finite depth when normal depth diverges ($h_0 \\to \\infty$).'
      ),
      steps: [
        {
          label: t('1. H/A 水路の領域整理', '1. Zones for H and A slopes'),
          math: 'I_0 \\le 0 \\Rightarrow \\text{only Zone 2 } (h > h_c) \\text{ and Zone 3 } (h < h_c)',
        },
      ],
      answerSummary: t(
        '正解: b（H1・A1 は存在しない）',
        'Correct: b (H1 and A1 do not exist)'
      ),
    },
  ];
}

export function buildGvfCh2ParametricTemplates(
  applyPreset: (next: GvfClassificationInputs) => void,
  t: TranslateFn
): ParametricExerciseTemplate[] {
  return [
    {
      id: 'gvf-ch2-gen',
      label: t('限界勾配 Ic 算定ドリル', 'Critical Slope Ic Drill'),
      difficulty: 'standard',
      build: (seed: number) => {
        const rng = createRng(seed);
        const B = pickOne(rng, [2, 3, 4]);
        const q = pickOne(rng, [1.5, 2.0, 2.5]);
        const Q = roundTo(B * q, 1);
        const n = pickOne(rng, [0.013, 0.015, 0.02]);
        const cls = classifyGvfProfile({
          discharge: Q,
          width: B,
          roughness: n,
          bedSlope: 0.001,
          depth: 1.5,
        });
        const ic = roundTo(cls.criticalSlope, 5);

        return {
          id: `gvf-ch2-gen-${seed}`,
          isGenerated: true,
          category: t('類題ドリル', 'Generated Drill'),
          difficulty: 'standard',
          intentTag: 'calculation',
          title: t(`類題（Seed ${seed}）：長方形水路の限界勾配 $I_c$`, `Drill (Seed ${seed}): Critical Slope $I_c$`),
          statement: t(
            `幅 $B = ${B}$ m・流量 $Q = ${Q}$ m³/s・粗度係数 $n = ${n}$ の長方形水路において、等流水深が限界水深と一致する限界勾配 $I_c$ を求めよ（$g = 9.80665$ m/s²）。`,
            `Compute the critical slope $I_c$ where normal depth equals critical depth for $B = ${B}$ m, $Q = ${Q}$ m³/s, and $n = ${n}$ ($g = 9.80665$ m/s²).`
          ),
          mathContext: 'I_c = \\frac{n^2 v_c^2}{R_c^{4/3}}',
          kind: 'numeric',
          expectedValue: ic,
          tolerance: Math.max(0.00015, ic * 0.04),
          unit: '-',
          inputHint: t('例: 0.0032', 'e.g. 0.0032'),
          hint: t(
            '$h_c$ における $v_c = q/h_c$ と $R_c = B h_c/(B + 2 h_c)$ をマニング式に代入します。',
            'Substitute $v_c = q/h_c$ and $R_c = B h_c/(B + 2 h_c)$ into Manning’s formula.'
          ),
          steps: [
            {
              label: t('1. 限界勾配の算定', '1. Evaluate critical slope'),
              math: `h_c \\approx ${roundTo(cls.criticalDepth, 3)}\\text{ m} \\Rightarrow I_c \\approx ${ic}`,
            },
          ],
          answerSummary: `$I_c \\approx ${ic}$`,
          onApplyPreset: () =>
            applyPreset({ discharge: Q, width: B, roughness: n, bedSlope: ic, depth: roundTo(cls.criticalDepth, 2) }),
        };
      },
    },
  ];
}

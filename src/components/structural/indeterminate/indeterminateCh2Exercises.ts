import {
  solveTwoSpanSlopeDeflection,
  type TwoSpanSlopeDeflectionInputs,
} from '../../../utils/indeterminateStructuresPhysics';
import type { Exercise } from '../../../utils/exerciseUtils';
import type { TranslateFn } from '../../../utils/i18n';
import {
  createRng,
  randInt,
  roundTo,
  type ParametricExerciseTemplate,
} from '../../../utils/parametricEngine';

export type IndetCh2Preset = TwoSpanSlopeDeflectionInputs;

export function buildIndetCh2Exercises(
  applyPreset: (preset: IndetCh2Preset) => void,
  t: TranslateFn
): Exercise[] {
  return [
    {
      id: 'indet-ch2-q1',
      title: t(
        '問1：対称2スパン連続梁の材端モーメント $M_{BA}$',
        'Q1: Member-End Moment $M_{BA}$ in a Symmetric 2-Span Beam'
      ),
      category: t('たわみ角法（対称条件）', 'Slope-Deflection (Symmetry)'),
      difficulty: 'basic',
      intentTag: 'calculation',
      statement: t(
        '両端 A・C が固定で等スパン $L_1 = L_2 = 6$ m・等剛性 $EI_1 = EI_2 = 12000$ kN·m² の2スパン連続梁に、両スパンとも等分布荷重 $w_1 = w_2 = 12$ kN/m が作用する（沈下なし）。時計回り正の材端モーメント規約で $M_{BA}$ (kN·m) を求めよ。',
        'A symmetric 2-span continuous beam fixed at A and C ($L_1 = L_2 = 6$ m, $EI_1 = EI_2 = 12000$ kN·m²) carries uniform loads $w_1 = w_2 = 12$ kN/m (zero settlement). Using clockwise-positive member-end moments, find $M_{BA}$ (kN·m).'
      ),
      mathContext: 'M_{BA} = 2EK_1(2\\theta_B + \\theta_A - 3R_{AB}) + C_{BA},\\quad C_{BA} = +\\frac{wL^2}{12}',
      kind: 'numeric',
      expectedValue: 36,
      tolerance: 0.15,
      unit: 'kN·m',
      inputHint: t('数値を入力', 'Enter a number'),
      hint: t(
        '完全対称のため中間支点 B は回転せず $\\theta_B = 0$ となり、固定端モーメント $C_{BA} = +wL^2/12$ がそのまま $M_{BA}$ になります。',
        'By symmetry, interior joint B cannot rotate ($\\theta_B = 0$), so $M_{BA} = C_{BA} = +wL^2/12$.'
      ),
      steps: [
        {
          label: t('対称性から節点角 $\\theta_B = 0$ を確認する', 'Confirm $\\theta_B = 0$ by symmetry'),
          math: '\\theta_A = \\theta_B = \\theta_C = 0,\\quad R_{AB} = R_{BC} = 0',
        },
        {
          label: t('固定端モーメントを計算する', 'Evaluate the fixed-end moment'),
          math: 'M_{BA} = C_{BA} = +\\frac{12 \\times 6^2}{12} = 36\\text{ kN}\\cdot\\text{m}',
        },
      ],
      answerSummary: '$M_{BA} = 36$ kN·m (CW+)',
      onApplyPreset: () =>
        applyPreset({
          span1: 6,
          span2: 6,
          ei1Knm2: 12000,
          ei2Knm2: 12000,
          endA: 'fixed',
          endC: 'fixed',
          udl1: 12,
          pointLoad1: 0,
          loadPos1: 3,
          udl2: 12,
          pointLoad2: 0,
          loadPos2: 3,
          settlementBMm: 0,
        }),
    },
    {
      id: 'indet-ch2-q2',
      title: t(
        '問2：A端固定・C端ピンの2スパン梁における中間支点Bの曲げモーメント',
        'Q2: Support-B Bending Moment (Fixed-Pinned 2-Span Beam)'
      ),
      category: t('たわみ角法（連立方程式）', 'Slope-Deflection (Joint Equations)'),
      difficulty: 'standard',
      intentTag: 'calculation',
      statement: t(
        'A端固定・C端ピン、$L_1 = L_2 = 6$ m、$EI_1 = EI_2 = 12000$ kN·m² の2スパン連続梁に $w_1 = w_2 = 14$ kN/m が作用する（沈下なし）。$M_{BA} + M_{BC} = 0$ および $M_{CB} = 0$ を解いたとき、中間支点 B のBMD値（下側引張正）$M_{\\text{BMD},B}$ (kN·m) を求めよ。',
        'A 2-span beam fixed at A and pinned at C ($L_1 = L_2 = 6$ m, $EI_1 = EI_2 = 12000$ kN·m²) carries $w_1 = w_2 = 14$ kN/m (zero settlement). Solve $M_{BA} + M_{BC} = 0$ and $M_{CB} = 0$, and find the BMD value at support B ($M_{\\text{BMD},B}$ in kN·m, tension-bottom positive).'
      ),
      mathContext: 'M_{BA} = 4EK\\theta_B + 42,\\quad M_{BC} = 3EK\\theta_B - 63 \\implies M_{\\text{BMD},B} = -M_{BA}',
      kind: 'numeric',
      expectedValue: -54,
      tolerance: 0.2,
      unit: 'kN·m',
      inputHint: t('符号を含めて入力', 'Include sign'),
      hint: t(
        'C端ピンを消去すると $M_{BC} = 3EK\\theta_B - 63$。$M_{BA} + M_{BC} = 7EK\\theta_B - 21 = 0$ より $EK\\theta_B = 3$ kN·m が得られます。',
        'Eliminating $\\theta_C$ gives $M_{BC} = 3EK\\theta_B - 63$. Solving $7EK\\theta_B - 21 = 0$ yields $EK\\theta_B = 3$ kN·m.'
      ),
      steps: [
        {
          label: t('ピン端 C を消去して支点 B のつり合いを解く', 'Condense pinned end C and solve equilibrium at B'),
          math: '7EK\\theta_B + 42 - 63 = 0 \\implies EK\\theta_B = 3\\text{ kN}\\cdot\\text{m}',
        },
        {
          label: t('材端モーメントから BMD 値（下側引張正）へ変換する', 'Convert member-end moment to tension-bottom BMD'),
          math: 'M_{BA} = 4(3) + 42 = 54\\text{ kN}\\cdot\\text{m} \\implies M_{\\text{BMD},B} = -M_{BA} = -54\\text{ kN}\\cdot\\text{m}',
        },
      ],
      answerSummary: '$M_{\\text{BMD},B} = -54$ kN·m',
      onApplyPreset: () =>
        applyPreset({
          span1: 6,
          span2: 6,
          ei1Knm2: 12000,
          ei2Knm2: 12000,
          endA: 'fixed',
          endC: 'pinned',
          udl1: 14,
          pointLoad1: 0,
          loadPos1: 3,
          udl2: 14,
          pointLoad2: 0,
          loadPos2: 3,
          settlementBMm: 0,
        }),
    },
    {
      id: 'indet-ch2-q3',
      title: t(
        '問3：A端固定・C端ピンの2スパン梁における固定端モーメント $M_{AB}$',
        'Q3: Fixed-End Moment $M_{AB}$ (CW+) in Fixed-Pinned 2-Span Beam'
      ),
      category: t('たわみ角法（材端応力）', 'Slope-Deflection (End Moments)'),
      difficulty: 'standard',
      intentTag: 'calculation',
      statement: t(
        '問2と同一条件（$L_1 = L_2 = 6$ m, A端固定, C端ピン, $w_1 = w_2 = 14$ kN/m）において、固定端 A の材端モーメント $M_{AB}$ (kN·m、時計回り正) を求めよ。',
        'Under the same conditions as Q2 ($L_1 = L_2 = 6$ m, A fixed, C pinned, $w_1 = w_2 = 14$ kN/m), find the member-end moment $M_{AB}$ (kN·m, clockwise positive).'
      ),
      mathContext: 'M_{AB} = 2EK\\theta_B + C_{AB},\\quad C_{AB} = -\\frac{wL^2}{12}',
      kind: 'numeric',
      expectedValue: -36,
      tolerance: 0.2,
      unit: 'kN·m',
      inputHint: t('符号を含めて入力', 'Include sign'),
      hint: t(
        '問2で求めた $EK\\theta_B = 3$ kN·m と $C_{AB} = -42$ kN·m を $M_{AB} = 2EK\\theta_B + C_{AB}$ に代入します。',
        'Substitute $EK\\theta_B = 3$ kN·m and $C_{AB} = -42$ kN·m into $M_{AB} = 2EK\\theta_B + C_{AB}$.'
      ),
      steps: [
        {
          label: t('たわみ角方程式に代入する', 'Substitute into the slope-deflection equation'),
          math: 'M_{AB} = 2(3) - 42 = -36\\text{ kN}\\cdot\\text{m}',
        },
      ],
      answerSummary: '$M_{AB} = -36$ kN·m (CW+)',
      onApplyPreset: () =>
        applyPreset({
          span1: 6,
          span2: 6,
          ei1Knm2: 12000,
          ei2Knm2: 12000,
          endA: 'fixed',
          endC: 'pinned',
          udl1: 14,
          pointLoad1: 0,
          loadPos1: 3,
          udl2: 14,
          pointLoad2: 0,
          loadPos2: 3,
          settlementBMm: 0,
        }),
    },
    {
      id: 'indet-ch2-q4',
      title: t(
        '問4：中間支点沈下のみによる材端モーメント $M_{AB}$',
        'Q4: Member-End Moment $M_{AB}$ from Interior Support Settlement'
      ),
      category: t('たわみ角法（支点沈下）', 'Slope-Deflection (Settlement)'),
      difficulty: 'exam',
      intentTag: 'calculation',
      statement: t(
        '無載荷（$w = 0, P = 0$）の両端固定対称2スパン梁（$L_1 = L_2 = 5$ m, $EI_1 = EI_2 = 10000$ kN·m²）で、中間支点 B が下向きに $\\delta_B = 10$ mm だけ沈下した。時計回り正規約で $M_{AB}$ (kN·m) を求めよ。',
        'An unloaded symmetric fixed-fixed 2-span beam ($L_1 = L_2 = 5$ m, $EI_1 = EI_2 = 10000$ kN·m²) undergoes a downward settlement $\\delta_B = 10$ mm at interior support B. Find $M_{AB}$ (kN·m, clockwise positive).'
      ),
      mathContext: 'R_{AB} = +\\frac{\\delta_B}{L},\\quad M_{AB} = -6EK R_{AB} = -\\frac{6EI\\delta_B}{L^2}',
      kind: 'numeric',
      expectedValue: -24,
      tolerance: 0.2,
      unit: 'kN·m',
      inputHint: t('符号を含めて入力', 'Include sign'),
      hint: t(
        '$\\delta_B = 0.01$ m より部材角 $R_{AB} = +0.002$ rad。対称なので $\\theta_B = 0$ です。',
        'With $\\delta_B = 0.01$ m, chord rotation $R_{AB} = +0.002$ rad and symmetry gives $\\theta_B = 0$.'
      ),
      steps: [
        {
          label: t('部材角と剛比を算出する', 'Compute chord rotation and stiffness'),
          math: 'R_{AB} = \\frac{0.01}{5} = 0.002\\text{ rad},\\quad EK = \\frac{10000}{5} = 2000\\text{ kN}\\cdot\\text{m}',
        },
        {
          label: t('沈下モーメントを求める', 'Evaluate the settlement moment'),
          math: 'M_{AB} = -6(2000)(0.002) = -24\\text{ kN}\\cdot\\text{m}',
        },
      ],
      answerSummary: '$M_{AB} = -24$ kN·m (CW+)',
      onApplyPreset: () =>
        applyPreset({
          span1: 5,
          span2: 5,
          ei1Knm2: 10000,
          ei2Knm2: 10000,
          endA: 'fixed',
          endC: 'fixed',
          udl1: 0,
          pointLoad1: 0,
          loadPos1: 2.5,
          udl2: 0,
          pointLoad2: 0,
          loadPos2: 2.5,
          settlementBMm: 10,
        }),
    },
  ];
}

export function buildIndetCh2ParametricTemplates(
  applyPreset: (preset: IndetCh2Preset) => void,
  t: TranslateFn
): ParametricExerciseTemplate[] {
  return [
    {
      id: 'indet-ch2-var-bmd-b',
      label: t('固定・ピン2スパン梁の支点曲げ類題', 'Fixed-Pinned 2-Span Support Moment Variant'),
      difficulty: 'standard',
      build: (seed) => {
        const rng = createRng(seed);
        const span = randInt(rng, 2, 5) * 2;
        const udl = randInt(rng, 1, 4) * 7;
        const preset: IndetCh2Preset = {
          span1: span,
          span2: span,
          ei1Knm2: 12000,
          ei2Knm2: 12000,
          endA: 'fixed',
          endC: 'pinned',
          udl1: udl,
          pointLoad1: 0,
          loadPos1: span / 2,
          udl2: udl,
          pointLoad2: 0,
          loadPos2: span / 2,
          settlementBMm: 0,
        };
        const res = solveTwoSpanSlopeDeflection(preset);
        const ans = roundTo(res.bmdB, 2);
        return {
          id: 'indet-ch2-var-bmd-b',
          isGenerated: true,
          category: t('類題（たわみ角法）', 'Variant (Slope-Deflection)'),
          difficulty: 'standard',
          intentTag: 'calculation',
          title: t(
            `類題：A端固定・C端ピン2スパン梁の中間支点曲げ（L=${span} m, w=${udl} kN/m）`,
            `Variant: Support-B BMD Moment (L=${span} m, w=${udl} kN/m)`
          ),
          statement: t(
            `A端固定・C端ピン、等スパン $L_1 = L_2 = ${span}$ m・等剛性の2スパン連続梁に全等分布荷重 $w_1 = w_2 = ${udl}$ kN/m が作用している。中間支点 B におけるBMD値 $M_{\\text{BMD},B}$ (kN·m、下側引張正) を求めよ。`,
            `A 2-span beam fixed at A and pinned at C ($L_1 = L_2 = ${span}$ m, equal $EI$) carries $w_1 = w_2 = ${udl}$ kN/m. Find the tension-bottom-positive BMD moment at support B ($M_{\\text{BMD},B}$, kN·m).`
          ),
          mathContext: `M_{\\text{BMD},B} = -M_{BA} = -\\frac{9}{84}wL^2 = -\\frac{3}{28}wL^2`,
          kind: 'numeric',
          expectedValue: ans,
          tolerance: 0.25,
          unit: 'kN·m',
          inputHint: t('符号を含めて入力', 'Include sign'),
          hint: t(
            '等スパン・等剛性の固定-ピン連続梁では $M_{BA} = \\frac{3}{28}wL^2$（CW+）、したがって BMD 値は $-\\frac{3}{28}wL^2$ になります。',
            'For equal spans and equal $EI$ with one fixed and one pinned end, $M_{BA} = \\frac{3}{28}wL^2$ (CW+), giving $M_{\\text{BMD},B} = -\\frac{3}{28}wL^2$.'
          ),
          steps: [
            {
              label: t('閉形式より中間支点モーメントを算出する', 'Compute interior support moment'),
              math: `M_{\\text{BMD},B} = -\\frac{3}{28} \\times ${udl} \\times ${span}^2 = ${ans}\\text{ kN}\\cdot\\text{m}`,
            },
          ],
          answerSummary: `$M_{\\text{BMD},B} = ${ans}$ kN·m`,
          onApplyPreset: () => applyPreset(preset),
        };
      },
    },
    {
      id: 'indet-ch2-var-settle',
      label: t('支点沈下モーメント類題', 'Support Settlement Moment Variant'),
      difficulty: 'exam',
      build: (seed) => {
        const rng = createRng(seed);
        const span = randInt(rng, 4, 8);
        const ei = randInt(rng, 2, 5) * 4000;
        const deltaMm = randInt(rng, 4, 16);
        const preset: IndetCh2Preset = {
          span1: span,
          span2: span,
          ei1Knm2: ei,
          ei2Knm2: ei,
          endA: 'fixed',
          endC: 'fixed',
          udl1: 0,
          pointLoad1: 0,
          loadPos1: span / 2,
          udl2: 0,
          pointLoad2: 0,
          loadPos2: span / 2,
          settlementBMm: deltaMm,
        };
        const res = solveTwoSpanSlopeDeflection(preset);
        const ans = roundTo(res.mAB, 2);
        return {
          id: 'indet-ch2-var-settle',
          isGenerated: true,
          category: t('類題（たわみ角法・支点沈下）', 'Variant (Settlement)'),
          difficulty: 'exam',
          intentTag: 'calculation',
          title: t(
            `類題：中間支点沈下による $M_{AB}$（L=${span} m, δB=${deltaMm} mm）`,
            `Variant: Settlement Moment $M_{AB}$ (L=${span} m, δB=${deltaMm} mm)`
          ),
          statement: t(
            `無載荷の両端固定対称2スパン梁（$L_1 = L_2 = ${span}$ m, $EI = ${ei}$ kN·m²）で中間支点 B が下向きに $\\delta_B = ${deltaMm}$ mm 沈下した。時計回り正規約で $M_{AB}$ (kN·m) を求めよ。`,
            `An unloaded symmetric fixed-fixed 2-span beam ($L_1 = L_2 = ${span}$ m, $EI = ${ei}$ kN·m²) has interior support B settle downward by $\\delta_B = ${deltaMm}$ mm. Find $M_{AB}$ (kN·m, CW+).`
          ),
          mathContext: `M_{AB} = -\\frac{6EI\\delta_B}{L^2}`,
          kind: 'numeric',
          expectedValue: ans,
          tolerance: 0.25,
          unit: 'kN·m',
          inputHint: t('符号を含めて入力', 'Include sign'),
          hint: t(
            `$\\delta_B$ を m 単位（${deltaMm / 1000} m）に換算して $-6EI\\delta_B/L^2$ に代入してください。`,
            `Convert $\\delta_B$ to meters (${deltaMm / 1000} m) and evaluate $-6EI\\delta_B/L^2$.`
          ),
          steps: [
            {
              label: t('沈下モーメント式に代入する', 'Evaluate settlement moment formula'),
              math: `M_{AB} = -\\frac{6 \\times ${ei} \\times ${deltaMm / 1000}}{${span}^2} = ${ans}\\text{ kN}\\cdot\\text{m}`,
            },
          ],
          answerSummary: `$M_{AB} = ${ans}$ kN·m (CW+)`,
          onApplyPreset: () => applyPreset(preset),
        };
      },
    },
  ];
}

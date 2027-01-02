import {
  solveMomentDistribution,
  type MomentDistributionInputs,
} from '../../../utils/indeterminateStructuresPhysics';
import type { Exercise } from '../../../utils/exerciseUtils';
import type { TranslateFn } from '../../../utils/i18n';
import {
  createRng,
  randInt,
  roundTo,
  type ParametricExerciseTemplate,
} from '../../../utils/parametricEngine';

export type IndetCh3Preset = MomentDistributionInputs;

export function buildIndetCh3Exercises(
  applyPreset: (preset: IndetCh3Preset) => void,
  t: TranslateFn
): Exercise[] {
  return [
    {
      id: 'indet-ch3-q1',
      title: t(
        '問1：修正剛比を用いた分配率 $DF_{BA}$ の算定',
        'Q1: Distribution Factor $DF_{BA}$ with Modified Stiffness'
      ),
      category: t('固定モーメント法（分配率）', 'Moment Distribution (DF)'),
      difficulty: 'basic',
      intentTag: 'calculation',
      statement: t(
        'A端固定・C端ピンの2スパン連続梁（$L_1 = L_2 = 6$ m, $EI_1 = EI_2 = 12000$ kN·m²）において、外端ピン側の剛比に修正係数 $3/4$ を適用する。節点 B における材端 BA の分配率 $DF_{BA}$ を求めよ。',
        'For a 2-span beam fixed at A and pinned at C ($L_1 = L_2 = 6$ m, $EI_1 = EI_2 = 12000$ kN·m²), apply the modified stiffness factor $3/4$ to span BC. Find the distribution factor $DF_{BA}$ at joint B.'
      ),
      mathContext: "K'_{BC} = \\frac{3}{4}K_{BC},\\quad DF_{BA} = \\frac{K_{BA}}{K_{BA} + K'_{BC}}",
      kind: 'numeric',
      expectedValue: 0.571,
      tolerance: 0.006,
      unit: '-',
      inputHint: t('小数3桁程度で入力', 'Enter to ~3 decimals'),
      hint: t(
        "$K_{BA} = K$、$K'_{BC} = 0.75K$ なので $DF_{BA} = 1 / 1.75 = 4/7$ です。",
        "With $K_{BA} = K$ and $K'_{BC} = 0.75K$, $DF_{BA} = 1 / 1.75 = 4/7$."
      ),
      steps: [
        {
          label: t('修正剛比を適用して比率を計算する', 'Apply modified stiffness and compute ratio'),
          math: 'DF_{BA} = \\frac{1}{1 + 0.75} = \\frac{4}{7} \\approx 0.571',
        },
      ],
      answerSummary: '$DF_{BA} = 4/7 \\approx 0.571$',
      onApplyPreset: () =>
        applyPreset({
          spans: [
            { length: 6, eiKnm2: 12000, udl: 12, pointLoad: 0, loadPos: 3 },
            { length: 6, eiKnm2: 12000, udl: 12, pointLoad: 0, loadPos: 3 },
          ],
          endLeft: 'fixed',
          endRight: 'pinned',
          cycles: 1,
        }),
    },
    {
      id: 'indet-ch3-q2',
      title: t(
        '問2：3スパン対称連続梁（両外端ピン）の収束モーメント $M_{BA}$',
        'Q2: Converged Moment $M_{BA}$ of a Symmetric 3-Span Beam'
      ),
      category: t('固定モーメント法（反復収束）', 'Moment Distribution (Convergence)'),
      difficulty: 'standard',
      intentTag: 'calculation',
      statement: t(
        '両外端 A・D がピンで等スパン $L_1 = L_2 = L_3 = 6$ m・等剛性 $EI = 12000$ kN·m² の3スパン連続梁に全等分布荷重 $w = 10$ kN/m が作用する。サイクル数を十分に増やした収束後の材端モーメント $M_{BA}$ (kN·m、時計回り正) を求めよ。',
        'A symmetric 3-span beam pinned at both exterior ends A and D ($L_1 = L_2 = L_3 = 6$ m, $EI = 12000$ kN·m²) carries uniform load $w = 10$ kN/m across all spans. Find the converged member-end moment $M_{BA}$ (kN·m, CW+).'
      ),
      mathContext: 'M_{\\text{BMD},B} = -\\frac{wL^2}{10} \\implies M_{BA} = +\\frac{wL^2}{10}',
      kind: 'numeric',
      expectedValue: 36,
      tolerance: 0.15,
      unit: 'kN·m',
      inputHint: t('数値を入力', 'Enter a number'),
      hint: t(
        '等スパン・等分布の3スパン両外端ピン連続梁のよく知られた厳密値は $M_{\\text{BMD},B} = -0.1wL^2$ です。材端モーメント $M_{BA}$ は時計回り正なので正値 $+0.1wL^2$ になります。',
        'For an equal 3-span beam with pinned outer ends under UDL, the exact support BMD is $-0.1wL^2$, so clockwise-positive $M_{BA} = +0.1wL^2$.'
      ),
      steps: [
        {
          label: t('8サイクル反復して厳密解と照合する', 'Iterate 8 cycles and verify with exact value'),
          math: 'M_{BA} = \\frac{10 \\times 6^2}{10} = 36\\text{ kN}\\cdot\\text{m}',
        },
      ],
      answerSummary: '$M_{BA} = 36.0$ kN·m (CW+)',
      onApplyPreset: () =>
        applyPreset({
          spans: [
            { length: 6, eiKnm2: 12000, udl: 10, pointLoad: 0, loadPos: 3 },
            { length: 6, eiKnm2: 12000, udl: 10, pointLoad: 0, loadPos: 3 },
            { length: 6, eiKnm2: 12000, udl: 10, pointLoad: 0, loadPos: 3 },
          ],
          endLeft: 'pinned',
          endRight: 'pinned',
          cycles: 8,
        }),
    },
    {
      id: 'indet-ch3-q3',
      title: t(
        '問3：第1サイクル分配直後の材端モーメント $M_{BA}$（伝達確認）',
        'Q3: Member-End Moment $M_{BA}$ After Cycle 1 Balance'
      ),
      category: t('固定モーメント法（1サイクル手計算）', 'Moment Distribution (Cycle 1)'),
      difficulty: 'standard',
      intentTag: 'calculation',
      statement: t(
        '両外端 A・D ピン、等スパン $L = 6$ m・等剛性 $EI = 12000$ kN·m² の3スパン梁に $w = 14$ kN/m が作用する。外端ピン開放後に第1サイクルの分配と伝達（$COF = +1/2$）まで終えた時点の $M_{BA}$ (kN·m、時計回り正) を求めよ。',
        'A symmetric 3-span beam pinned at A and D ($L = 6$ m, $EI = 12000$ kN·m²) carries $w = 14$ kN/m. After releasing the exterior pins and completing Cycle 1 balance and carryover ($COF = +1/2$), find $M_{BA}$ (kN·m, CW+).'
      ),
      mathContext: "C_{BA}' = 42 + 21 = 63,\\quad DF_{BA} = \\frac{3}{7},\\quad \\Delta M_B = -(63 - 42) = -21",
      kind: 'numeric',
      expectedValue: 54,
      tolerance: 0.15,
      unit: 'kN·m',
      inputHint: t('数値を入力', 'Enter a number'),
      hint: t(
        "A端ピン開放の伝達 $+21$ を受けて $C'_{BA} = 63$。B点の不つり合い $+21$ を $DF_{BA} = 3/7$ で分配するため、分配量は $-9$ kN·m です（ピン端 A からの追加伝達は 0）。",
        'Pin release at A carries $+21$ to BA giving $63$. Joint B unbalance is $+21$; distributing with $DF_{BA} = 3/7$ adds $-9$ kN·m.'
      ),
      steps: [
        {
          label: t('ピン開放後の固定端モーメントを求める', 'Update FEM after exterior pin release'),
          math: "C'_{BA} = 42 + 0.5 \\times 42 = 63,\\quad C_{BC} = -42",
        },
        {
          label: t('第1サイクルの分配を行う', 'Balance joint B in Cycle 1'),
          math: 'M_{BA}^{(1)} = 63 - 21 \\times \\frac{3}{7} = 63 - 9 = 54\\text{ kN}\\cdot\\text{m}',
        },
      ],
      answerSummary: '$M_{BA}^{(1)} = 54$ kN·m (CW+)',
      onApplyPreset: () =>
        applyPreset({
          spans: [
            { length: 6, eiKnm2: 12000, udl: 14, pointLoad: 0, loadPos: 3 },
            { length: 6, eiKnm2: 12000, udl: 14, pointLoad: 0, loadPos: 3 },
            { length: 6, eiKnm2: 12000, udl: 14, pointLoad: 0, loadPos: 3 },
          ],
          endLeft: 'pinned',
          endRight: 'pinned',
          cycles: 1,
        }),
    },
    {
      id: 'indet-ch3-q4',
      title: t(
        '問4：2スパン両端固定梁の伝達モーメント込み固定端 $M_{CB}$',
        'Q4: Fixed-End Moment $M_{CB}$ with Carryover (2-Span Fixed Beam)'
      ),
      category: t('固定モーメント法（伝達率 $1/2$）', 'Moment Distribution (Carryover)'),
      difficulty: 'exam',
      intentTag: 'calculation',
      statement: t(
        '両端 A・C 固定、$L_1 = L_2 = 6$ m・$EI_1 = EI_2 = 12000$ kN·m² の2スパン梁において、スパン AB に等分布荷重 $w_1 = 12$ kN/m、スパン BC の中央に集中荷重 $P_2 = 64$ kN が作用する。分配・伝達後の固定端モーメント $M_{CB}$ (kN·m、時計回り正) を求めよ。',
        'A 2-span beam fixed at A and C ($L_1 = L_2 = 6$ m, $EI_1 = EI_2 = 12000$ kN·m²) carries UDL $w_1 = 12$ kN/m on AB and midspan point load $P_2 = 64$ kN on BC. Find the final fixed-end moment $M_{CB}$ (kN·m, CW+).'
      ),
      mathContext: 'C_{BA} = +36,\\quad C_{BC} = -48,\\quad C_{CB} = +48,\\quad CO_{CB} = \\frac{1}{2}\\Delta M_{BC}',
      kind: 'numeric',
      expectedValue: 51,
      tolerance: 0.2,
      unit: 'kN·m',
      inputHint: t('数値を入力', 'Enter a number'),
      hint: t(
        '節点 B の不つり合いは $36 - 48 = -12$。等剛比なので $DF_{BC} = 0.5$ で分配量 $+6$、伝達率 $+1/2$ で C 端へ $+3$ が伝わります。',
        'Joint B unbalance is $36 - 48 = -12$. With $DF_{BC} = 0.5$, balance is $+6$, carrying $+3$ to fixed end C.'
      ),
      steps: [
        {
          label: t('節点 B を分配し、C 端へ半分を伝達する', 'Balance joint B and carry half to fixed end C'),
          math: '\\Delta M_{BC} = -(-12) \\times 0.5 = +6,\\quad CO_{CB} = +3',
        },
        {
          label: t('最終モーメント $M_{CB}$ を合計する', 'Sum final moment $M_{CB}$'),
          math: 'M_{CB} = 48 + 3 = 51\\text{ kN}\\cdot\\text{m}',
        },
      ],
      answerSummary: '$M_{CB} = 51$ kN·m (CW+)',
      onApplyPreset: () =>
        applyPreset({
          spans: [
            { length: 6, eiKnm2: 12000, udl: 12, pointLoad: 0, loadPos: 3 },
            { length: 6, eiKnm2: 12000, udl: 0, pointLoad: 64, loadPos: 3 },
          ],
          endLeft: 'fixed',
          endRight: 'fixed',
          cycles: 1,
        }),
    },
  ];
}

export function buildIndetCh3ParametricTemplates(
  applyPreset: (preset: IndetCh3Preset) => void,
  t: TranslateFn
): ParametricExerciseTemplate[] {
  return [
    {
      id: 'indet-ch3-var-df',
      label: t('分配率（DF）類題', 'Distribution Factor Variant'),
      difficulty: 'basic',
      build: (seed) => {
        const rng = createRng(seed);
        const l1 = randInt(rng, 4, 8);
        const l2 = randInt(rng, 4, 8);
        const ei1 = randInt(rng, 2, 4) * 4000;
        const ei2 = randInt(rng, 2, 4) * 4000;
        const rightPinned = rng() > 0.5;
        const preset: IndetCh3Preset = {
          spans: [
            { length: l1, eiKnm2: ei1, udl: 10, pointLoad: 0, loadPos: l1 / 2 },
            { length: l2, eiKnm2: ei2, udl: 10, pointLoad: 0, loadPos: l2 / 2 },
          ],
          endLeft: 'fixed',
          endRight: rightPinned ? 'pinned' : 'fixed',
          cycles: 1,
        };
        const res = solveMomentDistribution(preset);
        const ans = roundTo(res.distributionFactors[1], 3);
        const k1 = roundTo(res.stiffnessK[0], 0);
        const k2 = roundTo(res.stiffnessK[1], 0);
        const k2Sym = rightPinned ? "K'_{BC}" : 'K_{BC}';
        return {
          id: 'indet-ch3-var-df',
          isGenerated: true,
          category: t('類題（分配率）', 'Variant (Distribution Factor)'),
          difficulty: 'basic',
          intentTag: 'calculation',
          title: t(
            `類題：分配率 $DF_{BA}$（L1=${l1}, L2=${l2} m, C端${rightPinned ? 'ピン' : '固定'}）`,
            `Variant: Distribution Factor $DF_{BA}$ (L1=${l1}, L2=${l2} m, C ${rightPinned ? 'pinned' : 'fixed'})`
          ),
          statement: t(
            `A端固定・C端${rightPinned ? 'ピン' : '固定'}の2スパン梁（$L_1 = ${l1}$ m, $EI_1 = ${ei1}$ kN·m² / $L_2 = ${l2}$ m, $EI_2 = ${ei2}$ kN·m²）で、${rightPinned ? '外端ピン側に $3/4$ の修正剛比を適用したときの' : ''}節点 B における $DF_{BA}$ を求めよ。`,
            `For a 2-span beam fixed at A and ${rightPinned ? 'pinned' : 'fixed'} at C ($L_1 = ${l1}$ m, $EI_1 = ${ei1}$ kN·m²; $L_2 = ${l2}$ m, $EI_2 = ${ei2}$ kN·m²), find $DF_{BA}$ at joint B${rightPinned ? ' using the $3/4$ modified stiffness for span BC' : ''}.`
          ),
          mathContext: rightPinned
            ? "K_{BA} = EI_1/L_1,\\; K'_{BC} = \\frac{3}{4}EI_2/L_2"
            : 'K_{BA} = EI_1/L_1,\\; K_{BC} = EI_2/L_2',
          kind: 'numeric',
          expectedValue: ans,
          tolerance: 0.008,
          unit: '-',
          inputHint: t('小数3桁程度で入力', 'Enter to ~3 decimals'),
          hint: t(
            `有効剛比は $K_{BA} = ${k1}$、$${k2Sym} = ${k2}$ kN·m です。`,
            `Effective stiffnesses are $K_{BA} = ${k1}$ and $${k2Sym} = ${k2}$ kN·m.`
          ),
          steps: [
            {
              label: t('有効剛比の比から分配率を計算する', 'Compute distribution factor from stiffness ratio'),
              math: `DF_{BA} = \\frac{${k1}}{${k1} + ${k2}} = ${ans}`,
            },
          ],
          answerSummary: `$DF_{BA} = ${ans}$`,
          onApplyPreset: () => applyPreset(preset),
        };
      },
    },
    {
      id: 'indet-ch3-var-3span',
      label: t('3スパン連続梁の収束モーメント類題', '3-Span Converged Moment Variant'),
      difficulty: 'standard',
      build: (seed) => {
        const rng = createRng(seed);
        const span = randInt(rng, 4, 8);
        const udl = randInt(rng, 2, 8) * 2.5;
        const preset: IndetCh3Preset = {
          spans: [
            { length: span, eiKnm2: 12000, udl, pointLoad: 0, loadPos: span / 2 },
            { length: span, eiKnm2: 12000, udl, pointLoad: 0, loadPos: span / 2 },
            { length: span, eiKnm2: 12000, udl, pointLoad: 0, loadPos: span / 2 },
          ],
          endLeft: 'pinned',
          endRight: 'pinned',
          cycles: 8,
        };
        const res = solveMomentDistribution(preset);
        const ans = roundTo(res.exactMomentsCW[1], 2);
        return {
          id: 'indet-ch3-var-3span',
          isGenerated: true,
          category: t('類題（固定モーメント法）', 'Variant (Moment Distribution)'),
          difficulty: 'standard',
          intentTag: 'calculation',
          title: t(
            `類題：3スパン等分布梁の収束 $M_{BA}$（L=${span} m, w=${udl} kN/m）`,
            `Variant: 3-Span Converged $M_{BA}$ (L=${span} m, w=${udl} kN/m)`
          ),
          statement: t(
            `両外端ピン・等スパン $L = ${span}$ m・等剛性の3スパン連続梁に全等分布荷重 $w = ${udl}$ kN/m が作用する。収束後の材端モーメント $M_{BA}$ (kN·m、時計回り正) を求めよ。`,
            `A symmetric 3-span beam with pinned exterior ends ($L = ${span}$ m, equal $EI$) carries $w = ${udl}$ kN/m across all spans. Find the converged member-end moment $M_{BA}$ (kN·m, CW+).`
          ),
          mathContext: `M_{BA} = \\frac{wL^2}{10}`,
          kind: 'numeric',
          expectedValue: ans,
          tolerance: 0.2,
          unit: 'kN·m',
          inputHint: t('数値を入力', 'Enter a number'),
          hint: t(
            '等スパン3スパン両外端ピン連続梁では $M_{BA} = 0.1wL^2$ に収束します。',
            'An equal 3-span pinned-end beam converges to $M_{BA} = 0.1wL^2$.'
          ),
          steps: [
            {
              label: t('厳密収束値を算出する', 'Compute exact converged moment'),
              math: `M_{BA} = \\frac{${udl} \\times ${span}^2}{10} = ${ans}\\text{ kN}\\cdot\\text{m}`,
            },
          ],
          answerSummary: `$M_{BA} = ${ans}$ kN·m (CW+)`,
          onApplyPreset: () => applyPreset(preset),
        };
      },
    },
  ];
}

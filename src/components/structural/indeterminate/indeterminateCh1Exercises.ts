import {
  solveFixedFixedBeamForceMethod,
  solveProppedCantileverForceMethod,
  type IndeterminateLoadType,
} from '../../../utils/indeterminateStructuresPhysics';
import type { Exercise } from '../../../utils/exerciseUtils';
import type { TranslateFn } from '../../../utils/i18n';
import {
  createRng,
  randInt,
  roundTo,
  type ParametricExerciseTemplate,
} from '../../../utils/parametricEngine';

export interface IndetCh1Preset {
  beamType: 'propped' | 'fixed-fixed';
  span: number;
  loadType: IndeterminateLoadType;
  pointLoad: number;
  loadPosA: number;
  udl: number;
  eiKnm2: number;
  settlementBMm: number;
}

export function buildIndetCh1Exercises(
  applyPreset: (preset: IndetCh1Preset) => void,
  t: TranslateFn
): Exercise[] {
  return [
    {
      id: 'indet-ch1-q1',
      title: t(
        '問1：片持ち支持梁（等分布荷重）の支点反力 $R_B$',
        'Q1: Roller Reaction $R_B$ of a Propped Cantilever Under UDL'
      ),
      category: t('応力法（適合条件）', 'Force Method (Compatibility)'),
      difficulty: 'basic',
      intentTag: 'calculation',
      statement: t(
        'スパン $L = 6$ m の一端固定・他端ローラー支持梁に全等分布荷重 $w = 12$ kN/m が下向きに作用する（支点沈下 $\\delta_B = 0$）。ローラー支点 B を切り離して片持ち梁を基本系とし、適合条件 $\\delta_{B0} - R_B \\delta_{BB} = 0$ より反力 $R_B$ (kN、上向き正) を求めよ。',
        'A propped cantilever of span $L = 6$ m carries a downward uniform load $w = 12$ kN/m with zero support settlement ($\\delta_B = 0$). Release roller B to form a cantilever primary structure and apply $\\delta_{B0} - R_B \\delta_{BB} = 0$ to find $R_B$ (kN, upward positive).'
      ),
      mathContext: '\\delta_{B0} = \\frac{wL^4}{8EI},\\quad \\delta_{BB} = \\frac{L^3}{3EI} \\implies R_B = \\frac{3}{8}wL',
      kind: 'numeric',
      expectedValue: 27,
      tolerance: 0.1,
      unit: 'kN',
      inputHint: t('数値を入力', 'Enter a number'),
      hint: t(
        '基本系（片持ち梁）の先端たわみ $wL^4/(8EI)$ を、単位力によるたわみ $L^3/(3EI)$ で割ると $R_B = \\frac{3}{8}wL$ となります。',
        'Divide the primary cantilever tip deflection $wL^4/(8EI)$ by the flexibility $L^3/(3EI)$ to obtain $R_B = \\frac{3}{8}wL$.'
      ),
      steps: [
        {
          label: t('適合条件から $R_B$ の閉形式を導く', 'Derive the closed-form $R_B$ from compatibility'),
          math: 'R_B = \\frac{wL^4 / (8EI)}{L^3 / (3EI)} = \\frac{3}{8}wL',
        },
        {
          label: t('数値を代入する', 'Substitute the given values'),
          math: 'R_B = \\frac{3}{8} \\times 12 \\times 6 = 27\\text{ kN}',
        },
      ],
      answerSummary: '$R_B = 27$ kN',
      onApplyPreset: () =>
        applyPreset({
          beamType: 'propped',
          span: 6,
          loadType: 'udl',
          pointLoad: 0,
          loadPosA: 3,
          udl: 12,
          eiKnm2: 12000,
          settlementBMm: 0,
        }),
    },
    {
      id: 'indet-ch1-q2',
      title: t(
        '問2：片持ち支持梁（等分布荷重）の固定端曲げモーメント $M_A$',
        'Q2: Fixed-End Moment $M_A$ of a Propped Cantilever Under UDL'
      ),
      category: t('応力法（断面力）', 'Force Method (Internal Moments)'),
      difficulty: 'basic',
      intentTag: 'calculation',
      statement: t(
        '問1と同じ片持ち支持梁（$L = 6$ m, $w = 12$ kN/m, $\\delta_B = 0$）において、固定端 A の曲げモーメント $M_A$ (kN·m、下側引張正：負値が上側引張) を求めよ。',
        'For the same propped cantilever ($L = 6$ m, $w = 12$ kN/m, $\\delta_B = 0$), find the fixed-end bending moment $M_A$ (kN·m, tension-bottom positive; negative indicates hogging).'
      ),
      mathContext: 'M_A = R_B L - \\frac{wL^2}{2} = -\\frac{1}{8}wL^2',
      kind: 'numeric',
      expectedValue: -54,
      tolerance: 0.2,
      unit: 'kN·m',
      inputHint: t('符号を含めて入力', 'Include sign'),
      hint: t(
        '固定端 A は上側引張（負の曲げ）となるため、符号に注意してください。$R_B = 27$ kN を右端からのつり合いに代入すると $M_A = 27 \\times 6 - 12 \\times 36 / 2$ です。',
        'Fixed end A experiences hogging (top tension, negative). Substitute $R_B = 27$ kN into $M_A = R_B L - wL^2/2$.'
      ),
      steps: [
        {
          label: t('右端 B からのモーメントつり合いを立てる', 'Write moment equilibrium from roller end B'),
          math: 'M_A = R_B L - \\frac{wL^2}{2} = 27 \\times 6 - \\frac{12 \\times 6^2}{2}',
        },
        {
          label: t('結果を整理する', 'Simplify'),
          math: 'M_A = 162 - 216 = -54\\text{ kN}\\cdot\\text{m}',
        },
      ],
      answerSummary: '$M_A = -54$ kN·m',
      onApplyPreset: () =>
        applyPreset({
          beamType: 'propped',
          span: 6,
          loadType: 'udl',
          pointLoad: 0,
          loadPosA: 3,
          udl: 12,
          eiKnm2: 12000,
          settlementBMm: 0,
        }),
    },
    {
      id: 'indet-ch1-q3',
      title: t(
        '問3：中央集中荷重を受ける片持ち支持梁の支点反力 $R_B$',
        'Q3: Roller Reaction $R_B$ for a Midspan Point Load'
      ),
      category: t('応力法（適合条件）', 'Force Method (Compatibility)'),
      difficulty: 'standard',
      intentTag: 'calculation',
      statement: t(
        'スパン $L = 6$ m の片持ち支持梁の中央（$a = 3$ m）に下向き集中荷重 $P = 48$ kN が作用する（$\\delta_B = 0$）。ローラー支点反力 $R_B$ (kN、上向き正) を求めよ。',
        'A downward point load $P = 48$ kN acts at midspan ($a = 3$ m) of a propped cantilever ($L = 6$ m, $\\delta_B = 0$). Find roller reaction $R_B$ (kN, upward positive).'
      ),
      mathContext: '\\delta_{B0} = \\frac{Pa^2(3L - a)}{6EI} = \\frac{5PL^3}{48EI} \\implies R_B = \\frac{5}{16}P',
      kind: 'numeric',
      expectedValue: 15,
      tolerance: 0.1,
      unit: 'kN',
      inputHint: t('数値を入力', 'Enter a number'),
      hint: t(
        '中央載荷時は $a = L/2$ より $\\delta_{B0} = 5PL^3/(48EI)$。これを $\\delta_{BB} = L^3/(3EI)$ で割ると $R_B = \\frac{5}{16}P$ になります。',
        'At $a = L/2$, $\\delta_{B0} = 5PL^3/(48EI)$. Dividing by $\\delta_{BB} = L^3/(3EI)$ yields $R_B = \\frac{5}{16}P$.'
      ),
      steps: [
        {
          label: t('適合条件より比率を計算する', 'Compute the reaction ratio from compatibility'),
          math: 'R_B = \\frac{5/48}{1/3} P = \\frac{5}{16} P',
        },
        {
          label: t('数値を代入する', 'Substitute $P = 48$ kN'),
          math: 'R_B = \\frac{5}{16} \\times 48 = 15\\text{ kN}',
        },
      ],
      answerSummary: '$R_B = 15$ kN',
      onApplyPreset: () =>
        applyPreset({
          beamType: 'propped',
          span: 6,
          loadType: 'point',
          pointLoad: 48,
          loadPosA: 3,
          udl: 0,
          eiKnm2: 12000,
          settlementBMm: 0,
        }),
    },
    {
      id: 'indet-ch1-q4',
      title: t(
        '問4：両端固定梁（等分布荷重）の中央曲げモーメント $M_{\\text{mid}}$',
        'Q4: Midspan Bending Moment $M_{\\text{mid}}$ of a Fixed-Fixed Beam'
      ),
      category: t('応力法（2次不静定梁）', 'Force Method (Fixed-Fixed Beam)'),
      difficulty: 'standard',
      intentTag: 'calculation',
      statement: t(
        'スパン $L = 8$ m の両端固定梁に全等分布荷重 $w = 15$ kN/m が作用する（支点沈下なし）。単純梁を基本系とし両端曲げを不静定力としたとき、スパン中央の曲げモーメント $M_{\\text{mid}}$ (kN·m、下側引張正) を求めよ。',
        'A fixed-fixed beam of span $L = 8$ m carries a uniform load $w = 15$ kN/m (zero settlement). Using a simply supported primary beam with redundant end moments, find the midspan bending moment $M_{\\text{mid}}$ (kN·m, tension-bottom positive).'
      ),
      mathContext: 'M_A = M_B = -\\frac{wL^2}{12},\\quad M_{\\text{mid}} = \\frac{wL^2}{8} - \\frac{wL^2}{12} = \\frac{wL^2}{24}',
      kind: 'numeric',
      expectedValue: 40,
      tolerance: 0.2,
      unit: 'kN·m',
      inputHint: t('数値を入力', 'Enter a number'),
      hint: t(
        '固定端モーメントは $-wL^2/12 = -80$ kN·m。単純梁の中央モーメント $wL^2/8 = 120$ kN·m との差が中央の下側引張モーメントです。',
        'End moments are $-wL^2/12 = -80$ kN·m. Subtracting the hogging baseline from the simple-beam moment $wL^2/8 = 120$ kN·m gives $M_{\\text{mid}}$.'
      ),
      steps: [
        {
          label: t('固定端モーメントを求める', 'Evaluate the fixed-end moments'),
          math: 'M_A = M_B = -\\frac{15 \\times 8^2}{12} = -80\\text{ kN}\\cdot\\text{m}',
        },
        {
          label: t('重ね合わせで中央モーメントを求める', 'Superpose to get midspan moment'),
          math: 'M_{\\text{mid}} = \\frac{15 \\times 8^2}{24} = 40\\text{ kN}\\cdot\\text{m}',
        },
      ],
      answerSummary: '$M_{\\text{mid}} = 40$ kN·m',
      onApplyPreset: () =>
        applyPreset({
          beamType: 'fixed-fixed',
          span: 8,
          loadType: 'udl',
          pointLoad: 0,
          loadPosA: 4,
          udl: 15,
          eiKnm2: 20000,
          settlementBMm: 0,
        }),
    },
  ];
}

export function buildIndetCh1ParametricTemplates(
  applyPreset: (preset: IndetCh1Preset) => void,
  t: TranslateFn
): ParametricExerciseTemplate[] {
  return [
    {
      id: 'indet-ch1-var-propped-rb',
      label: t('片持ち支持梁の反力類題', 'Propped Cantilever Reaction Variant'),
      difficulty: 'basic',
      build: (seed) => {
        const rng = createRng(seed);
        const span = randInt(rng, 4, 10);
        const udl = randInt(rng, 2, 10) * 2;
        const res = solveProppedCantileverForceMethod({
          span,
          loadType: 'udl',
          pointLoad: 0,
          loadPosA: span / 2,
          udl,
          eiKnm2: 12000,
          settlementBMm: 0,
        });
        const ans = roundTo(res.rB, 2);
        return {
          id: 'indet-ch1-var-propped-rb',
          isGenerated: true,
          category: t('類題（応力法・片持ち支持梁）', 'Variant (Force Method)'),
          difficulty: 'basic',
          intentTag: 'calculation',
          title: t(
            `類題：片持ち支持梁の支点反力 $R_B$（L=${span} m, w=${udl} kN/m）`,
            `Variant: Propped Cantilever Reaction $R_B$ (L=${span} m, w=${udl} kN/m)`
          ),
          statement: t(
            `スパン $L = ${span}$ m の片持ち支持梁（支点沈下なし）に等分布荷重 $w = ${udl}$ kN/m が作用している。適合条件よりローラー支点 B の鉛直反力 $R_B$ (kN、上向き正) を求めよ。`,
            `A propped cantilever of span $L = ${span}$ m (zero settlement) carries a uniform load $w = ${udl}$ kN/m. Find roller reaction $R_B$ (kN, upward positive) from compatibility.`
          ),
          mathContext: `R_B = \\frac{3}{8}wL`,
          kind: 'numeric',
          expectedValue: ans,
          tolerance: 0.1,
          unit: 'kN',
          inputHint: t('数値を入力', 'Enter a number'),
          hint: t(
            '等分布荷重を受ける片持ち支持梁では $R_B = \\frac{3}{8}wL$ が成立します。',
            'Under uniform load, compatibility yields $R_B = \\frac{3}{8}wL$.'
          ),
          steps: [
            {
              label: t('適合条件の閉形式に代入する', 'Substitute into the compatibility formula'),
              math: `R_B = \\frac{3}{8} \\times ${udl} \\times ${span} = ${ans}\\text{ kN}`,
            },
          ],
          answerSummary: `$R_B = ${ans}$ kN`,
          onApplyPreset: () =>
            applyPreset({
              beamType: 'propped',
              span,
              loadType: 'udl',
              pointLoad: 0,
              loadPosA: span / 2,
              udl,
              eiKnm2: 12000,
              settlementBMm: 0,
            }),
        };
      },
    },
    {
      id: 'indet-ch1-var-fixed-ma',
      label: t('両端固定梁の固定端モーメント類題', 'Fixed-Fixed End Moment Variant'),
      difficulty: 'standard',
      build: (seed) => {
        const rng = createRng(seed);
        const span = randInt(rng, 4, 10);
        const udl = randInt(rng, 3, 9) * 2;
        const res = solveFixedFixedBeamForceMethod({
          span,
          loadType: 'udl',
          pointLoad: 0,
          loadPosA: span / 2,
          udl,
          eiKnm2: 20000,
          settlementBMm: 0,
        });
        const ans = roundTo(res.mBmdA, 2);
        return {
          id: 'indet-ch1-var-fixed-ma',
          isGenerated: true,
          category: t('類題（応力法・両端固定梁）', 'Variant (Fixed-Fixed Beam)'),
          difficulty: 'standard',
          intentTag: 'calculation',
          title: t(
            `類題：両端固定梁の固定端曲げモーメント $M_A$（L=${span} m, w=${udl} kN/m）`,
            `Variant: Fixed-End Moment $M_A$ (L=${span} m, w=${udl} kN/m)`
          ),
          statement: t(
            `スパン $L = ${span}$ m の両端固定梁（支点沈下なし）に等分布荷重 $w = ${udl}$ kN/m が作用している。下側引張正の規約で固定端 A の曲げモーメント $M_A$ (kN·m) を求めよ。`,
            `A fixed-fixed beam ($L = ${span}$ m, zero settlement) carries a uniform load $w = ${udl}$ kN/m. Find fixed-end moment $M_A$ (kN·m, tension-bottom positive).`
          ),
          mathContext: `M_A = -\\frac{wL^2}{12}`,
          kind: 'numeric',
          expectedValue: ans,
          tolerance: 0.2,
          unit: 'kN·m',
          inputHint: t('符号を含めて入力', 'Include sign'),
          hint: t(
            '固定端は上側引張となるため負値です。$-wL^2/12$ を計算してください。',
            'The fixed end is in hogging (negative). Evaluate $-wL^2/12$.'
          ),
          steps: [
            {
              label: t('両端固定梁の固定端モーメントを計算する', 'Evaluate the fixed-end moment'),
              math: `M_A = -\\frac{${udl} \\times ${span}^2}{12} = ${ans}\\text{ kN}\\cdot\\text{m}`,
            },
          ],
          answerSummary: `$M_A = ${ans}$ kN·m`,
          onApplyPreset: () =>
            applyPreset({
              beamType: 'fixed-fixed',
              span,
              loadType: 'udl',
              pointLoad: 0,
              loadPosA: span / 2,
              udl,
              eiKnm2: 20000,
              settlementBMm: 0,
            }),
        };
      },
    },
  ];
}

import {
  calculateSimplySupportedBeam,
  type BeamInputs,
} from '../../utils/civilPhysics';
import type { Exercise } from '../../utils/exerciseUtils';
import type { TranslateFn } from '../../utils/i18n';
import {
  createRng,
  pickOne,
  randInt,
  roundTo,
  type ParametricExerciseTemplate,
} from '../../utils/parametricEngine';

export function buildBeamExercises(
  applyPreset: (next: BeamInputs) => void,
  t: TranslateFn
): Exercise[] {
  return [
    {
      id: 'beam-q1',
      category: t('集中荷重の基本', 'Point Load Fundamentals'),
      difficulty: 'basic',
      intentTag: 'calculation',
      title: t(
        '問1：中央集中荷重を受ける単純梁の最大曲げモーメント',
        'Q1: Max Bending Moment Under Midspan Point Load'
      ),
      statement: t(
        'スパン $L = 6$ m の単純梁の中央（$a = 3$ m）に集中荷重 $P = 40$ kN（等分布荷重 $w = 0$）が作用している。最大曲げモーメント $M_{\\max}$（kN·m）を求めよ。',
        'A simply supported beam of span $L = 6$ m carries a center point load $P = 40$ kN at $a = 3$ m ($w = 0$). Compute the maximum bending moment $M_{\\max}$ (kN·m).'
      ),
      kind: 'numeric',
      expectedValue: 60,
      tolerance: 0.5,
      unit: 'kN·m',
      inputHint: t('例: 45', 'e.g. 45'),
      hint: t(
        '対称載荷なので支点反力は $R_A = R_B = P/2$ となり、中央断面での曲げモーメントは $M_{\\max} = PL/4$ です。',
        'By symmetry, $R_A = R_B = P/2$, so the midspan bending moment is $M_{\\max} = PL/4$.'
      ),
      steps: [
        {
          label: t('支点反力を求める', 'Compute support reactions'),
          math: 'R_A = R_B = \\frac{P}{2} = \\frac{40}{2} = 20\\text{ kN}',
        },
        {
          label: t(
            '中央断面 $x = 3$ m の曲げモーメントを計算する',
            'Compute the bending moment at midspan $x = 3$ m'
          ),
          math: 'M_{\\max} = R_A \\cdot \\frac{L}{2} = \\frac{PL}{4} = \\frac{40 \\times 6}{4} = 60\\text{ kN}\\cdot\\text{m}',
        },
      ],
      answerSummary: '$M_{\\max} = 60$ kN·m',
      onApplyPreset: () => applyPreset({ span: 6, pointLoad: 40, loadPos: 3, udl: 0 }),
    },
    {
      id: 'beam-q2',
      category: t('等分布荷重', 'Uniformly Distributed Load'),
      difficulty: 'basic',
      intentTag: 'calculation',
      title: t(
        '問2：全スパン等分布荷重を受ける単純梁の最大曲げモーメント',
        'Q2: Max Bending Moment Under Full-Span UDL'
      ),
      statement: t(
        'スパン $L = 8$ m の単純梁に全スパン等分布荷重 $w = 6$ kN/m（集中荷重 $P = 0$）が作用している。最大曲げモーメント $M_{\\max}$（kN·m）を求めよ。',
        'A simply supported beam of span $L = 8$ m carries a full-span UDL $w = 6$ kN/m ($P = 0$). Compute the maximum bending moment $M_{\\max}$ (kN·m).'
      ),
      kind: 'numeric',
      expectedValue: 48,
      tolerance: 0.5,
      unit: 'kN·m',
      inputHint: t('例: 36', 'e.g. 36'),
      hint: t(
        '等分布荷重のみの単純梁では中央（$x = L/2$）で $V = 0$ となり、$M_{\\max} = wL^2/8$ となります。',
        'Under UDL only, $V = 0$ at midspan ($x = L/2$), giving $M_{\\max} = wL^2/8$.'
      ),
      steps: [
        {
          label: t('支点反力を求める', 'Compute support reactions'),
          math: 'R_A = R_B = \\frac{wL}{2} = \\frac{6 \\times 8}{2} = 24\\text{ kN}',
        },
        {
          label: t(
            '中央断面 $x = 4$ m の曲げモーメントを求める',
            'Compute the bending moment at midspan $x = 4$ m'
          ),
          math: 'M_{\\max} = \\frac{wL^2}{8} = \\frac{6 \\times 8^2}{8} = 48\\text{ kN}\\cdot\\text{m}',
        },
      ],
      answerSummary: '$M_{\\max} = 48$ kN·m',
      onApplyPreset: () => applyPreset({ span: 8, pointLoad: 0, loadPos: 4, udl: 6 }),
    },
    {
      id: 'beam-q3',
      category: t('複合荷重・支点反力', 'Combined Loading & Reactions'),
      difficulty: 'standard',
      intentTag: 'combined-application',
      title: t(
        '問3：偏心集中荷重と等分布荷重が同時作用するときの左支点反力',
        'Q3: Left Reaction Under Combined Eccentric Point Load & UDL'
      ),
      statement: t(
        'スパン $L = 6$ m の単純梁において、左端から $a = 2$ m の位置に集中荷重 $P = 30$ kN、全スパンに等分布荷重 $w = 4$ kN/m が同時に作用している。左支点反力 $R_A$（kN）を求めよ。',
        'A simply supported beam ($L = 6$ m) carries a point load $P = 30$ kN at $a = 2$ m from the left support plus a full-span UDL $w = 4$ kN/m. Compute the left support reaction $R_A$ (kN).'
      ),
      kind: 'numeric',
      expectedValue: 32,
      tolerance: 0.2,
      unit: 'kN',
      inputHint: t('例: 25', 'e.g. 25'),
      hint: t(
        '右支点 B まわりのモーメントのつり合い $\\Sigma M_B = 0$ から $R_A = P(L - a)/L + wL/2$ を計算します。',
        'Moment equilibrium about support B ($\\Sigma M_B = 0$) gives $R_A = P(L - a)/L + wL/2$.'
      ),
      steps: [
        {
          label: t(
            '支点 B まわりのモーメントのつり合い式を立てる',
            'Write moment equilibrium about support B'
          ),
          math: 'R_A \\cdot L - P(L - a) - wL \\cdot \\frac{L}{2} = 0',
        },
        {
          label: t(
            '数値を代入して $R_A$ を求める',
            'Substitute values to compute $R_A$'
          ),
          math: 'R_A = \\frac{30 \\times (6 - 2)}{6} + \\frac{4 \\times 6}{2} = 20 + 12 = 32\\text{ kN}',
        },
      ],
      answerSummary: '$R_A = 32$ kN',
      onApplyPreset: () => applyPreset({ span: 6, pointLoad: 30, loadPos: 2, udl: 4 }),
    },
  ];
}

export function buildBeamParametricTemplates(
  applyPreset: (next: BeamInputs) => void,
  t: TranslateFn
): ParametricExerciseTemplate[] {
  return [
    {
      id: 'beam-var-mmax',
      label: t('最大曲げモーメント類題', 'Max Moment Variant'),
      difficulty: 'basic',
      build: (seed) => {
        const rng = createRng(seed);
        const span = randInt(rng, 4, 12);
        const loadPos = randInt(rng, 1, span - 1);
        const pointLoad = randInt(rng, 2, 16) * 5;
        const udl = pickOne(rng, [0, 2, 4, 6, 8, 10]);
        const res = calculateSimplySupportedBeam({ span, pointLoad, loadPos, udl });
        const ans = roundTo(res.maxMoment, 2);

        return {
          id: 'beam-var-mmax',
          isGenerated: true,
          category: t('類題（単純梁 Mmax）', 'Variant (Simple Beam Mmax)'),
          difficulty: 'basic',
          intentTag: 'calculation',
          title: t(
            `類題：単純梁（L = ${span} m, P = ${pointLoad} kN, w = ${udl} kN/m）の最大曲げモーメント`,
            `Variant: Max Bending Moment of Simply Supported Beam (L = ${span} m, P = ${pointLoad} kN)`
          ),
          statement: t(
            `スパン $L = ${span}$ m の単純梁（左端 A、右端 B）において、左端から $a = ${loadPos}$ m の位置に下向き集中荷重 $P = ${pointLoad}$ kN、全スパンに等分布荷重 $w = ${udl}$ kN/m が作用している。この梁に生じる最大曲げモーメント $M_{\\max}$ (kN·m、下側引張正) を求めよ。`,
            `A simply supported beam of span $L = ${span}$ m (A at left, B at right) carries a downward point load $P = ${pointLoad}$ kN at $a = ${loadPos}$ m and a full-span UDL $w = ${udl}$ kN/m. Find the maximum bending moment $M_{\\max}$ (kN·m, tension-side positive).`
          ),
          mathContext: `R_A = \\frac{P(L-a)}{L} + \\frac{wL}{2},\\quad V(x) = R_A - wx - P\\,u(x-a),\\quad M_{\\max} = M(x_{V=0})`,
          kind: 'numeric',
          expectedValue: ans,
          tolerance: 0.25,
          unit: 'kN·m',
          inputHint: t(`例: ${ans.toFixed(1)}`, `e.g. ${ans.toFixed(1)}`),
          hint: t(
            `まず支点反力 $R_A = ${roundTo(res.ra, 2)}$ kN を求め、せん断力図 $V(x)$ がゼロを横切る位置 $x = ${roundTo(res.maxMomentPos, 2)}$ m での曲げモーメントを計算します。`,
            `First find left reaction $R_A = ${roundTo(res.ra, 2)}$ kN, then evaluate the bending moment where shear $V(x)$ crosses zero ($x = ${roundTo(res.maxMomentPos, 2)}$ m).`
          ),
          steps: [
            {
              label: t('左支点反力 $R_A$ を求める', 'Compute left support reaction $R_A$'),
              math: `R_A = \\frac{${pointLoad}(${span} - ${loadPos})}{${span}} + \\frac{${udl} \\times ${span}}{2} = ${roundTo(res.ra, 2)}\\text{ kN}`,
            },
            {
              label: t(
                'せん断力 $V(x) = 0$ の断面で最大曲げモーメント $M_{\\max}$ を算出する',
                'Evaluate maximum bending moment at the zero-shear section'
              ),
              math: `x = ${roundTo(res.maxMomentPos, 2)}\\text{ m} \\implies M_{\\max} = ${ans}\\text{ kN}\\cdot\\text{m}`,
            },
          ],
          answerSummary: `$M_{\\max} = ${ans}$ kN·m`,
          onApplyPreset: () => applyPreset({ span, pointLoad, loadPos, udl }),
        };
      },
    },
    {
      id: 'beam-var-ra',
      label: t('支点反力類題', 'Reaction Variant'),
      difficulty: 'standard',
      build: (seed) => {
        const rng = createRng(seed + 17);
        const span = randInt(rng, 4, 12);
        const loadPos = randInt(rng, 1, span - 1);
        const pointLoad = randInt(rng, 2, 16) * 5;
        const udl = pickOne(rng, [0, 2, 4, 6, 8, 10]);
        const res = calculateSimplySupportedBeam({ span, pointLoad, loadPos, udl });
        const ans = roundTo(res.ra, 2);

        return {
          id: 'beam-var-ra',
          isGenerated: true,
          category: t('類題（単純梁 反力）', 'Variant (Beam Reaction)'),
          difficulty: 'standard',
          intentTag: 'calculation',
          title: t(
            `類題：複合荷重を受ける単純梁の左支点反力 $R_A$（a = ${loadPos} m）`,
            `Variant: Left Support Reaction $R_A$ Under Combined Loads (a = ${loadPos} m)`
          ),
          statement: t(
            `スパン $L = ${span}$ m の単純梁において、左端 A から $a = ${loadPos}$ m の位置に集中荷重 $P = ${pointLoad}$ kN、全スパンに等分布荷重 $w = ${udl}$ kN/m が作用する。右支点 B まわりのモーメントのつり合いより、左支点反力 $R_A$ (kN) を求めよ。`,
            `For a simply supported beam ($L = ${span}$ m) with point load $P = ${pointLoad}$ kN at $a = ${loadPos}$ m from left support A and full-span UDL $w = ${udl}$ kN/m, calculate the left vertical reaction $R_A$ (kN).`
          ),
          mathContext: `R_A = \\frac{P(L - a)}{L} + \\frac{wL}{2}`,
          kind: 'numeric',
          expectedValue: ans,
          tolerance: 0.15,
          unit: 'kN',
          inputHint: t(`例: ${ans.toFixed(1)}`, `e.g. ${ans.toFixed(1)}`),
          hint: t(
            '集中荷重と等分布荷重のそれぞれが支点 A に与える分担反力を重ね合わせます。',
            'Superpose the reaction contributions from the point load and the UDL.'
          ),
          steps: [
            {
              label: t('重ね合わせ式へ各値を代入する', 'Substitute values into superposition formula'),
              math: `R_A = \\frac{${pointLoad} \\times (${span} - ${loadPos})}{${span}} + \\frac{${udl} \\times ${span}}{2} = ${ans}\\text{ kN}`,
            },
          ],
          answerSummary: `$R_A = ${ans}$ kN`,
          onApplyPreset: () => applyPreset({ span, pointLoad, loadPos, udl }),
        };
      },
    },
  ];
}

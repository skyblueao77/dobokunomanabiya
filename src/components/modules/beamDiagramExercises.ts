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
    {
      id: 'beam-q4',
      title: t(
        '問4：偏心集中荷重を受ける単純梁の右支点反力 $R_B$',
        'Q4: Right Support Reaction $R_B$ for an Eccentric Point Load'
      ),
      category: t('支点反力（モーメントつり合い）', 'Support Reactions'),
      difficulty: 'basic',
      intentTag: 'calculation',
      statement: t(
        'スパン $L = 8$ m の単純梁において、左端 A から $a = 2$ m の位置に集中荷重 $P = 60$ kN が作用している（$w = 0$）。左支点 A まわりのモーメントつり合いより、右支点反力 $R_B$ (kN) を求めよ。',
        'A simply supported beam ($L = 8$ m) carries a downward point load $P = 60$ kN at $a = 2$ m from left support A ($w = 0$). Using moment equilibrium about A, find the right support reaction $R_B$ (kN).'
      ),
      mathContext: '\\sum M_A = 0 \\implies R_B L - P a = 0 \\implies R_B = \\frac{P a}{L}',
      kind: 'numeric',
      expectedValue: 15,
      tolerance: 0.1,
      unit: 'kN',
      inputHint: t('例: 15', 'e.g. 15'),
      hint: t(
        '荷重 $P$ から遠い方の支点 B には小さな反力 $P(a/L)$ が生じます。$R_A + R_B = 60$ kN の検算も使えます。',
        'The farther support B takes the smaller fraction $P(a/L)$. Verify $R_A + R_B = 60$ kN.'
      ),
      steps: [
        {
          label: t('支点 A まわりのモーメントのつり合いを立てる', 'Take moments about support A'),
          math: 'R_B = \\frac{60 \\times 2}{8} = 15.0\\text{ kN}\\quad (R_A = 45.0\\text{ kN})',
        },
      ],
      answerSummary: '$R_B = 15$ kN',
      onApplyPreset: () => applyPreset({ span: 8, pointLoad: 60, loadPos: 2, udl: 0 }),
    },
    {
      id: 'beam-q5',
      title: t(
        '問5：許容曲げモーメントから等分布荷重の上限値 $w$ を逆算する',
        'Q5: Inverse Design of Maximum Allowable UDL $w$ from Moment Capacity'
      ),
      category: t('逆算・断面設計', 'Inverse Design'),
      difficulty: 'standard',
      intentTag: 'inverse-design',
      statement: t(
        'スパン $L = 8$ m の単純梁に全スパン等分布荷重 $w$ (kN/m) のみが作用する（$P = 0$）。梁の許容曲げモーメントが $M_{\\text{allow}} = 96$ kN·m であるとき、載荷できる最大等分布荷重 $w_{\\max}$ (kN/m) を求めよ。',
        'A simply supported beam ($L = 8$ m) carries only a full-span UDL $w$ (kN/m) ($P = 0$). If the bending moment capacity is $M_{\\text{allow}} = 96$ kN·m, find the maximum allowable UDL $w_{\\max}$ (kN/m).'
      ),
      mathContext: 'M_{\\max} = \\frac{w L^2}{8} \\le M_{\\text{allow}} \\implies w_{\\max} = \\frac{8 M_{\\text{allow}}}{L^2}',
      kind: 'numeric',
      expectedValue: 12,
      tolerance: 0.1,
      unit: 'kN/m',
      inputHint: t('例: 12', 'e.g. 12'),
      hint: t(
        '等分布荷重のみの単純梁における中央最大曲げモーメント $M_{\\max} = wL^2/8$ を $w$ について解きます。',
        'Solve $M_{\\max} = wL^2/8 = M_{\\text{allow}}$ for $w$.'
      ),
      steps: [
        {
          label: t('最大曲げモーメントの公式から $w$ を逆算する', 'Invert $M_{\\max} = wL^2/8$ for $w$'),
          math: 'w_{\\max} = \\frac{8 \\times 96}{8^2} = \\frac{768}{64} = 12.0\\text{ kN/m}',
        },
      ],
      answerSummary: '$w_{\\max} = 12$ kN/m',
      onApplyPreset: () => applyPreset({ span: 8, pointLoad: 0, loadPos: 4, udl: 12 }),
    },
    {
      id: 'beam-q6',
      title: t(
        '問6：偏心集中荷重と等分布荷重の複合載荷時における最大曲げモーメント $M_{\\max}$',
        'Q6: Maximum Bending Moment $M_{\\max}$ Under Combined Eccentric & UDL Loads'
      ),
      category: t('複合荷重・極値断面', 'Combined Loading'),
      difficulty: 'exam',
      intentTag: 'combined-application',
      statement: t(
        'スパン $L = 8$ m の単純梁に、左端 A から $a = 2$ m の位置に集中荷重 $P = 40$ kN、全スパンに等分布荷重 $w = 10$ kN/m が同時に作用している。せん断力図 $V(x) = 0$ となる位置を見つけ、最大曲げモーメント $M_{\\max}$ (kN·m) を求めよ。',
        'A simply supported beam ($L = 8$ m) carries a point load $P = 40$ kN at $a = 2$ m from support A plus a full-span UDL $w = 10$ kN/m. Locate the zero-shear section ($V(x) = 0$) and find the maximum bending moment $M_{\\max}$ (kN·m).'
      ),
      mathContext: 'V(x) = R_A - wx - P\\,u(x-a) = 0,\\quad M(x) = R_A x - \\frac{wx^2}{2} - P(x-a)',
      kind: 'numeric',
      expectedValue: 125,
      tolerance: 0.5,
      unit: 'kN·m',
      inputHint: t('例: 125', 'e.g. 125'),
      hint: t(
        'まず左反力 $R_A = 40(6/8) + 10(8/2) = 70$ kN を求めます。$x = 2^+$ で $V(2^+) = 70 - 20 - 40 = +10$ kN $> 0$ なので、最大点は $x > 2$ 区間にあり $10 - 10(x-2) = 0$ より $x_0 = 3$ m となります。',
        'First compute $R_A = 40(6/8) + 10(4) = 70$ kN. At $x = 2^+$, $V(2^+) = 70 - 20 - 40 = +10$ kN $> 0$, so $V(x) = 0$ occurs at $x_0 = 3.0$ m in the right segment.'
      ),
      steps: [
        {
          label: t('左支点反力 $R_A$ とゼロせん断位置 $x_0$ を求める', 'Compute reaction $R_A$ and zero-shear location $x_0$'),
          math: 'R_A = 30 + 40 = 70\\text{ kN},\\quad V(x_0) = 70 - 10 x_0 - 40 = 0 \\implies x_0 = 3.0\\text{ m}',
        },
        {
          label: t('$x_0 = 3.0$ m における曲げモーメントを計算する', 'Evaluate bending moment at $x_0 = 3.0$ m'),
          math: 'M_{\\max} = 70(3) - \\frac{10(3^2)}{2} - 40(3 - 2) = 210 - 45 - 40 = 125.0\\text{ kN}\\cdot\\text{m}',
        },
      ],
      answerSummary: '$M_{\\max} = 125$ kN·m ($x_0 = 3.0$ m)',
      onApplyPreset: () => applyPreset({ span: 8, pointLoad: 40, loadPos: 2, udl: 10 }),
    },
    {
      id: 'beam-q7',
      title: t(
        '問7：集中荷重の右側区間におけるせん断力 $V$ の符号と大きさ',
        'Q7: Signed Shear Force $V$ in the Right Segment Past a Point Load'
      ),
      category: t('せん断力図の符号規約', 'SFD Sign Convention'),
      difficulty: 'standard',
      intentTag: 'sign-boundary',
      statement: t(
        'スパン $L = 6$ m の単純梁において、左端 A から $a = 2$ m の位置に下向き集中荷重 $P = 30$ kN が作用している（$w = 0$）。標準のせん断力符号規約に基づき、$2 < x < 6$ m 区間におけるせん断力 $V$ (kN) を符号付きで求めよ。',
        'A simply supported beam ($L = 6$ m) carries a downward point load $P = 30$ kN at $a = 2$ m ($w = 0$). Using standard shear sign conventions, compute the signed shear force $V$ (kN) in segment $2 < x < 6$ m.'
      ),
      mathContext: 'V(x) = R_A - P\\quad (a < x < L)',
      kind: 'numeric',
      expectedValue: -10,
      tolerance: 0.1,
      unit: 'kN',
      inputHint: t('負号を含めて入力（例: -10）', 'Include sign (e.g. -10)'),
      hint: t(
        '左反力 $R_A = 30 \\times (6 - 2) / 6 = 20$ kN です。$x > a$ の区間では下向き荷重 $P = 30$ kN が差し引かれ、$V = 20 - 30$ となります。',
        'Left reaction is $R_A = 30(6 - 2)/6 = 20$ kN. Past $x = a$, subtracting downward load $P = 30$ kN yields $V = 20 - 30$.'
      ),
      steps: [
        {
          label: t('左支点反力 $R_A$ を求める', 'Compute left support reaction $R_A$'),
          math: 'R_A = \\frac{30 \\times (6 - 2)}{6} = 20\\text{ kN}',
        },
        {
          label: t('右側区間 $2 < x < 6$ m のせん断力 $V$ を求める', 'Compute shear force for $2 < x < 6$ m'),
          math: 'V = R_A - P = 20 - 30 = -10\\text{ kN}',
        },
      ],
      answerSummary: '$V = -10$ kN',
      onApplyPreset: () => applyPreset({ span: 6, pointLoad: 30, loadPos: 2, udl: 0 }),
    },
    {
      id: 'beam-q8',
      title: t(
        '問8：曲げモーメント図 (BMD) の極大条件と土木工学の下側引張正規約',
        'Q8: Zero-Shear Extremum & Civil Engineering Tension-Bottom BMD Rule'
      ),
      category: t('基礎概念・符号規約', 'Core Concepts & Conventions'),
      difficulty: 'basic',
      intentTag: 'concept',
      statement: t(
        '土木工学における単純梁のせん断力図 (SFD) と曲げモーメント図 (BMD) の性質として、最も適切な記述はどれか。',
        'Which statement correctly describes the SFD–BMD relationship and drawing convention for simply supported beams in civil engineering?'
      ),
      kind: 'choice',
      choices: [
        {
          id: 'bmd-tension-bottom',
          label: t(
            'dM/dx = V の関係からせん断力がゼロを横切る点で曲げモーメントが極値をとり、土木標準では下側引張を生じる正モーメントを下側に描画する',
            'Because dM/dx = V, bending moment reaches an extremum where shear crosses zero, and civil conventions plot tension-bottom positive moments downward'
          ),
        },
        {
          id: 'bmd-always-top',
          label: t(
            '単純梁の中央では圧縮側が下縁になるため、BMD の正の値は常に上側（反たわみ方向）に描く決まりである',
            'Bottom fibers are in compression at midspan of a simple beam, so positive BMD values are always plotted upward'
          ),
        },
        {
          id: 'bmd-max-at-max-v',
          label: t(
            '曲げモーメントは常にせん断力 |V| が最大となる支点直上で最大値となる',
            'Bending moment always attains its maximum right at the support where |V| is largest'
          ),
        },
      ],
      correctChoiceId: 'bmd-tension-bottom',
      hint: t(
        '微分関係 $dM/dx = V(x)$ を思い出し、たわんだ梁の下面が伸びる（引張になる）向きを考えます。',
        'Recall $dM/dx = V(x)$ and note which fiber stretches when a simply supported beam sags downward.'
      ),
      steps: [
        {
          label: t('微分関係と土木工学の描画規約を整理する', 'Summarize differential relation and civil BMD convention'),
          math: t(
            '\\frac{dM}{dx} = V(x) = 0 \\implies M = M_{\\text{extr}},\\quad \\text{下側引張正（下向き描画）}',
            '\\frac{dM}{dx} = V(x) = 0 \\implies M = M_{\\text{extr}},\\quad \\text{tension-bottom positive (downward)}'
          ),
        },
      ],
      answerSummary: t(
        'V(x)=0 で極値となり、土木工学標準では下側引張（正値）を下側に描く',
        'Extrema occur at V(x)=0, and tension-bottom positive BMD is plotted downward'
      ),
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

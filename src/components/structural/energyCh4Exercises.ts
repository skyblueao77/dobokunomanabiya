import type { Exercise } from '../../utils/exerciseUtils';
import type { TranslateFn } from '../../utils/i18n';

export interface EnergyCh4Preset {
  span: number;
  udl: number;
  pointLoad: number;
  loadPosA?: number;
  ei: number;
  trialRb: number;
}

export function buildEnergyCh4Exercises(
  applyPreset: (preset: EnergyCh4Preset) => void,
  t: TranslateFn
): Exercise[] {
  return [
    {
      id: 'energy-ch4-q1',
      title: t(
        '問1：最小仕事の原理による1次不静定梁（一端固定・他端支持）の反力 $R_B$',
        'Q1: Propped Cantilever Roller Reaction $R_B$ via Principle of Least Work'
      ),
      category: t('最小仕事の原理', 'Principle of Least Work'),
      difficulty: 'standard',
      intentTag: 'calculation',
      statement: t(
        'スパン $L = 8$ m の一端固定（A端）・他端ローラー支持（B端）の等断面梁に、全スパン等分布荷重 $w = 12$ kN/m が作用する（$P = 0$）。不静定反力 $R_B$ を余力として最小仕事の原理 $\\frac{\\partial U}{\\partial R_B} = 0$ を解いたとき、$R_B$ (kN) はいくらか。',
        'A propped cantilever beam ($L = 8$ m, constant $EI$, fixed at A, roller at B) carries a full-span UDL $w = 12$ kN/m ($P = 0$). Using the Principle of Least Work $\\frac{\\partial U}{\\partial R_B} = 0$, find the roller reaction $R_B$ (kN).'
      ),
      mathContext: 'M(s) = R_B s - \\frac{w s^2}{2},\\quad \\frac{\\partial U}{\\partial R_B} = \\int_0^L \\frac{M(s)}{EI}\\,s\\,ds = 0 \\implies R_B = \\frac{3}{8} w L',
      kind: 'numeric',
      expectedValue: 36,
      tolerance: 0.1,
      unit: 'kN',
      inputHint: t('数値を入力', 'Enter a number'),
      hint: t(
        'B端からの距離を $s$ とおくと $M(s) = R_B s - w s^2/2$。$\\int_0^L s(R_B s - w s^2/2)\\,ds = R_B L^3/3 - wL^4/8 = 0$ より $R_B = \\frac{3}{8}wL$ となります。',
        'With distance $s$ from roller B, $M(s) = R_B s - w s^2/2$. Solving $\\int_0^L s(R_B s - w s^2/2)\\,ds = R_B L^3/3 - wL^4/8 = 0$ yields $R_B = \\frac{3}{8}wL$.'
      ),
      steps: [
        {
          label: t('最小仕事の原理（カステリアーノ第2定理で $\\delta_B = 0$）を積分する', 'Apply $\\partial U / \\partial R_B = \\delta_B = 0$'),
          math: '\\frac{1}{EI}\\left(\\frac{R_B L^3}{3} - \\frac{w L^4}{8}\\right) = 0 \\implies R_B = \\frac{3}{8} w L',
        },
        {
          label: t('数値を代入する', 'Substitute $w = 12$ kN/m and $L = 8$ m'),
          math: 'R_B = \\frac{3}{8} \\times 12 \\times 8 = 36.0\\text{ kN}',
        },
      ],
      answerSummary: '$R_B = 36.0\\text{ kN}$',
      onApplyPreset: () =>
        applyPreset({
          span: 8,
          udl: 12,
          pointLoad: 0,
          ei: 10000,
          trialRb: 36,
        }),
    },
    {
      id: 'energy-ch4-q2',
      title: t(
        '問2：中間集中荷重を受ける一端固定・他端支持梁の固定端モーメント $|M_A|$',
        'Q2: Fixed-End Moment $|M_A|$ Under Midspan Point Load'
      ),
      category: t('カステリアーノの第2定理', "Castigliano's 2nd Theorem"),
      difficulty: 'exam',
      intentTag: 'combined-application',
      statement: t(
        'スパン $L = 6$ m の一端固定（A）・他端ローラー支持（B）の梁において、スパン中央 $a = 3$ m に集中荷重 $P = 32$ kN が作用する（$w = 0$）。不静定反力 $R_B$ を求めた上で、固定端 A の曲げモーメントの大きさ $|M_A|$ (kN·m) を求めよ。',
        'A propped cantilever ($L = 6$ m, fixed at A, roller at B) carries a midspan point load $P = 32$ kN at $a = 3$ m ($w = 0$). After finding $R_B$, compute the fixed-end bending moment magnitude $|M_A|$ (kN·m).'
      ),
      mathContext: 'R_B = \\frac{5}{16} P,\\quad M_A = R_B L - P\\frac{L}{2} = -\\frac{3}{16} P L',
      kind: 'numeric',
      expectedValue: 36,
      tolerance: 0.2,
      unit: 'kN·m',
      inputHint: t('数値を入力', 'Enter a number'),
      hint: t(
        'カステリアーノの定理より $R_B = \\frac{5}{16}P = 10$ kN。したがって $M_A = 10 \\times 6 - 32 \\times 3 = -36$ kN·m です。',
        "By Castigliano's theorem, $R_B = \\frac{5}{16}P = 10$ kN. Then $M_A = 10 \\times 6 - 32 \\times 3 = -36$ kN·m."
      ),
      steps: [
        {
          label: t('最小仕事からローラー反力 $R_B$ を求める', 'Solve redundant reaction $R_B$ from Least Work'),
          math: 'R_B = \\frac{P a^2 (3L - a)}{2 L^3} = \\frac{5}{16} P = \\frac{5}{16} \\times 32 = 10.0\\text{ kN}',
        },
        {
          label: t('A端のモーメントつり合いから $|M_A|$ を求める', 'Compute fixed-end moment from equilibrium'),
          math: 'M_A = R_B L - P a = 10 \\times 6 - 32 \\times 3 = -36\\text{ kN}\\cdot\\text{m} \\implies |M_A| = 36.0\\text{ kN}\\cdot\\text{m}',
        },
      ],
      answerSummary: '$|M_A| = 36.0\\text{ kN}\\cdot\\text{m}$',
      onApplyPreset: () =>
        applyPreset({
          span: 6,
          udl: 0,
          pointLoad: 32,
          loadPosA: 3,
          ei: 10000,
          trialRb: 10,
        }),
    },
    {
      id: 'energy-ch4-q3',
      title: t(
        '問3：偏心集中荷重を受ける一端固定・他端支持梁の不静定反力 $R_B$',
        'Q3: Propped Cantilever Roller Reaction $R_B$ Under an Eccentric Point Load'
      ),
      category: t('最小仕事の原理（偏心載荷）', 'Least Work (Eccentric Load)'),
      difficulty: 'exam',
      intentTag: 'calculation',
      statement: t(
        'スパン $L = 6$ m の一端固定（A）・他端ローラー支持（B）の等断面梁において、固定端 A から $a = 4$ m の位置に下向き集中荷重 $P = 54$ kN が作用している（$w = 0$）。最小仕事の原理から得られるローラー反力 $R_B = \\frac{P a^2 (3L - a)}{2 L^3}$ (kN) を求めよ。',
        'A uniform propped cantilever ($L = 6$ m, fixed at A, roller at B) carries a downward point load $P = 54$ kN at $a = 4$ m from A ($w = 0$). Using the Principle of Least Work result $R_B = \\frac{P a^2 (3L - a)}{2 L^3}$, find $R_B$ (kN).'
      ),
      mathContext: 'R_B = \\frac{P a^2 (3L - a)}{2 L^3}',
      kind: 'numeric',
      expectedValue: 28,
      tolerance: 0.2,
      unit: 'kN',
      inputHint: t('数値を入力', 'Enter a number'),
      hint: t(
        '分子は $54 \\times 4^2 \\times (18 - 4) = 54 \\times 16 \\times 14 = 12{,}096$、分母は $2 \\times 6^3 = 432$ となり整数で割り切れます。',
        'Numerator $54 \\times 4^2 \\times (18 - 4) = 12{,}096$ divides cleanly by denominator $2 \\times 6^3 = 432$.'
      ),
      steps: [
        {
          label: t('公式へ $P=54, a=4, L=6$ を代入する', 'Substitute $P=54, a=4, L=6$ into Least Work formula'),
          math: 'R_B = \\frac{54 \\times 16 \\times 14}{2 \\times 216} = \\frac{12096}{432} = 28.0\\text{ kN}',
        },
      ],
      answerSummary: '$R_B = 28.0$ kN',
      onApplyPreset: () =>
        applyPreset({
          span: 6,
          udl: 0,
          pointLoad: 54,
          loadPosA: 4,
          ei: 10000,
          trialRb: 28,
        }),
    },
    {
      id: 'energy-ch4-q4',
      title: t(
        '問4：全ポテンシャルエネルギー停留原理による1次元ばね平衡変位 $u^*$',
        'Q4: Equilibrium Spring Displacement $u^*$ via Minimum Total Potential Energy'
      ),
      category: t('最小ポテンシャルエネルギー原理', 'Total Potential Energy'),
      difficulty: 'basic',
      intentTag: 'calculation',
      statement: t(
        'ばね定数 $k = 2500$ kN/m の線形ばねに軸力 $P = 50$ kN が作用するとき、全ポテンシャルエネルギー $\\Pi(u) = \\frac{1}{2}k u^2 - P u$ が最小となるつり合い変位 $u^*$ (mm) を求めよ。',
        'A linear spring of stiffness $k = 2500$ kN/m is pulled by force $P = 50$ kN. Find the equilibrium displacement $u^*$ (mm) minimizing the total potential energy $\\Pi(u) = \\frac{1}{2}k u^2 - P u$.'
      ),
      mathContext: '\\frac{d\\Pi}{du} = k u - P = 0 \\implies u^* = \\frac{P}{k}',
      kind: 'numeric',
      expectedValue: 20,
      tolerance: 0.1,
      unit: 'mm',
      inputHint: t('数値を入力', 'Enter a number'),
      hint: t(
        '$d\\Pi/du = 0$ より $u^* = P/k = 50 / 2500 = 0.020$ m が得られます。1000 倍して mm に換算します。',
        '$d\\Pi/du = 0$ gives $u^* = 50/2500 = 0.020$ m; multiply by 1000 for mm.'
      ),
      steps: [
        {
          label: t('停留条件から $u^*$ を求め mm 換算する', 'Differentiate $\\Pi(u)$ and convert $u^*$ to mm'),
          math: 'u^* = \\frac{50}{2500} \\times 1000 = 20.0\\text{ mm}',
        },
      ],
      answerSummary: '$u^* = 20.0$ mm',
    },
    {
      id: 'energy-ch4-q5',
      title: t(
        '問5：カステリアーノの第1定理と第2定理（最小仕事の原理）の違い',
        "Q5: Comparing Castigliano's 1st Theorem vs. 2nd Theorem (Least Work)"
      ),
      category: t('エネルギー原理の対比', 'Energy Theorems'),
      difficulty: 'standard',
      intentTag: 'concept',
      statement: t(
        'カステリアーノの第1定理と第2定理、および最小仕事の原理の位置づけについて正しい記述はどれか。',
        "Which statement correctly contrasts Castigliano's 1st Theorem, 2nd Theorem, and the Principle of Least Work?"
      ),
      kind: 'choice',
      choices: [
        {
          id: 'disp-vs-force',
          label: t(
            '第1定理は変位 $u_i$ でひずみエネルギーを偏微分して節点力（つり合い）を与え、第2定理は荷重 $P_i$ で偏微分して変位（適合条件）を与え、支点移動ゼロの不静定余力で $\\partial U/\\partial X = 0$ とするのが最小仕事の原理である',
            'The 1st Theorem differentiates $U$ wrt displacement $u_i$ to give equilibrium force $P_i$; the 2nd differentiates $U$ wrt load $P_i$ to give displacement $\\delta_i$; setting $\\partial U/\\partial X = 0$ at a rigid support yields Least Work'
          ),
        },
        {
          id: 'always-rigid',
          label: t(
            'カステリアーノの第2定理は塑性域で降伏した非線形トラスにも何の修正もなく適用できる',
            "Castigliano's 2nd Theorem using strain energy U directly applies unmodified to yielding elastoplastic structures"
          ),
        },
        {
          id: 'max-work',
          label: t(
            '真の不静定余力 X はひずみエネルギー U(X) を最大化する値として決定される',
            'The true redundant reaction X always maximizes the elastic strain energy U(X)'
          ),
        },
      ],
      correctChoiceId: 'disp-vs-force',
      hint: t(
        '第1定理の変数は「変位 $u$」、第2定理（線形弾性）の変数は「外力・余力 $P, X$」であり、真の不静定反力は $U(X)$ を最小化します。',
        '1st theorem uses displacement $u$ (equilibrium); 2nd theorem uses load $P$ / redundant $X$ (compatibility), minimizing $U(X)$ when support settlement is zero.'
      ),
      steps: [
        {
          label: t('偏微分変数と物理的意味を対照する', 'Contrast differentiation variables and physical laws'),
          math: t(
            '\\frac{\\partial U}{\\partial u_i} = P_i\\;(\\text{第1}),\\quad \\frac{\\partial U}{\\partial P_i} = \\delta_i\\;(\\text{第2}),\\quad \\frac{\\partial U}{\\partial X} = 0\\;(\\text{最小仕事})',
            '\\frac{\\partial U}{\\partial u_i} = P_i\\;(\\text{1st}),\\quad \\frac{\\partial U}{\\partial P_i} = \\delta_i\\;(\\text{2nd}),\\quad \\frac{\\partial U}{\\partial X} = 0\\;(\\text{Least Work})'
          ),
        },
      ],
      answerSummary: t(
        '第1定理は ∂U/∂u=P、第2定理は ∂U/∂P=δ、不動支点の余力で ∂U/∂X=0 と置くのが最小仕事の原理である',
        '1st Theorem gives ∂U/∂u = P; 2nd Theorem gives ∂U/∂P = δ; setting ∂U/∂X = 0 at zero-displacement redundants is Least Work'
      ),
    },
  ];
}

import type { InfluenceTarget } from '../../utils/structuralEnergyPhysics';
import type { Exercise } from '../../utils/exerciseUtils';
import type { TranslateFn } from '../../utils/i18n';

export interface EnergyCh3Preset {
  span: number;
  x1?: number;
  x2?: number;
  recP1?: number;
  recP2?: number;
  target?: InfluenceTarget;
  sectionXc?: number;
  loadPosX?: number;
  loadP1?: number;
  loadP2?: number;
  axleDist?: number;
  liveUdl?: number;
}

export function buildEnergyCh3Exercises(
  applyPreset: (preset: EnergyCh3Preset) => void,
  t: TranslateFn
): Exercise[] {
  return [
    {
      id: 'energy-ch3-q1',
      title: t(
        '問1：ベッティの相反定理を用いたたわみの算定',
        "Q1: Deflection via Betti's Reciprocal Theorem"
      ),
      category: t('相反定理', 'Reciprocal Theorem'),
      difficulty: 'basic',
      intentTag: 'calculation',
      statement: t(
        '線形弾性梁において、点 A に下向き荷重 $P_1 = 20$ kN を作用させたとき点 B の下向き変位が $\\delta_{BA} = 6.0$ mm であった。次に点 B にのみ下向き荷重 $P_2 = 30$ kN を作用させたとき、点 A に生じる下向き変位 $\\delta_{AB}$ (mm) を求めよ。',
        'On a linear elastic beam, a downward force $P_1 = 20$ kN at point A causes a downward deflection $\\delta_{BA} = 6.0$ mm at point B. When only a downward force $P_2 = 30$ kN acts at point B, find the downward deflection $\\delta_{AB}$ (mm) at point A.'
      ),
      mathContext: 'P_1 \\delta_{AB} = P_2 \\delta_{BA}',
      kind: 'numeric',
      expectedValue: 9.0,
      tolerance: 0.05,
      unit: 'mm',
      inputHint: t('数値を入力', 'Enter a number'),
      hint: t(
        'ベッティの相反定理 $P_1\\,\\delta_{AB} = P_2\\,\\delta_{BA}$ に $P_1 = 20$ kN、$P_2 = 30$ kN、$\\delta_{BA} = 6.0$ mm を代入します。',
        'Substitute $P_1 = 20$ kN, $P_2 = 30$ kN, and $\\delta_{BA} = 6.0$ mm into $P_1\\,\\delta_{AB} = P_2\\,\\delta_{BA}$.'
      ),
      steps: [
        {
          label: t('ベッティの相反定理の式を立てる', "Write Betti's reciprocal work equality"),
          math: '20 \\times \\delta_{AB} = 30 \\times 6.0',
        },
        {
          label: t('$\\delta_{AB}$ について解く', 'Solve for $\\delta_{AB}$'),
          math: '\\delta_{AB} = \\frac{30 \\times 6.0}{20} = 9.0\\text{ mm}',
        },
      ],
      answerSummary: '$\\delta_{AB} = 9.0\\text{ mm}$',
      onApplyPreset: () =>
        applyPreset({
          span: 10,
          x1: 2.5,
          x2: 7.0,
          recP1: 20,
          recP2: 30,
        }),
    },
    {
      id: 'energy-ch3-q2',
      title: t(
        '問2：曲げモーメント影響線を用いた移動荷重最大値の算定',
        'Q2: Maximum Bending Moment Using an Influence Line'
      ),
      category: t('影響線と移動荷重', 'Influence Lines'),
      difficulty: 'standard',
      intentTag: 'calculation',
      statement: t(
        'スパン $L = 10$ m の単純梁において、左端から $x_C = 4$ m の断面 C を考える。この梁上を単独集中荷重 $P = 50$ kN が移動するとき、断面 C に生じる最大曲げモーメント $M_{C,\\max}$ (kN·m) を影響線の縦距から求めよ（等分布荷重 $w = 0$）。',
        'Consider section C at $x_C = 4$ m on a simply supported beam of span $L = 10$ m. A single moving point load $P = 50$ kN crosses the span ($w = 0$). Using the influence line ordinate for $M_C$, find the maximum bending moment $M_{C,\\max}$ (kN·m).'
      ),
      mathContext: 'I_{M_C}(x_C) = \\frac{x_C (L - x_C)}{L},\\quad M_{C,\\max} = P \\cdot I_{M_C}(x_C)',
      kind: 'numeric',
      expectedValue: 120,
      tolerance: 0.5,
      unit: 'kN·m',
      inputHint: t('数値を入力', 'Enter a number'),
      hint: t(
        '$M_C$ の影響線は $x = x_C = 4$ m で頂点 $x_C(L - x_C)/L = 4 \\times 6 / 10 = 2.4$ m をとる三角形です。',
        'The influence line for $M_C$ peaks at $x = x_C = 4$ m with ordinate $x_C(L - x_C)/L = 4 \\times 6 / 10 = 2.4$ m.'
      ),
      steps: [
        {
          label: t('影響線の最大縦距を求める', 'Compute peak influence ordinate at $x = x_C$'),
          math: 'I_{M_C}(4) = \\frac{4 \\times (10 - 4)}{10} = 2.4\\text{ m}',
        },
        {
          label: t('移動集中荷重を頂点位置に載荷する', 'Place the moving load at the peak ordinate'),
          math: 'M_{C,\\max} = 50 \\times 2.4 = 120\\text{ kN}\\cdot\\text{m}',
        },
      ],
      answerSummary: '$M_{C,\\max} = 120\\text{ kN}\\cdot\\text{m}$',
      onApplyPreset: () =>
        applyPreset({
          span: 10,
          target: 'MC',
          sectionXc: 4,
          loadPosX: 4,
          loadP1: 50,
          loadP2: 0,
          liveUdl: 0,
        }),
    },
    {
      id: 'energy-ch3-q3',
      title: t(
        '問3：せん断力影響線を用いた任意位置載荷時のせん断力 $V_C$',
        'Q3: Section Shear Force $V_C$ via Shear Influence Line Ordinate'
      ),
      category: t('せん断力影響線', 'Shear Influence Lines'),
      difficulty: 'standard',
      intentTag: 'calculation',
      statement: t(
        'スパン $L = 10$ m の単純梁において、左端から $x_C = 4$ m の断面 C を考える。左端から $x = 6$ m（断面より右側）の位置に単独集中荷重 $P = 40$ kN が載荷されたとき（$w = 0$）、せん断力影響線 $I_{V_C}(x)$ を用いて断面せん断力 $V_C$ (kN) を求めよ。',
        'For section C at $x_C = 4$ m on a simple beam ($L = 10$ m), a downward load $P = 40$ kN stands at $x = 6$ m (right of C, $w = 0$). Using the shear influence line $I_{V_C}(x)$, compute $V_C$ (kN).'
      ),
      mathContext: 'I_{V_C}(x) = \\frac{L - x}{L}\\; (x > x_C),\\quad V_C = P \\cdot I_{V_C}(x)',
      kind: 'numeric',
      expectedValue: 16,
      tolerance: 0.1,
      unit: 'kN',
      inputHint: t('数値を入力', 'Enter a number'),
      hint: t(
        '荷重が断面 C より右側（$x = 6 > 4$）にあるため $V_C = R_A = (L - x)/L \\cdot P$ で正値になります。',
        'Since the load acts right of C ($x = 6 > 4$), $V_C = R_A = P(L - x)/L$ is positive.'
      ),
      steps: [
        {
          label: t('$x = 6$ m のせん断影響線縦距を計算して $P$ を掛ける', 'Evaluate shear influence ordinate at $x = 6$ m and multiply by $P$'),
          math: 'I_{V_C}(6) = \\frac{10 - 6}{10} = 0.4,\\quad V_C = 40 \\times 0.4 = 16.0\\text{ kN}',
        },
      ],
      answerSummary: '$V_C = 16.0$ kN',
      onApplyPreset: () =>
        applyPreset({
          span: 10,
          target: 'VC',
          sectionXc: 4,
          loadPosX: 6,
          loadP1: 40,
          loadP2: 0,
          liveUdl: 0,
        }),
    },
    {
      id: 'energy-ch3-q4',
      title: t(
        '問4：2軸移動荷重（連行荷重）による断面曲げモーメント $M_C$ の重ね合わせ',
        'Q4: Section Moment $M_C$ Under Two-Axle Moving Loads via Influence Line'
      ),
      category: t('影響線の重ね合わせ', 'Influence Line Superposition'),
      difficulty: 'exam',
      intentTag: 'combined-application',
      statement: t(
        'スパン $L = 10$ m の単純梁における $x_C = 4$ m の断面 C に対し、前輪 $P_1 = 40$ kN が $x_1 = 4$ m（影響線の頂点）、後輪 $P_2 = 20$ kN が $x_2 = 2$ m の位置に同時に載荷されている（$w = 0$）。曲げモーメント $M_C$ (kN·m) を影響線から求めよ。',
        'On a simple beam ($L = 10$ m) for section C at $x_C = 4$ m, front axle $P_1 = 40$ kN sits at $x_1 = 4$ m while rear axle $P_2 = 20$ kN sits at $x_2 = 2$ m ($w = 0$). Find bending moment $M_C$ (kN·m) using the influence line.'
      ),
      mathContext: '\\begin{aligned} M_C &= P_1 I_{M_C}(4) + P_2 I_{M_C}(2) \\\\ I_{M_C}(x) &= \\begin{cases} \\frac{x(L-x_C)}{L} & (x \\le x_C) \\\\ \\frac{x_C(L-x)}{L} & (x > x_C) \\end{cases} \\end{aligned}',
      kind: 'numeric',
      expectedValue: 120,
      tolerance: 0.5,
      unit: 'kN·m',
      inputHint: t('数値を入力', 'Enter a number'),
      hint: t(
        '$x = 4$ m の縦距は $2.4$ m、左半分の直線補間で $x = 2$ m の縦距はその半分 $1.2$ m となります。',
        'Ordinate at $x = 4$ m is $2.4$ m; linear interpolation to $x = 2$ m gives half that ordinate, $1.2$ m.'
      ),
      steps: [
        {
          label: t('各軸位置の影響線縦距を線形補間で求める', 'Evaluate influence ordinates at both axles'),
          math: 'I_{M_C}(4) = \\frac{4 \\times 6}{10} = 2.4\\text{ m},\\quad I_{M_C}(2) = \\frac{2 \\times 6}{10} = 1.2\\text{ m}',
        },
        {
          label: t('2軸分の寄与を足し合わせる', 'Superpose both axle contributions'),
          math: 'M_C = 40 \\times 2.4 + 20 \\times 1.2 = 96 + 24 = 120.0\\text{ kN}\\cdot\\text{m}',
        },
      ],
      answerSummary: '$M_C = 120.0$ kN·m',
      onApplyPreset: () =>
        applyPreset({
          span: 10,
          target: 'MC',
          sectionXc: 4,
          loadPosX: 4,
          loadP1: 40,
          loadP2: 20,
          axleDist: 2,
          liveUdl: 0,
        }),
    },
    {
      id: 'energy-ch3-q5',
      title: t(
        '問5：ミューラー・ブレスローの原理と影響線形状の物理的意味',
        'Q5: Physical Meaning of the Müller–Breslau Principle for Influence Lines'
      ),
      category: t('影響線の原理・概念', 'Influence Line Principles'),
      difficulty: 'basic',
      intentTag: 'concept',
      statement: t(
        '構造物のある断面力・反力 $Q$ に対する影響線の形状を求める「ミューラー・ブレスローの原理」を正しく述べたものはどれか。',
        'Which statement accurately expresses the Müller–Breslau Principle for constructing influence lines?'
      ),
      kind: 'choice',
      choices: [
        {
          id: 'unit-release-deflection',
          label: t(
            '着目する反力または断面力 Q を解放してその方向に単位変位 δ = 1 を強制したときの構造全体のたわみ曲線そのものが（符号反転を除き）Q の影響線形状に一致する',
            'Removing the constraint corresponding to Q and imposing a unit displacement in its direction produces a deflected shape proportional to the influence line for Q'
          ),
        },
        {
          id: 'fixed-load-bmd',
          label: t(
            '一定位置に全分布荷重 w を載せたときの曲げモーメント図 BMD をそのままスパンで割れば影響線になる',
            'Dividing the BMD under a stationary full-span UDL w by span L yields the influence line'
          ),
        },
        {
          id: 'statically-determinate-curved',
          label: t(
            '静定構造物の影響線は常に高次の曲線となり、不静定構造物の影響線は必ず直線折れ線になる',
            'Influence lines are always curved for statically determinate structures and piecewise straight for indeterminate ones'
          ),
        },
      ],
      correctChoiceId: 'unit-release-deflection',
      hint: t(
        'ベッティの相反定理により、単位荷重が $x$ にあるときの反力 $Q(x)$ と、$Q$ を単位変位させたときの $x$ 点の変位が等しくなります。',
        'By Betti reciprocity, reaction Q due to a unit load at x mirrors the deflection at x caused by a unit displacement at Q.'
      ),
      steps: [
        {
          label: t('静定梁では剛体移動（直線折れ線）となる点を確認する', 'Confirm rigid-body kinematics for determinate influence lines'),
          math: 'I_Q(x) = \\delta y(x) \\quad (\\text{under unit generalized displacement } \\delta_Q = 1)',
        },
      ],
      answerSummary: t(
        '着目力を解放して単位変位を与えたときのたわみ形状が影響線になる',
        'Imposing a unit displacement at the released action gives the influence line shape directly'
      ),
    },
  ];
}

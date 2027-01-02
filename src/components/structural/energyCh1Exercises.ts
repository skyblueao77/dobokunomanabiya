import {
  calculateRigidVirtualWork,
  type RigidVirtualWorkMode,
} from '../../utils/structuralEnergyPhysics';
import type { Exercise } from '../../utils/exerciseUtils';
import type { TranslateFn } from '../../utils/i18n';
import {
  createRng,
  randInt,
  roundTo,
  type ParametricExerciseTemplate,
} from '../../utils/parametricEngine';

export interface EnergyCh1Preset {
  mode: RigidVirtualWorkMode;
  span: number;
  loadP: number;
  loadPosA: number;
  sectionXc?: number;
  deltaScale: number;
}

export function buildEnergyCh1Exercises(
  applyPreset: (preset: EnergyCh1Preset) => void,
  t: TranslateFn
): Exercise[] {
  return [
    {
      id: 'energy-ch1-q1',
      title: t(
        '問1：剛体の仮想仕事による支点反力 $R_A$ の算定',
        'Q1: Support Reaction $R_A$ via Rigid-Body Virtual Work'
      ),
      category: t('仮想仕事（支点反力）', 'Virtual Work (Reactions)'),
      difficulty: 'basic',
      intentTag: 'calculation',
      statement: t(
        'スパン $L = 8$ m の単純梁において、左端 A から $a = 2$ m の位置に下向き集中荷重 $P = 40$ kN が作用する。支点 A に上向きの仮想変位 $\\delta_A = 1$ を与えて仮想仕事の原理 $\\delta W = 0$ を立てるとき、支点反力 $R_A$ (kN) を求めよ。',
        'A simply supported beam of span $L = 8$ m carries a downward point load $P = 40$ kN at $a = 2$ m from left support A. Release vertical support A with an upward virtual displacement $\\delta_A = 1$ and apply $\\delta W = 0$ to find $R_A$ (kN).'
      ),
      mathContext: '\\delta W = R_A\\,\\delta_A - P\\,\\delta y_P = 0,\\quad \\delta y_P = \\delta_A\\left(1 - \\frac{a}{L}\\right)',
      kind: 'numeric',
      expectedValue: 30,
      tolerance: 0.1,
      unit: 'kN',
      inputHint: t('数値を入力', 'Enter a number'),
      hint: t(
        '支点 B を回転中心として剛体回転させると、荷重 $P$ の位置の下向き仮想変位（上向きを正とした逆符号）は $\\delta_A (L - a)/L = 1 \\times (8 - 2)/8 = 0.75$ です。',
        'Rotating rigidly about support B gives an upward virtual displacement at $P$ of $\\delta_A (L - a)/L = 1 \\times (8 - 2)/8 = 0.75$.'
      ),
      steps: [
        {
          label: t('荷重点 $x = a$ における仮想変位を求める', 'Compute the virtual displacement at load position $x = a$'),
          math: '\\delta y_{\\text{up}}(a) = \\delta_A \\frac{L - a}{L} = 1 \\times \\frac{8 - 2}{8} = 0.75',
        },
        {
          label: t('仮想仕事式 $\\delta W = 0$ から $R_A$ を解く', 'Solve for $R_A$ from $\\delta W = 0$'),
          math: 'R_A \\cdot 1 - 40 \\times 0.75 = 0 \\implies R_A = 30\\text{ kN}',
        },
      ],
      answerSummary: '$R_A = 30$ kN',
      onApplyPreset: () =>
        applyPreset({
          mode: 'reaction',
          span: 8,
          loadP: 40,
          loadPosA: 2,
          deltaScale: 1.0,
        }),
    },
    {
      id: 'energy-ch1-q2',
      title: t(
        '問2：仮想ヒンジを用いた曲げモーメント $M_C$ の直接計算',
        'Q2: Bending Moment $M_C$ via a Virtual Hinge Mechanism'
      ),
      category: t('仮想仕事（断面力）', 'Virtual Work (Internal Forces)'),
      difficulty: 'standard',
      intentTag: 'calculation',
      statement: t(
        'スパン $L = 6$ m の単純梁の中央断面 $x_C = 3$ m に仮想ヒンジを入れ、相対角 $\\delta\\theta$ を与えた。荷重 $P = 24$ kN が $a = 2$ m の位置に下向きに作用するとき、断面 C の曲げモーメント $M_C$ (kN·m、下側引張正) を求めよ。',
        'A virtual hinge with relative rotation $\\delta\\theta$ is inserted at midspan $x_C = 3$ m of a simply supported beam ($L = 6$ m). A downward point load $P = 24$ kN acts at $a = 2$ m. Find bending moment $M_C$ (kN·m, tension-side positive).'
      ),
      mathContext: '\\delta_C = \\frac{x_C(L - x_C)}{L}\\delta\\theta,\\quad M_C\\,\\delta\\theta = P\\,\\delta y_{\\text{down}}(a)',
      kind: 'numeric',
      expectedValue: 24,
      tolerance: 0.1,
      unit: 'kN·m',
      inputHint: t('数値を入力', 'Enter a number'),
      hint: t(
        'ヒンジの垂下量 $\\delta_C = (3 \\times 3 / 6)\\delta\\theta = 1.5\\,\\delta\\theta$。荷重点 $a = 2$ m は $x_C = 3$ m までの比例配分で $\\delta y(2) = (2/3)\\delta_C = 1.0\\,\\delta\\theta$ となります。',
        'Hinge drop $\\delta_C = (3 \\times 3 / 6)\\delta\\theta = 1.5\\,\\delta\\theta$. By linear interpolation along $[0, 3]$, $\\delta y(2) = (2/3)\\delta_C = 1.0\\,\\delta\\theta$.'
      ),
      steps: [
        {
          label: t('仮想ヒンジの幾何関係から $\\delta_C$ と $\\delta y(a)$ を求める', 'Find hinge drop $\\delta_C$ and load deflection $\\delta y(a)$'),
          math: '\\delta_C = \\frac{3(6 - 3)}{6}\\delta\\theta = 1.5\\,\\delta\\theta,\\quad \\delta y(2) = \\frac{2}{3}\\delta_C = 1.0\\,\\delta\\theta',
        },
        {
          label: t('外力仕事と内力仕事のつり合いから $M_C$ を解く', 'Equate external and internal virtual work'),
          math: 'P\\,\\delta y(2) - M_C\\,\\delta\\theta = 0 \\implies M_C = 24 \\times 1.0 = 24\\text{ kN}\\cdot\\text{m}',
        },
      ],
      answerSummary: '$M_C = 24\\text{ kN}\\cdot\\text{m}$',
      onApplyPreset: () =>
        applyPreset({
          mode: 'moment',
          span: 6,
          loadP: 24,
          loadPosA: 2,
          sectionXc: 3,
          deltaScale: 1.0,
        }),
    },
    {
      id: 'energy-ch1-q3',
      title: t(
        '問3：剛体の仮想仕事（せん断切断機構）による断面せん断力 $V_C$',
        'Q3: Section Shear Force $V_C$ via Rigid-Body Shear-Release Mechanism'
      ),
      category: t('仮想仕事（せん断力）', 'Virtual Work (Shear Force)'),
      difficulty: 'basic',
      intentTag: 'calculation',
      statement: t(
        'スパン $L = 8$ m の単純梁において、左端 A から $a = 5$ m の位置に下向き集中荷重 $P = 32$ kN が作用している。着目断面 $x_C = 3$ m で平行リンク（相対せん断変位 $\\delta_V = 1$：左片上向き・右片下向き。両片の傾きが等しく $M_C$ の仕事は 0、正のせん断力 $V_C$ の仕事は $-V_C\\delta_V$）を開放するとき、仮想仕事の原理より $V_C$ (kN) を求めよ。',
        'A simply supported beam ($L = 8$ m) carries a downward load $P = 32$ kN at $a = 5$ m from A. Release shear at $x_C = 3$ m with a unit parallel-link offset $\\delta_V = 1$ (left segment upward, right segment downward, equal slopes so $M_C$ does zero work, internal shear work $-V_C\\delta_V$) to evaluate section shear $V_C$ (kN) via virtual work.'
      ),
      mathContext: 'V_C\\,\\delta_V - P\\,\\delta y(a) = 0,\\quad \\delta y(a) = \\left(1 - \\frac{a}{L}\\right)\\delta_V\\; (a > x_C)',
      kind: 'numeric',
      expectedValue: 12,
      tolerance: 0.1,
      unit: 'kN',
      inputHint: t('数値を入力', 'Enter a number'),
      hint: t(
        '平行リンクでは左片が $(x_C/L)\\delta_V$ だけ上昇し、右片が $((L - x_C)/L)\\delta_V$ だけ下降します。荷重 $P$ は切断面より右側（$a = 5 > x_C = 3$）にあるため下向きに $\\delta y(a) = ((L - a)/L)\\delta_V$ 動き、正の外力仕事 $P(L - a)/L$ が得られます。',
        'In the parallel-link mechanism the left segment rises by $(x_C/L)\\delta_V$ and the right segment drops by $((L - x_C)/L)\\delta_V$. Because $a = 5 > x_C = 3$, load $P$ moves downward by $((L-a)/L)\\delta_V$, giving $V_C = +P(L-a)/L$.'
      ),
      steps: [
        {
          label: t('右片の仮想変位 $\\delta y(5)$ を計算してつり合わせる', 'Evaluate virtual deflection at load and balance work'),
          math: '\\delta y(5) = \\frac{8 - 5}{8} = 0.375,\\quad V_C = 32 \\times 0.375 = 12.0\\text{ kN}',
        },
      ],
      answerSummary: '$V_C = 12.0$ kN',
      onApplyPreset: () =>
        applyPreset({
          mode: 'shear',
          span: 8,
          loadP: 32,
          loadPosA: 5,
          sectionXc: 3,
          deltaScale: 1.0,
        }),
    },
    {
      id: 'energy-ch1-q4',
      title: t(
        '問4：断面曲げモーメント目標値 $M_C = 72$ kN·m からの荷重 $P$ 逆算',
        'Q4: Inverse Calculation of Point Load $P$ from Hinge Moment $M_C = 72$ kN·m'
      ),
      category: t('仮想仕事（逆算）', 'Inverse Virtual Work'),
      difficulty: 'standard',
      intentTag: 'inverse-design',
      statement: t(
        'スパン $L = 10$ m の単純梁において、着目断面 $x_C = 4$ m の位置に下向き集中荷重 $P$ を載荷したとき、仮想ヒンジ法より断面曲げモーメントが $M_C = 72$ kN·m と求まった。このときの荷重 $P$ (kN) を求めよ。',
        'A simply supported beam ($L = 10$ m) carries a downward point load $P$ right at $x_C = 4$ m, inducing bending moment $M_C = 72$ kN·m. Using the virtual hinge relation, solve for $P$ (kN).'
      ),
      mathContext: '\\delta_C = \\frac{x_C (L - x_C)}{L}\\delta\\theta,\\quad M_C = P \\cdot \\frac{x_C(L - x_C)}{L}',
      kind: 'numeric',
      expectedValue: 30,
      tolerance: 0.2,
      unit: 'kN',
      inputHint: t('数値を入力', 'Enter a number'),
      hint: t(
        '仮想ヒンジのたわみ係数 $x_C(L - x_C)/L = 4\\times 6/10 = 2.4$ m/rad で $M_C = 72$ kN·m を割ります。',
        'Divide $M_C = 72$ kN·m by the virtual hinge deflection factor $x_C(L-x_C)/L = 2.4$ m/rad.'
      ),
      steps: [
        {
          label: t('仮想仕事の式を $P$ について解く', 'Invert virtual work balance for $P$'),
          math: 'P = \\frac{M_C}{x_C(L-x_C)/L} = \\frac{72}{2.4} = 30.0\\text{ kN}',
        },
      ],
      answerSummary: '$P = 30.0$ kN',
      onApplyPreset: () =>
        applyPreset({
          mode: 'moment',
          span: 10,
          loadP: 30,
          loadPosA: 4,
          sectionXc: 4,
          deltaScale: 1.0,
        }),
    },
    {
      id: 'energy-ch1-q5',
      title: t(
        '問5：剛体の仮想仕事の原理における「束縛力の仕事ゼロ」の条件',
        'Q5: Zero Work of Smooth Constraint Forces in Rigid-Body Virtual Work'
      ),
      category: t('仮想仕事の基礎概念', 'Virtual Work Foundations'),
      difficulty: 'basic',
      intentTag: 'concept',
      statement: t(
        '静定構造物の反力や断面力を求めるために「剛体の仮想仕事の原理」を適用する際、解放した着目力（例：$R_A$ や $M_C$）以外の理想的な支点・ヒンジ拘束力が仮想仕事 $\\delta W = 0$ の式に現れない理由として正しいものはどれか。',
        'When applying rigid-body virtual work to determine a released reaction ($R_A$) or internal moment ($M_C$), why do remaining ideal supports and hinges drop out of $\\delta W = 0$?'
      ),
      kind: 'choice',
      choices: [
        {
          id: 'small-load',
          label: t(
            '残りの支点反力と内力の大きさは常に外力 P に比べて無視できるほど小さいため',
            'Because remaining reactions and internal stresses are numerically negligible compared with P'
          ),
        },
        {
          id: 'orthogonal-constraints',
          label: t(
            '滑らかな支点反力は仮想変位と直交する（または固定支点の仮想変位がゼロであり、連続領域の内力は剛体変形で相殺する）ため仮想仕事が 0 となるから',
            'Ideal constraint reactions do zero virtual work because fixed supports undergo zero displacement (or smooth supports act perpendicular to allowed motion) and internal forces cancel across rigid links'
          ),
        },
        {
          id: 'only-for-cantilever',
          label: t(
            '剛体の仮想仕事の原理は静定梁に対してのみ近似式として成立する経験則であるため',
            'Because rigid-body virtual work is an empirical approximation valid only for cantilevers'
          ),
        },
      ],
      correctChoiceId: 'orthogonal-constraints',
      hint: t(
        '「仕事＝力 × 力の向きへの変位」です。ローラー支点なら水平移動だけ許され鉛直反力は垂直です。',
        'Virtual work equals force times displacement component along its line of action; ideal constraints enforce zero virtual displacement in their reaction direction.'
      ),
      steps: [
        {
          label: t('理想拘束の条件（$\\delta W_{\\text{constraint}} = 0$）を確認する', 'Confirm zero virtual work by ideal constraints'),
          math: '\\delta W = \\sum \\mathbf{F}_{\\text{ext}}\\cdot\\delta\\mathbf{r} + Q_i\\,\\delta q_i + 0 = 0',
        },
      ],
      answerSummary: t(
        '理想拘束力は許容される仮想変位方向と直交する（または変位がゼロである）ため仕事がゼロとなる',
        'Ideal constraint forces act perpendicular to virtual displacements (or on zero-displacement supports), performing zero virtual work'
      ),
    },
  ];
}

export function buildEnergyCh1ParametricTemplates(
  applyPreset: (preset: EnergyCh1Preset) => void,
  t: TranslateFn
): ParametricExerciseTemplate[] {
  return [
    {
      id: 'energy-ch1-var-moment',
      label: t('仮想仕事曲げモーメント類題', 'Virtual Work Moment Variant'),
      difficulty: 'standard',
      build: (seed) => {
        const rng = createRng(seed);
        const span = randInt(rng, 4, 10);
        const sectionXc = randInt(rng, 1, span - 1);
        const loadPosA = randInt(rng, 1, span - 1);
        const loadP = randInt(rng, 2, 10) * 6;
        const res = calculateRigidVirtualWork({
          mode: 'moment',
          span,
          loadP,
          loadPosA,
          sectionXc,
          deltaScale: 1.0,
        });
        const ans = roundTo(res.generalizedForce, 2);
        const deltaHinge = roundTo((sectionXc * (span - sectionXc)) / span, 3);
        const deltaLoad =
          loadPosA <= sectionXc
            ? roundTo((loadPosA / sectionXc) * deltaHinge, 3)
            : roundTo(((span - loadPosA) / (span - sectionXc)) * deltaHinge, 3);

        return {
          id: 'energy-ch1-var-moment',
          isGenerated: true,
          category: t('類題（剛体仮想仕事法）', 'Variant (Rigid Virtual Work)'),
          difficulty: 'standard',
          intentTag: 'calculation',
          title: t(
            `類題：仮想ヒンジ法による断面曲げモーメント $M_C$（L=${span} m, xC=${sectionXc} m）`,
            `Variant: Section Moment $M_C$ via Virtual Hinge (L=${span} m, xC=${sectionXc} m)`
          ),
          statement: t(
            `スパン $L = ${span}$ m の単純梁において、左端 A から $a = ${loadPosA}$ m の位置に下向き集中荷重 $P = ${loadP}$ kN が作用している。着目断面 $x_C = ${sectionXc}$ m に仮想ヒンジと単位相対回転角 $\\delta\\theta = 1$ を与えたとき、下側引張正の曲げモーメント $M_C$ (kN·m) を求めよ。`,
            `A simply supported beam ($L = ${span}$ m) carries a downward load $P = ${loadP}$ kN at $a = ${loadPosA}$ m from support A. Insert a virtual hinge at $x_C = ${sectionXc}$ m with unit relative rotation $\\delta\\theta = 1$ and find the sagging (tension-bottom positive) bending moment $M_C$ (kN·m).`
          ),
          mathContext: `\\delta_C = \\frac{x_C(L - x_C)}{L}\\delta\\theta,\\quad M_C\\,\\delta\\theta = P\\,\\delta y(a)`,
          kind: 'numeric',
          expectedValue: ans,
          tolerance: 0.2,
          unit: 'kN·m',
          inputHint: t('数値を入力', 'Enter a number'),
          hint: t(
            `ヒンジ点 C の垂下量は $\\delta_C = x_C(L-x_C)/L = ${deltaHinge}$ m/rad、荷重点の仮想変位は比例配分で $\\delta y(a) = ${deltaLoad}$ m/rad です。`,
            `Hinge drop is $\\delta_C = x_C(L-x_C)/L = ${deltaHinge}$ m/rad, and linear interpolation gives load displacement $\\delta y(a) = ${deltaLoad}$ m/rad.`
          ),
          steps: [
            {
              label: t('仮想ヒンジ垂下量と荷重点の仮想変位を求める', 'Evaluate hinge drop and load-point virtual deflection'),
              math: `\\delta_C = \\frac{${sectionXc}(${span} - ${sectionXc})}{${span}} = ${deltaHinge},\\quad \\delta y(${loadPosA}) = ${deltaLoad}`,
            },
            {
              label: t('仮想仕事のつり合い $M_C = P\\,\\delta y(a)$ を計算する', 'Apply virtual work balance $M_C = P\\,\\delta y(a)$'),
              math: `M_C = ${loadP} \\times ${deltaLoad} = ${ans}\\text{ kN}\\cdot\\text{m}`,
            },
          ],
          answerSummary: `$M_C = ${ans}$ kN·m`,
          onApplyPreset: () =>
            applyPreset({
              mode: 'moment',
              span,
              loadP,
              loadPosA,
              sectionXc,
              deltaScale: 1.0,
            }),
        };
      },
    },
  ];
}


import type { Exercise } from '../../utils/exerciseUtils';
import type { TranslateFn } from '../../utils/i18n';
import { calculateMohrCircle, type MohrInputs } from '../../utils/mohrPhysics';
import {
  createRng,
  pickOne,
  randInt,
  roundTo,
  type ParametricExerciseTemplate,
} from '../../utils/parametricEngine';

export function buildMohrExercises(
  onLoadPreset: (preset: Partial<MohrInputs>) => void,
  t: TranslateFn
): Exercise[] {
  return [
    {
      id: 'mohr-q1',
      category: t('基本の応力計算', 'Basic Stress Transformation'),
      difficulty: 'basic',
      intentTag: 'calculation',
      title: t(
        '問1：主応力から任意面の垂直応力・せん断応力を求める',
        'Q1: Normal & Shear Stress on an Inclined Plane'
      ),
      statement: t(
        'ある土要素に最大主応力 $\\sigma_1 = 220$ kPa、最小主応力 $\\sigma_3 = 100$ kPa が作用している。最大主応力面（水平面）から反時計回りに $\\theta = 30^\\circ$ 傾いた面における垂直応力 $\\sigma_\\theta$（kPa）を求めよ（せん断応力 $\\tau_\\theta$ も解説で確認しよう）。',
        'A soil element is subjected to major principal stress $\\sigma_1 = 220$ kPa and minor principal stress $\\sigma_3 = 100$ kPa (compression positive). Compute the normal stress $\\sigma_\\theta$ (kPa) on a plane inclined counterclockwise by $\\theta = 30^\\circ$ from the major principal plane, and verify $\\tau_\\theta$ in the solution.'
      ),
      kind: 'numeric',
      expectedValue: 190,
      tolerance: 0.5,
      unit: 'kPa',
      inputHint: t('例: 150', 'e.g. 150'),
      hint: t(
        'まず主応力から円の中心 $C = (\\sigma_1 + \\sigma_3)/2$ と半径 $R = (\\sigma_1 - \\sigma_3)/2$ を求めます。モール円上では実空間角 $\\theta$ が $2\\theta$ になる点に注意します。',
        'Start from the circle center $C = (\\sigma_1 + \\sigma_3)/2$ and radius $R = (\\sigma_1 - \\sigma_3)/2$, then double the physical angle $\\theta$ to $2\\theta$ on the circle.'
      ),
      steps: [
        {
          label: t(
            'モール円の中心 $C$ と半径 $R$ を求める',
            "Find the center $C$ and radius $R$ of Mohr's circle"
          ),
          math: 'C = \\frac{220 + 100}{2} = 160\\text{ kPa},\\quad R = \\frac{220 - 100}{2} = 60\\text{ kPa}',
        },
        {
          label: t(
            '円上の回転角 $2\\theta = 60^\\circ$ を用いて $\\sigma_\\theta$ を計算する',
            'Compute $\\sigma_\\theta$ using $2\\theta = 60^\\circ$ on the circle'
          ),
          math: '\\sigma_{30^\\circ} = 160 + 60\\cos(60^\\circ) = 160 + 30 = 190\\text{ kPa}',
        },
        {
          label: t('せん断応力 $\\tau_\\theta$', 'Shear stress $\\tau_\\theta$'),
          math: '\\tau_{30^\\circ} = 60\\sin(60^\\circ) = 60 \\times \\frac{\\sqrt{3}}{2} \\approx 51.96\\text{ kPa}',
        },
      ],
      answerSummary: '$\\sigma_\\theta = 190$ kPa, $\\tau_\\theta = 51.96$ kPa',
      onApplyPreset: () =>
        onLoadPreset({
          sigma1: 220,
          sigma3: 100,
          theta: 30,
          u: 0,
          useEffectiveStress: false,
        }),
    },
    {
      id: 'mohr-q2',
      category: t('有効応力と間隙水圧', 'Effective Stress & Pore Pressure'),
      difficulty: 'standard',
      intentTag: 'calculation',
      title: t(
        "問2：間隙水圧が作用するときの有効応力円の中心 $C'$",
        "Q2: Effective Stress Circle Center $C'$ Under Pore Water Pressure"
      ),
      statement: t(
        "飽和粘土地盤において、全応力で $\\sigma_1 = 260$ kPa、$\\sigma_3 = 120$ kPa が作用しており、間隙水圧が $u = 50$ kPa 測定された。有効応力円の中心 $C'$（kPa）を求めよ。",
        "In a saturated clay deposit under total principal stresses $\\sigma_1 = 260$ kPa and $\\sigma_3 = 120$ kPa, pore water pressure $u = 50$ kPa is measured. Compute the center $C'$ (kPa) of the effective stress Mohr's circle."
      ),
      kind: 'numeric',
      expectedValue: 140,
      tolerance: 0.5,
      unit: 'kPa',
      inputHint: t('例: 110', 'e.g. 110'),
      hint: t(
        "全応力円の中心 $C = (260 + 120)/2$ から間隙水圧 $u = 50$ kPa を差し引いた値が $C' = C - u$ です。",
        "Subtract pore water pressure $u = 50$ kPa from the total stress circle center $C = (260 + 120)/2$, giving $C' = C - u$."
      ),
      steps: [
        {
          label: t(
            "テルツァーギの有効応力の原理 $\\sigma' = \\sigma - u$ を適用する",
            "Apply Terzaghi's effective stress principle $\\sigma' = \\sigma - u$"
          ),
          math: "\\sigma'_1 = 260 - 50 = 210\\text{ kPa},\\quad \\sigma'_3 = 120 - 50 = 70\\text{ kPa}",
        },
        {
          label: t(
            "有効応力円の中心 $C'$ と半径 $R'$ を求める",
            "Find effective center $C'$ and radius $R'$"
          ),
          math: "C' = \\frac{210 + 70}{2} = 140\\text{ kPa},\\quad R' = \\frac{210 - 70}{2} = 70\\text{ kPa}",
        },
        {
          label: t(
            'ポイント：間隙水圧 $u$ により円は左へ平行移動するが、半径 $R$ は変化しない',
            'Key point: pore pressure $u$ shifts the circle left without changing radius $R$'
          ),
          math: "C' = C - u = 190 - 50 = 140\\text{ kPa},\\quad R' = R = 70\\text{ kPa}",
        },
      ],
      answerSummary: t(
        "$C' = 140$ kPa（$\\sigma'_1 = 210$ kPa, $\\sigma'_3 = 70$ kPa, $R' = 70$ kPa）",
        "$C' = 140$ kPa ($\\sigma'_1 = 210$ kPa, $\\sigma'_3 = 70$ kPa, $R' = 70$ kPa)"
      ),
      onApplyPreset: () =>
        onLoadPreset({
          sigma1: 260,
          sigma3: 120,
          theta: 45,
          u: 50,
          useEffectiveStress: true,
        }),
    },
    {
      id: 'mohr-q3',
      category: t('三軸圧縮試験の破壊判定', 'Triaxial Compression Failure Check'),
      difficulty: 'exam',
      intentTag: 'inverse-design',
      title: t(
        "問3：モール・クーロンの破壊規準と破壊時最大主応力 $\\sigma'_1$",
        "Q3: Mohr–Coulomb Failure & Major Effective Stress $\\sigma'_1$"
      ),
      statement: t(
        "有効粘着力 $c' = 15$ kPa、有効内部摩擦角 $\\phi' = 30^\\circ$ の土に対して、有効拘束圧 $\\sigma'_3 = 100$ kPa で三軸圧縮試験を行った。破壊時の有効最大主応力 $\\sigma'_1$（kPa、小数第2位または整数近似）を求めよ。",
        "A triaxial compression test is run on soil with effective cohesion $c' = 15$ kPa and effective friction angle $\\phi' = 30^\\circ$ at effective confining pressure $\\sigma'_3 = 100$ kPa. Compute the effective major principal stress at failure $\\sigma'_1$ (kPa)."
      ),
      kind: 'numeric',
      expectedValue: 351.96,
      tolerance: 1.0,
      unit: 'kPa',
      inputHint: t('例: 320', 'e.g. 320'),
      hint: t(
        "$\\sigma'_1 = \\sigma'_3 \\tan^2(45^\\circ + \\phi'/2) + 2c'\\tan(45^\\circ + \\phi'/2)$ に $\\tan(60^\\circ) = \\sqrt{3} \\approx 1.732$ を代入します。",
        "Substitute $\\tan(60^\\circ) = \\sqrt{3} \\approx 1.732$ into $\\sigma'_1 = \\sigma'_3 \\tan^2(45^\\circ + \\phi'/2) + 2c'\\tan(45^\\circ + \\phi'/2)$."
      ),
      steps: [
        {
          label: t(
            '破壊時の主応力関係式（Rankine / Mohr-Coulomb 式）を用いる',
            'Use the principal stress relation at failure (Rankine / Mohr–Coulomb)'
          ),
          math: "\\sigma'_1 = \\sigma'_3 \\tan^2\\left(45^\\circ + \\frac{\\phi'}{2}\\right) + 2c'\\tan\\left(45^\\circ + \\frac{\\phi'}{2}\\right)",
        },
        {
          label: t(
            "$\\phi' = 30^\\circ$ より $\\tan(45^\\circ + 15^\\circ) = \\tan(60^\\circ) = \\sqrt{3} \\approx 1.732$ を代入する",
            'Substitute $\\tan(45^\\circ + 15^\\circ) = \\tan(60^\\circ) = \\sqrt{3} \\approx 1.732$'
          ),
          math: "\\sigma'_1 = 100 \\times (\\sqrt{3})^2 + 2 \\times 15 \\times \\sqrt{3} = 300 + 30\\sqrt{3} \\approx 351.96\\text{ kPa}",
        },
        {
          label: t('理論上のせん断面角度 $\\theta_f$', 'Theoretical shear plane angle $\\theta_f$'),
          math: '\\theta_f = 45^\\circ + \\frac{30^\\circ}{2} = 60^\\circ',
        },
      ],
      answerSummary: "$\\sigma'_1 \\approx 351.96$ kPa, $\\theta_f = 60^\\circ$",
      onApplyPreset: () =>
        onLoadPreset({
          sigma1: 352,
          sigma3: 100,
          theta: 60,
          c: 15,
          phi: 30,
          u: 0,
          useEffectiveStress: false,
        }),
    },
    {
      id: 'mohr-q4',
      category: t('斜面のせん断応力', 'Inclined-Plane Shear Stress'),
      difficulty: 'basic',
      intentTag: 'calculation',
      title: t(
        '問4：主応力から任意傾角面上のせん断応力 $\\tau_\\theta$ を求める',
        'Q4: Shear Stress $\\tau_\\theta$ on an Inclined Plane from Principal Stresses'
      ),
      statement: t(
        '最大主応力 $\\sigma_1 = 240$ kPa、最小主応力 $\\sigma_3 = 80$ kPa（圧縮正、$u = 0$）が作用する土要素において、最大主応力面から反時計回りに $\\theta = 15^\\circ$ 傾いた面のせん断応力 $\\tau_\\theta$（kPa）を求めよ。',
        'A soil element experiences $\\sigma_1 = 240$ kPa and $\\sigma_3 = 80$ kPa (compression positive, $u = 0$). Compute the shear stress $\\tau_\\theta$ (kPa) on a plane rotated counterclockwise by $\\theta = 15^\\circ$ from the major principal plane.'
      ),
      kind: 'numeric',
      expectedValue: 40,
      tolerance: 0.5,
      unit: 'kPa',
      inputHint: t('数値を入力', 'Enter a number'),
      hint: t(
        '半径 $R = (\\sigma_1 - \\sigma_3)/2$ と円上の回転角 $2\\theta$ から、$\\tau_\\theta = R\\sin(2\\theta)$ で計算します。',
        'Find radius $R = (\\sigma_1 - \\sigma_3)/2$ and circle angle $2\\theta$, then evaluate $\\tau_\\theta = R\\sin(2\\theta)$.'
      ),
      steps: [
        {
          label: t('モール円の最大せん断応力（半径 $R$）を求める', 'Compute maximum shear stress (circle radius $R$)'),
          math: 'R = \\frac{\\sigma_1 - \\sigma_3}{2} = \\frac{240 - 80}{2} = 80\\text{ kPa}',
        },
        {
          label: t('円周角 $2\\theta = 30^\\circ$ を代入して $\\tau_\\theta$ を算出する', 'Evaluate $\\tau_\\theta$ at $2\\theta = 30^\\circ$'),
          math: '\\tau_{15^\\circ} = R\\sin(2 \\times 15^\\circ) = 80 \\times \\sin(30^\\circ) = 40.0\\text{ kPa}',
        },
      ],
      answerSummary: '$\\tau_{15^\\circ} = 40.0$ kPa ($\\tau_{\\max} = R = 80$ kPa)',
      onApplyPreset: () =>
        onLoadPreset({
          sigma1: 240,
          sigma3: 80,
          theta: 15,
          c: 20,
          phi: 30,
          u: 0,
          useEffectiveStress: false,
        }),
    },
    {
      id: 'mohr-q5',
      category: t('間隙水圧上昇と破壊限界', 'Pore Pressure Failure Limit'),
      difficulty: 'standard',
      intentTag: 'inverse-design',
      title: t(
        '問5：全応力一定のまま破壊を引き起こす限界間隙水圧 $u_f$ の逆算',
        'Q5: Critical Pore Water Pressure $u_f$ Triggering Shear Failure'
      ),
      statement: t(
        '飽和砂地盤（有効粘着力 $c\' = 0$、有効内部摩擦角 $\\phi\' = 30^\\circ$）において、全主応力が $\\sigma_1 = 300$ kPa、$\\sigma_3 = 180$ kPa に保たれている。間隙水圧 $u$ が上昇して有効応力円が破壊包絡線に接する（破壊に至る）ときの限界間隙水圧 $u_f$（kPa）を求めよ。',
        'A saturated sand ($c\' = 0, \\phi\' = 30^\\circ$) carries total principal stresses $\\sigma_1 = 300$ kPa and $\\sigma_3 = 180$ kPa. Compute the critical pore pressure $u_f$ (kPa) at which the effective Mohr circle touches the failure envelope.'
      ),
      kind: 'numeric',
      expectedValue: 120,
      tolerance: 1.0,
      unit: 'kPa',
      inputHint: t('数値を入力', 'Enter a number'),
      hint: t(
        '間隙水圧 $u$ が増えても円の半径 $R$ は変わらず、中心だけが左へ移動します。破壊包絡線との接線条件 $R = (C - u_f)\\sin\\phi\'$ を立てて解きます。',
        'Pore water pressure $u$ shifts the circle center left without changing radius $R$. Write the tangency condition $R = (C - u_f)\\sin\\phi\'$ and solve for $u_f$.'
      ),
      steps: [
        {
          label: t('中心 $C$ と不変半径 $R$ を求める', 'Compute circle center $C$ and invariant radius $R$'),
          math: 'C = \\frac{300 + 180}{2} = 240\\text{ kPa},\\quad R = \\frac{300 - 180}{2} = 60\\text{ kPa}',
        },
        {
          label: t('破壊包絡線との接線条件 $R = C\'\\sin\\phi\'$ から $u_f$ を解く', 'Solve $R = (C - u_f)\\sin\\phi\'$ for $u_f$'),
          math: '60 = (240 - u_f)\\sin(30^\\circ) = 0.5(240 - u_f) \\implies u_f = 240 - 120 = 120\\text{ kPa}',
        },
      ],
      answerSummary: "$u_f = 120$ kPa ($C' = 120$ kPa)",
      onApplyPreset: () =>
        onLoadPreset({
          sigma1: 300,
          sigma3: 180,
          theta: 45,
          c: 0,
          phi: 30,
          u: 120,
          useEffectiveStress: true,
        }),
    },
    {
      id: 'mohr-q6',
      category: t('符号規約（圧縮＋・引張−）', 'Compression-Positive & Tension States'),
      difficulty: 'exam',
      intentTag: 'sign-boundary',
      title: t(
        '問6：圧縮主応力と引張主応力が混在する応力状態での垂直応力 $\\sigma_\\theta$',
        'Q6: Normal Stress $\\sigma_\\theta$ with Mixed Compression (+) and Tension (-)'
      ),
      statement: t(
        '日本の土質力学標準規約（圧縮正・引張負）のもとで、$\\sigma_1 = +80$ kPa（圧縮）および $\\sigma_3 = -40$ kPa（引張）が作用している（$u = 0$）。最大主応力面から反時計回りに $\\theta = 60^\\circ$ 傾いた面上の垂直応力 $\\sigma_\\theta$（kPa、引張なら負）を求めよ。',
        'Under geotechnical compression-positive (+) / tension-negative (-) conventions, $\\sigma_1 = +80$ kPa (compression) and $\\sigma_3 = -40$ kPa (tension) act with $u = 0$. Find the normal stress $\\sigma_\\theta$ (kPa, negative if tension) at $\\theta = 60^\\circ$ CCW from the $\\sigma_1$ plane.'
      ),
      kind: 'numeric',
      expectedValue: -10,
      tolerance: 0.5,
      unit: 'kPa',
      inputHint: t('負号を含めて入力', 'Include sign'),
      hint: t(
        '引張を負（圧縮正）のまま $C = (\\sigma_1 + \\sigma_3)/2$ と $R = (\\sigma_1 - \\sigma_3)/2$ を求め、円上の角度 $2\\theta$ での $\\cos 2\\theta$ の符号を確認します。',
        'Keep tension negative when computing $C = (\\sigma_1 + \\sigma_3)/2$ and $R = (\\sigma_1 - \\sigma_3)/2$, then check the sign of $\\cos 2\\theta$.'
      ),
      steps: [
        {
          label: t('負の主応力を含めて中心 $C$ と半径 $R$ を求める', 'Compute $C$ and $R$ preserving the negative tensile sign'),
          math: 'C = \\frac{80 + (-40)}{2} = 20\\text{ kPa},\\quad R = \\frac{80 - (-40)}{2} = 60\\text{ kPa}',
        },
        {
          label: t('$2\\theta = 120^\\circ$ の垂直応力 $\\sigma_\\theta$ を算出する', 'Compute $\\sigma_\\theta$ at $2\\theta = 120^\\circ$'),
          math: '\\sigma_{60^\\circ} = 20 + 60\\cos(120^\\circ) = 20 + 60(-0.5) = -10.0\\text{ kPa}',
        },
      ],
      answerSummary: t('$\\sigma_{60^\\circ} = -10.0$ kPa（引張）', '$\\sigma_{60^\\circ} = -10.0$ kPa (tension)'),
      onApplyPreset: () =>
        onLoadPreset({
          sigma1: 80,
          sigma3: -40,
          theta: 60,
          c: 20,
          phi: 30,
          u: 0,
          useEffectiveStress: false,
        }),
    },
    {
      id: 'mohr-q7',
      category: t('安全率と限界半径比', 'Mohr-Coulomb Safety Factor'),
      difficulty: 'standard',
      intentTag: 'combined-application',
      title: t(
        '問7：限界半径 $R_f$ と現在半径 $R$ の比によるせん断破壊安全率 $FS$',
        'Q7: Shear Safety Factor $FS = R_f / R$ Against Mohr-Coulomb Failure'
      ),
      statement: t(
        '有効粘着力 $c\' = 0$、内部摩擦角 $\\phi\' = 30^\\circ$ の地盤において、有効主応力 $\\sigma\'_1 = 280$ kPa、$\\sigma\'_3 = 120$ kPa（$u = 0$）が作用している。中心固定で定義するモール・クーロン破壊に対する安全率 $FS = R_f / R$ を求めよ。',
        'A cohesionless soil ($c\' = 0, \\phi\' = 30^\\circ$) carries effective principal stresses $\\sigma\'_1 = 280$ kPa and $\\sigma\'_3 = 120$ kPa ($u = 0$). Compute the center-fixed Mohr-Coulomb safety factor $FS = R_f / R$.'
      ),
      kind: 'numeric',
      expectedValue: 1.25,
      tolerance: 0.03,
      unit: '',
      inputHint: t('数値を入力', 'Enter a number'),
      hint: t(
        "有効応力の中心 $C'$ と半径 $R$ を求め、破壊包絡線に接するときの限界半径 $R_f = C'\\sin\\phi' + c'\\cos\\phi'$ と比較して $R_f / R$ を出します。",
        "Find the effective center $C'$ and radius $R$, then compare with the limiting radius at tangency $R_f = C'\\sin\\phi' + c'\\cos\\phi'$."
      ),
      steps: [
        {
          label: t("有効応力円の中心 $C'$・半径 $R$ と限界半径 $R_f$ を求める", "Compute $C'$, $R$, and allowable radius $R_f$"),
          math: "C' = 200\\text{ kPa},\\; R = 80\\text{ kPa},\\quad R_f = 200\\sin(30^\\circ) = 100\\text{ kPa}",
        },
        {
          label: t('安全率 $FS = R_f / R$ を計算する', 'Compute safety factor $FS = R_f / R$'),
          math: 'FS = \\frac{100}{80} = 1.25',
        },
      ],
      answerSummary: '$FS = 1.25$ ($R_f = 100$ kPa, $R = 80$ kPa)',
      onApplyPreset: () =>
        onLoadPreset({
          sigma1: 280,
          sigma3: 120,
          theta: 45,
          c: 0,
          phi: 30,
          u: 0,
          useEffectiveStress: true,
        }),
    },
    {
      id: 'mohr-q8',
      category: t('符号規約と有効応力原理', 'Sign Conventions & Effective Stress'),
      difficulty: 'basic',
      intentTag: 'concept',
      title: t(
        '問8：土質力学のモール応力円規約（圧縮正・極・有効応力移動）',
        "Q8: Japanese Soil Mechanics Conventions for Mohr's Circle & Effective Stress"
      ),
      statement: t(
        '日本の土質力学教科書で採用されているモールの応力円規約とテルツァーギの有効応力原理に関する記述として正しいものはどれか。',
        "Which statement accurately describes Japanese soil mechanics conventions for Mohr's stress circle and Terzaghi's effective stress principle?"
      ),
      kind: 'choice',
      choices: [
        {
          id: 'tension-pos-radius',
          label: t(
            '一般機械工学と同様に引張を正として円を描き、正の間隙水圧 $u$ が増えると円の半径 $R$ も $u$ だけ拡大する',
            'Normal stress takes tension (+) as in general solid mechanics, and positive pore pressure $u$ enlarges circle radius $R$ by $u$'
          ),
        },
        {
          id: 'comp-pos-shift',
          label: t(
            '垂直応力は圧縮正（＋）・引張負（−）とし、代表点 $X = (\\sigma_x, -\\tau_{xy})$・$Y = (\\sigma_y, +\\tau_{xy})$ から極（ポール）$P = (\\sigma_x, +\\tau_{xy})$ を定め、間隙水圧 $u$ は半径 $R$ を変えず中心を $C - u$ へ左移動させる',
            'Normal stress takes compression (+) and tension (-); state points $X = (\\sigma_x, -\\tau_{xy})$ and $Y = (\\sigma_y, +\\tau_{xy})$ define pole $P = (\\sigma_x, +\\tau_{xy})$; pore pressure $u$ shifts center leftward to $C - u$ with unchanged radius $R$'
          ),
        },
        {
          id: 'same-angle-theta',
          label: t(
            '実空間で面を $\\theta$ 回転させると、モール応力円上でも同じ回転角 $\\theta$ だけ動いた点がその面の応力を表す',
            'Rotating a physical plane by $\\theta$ moves the corresponding stress point on Mohr’s circle by the same angle $\\theta$ rather than $2\\theta$'
          ),
        },
      ],
      correctChoiceId: 'comp-pos-shift',
      hint: t(
        '土質力学の圧縮正・反時計回りせん断正の規約と、実空間角 $\\theta$ に対する円周角 $2\\theta$、および全応力と有効応力の主応力差 $\\sigma_1 - \\sigma_3 = \\sigma\'_1 - \\sigma\'_3$ を確認します。',
        'Check compression-positive stress signs, circle angle $2\\theta$, and the equality $\\sigma_1 - \\sigma_3 = \\sigma\'_1 - \\sigma\'_3$.'
      ),
      steps: [
        {
          label: t('中心移動・半径不変・代表点と極の関係を整理する', 'Summarize effective shift, invariant radius, and pole coordinates'),
          math: "C' = C - u,\\quad R' = R = \\frac{\\sigma_1 - \\sigma_3}{2},\\quad X=(\\sigma_{xx}, -\\tau_{xy}),\\; Y=(\\sigma_{yy}, +\\tau_{xy}),\\; P=(\\sigma_{xx}, +\\tau_{xy})",
        },
      ],
      answerSummary: t(
        '圧縮正（＋）・引張負（−）、円周角 $2\\theta$、有効応力では半径 $R$ 不変で中心のみ $C - u$ へ左移動する',
        'Compression (+) / tension (-), circle angle $2\\theta$, and effective circle shifts center left by $u$ at constant $R$'
      ),
    },
  ];
}

export function buildMohrParametricTemplates(
  onLoadPreset: (preset: Partial<MohrInputs>) => void,
  t: TranslateFn
): ParametricExerciseTemplate[] {
  return [
    {
      id: 'mohr-var-plane',
      label: t('傾斜面垂直応力類題', 'Inclined Plane Stress Variant'),
      difficulty: 'basic',
      build: (seed) => {
        const rng = createRng(seed);
        const sigma3 = randInt(rng, 4, 16) * 10;
        const sigma1 = sigma3 + randInt(rng, 4, 16) * 10;
        const theta = pickOne(rng, [15, 30, 45, 60, 75]);
        const inputs: MohrInputs = {
          sigma1,
          sigma3,
          theta,
          c: 20,
          phi: 30,
          u: 0,
          useEffectiveStress: false,
        };
        const res = calculateMohrCircle(inputs);
        const ans = roundTo(res.sigmaThetaTotal, 2);

        return {
          id: 'mohr-var-plane',
          isGenerated: true,
          category: t('類題（モール円 斜面応力）', "Variant (Mohr's Circle)"),
          difficulty: 'basic',
          intentTag: 'calculation',
          title: t(
            `類題：主応力（σ1 = ${sigma1}, σ3 = ${sigma3} kPa）からの傾斜面応力`,
            `Variant: Inclined Plane Normal Stress (σ1 = ${sigma1}, σ3 = ${sigma3} kPa)`
          ),
          statement: t(
            `日本の土質力学規約（圧縮正）のもとで、最大主応力 $\\sigma_1 = ${sigma1}$ kPa、最小主応力 $\\sigma_3 = ${sigma3}$ kPa の土要素がある。最大主応力面から反時計回りに $\\theta = ${theta}^\\circ$ 傾いた面に作用する垂直応力 $\\sigma_\\theta$ (kPa) を求めよ。`,
            `Under compression-positive soil mechanics conventions, a soil element is subjected to $\\sigma_1 = ${sigma1}$ kPa and $\\sigma_3 = ${sigma3}$ kPa. Compute the normal stress $\\sigma_\\theta$ (kPa) on a plane inclined $\\theta = ${theta}^\\circ$ CCW from the major principal plane.`
          ),
          mathContext: `\\sigma_\\theta = \\frac{\\sigma_1 + \\sigma_3}{2} + \\frac{\\sigma_1 - \\sigma_3}{2}\\cos(2\\theta)`,
          kind: 'numeric',
          expectedValue: ans,
          tolerance: 0.5,
          unit: 'kPa',
          inputHint: t('数値を入力', 'Enter a number'),
          hint: t(
            `まず主応力から円の中心 $C$ と半径 $R$ を求め、実空間角 $\\theta = ${theta}^\\circ$ を 2 倍した $2\\theta$ で $\\sigma_\\theta = C + R\\cos 2\\theta$ を計算します。`,
            `Compute center $C$ and radius $R$ from the principal stresses, then substitute $2\\theta$ (twice $\\theta = ${theta}^\\circ$) into $\\sigma_\\theta = C + R\\cos 2\\theta$.`
          ),
          steps: [
            {
              label: t('円の中心 $C$ と半径 $R$ を求める', 'Find circle center $C$ and radius $R$'),
              math: `C = \\frac{${sigma1}+${sigma3}}{2} = ${roundTo(res.centerTotal, 1)}\\text{ kPa},\\quad R = \\frac{${sigma1}-${sigma3}}{2} = ${roundTo(res.radius, 1)}\\text{ kPa}`,
            },
            {
              label: t('傾斜面の垂直応力 $\\sigma_\\theta$ を算出する', 'Evaluate normal stress $\\sigma_\\theta$'),
              math: `\\sigma_\\theta = ${roundTo(res.centerTotal, 1)} + ${roundTo(res.radius, 1)}\\cos(${2 * theta}^\\circ) = ${ans}\\text{ kPa}`,
            },
          ],
          answerSummary: `$\\sigma_\\theta = ${ans}$ kPa`,
          onApplyPreset: () => onLoadPreset(inputs),
        };
      },
    },
    {
      id: 'mohr-var-effcenter',
      label: t('有効応力モール円類題', 'Effective Circle Variant'),
      difficulty: 'standard',
      build: (seed) => {
        const rng = createRng(seed + 79);
        const sigma3 = randInt(rng, 8, 20) * 10;
        const sigma1 = sigma3 + randInt(rng, 4, 20) * 10;
        const u = randInt(rng, 1, Math.floor((sigma3 - 20) / 10)) * 10;
        const inputs: MohrInputs = {
          sigma1,
          sigma3,
          theta: 45,
          c: 20,
          phi: 30,
          u,
          useEffectiveStress: true,
        };
        const res = calculateMohrCircle(inputs);
        const ans = roundTo(res.centerEff, 2);

        return {
          id: 'mohr-var-effcenter',
          isGenerated: true,
          category: t('類題（有効応力の原理）', 'Variant (Effective Stress)'),
          difficulty: 'standard',
          intentTag: 'calculation',
          title: t(
            `類題：間隙水圧 u = ${u} kPa が作用するときの有効モール円の中心 $C'$`,
            `Variant: Effective Mohr Circle Center $C'$ Under Pore Pressure u = ${u} kPa`
          ),
          statement: t(
            `飽和土要素の全主応力が $\\sigma_1 = ${sigma1}$ kPa、$\\sigma_3 = ${sigma3}$ kPa（圧縮正）、間隙水圧が $u = ${u}$ kPa である。有効応力モール円の中心座標 $C' = (\\sigma'_1 + \\sigma'_3)/2$ (kPa) を求めよ。`,
            `A saturated soil element experiences total principal stresses $\\sigma_1 = ${sigma1}$ kPa and $\\sigma_3 = ${sigma3}$ kPa (compression positive) with pore water pressure $u = ${u}$ kPa. Find the effective Mohr circle center $C' = (\\sigma'_1 + \\sigma'_3)/2$ (kPa).`
          ),
          mathContext: `\\sigma'_1 = \\sigma_1 - u,\\quad \\sigma'_3 = \\sigma_3 - u,\\quad C' = C - u`,
          kind: 'numeric',
          expectedValue: ans,
          tolerance: 0.5,
          unit: 'kPa',
          inputHint: t('数値を入力', 'Enter a number'),
          hint: t(
            `間隙水圧 $u$ による有効応力円は、全応力円を半径 $R$ のまま左へ $u$ だけ平行移動したものです。`,
            `Subtracting pore pressure $u$ shifts the entire Mohr circle left by $u$ while leaving its radius $R$ unchanged.`
          ),
          steps: [
            {
              label: t('有効主応力と有効円中心を算出する', 'Compute effective stresses and effective circle center'),
              math: `\\sigma'_1 = ${sigma1 - u}\\text{ kPa},\\quad \\sigma'_3 = ${sigma3 - u}\\text{ kPa} \\implies C' = \\frac{${sigma1 - u} + ${sigma3 - u}}{2} = ${ans}\\text{ kPa}`,
            },
          ],
          answerSummary: `$C' = ${ans}$ kPa`,
          onApplyPreset: () => onLoadPreset(inputs),
        };
      },
    },
  ];
}

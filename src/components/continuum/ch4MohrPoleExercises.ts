import { calculateMohrPole2D } from '../../utils/continuumPhysics';
import type { Exercise } from '../../utils/exerciseUtils';
import type { TranslateFn } from '../../utils/i18n';
import {
  createRng,
  pickOne,
  randInt,
  roundTo,
  type ParametricExerciseTemplate,
} from '../../utils/parametricEngine';

export interface Ch4MohrPolePreset {
  sigmaZ: number;
  sigmaX: number;
  tauH: number;
  theta: number;
  poleStep: 'all' | 'hv' | 'pole' | 'ray' | 'principal';
}

export function buildCh4MohrPoleExercises(
  applyPreset: (preset: Ch4MohrPolePreset) => void,
  t: TranslateFn
): Exercise[] {
  return [
    {
      id: 'ch4-q1',
      title: t(
        '問1：一般2次元応力状態から最大主応力 $\\sigma_1$ を求める',
        'Q1: Finding Major Principal Stress $\\sigma_1$ From General 2D Stress'
      ),
      category: t('モールの応力円', "Mohr's Circle"),
      difficulty: 'basic',
      intentTag: 'calculation',
      statement: t(
        'ある土要素（圧縮正）の水平面に $\\sigma_z = 200$ kPa、反時計回り向きのせん断応力 $\\tau_H = 30$ kPa が作用し、鉛直面に $\\sigma_x = 120$ kPa が作用している。この点の最大主応力 $\\sigma_1$ を求めよ。',
        'A soil element (compression positive) has $\\sigma_z = 200$ kPa and CCW shear stress $\\tau_H = 30$ kPa on the horizontal plane, and $\\sigma_x = 120$ kPa on the vertical plane. Compute the major principal stress $\\sigma_1$ (kPa).'
      ),
      kind: 'numeric',
      expectedValue: 210,
      tolerance: 0.5,
      unit: 'kPa',
      inputHint: t(
        '円の中心 $C$ と半径 $R$（ピタゴラスの定理）を順に求めます。',
        'Find center $C$ and radius $R$ sequentially via Pythagoras.'
      ),
      hint: t(
        '$C = (\\sigma_z + \\sigma_x)/2 = 160$ kPa、半差 $(\\sigma_z - \\sigma_x)/2 = 40$ kPa、$\\tau_H = 30$ kPa より $3:4:5$ の直角三角形が使えます。',
        '$C = (\\sigma_z + \\sigma_x)/2 = 160$ kPa, half-difference $(\\sigma_z - \\sigma_x)/2 = 40$ kPa, and $\\tau_H = 30$ kPa form a 3–4–5 triangle.'
      ),
      steps: [
        {
          label: t(
            'モール円の中心 $C$ と半径 $R$ を求める',
            "Find center $C$ and radius $R$ of Mohr's circle"
          ),
          math: 'C = \\frac{200 + 120}{2} = 160\\text{ kPa},\\quad R = \\sqrt{\\left(\\frac{200 - 120}{2}\\right)^2 + 30^2} = \\sqrt{40^2 + 30^2} = 50\\text{ kPa}',
        },
        {
          label: t('最大主応力 $\\sigma_1 = C + R$ を計算する', 'Compute major principal stress $\\sigma_1 = C + R$'),
          math: '\\sigma_1 = 160 + 50 = 210\\text{ kPa}\\quad (\\sigma_3 = 160 - 50 = 110\\text{ kPa})',
        },
      ],
      answerSummary: '210 kPa',
      onApplyPreset: () =>
        applyPreset({
          sigmaZ: 200,
          sigmaX: 120,
          tauH: 30,
          theta: 45,
          poleStep: 'all',
        }),
    },
    {
      id: 'ch4-q2',
      title: t(
        '問2：用極法で $\\theta = 45^\\circ$ 斜面の垂直応力 $\\sigma_\\theta$ を読み取る',
        'Q2: Reading Normal Stress $\\sigma_\\theta$ on a $45^\\circ$ Plane via Pole Method'
      ),
      category: t('用極法 (Pole Method)', 'Pole Method'),
      difficulty: 'standard',
      intentTag: 'calculation',
      statement: t(
        '問1と同じ応力状態（$\\sigma_z = 200$ kPa, $\\sigma_x = 120$ kPa, $\\tau_H = 30$ kPa）において、水平面から反時計回りに $\\theta = 45^\\circ$ 傾いた面に作用する垂直応力 $\\sigma_{45^\\circ}$ を求めよ。',
        'For the same stress state as Q1 ($\\sigma_z = 200$ kPa, $\\sigma_x = 120$ kPa, $\\tau_H = 30$ kPa), compute the normal stress $\\sigma_{45^\\circ}$ (kPa) acting on a plane inclined CCW by $\\theta = 45^\\circ$ from horizontal.'
      ),
      kind: 'numeric',
      expectedValue: 130,
      tolerance: 0.5,
      unit: 'kPa',
      inputHint: t(
        '極 $P = (120, 30)$ から傾き $45^\\circ$ の直線を引いた交点 $Q$ の $\\sigma$ 座標（または変換公式）を計算します。',
        'Find the $\\sigma$-coordinate of intersection $Q$ along the $45^\\circ$ ray from pole $P = (120, 30)$.'
      ),
      hint: t(
        '変換公式 $\\sigma_\\theta = C + \\frac{\\sigma_z-\\sigma_x}{2}\\cos(2\\theta) - \\tau_H \\sin(2\\theta)$ に $2\\theta = 90^\\circ$ を代入すると、$\\sin 90^\\circ=1, \\cos 90^\\circ=0$ で簡単に求まります。',
        'Substitute $2\\theta = 90^\\circ$ into $\\sigma_\\theta = C + \\frac{\\sigma_z-\\sigma_x}{2}\\cos(2\\theta) - \\tau_H \\sin(2\\theta)$ using $\\sin 90^\\circ=1$ and $\\cos 90^\\circ=0$.'
      ),
      steps: [
        {
          label: t(
            '極 $P$ を定める（水平面 $H=(200, 30)$ からの水平線と鉛直面 $V=(120, -30)$ からの鉛直線の交点）',
            'Locate pole $P$ (horizontal line from $H=(200,30)$ meets vertical line from $V=(120,-30)$)'
          ),
          math: 'P = (\\sigma_x, \\tau_H) = (120,\\ 30)\\text{ kPa}',
        },
        {
          label: t(
            '変換公式（または $P$ から傾き $45^\\circ$ の直線と円 $(\\sigma-160)^2 + \\tau^2 = 50^2$ の交点）を求める',
            'Evaluate transformed stress at $\\theta = 45^\\circ$'
          ),
          math: '\\sigma_{45^\\circ} = 160 + 40\\cos(90^\\circ) - 30\\sin(90^\\circ) = 160 - 30 = 130\\text{ kPa}\\quad (\\tau_{45^\\circ} = 40\\text{ kPa})',
        },
      ],
      answerSummary: t('130 kPa（せん断応力 $\\tau = 40$ kPa）', '130 kPa (shear stress $\\tau = 40$ kPa)'),
      onApplyPreset: () =>
        applyPreset({
          sigmaZ: 200,
          sigmaX: 120,
          tauH: 30,
          theta: 45,
          poleStep: 'all',
        }),
    },
    {
      id: 'ch4-q3',
      title: t(
        '問3：2次元応力場からの最小主応力 $\\sigma_3$ の算出（3-4-5 関係）',
        'Q3: Minor Principal Stress $\\sigma_3$ from a 2D Stress Element'
      ),
      category: t('主応力の算出', 'Principal Stress Calculation'),
      difficulty: 'basic',
      intentTag: 'calculation',
      statement: t(
        '水平面に $\\sigma_z = 170$ kPa, $\\tau_H = 30$ kPa、鉛直面に $\\sigma_x = 90$ kPa が作用している。この応力状態における最小主応力 $\\sigma_3$（kPa）を求めよ。',
        'A soil element carries horizontal-plane stresses $\\sigma_z = 170$ kPa, $\\tau_H = 30$ kPa and vertical-plane normal stress $\\sigma_x = 90$ kPa. Find the minor principal stress $\\sigma_3$ (kPa).'
      ),
      kind: 'numeric',
      expectedValue: 80,
      tolerance: 0.5,
      unit: 'kPa',
      inputHint: t('例: 80', 'e.g. 80'),
      hint: t(
        '中心 $C = (170 + 90)/2 = 130$ kPa、半径 $R = \\sqrt{((170 - 90)/2)^2 + 30^2} = \\sqrt{40^2 + 30^2} = 50$ kPa です。$\\sigma_3 = C - R$ で求まります。',
        'Center $C = (170 + 90)/2 = 130$ kPa and radius $R = \\sqrt{40^2 + 30^2} = 50$ kPa; then $\\sigma_3 = C - R$.'
      ),
      steps: [
        {
          label: t('中心 $C$ と半径 $R$ から $\\sigma_3$ を算出する', 'Compute center $C$, radius $R$, and minor principal stress $\\sigma_3$'),
          math: 'C = 130\\text{ kPa},\\; R = \\sqrt{40^2 + 30^2} = 50\\text{ kPa} \\implies \\sigma_3 = 130 - 50 = 80.0\\text{ kPa}',
        },
      ],
      answerSummary: '$\\sigma_3 = 80.0$ kPa ($\\sigma_1 = 180$ kPa)',
      onApplyPreset: () =>
        applyPreset({
          sigmaZ: 170,
          sigmaX: 90,
          tauH: 30,
          theta: 45,
          poleStep: 'principal',
        }),
    },
    {
      id: 'ch4-q4',
      title: t(
        '問4：鉛直面（$\\theta = 90^\\circ$）の座標点 $V = (\\sigma_x, -\\tau_H)$ におけるせん断応力符号',
        'Q4: Shear Stress Sign at Vertical Plane $V = (\\sigma_x, -\\tau_H)$ ($\\theta = 90^\\circ$)'
      ),
      category: t('用極法と符号反転', 'Pole Coordinates & Shear Sign'),
      difficulty: 'standard',
      intentTag: 'sign-boundary',
      statement: t(
        '水平面点 $H = (\\sigma_z, \\tau_H) = (220,\\; 30)$ kPa および $\\sigma_x = 140$ kPa で表される要素において、水平面から反時計回りに $\\theta = 90^\\circ$ 回転した鉛直面（点 $V$）に働くせん断応力 $\\tau_{90^\\circ}$（kPa、反時計回り正・時計回り負）を求めよ。',
        'For a 2D element with horizontal-plane point $H = (\\sigma_z, \\tau_H) = (220,\\; 30)$ kPa and $\\sigma_x = 140$ kPa, determine the shear stress $\\tau_{90^\\circ}$ (kPa, CCW positive / CW negative) on the vertical plane rotated by $\\theta = 90^\\circ$.'
      ),
      kind: 'numeric',
      expectedValue: -30,
      tolerance: 0.5,
      unit: 'kPa',
      inputHint: t('負号を含めて入力（例: -30）', 'Include sign (e.g. -30)'),
      hint: t(
        '共役面同士（水平面と鉛直面）では、角運動量つり合いによりせん断応力の大きさが等しく符号が逆（$\\tau_V = -\\tau_H$）になります。',
        'On orthogonal planes ($\\theta = 0^\\circ$ vs. $90^\\circ$), moment equilibrium requires equal magnitude and opposite sign shear: $\\tau_V = -\\tau_H$.'
      ),
      steps: [
        {
          label: t('$2\\theta = 180^\\circ$ または代表点 $V = (\\sigma_x, -\\tau_H)$ から読み取る', 'Read $V = (\\sigma_x, -\\tau_H)$ or substitute $2\\theta = 180^\\circ$'),
          math: '\\tau_{90^\\circ} = \\frac{220 - 140}{2}\\sin(180^\\circ) + 30\\cos(180^\\circ) = -30.0\\text{ kPa}',
        },
      ],
      answerSummary: t('$\\tau_{90^\\circ} = -30.0$ kPa（共役面の符号反転）', '$\\tau_{90^\\circ} = -30.0$ kPa (conjugate sign flip)'),
      onApplyPreset: () =>
        applyPreset({
          sigmaZ: 220,
          sigmaX: 140,
          tauH: 30,
          theta: 90,
          poleStep: 'hv',
        }),
    },
    {
      id: 'ch4-q5',
      title: t(
        '問5：用極法（ポール法）における極 $P$ の決定と任意面応力の作図手順',
        'Q5: Locating Pole $P$ and Finding Inclined-Plane Stress Graphically'
      ),
      category: t('用極法の作図原理', 'Pole Method Procedure'),
      difficulty: 'exam',
      intentTag: 'definition',
      statement: t(
        '水平面点 $H = (\\sigma_z, \\tau_H)$ と鉛直面点 $V = (\\sigma_x, -\\tau_H)$ を持つ土質力学のモール円において、極（ポール）$P$ の座標および任意角 $\\theta$ 面の応力を求める正しい作図法はどれか。',
        "In geotechnical Mohr circles with $H = (\\sigma_z, \\tau_H)$ and $V = (\\sigma_x, -\\tau_H)$, which graphical construction accurately locates pole $P$ and the stress on a plane at angle $\\theta$?"
      ),
      kind: 'choice',
      choices: [
        {
          id: 'pole-parallel-ray',
          label: t(
            '既知の水平面点 H から水平面と平行（水平線）を引くと交点 $P = (\\sigma_x, +\\tau_H)$ が極となり、その $P$ から対象面に平行な直線を描いた円との交点がその面の応力点になる',
            'Draw a line parallel to the horizontal plane through $H$ to locate pole $P = (\\sigma_x, +\\tau_H)$; any ray from $P$ parallel to the target plane intersects the circle at that plane’s stress point'
          ),
        },
        {
          id: 'pole-always-center',
          label: t(
            '極 $P$ はせん断応力 $\\tau$ の有無にかかわらず常にモール応力円の中心 $(C, 0)$ に一致する',
            'Pole $P$ always lies at the Mohr circle center $(C, 0)$ regardless of shear stress $\\tau_H$'
          ),
        },
        {
          id: 'ray-perpendicular',
          label: t(
            '極 $P$ からは対象面に平行ではなく、必ず対象面の法線（直交）方向へ線を引いて交点を読む',
            'From pole $P$, lines must be drawn perpendicular (normal) rather than parallel to the physical plane'
          ),
        },
      ],
      correctChoiceId: 'pole-parallel-ray',
      hint: t(
        '用極法の最大の特徴は「実際の面と平行に線を引く」だけで交点座標 $P$ や求める応力点を読める点です。',
        'The hallmark of the pole method is drawing lines parallel to physical planes directly on the Mohr diagram.'
      ),
      steps: [
        {
          label: t('水平面 $H$・鉛直面 $V$・極 $P$ の対称位置を確認する', 'Verify coordinates of $H$, $V$, and pole $P$'),
          math: 'H = (\\sigma_z, \\tau_H),\\quad V = (\\sigma_x, -\\tau_H),\\quad P = (\\sigma_x, +\\tau_H)',
        },
      ],
      answerSummary: t(
        '極 $P = (\\sigma_x, +\\tau_H)$ から求める面と平行に引いた直線と円の交点が、その面の応力 $(\\sigma_\\theta, \\tau_\\theta)$ を与える',
        'A ray from pole $P = (\\sigma_x, +\\tau_H)$ parallel to any plane intersects the circle at its stress $(\\sigma_\\theta, \\tau_\\theta)$'
      ),
    },
  ];
}

export function buildCh4MohrPoleParametricTemplates(
  applyPreset: (preset: Ch4MohrPolePreset) => void,
  t: TranslateFn
): ParametricExerciseTemplate[] {
  return [
    {
      id: 'ch4-var-pole',
      label: t('用極法斜面応力類題', 'Pole Method Stress Variant'),
      difficulty: 'standard',
      build: (seed) => {
        const rng = createRng(seed);
        const sigmaZ = randInt(rng, 14, 26) * 10;
        const sigmaX = randInt(rng, 6, 13) * 10;
        const tauH = pickOne(rng, [-40, -30, -20, 20, 30, 40]);
        const theta = pickOne(rng, [30, 45, 60]);
        const res = calculateMohrPole2D({ sigmaX, sigmaZ, tauH, theta });
        const ans = roundTo(res.sigmaTheta, 2);

        return {
          id: 'ch4-var-pole',
          isGenerated: true,
          category: t('類題（用極法）', 'Variant (Pole Method)'),
          difficulty: 'standard',
          intentTag: 'calculation',
          title: t(
            `類題：用極法による $\\theta = ${theta}^\\circ$ 斜面の垂直応力 $\\sigma_\\theta$`,
            `Variant: Normal Stress $\\sigma_\\theta$ on a ${theta}-deg Plane via Pole Method`
          ),
          statement: t(
            `土要素（圧縮正）の水平面に $\\sigma_z = ${sigmaZ}$ kPa、反時計回り向きのせん断応力 $\\tau_H = ${tauH}$ kPa、鉛直面に $\\sigma_x = ${sigmaX}$ kPa が作用している。水平面から反時計回りに $\\theta = ${theta}^\\circ$ 傾いた面の垂直応力 $\\sigma_\\theta$ (kPa) を求めよ。`,
            `A soil element (compression positive) experiences $\\sigma_z = ${sigmaZ}$ kPa and CCW shear $\\tau_H = ${tauH}$ kPa on the horizontal plane, plus $\\sigma_x = ${sigmaX}$ kPa on the vertical plane. Compute the normal stress $\\sigma_\\theta$ (kPa) on a plane inclined CCW by $\\theta = ${theta}^\\circ$ from horizontal.`
          ),
          mathContext: `C = \\frac{\\sigma_z + \\sigma_x}{2},\\quad \\sigma_\\theta = C + \\frac{\\sigma_z - \\sigma_x}{2}\\cos(2\\theta) - \\tau_H\\sin(2\\theta)`,
          kind: 'numeric',
          expectedValue: ans,
          tolerance: 0.3,
          unit: 'kPa',
          inputHint: t(`例: ${ans.toFixed(1)}`, `e.g. ${ans.toFixed(1)}`),
          hint: t(
            `中心 $C = ${(sigmaZ + sigmaX) / 2}$ kPa、半差 ${(sigmaZ - sigmaX) / 2} kPa として $2\\theta = ${2 * theta}^\\circ$ を用います。`,
            `Use center $C = ${(sigmaZ + sigmaX) / 2}$ kPa, half-difference ${(sigmaZ - sigmaX) / 2} kPa, and $2\\theta = ${2 * theta}^\\circ$.`
          ),
          steps: [
            {
              label: t('中心 $C$ と斜面応力式から $\\sigma_\\theta$ を求める', 'Compute circle center $C$ and transformed normal stress $\\sigma_\\theta$'),
              math: `C = ${roundTo(res.center, 2)}\\text{ kPa},\\quad \\sigma_\\theta = ${roundTo(res.center, 2)} + ${(sigmaZ - sigmaX) / 2}\\cos(${2 * theta}^\\circ) - (${tauH})\\sin(${2 * theta}^\\circ) = ${ans}\\text{ kPa}`,
            },
          ],
          answerSummary: `$\\sigma_\\theta = ${ans}$ kPa`,
          onApplyPreset: () =>
            applyPreset({
              sigmaZ,
              sigmaX,
              tauH,
              theta,
              poleStep: 'all',
            }),
        };
      },
    },
  ];
}


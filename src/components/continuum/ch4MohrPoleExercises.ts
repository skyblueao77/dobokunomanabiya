import type { Exercise } from '../../utils/exerciseUtils';
import type { TranslateFn } from '../../utils/i18n';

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
  ];
}

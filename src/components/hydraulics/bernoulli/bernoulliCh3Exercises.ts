import {
  solveJetVaneForce,
  solvePipeBendForce,
} from '../../../utils/hydraulicsBernoulliPhysics';
import type { Exercise } from '../../../utils/exerciseUtils';
import type { TranslateFn } from '../../../utils/i18n';
import {
  createRng,
  randInt,
  roundTo,
  type ParametricExerciseTemplate,
} from '../../../utils/parametricEngine';

export interface BernCh3Preset {
  mode: 'bend' | 'jet';
  d1Mm: number;
  d2Mm: number;
  dischargeM3s: number;
  p1Kpa: number;
  bendAngleDeg: number;
  headLossM: number;
  jetDischargeM3s: number;
  jetVelocityMs: number;
  vaneAngleDeg: number;
}

const BASE_PRESET: BernCh3Preset = {
  mode: 'bend',
  d1Mm: 200,
  d2Mm: 200,
  dischargeM3s: 0.1,
  p1Kpa: 120,
  bendAngleDeg: 90,
  headLossM: 0,
  jetDischargeM3s: 0.05,
  jetVelocityMs: 10,
  vaneAngleDeg: 90,
};

export function buildBernCh3Exercises(
  applyPreset: (preset: BernCh3Preset) => void,
  t: TranslateFn
): Exercise[] {
  return [
    {
      id: 'bern-ch3-q1',
      title: t(
        '問1：90°等径水平ベンド管の x 方向スラスト力 $F_x$',
        'Q1: Horizontal 90° Pipe-Bend Thrust Force $F_x$'
      ),
      category: t('運動量方程式（ベンド管）', 'Momentum (Pipe Bend)'),
      difficulty: 'standard',
      intentTag: 'calculation',
      statement: t(
        '内径 $d_1 = d_2 = 200$ mm の水平90°ベンド管に流量 $Q = 0.10$ m³/s、静圧 $p_1 = 120$ kPa の水が損失なし（$h_L = 0$）で流入し $+y$ 方向へ曲がる。流体がベンド管（スラストブロック）へ及ぼす力の x 成分 $F_x$ (kN) を求めよ。',
        'Water flows at $Q = 0.10$ m³/s and $p_1 = 120$ kPa through a frictionless horizontal 90° uniform bend ($d = 200$ mm, turning from $+x$ to $+y$). Find the $x$-component of the thrust force $F_x$ (kN) exerted by the water on the bend.'
      ),
      mathContext: 'F_x = p_1 A_1 + \\rho Q v_1 - (p_2 A_2 + \\rho Q v_2)\\cos\\theta',
      kind: 'numeric',
      expectedValue: 4.09,
      tolerance: 0.08,
      unit: 'kN',
      inputHint: t('小数2桁程度で入力', 'Enter to ~2 decimals'),
      hint: t(
        '$\\theta = 90^\\circ$ では $\\cos 90^\\circ = 0$。圧力項 $p_1 A_1 \\approx 3.77$ kN と運動量項 $\\rho Q v_1 \\approx 0.32$ kN の和です。',
        'At $\\theta = 90^\\circ$, $\\cos 90^\\circ = 0$. Sum pressure force $p_1 A_1 \\approx 3.77$ kN and momentum flux $\\rho Q v_1 \\approx 0.32$ kN.'
      ),
      steps: [
        {
          label: t('圧力項と運動量項を足し合わせる', 'Sum pressure and momentum terms'),
          math: 'F_x = 120 \\times \\frac{\\pi (0.2)^2}{4} + \\frac{1000(0.1)(3.183)}{1000} \\approx 3.770 + 0.318 = 4.09\\text{ kN}',
        },
      ],
      answerSummary: '$F_x \\approx 4.09$ kN',
      onApplyPreset: () => applyPreset({ ...BASE_PRESET, mode: 'bend', bendAngleDeg: 90 }),
    },
    {
      id: 'bern-ch3-q2',
      title: t(
        '問2：180°Uベンド管のスラスト力 $F_x$',
        'Q2: 180° U-Bend Thrust Force $F_x$'
      ),
      category: t('運動量方程式（Uベンド）', 'Momentum (U-Bend)'),
      difficulty: 'standard',
      intentTag: 'calculation',
      statement: t(
        '等径 $d = 200$ mm・損失なしの180°Uベンド管に流量 $Q = 0.10$ m³/s、流入静圧 $p_1 = 100$ kPa の水が流れる。流体がベンド管に及ぼす x 方向の力 $F_x$ (kN) を求めよ。',
        'Water flows at $Q = 0.10$ m³/s and $p_1 = 100$ kPa through a frictionless 180° uniform U-bend ($d = 200$ mm). Find the horizontal thrust force $F_x$ (kN) exerted on the bend.'
      ),
      mathContext: 'F_x = 2(p_1 A + \\rho Q v_1)\\quad (\\theta = 180^\\circ)',
      kind: 'numeric',
      expectedValue: 6.92,
      tolerance: 0.12,
      unit: 'kN',
      inputHint: t('小数2桁程度で入力', 'Enter to ~2 decimals'),
      hint: t(
        '$\\cos 180^\\circ = -1$ のため、入口側と出口側の圧力力＋運動量力が同方向に加算され2倍になります。',
        'Because $\\cos 180^\\circ = -1$, inlet and outlet pressure plus momentum contributions double.'
      ),
      steps: [
        {
          label: t('圧力項と運動量項の和を2倍する', 'Double the sum of pressure force and momentum flux'),
          math: 'F_x = 2(3.142 + 0.318) = 6.92\\text{ kN}',
        },
      ],
      answerSummary: '$F_x \\approx 6.92$ kN',
      onApplyPreset: () =>
        applyPreset({ ...BASE_PRESET, mode: 'bend', p1Kpa: 100, bendAngleDeg: 180 }),
    },
    {
      id: 'bern-ch3-q3',
      title: t(
        '問3：90°湾曲羽根に衝突する自由噴流の力 $F_x$',
        'Q3: Free Jet Horizontal Force $F_x$ on a 90° Vane'
      ),
      category: t('運動量方程式（自由噴流）', 'Momentum (Free Jet)'),
      difficulty: 'basic',
      intentTag: 'calculation',
      statement: t(
        '大気圧中の自由噴流（流量 $Q = 0.05$ m³/s、流速 $v = 10$ m/s、$\\rho = 1000$ kg/m³）が静止した摩擦なしの90°湾曲羽根に当たり向きを変える。羽根が受ける x 方向の力 $F_x$ (kN) を求めよ。',
        'A free water jet ($Q = 0.05$ m³/s, $v = 10$ m/s, $\\rho = 1000$ kg/m³) strikes a stationary frictionless 90° curved vane. Find the horizontal force $F_x$ (kN) acting on the vane.'
      ),
      mathContext: 'F_x = \\rho Q v (1 - \\cos\\theta)',
      kind: 'numeric',
      expectedValue: 0.5,
      tolerance: 0.02,
      unit: 'kN',
      inputHint: t('kN 単位で入力', 'Enter in kN'),
      hint: t(
        '自由噴流なので圧力は0（大気圧）。$\\rho Q v = 1000 \\times 0.05 \\times 10 = 500$ N $= 0.5$ kN です。',
        'For a free jet, gauge pressure is zero. Compute $\\rho Q v = 1000 \\times 0.05 \\times 10 = 500$ N $= 0.5$ kN.'
      ),
      steps: [
        {
          label: t('運動量式に代入する', 'Substitute into the momentum equation'),
          math: 'F_x = \\frac{1000 \\times 0.05 \\times 10}{1000}(1 - \\cos 90^\\circ) = 0.50\\text{ kN}',
        },
      ],
      answerSummary: '$F_x = 0.50$ kN',
      onApplyPreset: () =>
        applyPreset({ ...BASE_PRESET, mode: 'jet', jetDischargeM3s: 0.05, jetVelocityMs: 10, vaneAngleDeg: 90 }),
    },
    {
      id: 'bern-ch3-q4',
      title: t(
        '問4：180°半円羽根が受ける自由噴流の合力 $|F|$',
        'Q4: Resultant Jet Force $|F|$ on a 180° Vane'
      ),
      category: t('運動量方程式（自由噴流）', 'Momentum (Free Jet)'),
      difficulty: 'basic',
      intentTag: 'calculation',
      statement: t(
        '流量 $Q = 0.04$ m³/s、流速 $v = 15$ m/s の自由噴流が180°反転する静止湾曲羽根に当たるとき、羽根が受ける合力 $|F|$ (kN) を求めよ。',
        'A free jet ($Q = 0.04$ m³/s, $v = 15$ m/s) reverses 180° on a stationary curved vane. Find the resultant force magnitude $|F|$ (kN) on the vane.'
      ),
      mathContext: '|F| = 2\\rho Q v \\sin\\!\\left(\\frac{\\theta}{2}\\right)',
      kind: 'numeric',
      expectedValue: 1.2,
      tolerance: 0.03,
      unit: 'kN',
      inputHint: t('kN 単位で入力', 'Enter in kN'),
      hint: t(
        '$\\sin(180^\\circ/2) = 1$ より $|F| = 2\\rho Q v$（直角平板の2倍）となります。',
        'Since $\\sin(90^\\circ) = 1$, $|F| = 2\\rho Q v$ (twice the force on a flat plate).'
      ),
      steps: [
        {
          label: t('半円羽根の合力公式を計算する', 'Evaluate the 180° vane force'),
          math: '|F| = \\frac{2 \\times 1000 \\times 0.04 \\times 15}{1000} = 1.20\\text{ kN}',
        },
      ],
      answerSummary: '$|F| = 1.20$ kN',
      onApplyPreset: () =>
        applyPreset({ ...BASE_PRESET, mode: 'jet', jetDischargeM3s: 0.04, jetVelocityMs: 15, vaneAngleDeg: 180 }),
    },
  ];
}

export function buildBernCh3ParametricTemplates(
  applyPreset: (preset: BernCh3Preset) => void,
  t: TranslateFn
): ParametricExerciseTemplate[] {
  return [
    {
      id: 'bern-ch3-var-bend',
      label: t('90°ベンド管スラスト力類題', '90° Pipe-Bend Thrust Variant'),
      difficulty: 'standard',
      build: (seed) => {
        const rng = createRng(seed);
        const p1Kpa = randInt(rng, 8, 20) * 10;
        const dischargeM3s = roundTo(randInt(rng, 4, 12) * 0.01, 2);
        const preset: BernCh3Preset = {
          ...BASE_PRESET,
          mode: 'bend',
          p1Kpa,
          dischargeM3s,
          bendAngleDeg: 90,
        };
        const res = solvePipeBendForce({
          d1Mm: 200,
          d2Mm: 200,
          dischargeM3s,
          p1Kpa,
          bendAngleDeg: 90,
          headLossM: 0,
        });
        const ans = roundTo(res.fMagKn, 2);
        return {
          id: 'bern-ch3-var-bend',
          isGenerated: true,
          category: t('類題（ベンド管スラスト力）', 'Variant (Pipe Bend)'),
          difficulty: 'standard',
          intentTag: 'calculation',
          title: t(
            `類題：90°ベンド管の合力 $|F|$（Q=${dischargeM3s} m³/s, p1=${p1Kpa} kPa）`,
            `Variant: 90° Bend Resultant $|F|$ (Q=${dischargeM3s} m³/s, p1=${p1Kpa} kPa)`
          ),
          statement: t(
            `等径 $d = 200$ mm・無損失の水平90°ベンド管に $Q = ${dischargeM3s}$ m³/s、$p_1 = ${p1Kpa}$ kPa の水が流れるとき、流体がベンド管へ及ぼすスラスト合力 $|F|$ (kN) を求めよ。`,
            `Water flows at $Q = ${dischargeM3s}$ m³/s and $p_1 = ${p1Kpa}$ kPa through a frictionless 90° uniform bend ($d = 200$ mm). Find the thrust resultant $|F|$ (kN) on the bend.`
          ),
          mathContext: `|F| = \\sqrt{2}(p_1 A + \\rho Q v_1)`,
          kind: 'numeric',
          expectedValue: ans,
          tolerance: 0.15,
          unit: 'kN',
          inputHint: t('小数2桁程度で入力', 'Enter to ~2 decimals'),
          hint: t(
            `圧力項 $p_1 A = ${roundTo(res.pressureForce1Kn, 3)}$ kN、運動量項 $\\rho Q v_1 = ${roundTo(res.momentumFlux1Kn, 3)}$ kN を足して $\\sqrt{2}$ 倍します。`,
            `Add $p_1 A = ${roundTo(res.pressureForce1Kn, 3)}$ kN and $\\rho Q v_1 = ${roundTo(res.momentumFlux1Kn, 3)}$ kN, then multiply by $\\sqrt{2}$.`
          ),
          steps: [
            {
              label: t('合力を算出する', 'Compute resultant magnitude'),
              math: `|F| = \\sqrt{2}(${roundTo(res.pressureForce1Kn, 3)} + ${roundTo(res.momentumFlux1Kn, 3)}) = ${ans}\\text{ kN}`,
            },
          ],
          answerSummary: `$|F| = ${ans}$ kN`,
          onApplyPreset: () => applyPreset(preset),
        };
      },
    },
    {
      id: 'bern-ch3-var-jet',
      label: t('湾曲羽根の噴流合力類題', 'Curved Vane Jet Force Variant'),
      difficulty: 'basic',
      build: (seed) => {
        const rng = createRng(seed);
        const q = roundTo(randInt(rng, 2, 8) * 0.01, 2);
        const v = randInt(rng, 8, 20);
        const angle = [60, 90, 120, 180][randInt(rng, 0, 3)];
        const res = solveJetVaneForce({ dischargeM3s: q, velocityMs: v, vaneAngleDeg: angle });
        const ans = roundTo(res.fMagKn, 2);
        const preset: BernCh3Preset = {
          ...BASE_PRESET,
          mode: 'jet',
          jetDischargeM3s: q,
          jetVelocityMs: v,
          vaneAngleDeg: angle,
        };
        return {
          id: 'bern-ch3-var-jet',
          isGenerated: true,
          category: t('類題（自由噴流）', 'Variant (Free Jet)'),
          difficulty: 'basic',
          intentTag: 'calculation',
          title: t(
            `類題：${angle}°湾曲羽根が受ける噴流合力 $|F|$（Q=${q}, v=${v}）`,
            `Variant: Jet Force $|F|$ on ${angle}° Vane (Q=${q}, v=${v})`
          ),
          statement: t(
            `流量 $Q = ${q}$ m³/s、流速 $v = ${v}$ m/s の自由噴流が偏向角 $\\theta = ${angle}^\\circ$ の摩擦なし静止羽根に衝突するときの合力 $|F|$ (kN) を求めよ。`,
            `A free jet ($Q = ${q}$ m³/s, $v = ${v}$ m/s) deflects by $\\theta = ${angle}^\\circ$ on a frictionless stationary vane. Find the resultant force $|F|$ (kN).`
          ),
          mathContext: `|F| = 2\\rho Q v \\sin\\!\\left(\\frac{\\theta}{2}\\right)`,
          kind: 'numeric',
          expectedValue: ans,
          tolerance: 0.05,
          unit: 'kN',
          inputHint: t('小数2桁程度で入力', 'Enter to ~2 decimals'),
          hint: t(
            `$\\theta/2 = ${angle / 2}^\\circ$ を $2\\rho Q v \\sin(\\theta/2)$ に代入してください。`,
            `Substitute $\\theta/2 = ${angle / 2}^\\circ$ into $2\\rho Q v \\sin(\\theta/2)$.`
          ),
          steps: [
            {
              label: t('合力式で計算する', 'Evaluate resultant force'),
              math: `|F| = 2 \\times ${q} \\times ${v} \\times \\sin(${angle / 2}^\\circ) = ${ans}\\text{ kN}`,
            },
          ],
          answerSummary: `$|F| = ${ans}$ kN`,
          onApplyPreset: () => applyPreset(preset),
        };
      },
    },
  ];
}

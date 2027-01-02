import { STANDARD_GRAVITY } from '../../../utils/civilPhysics';
import {
  solveVenturiBernoulli,
  type VenturiBernoulliInputs,
} from '../../../utils/hydraulicsBernoulliPhysics';
import type { Exercise } from '../../../utils/exerciseUtils';
import type { TranslateFn } from '../../../utils/i18n';
import {
  createRng,
  randInt,
  roundTo,
  type ParametricExerciseTemplate,
} from '../../../utils/parametricEngine';

export type BernCh1Preset = VenturiBernoulliInputs;

export function buildBernCh1Exercises(
  applyPreset: (preset: BernCh1Preset) => void,
  t: TranslateFn
): Exercise[] {
  return [
    {
      id: 'bern-ch1-q1',
      title: t(
        '問1：ベンチュリ管の連続の式（絞り部流速 $v_2$）',
        'Q1: Venturi Throat Velocity $v_2$ via Continuity'
      ),
      category: t('連続の式・ベンチュリ計', 'Continuity & Venturi'),
      difficulty: 'basic',
      intentTag: 'calculation',
      statement: t(
        '内径 $d_1 = 200$ mm から $d_2 = 100$ mm へ絞られた水平ベンチュリ管に流量 $Q = 0.05$ m³/s の水が流れている。絞り部（断面2）の平均流速 $v_2$ (m/s) を求めよ。',
        'Water flows at $Q = 0.05$ m³/s through a horizontal Venturi meter tapering from $d_1 = 200$ mm to $d_2 = 100$ mm. Find the mean throat velocity $v_2$ (m/s).'
      ),
      mathContext: 'Q = A_1 v_1 = A_2 v_2,\\quad A_2 = \\frac{\\pi d_2^2}{4}',
      kind: 'numeric',
      expectedValue: 6.37,
      tolerance: 0.08,
      unit: 'm/s',
      inputHint: t('小数2桁程度で入力', 'Enter to ~2 decimals'),
      hint: t(
        '$d_2 = 0.1$ m より断面積 $A_2 = \\pi (0.1)^2 / 4 \\approx 7.854 \\times 10^{-3}$ m² です。$v_2 = Q / A_2$ を計算してください。',
        'With $d_2 = 0.1$ m, $A_2 = \\pi (0.1)^2 / 4 \\approx 7.854 \\times 10^{-3}$ m². Evaluate $v_2 = Q / A_2$.'
      ),
      steps: [
        {
          label: t('絞り部断面積から流速を算出する', 'Compute throat velocity from area'),
          math: 'v_2 = \\frac{0.05}{\\pi \\times 0.1^2 / 4} \\approx 6.37\\text{ m/s}',
        },
      ],
      answerSummary: '$v_2 \\approx 6.37$ m/s',
      onApplyPreset: () =>
        applyPreset({
          d1Mm: 200,
          d2Mm: 100,
          dischargeM3s: 0.05,
          z1M: 2,
          z2M: 2,
          p1Kpa: 150,
          headLossM: 0,
          manometerSG: 13.6,
        }),
    },
    {
      id: 'bern-ch1-q2',
      title: t(
        '問2：ベルヌーイの定理による絞り部静圧 $p_2$',
        'Q2: Throat Gauge Pressure $p_2$ via Bernoulli Equation'
      ),
      category: t('ベルヌーイの定理', 'Bernoulli Conservation'),
      difficulty: 'standard',
      intentTag: 'calculation',
      statement: t(
        '水平管（$z_1 = z_2 = 2$ m、損失無視 $h_L = 0$）において、$d_1 = 200$ mm の静圧 $p_1 = 150$ kPa、流量 $Q = 0.04$ m³/s のとき、$d_2 = 100$ mm の絞り部静圧 $p_2$ (kPa、水の密度 $\\rho = 1000$ kg/m³) を求めよ。',
        'In a horizontal frictionless Venturi ($z_1 = z_2 = 2$ m, $h_L = 0$) carrying water ($\\rho = 1000$ kg/m³) at $Q = 0.04$ m³/s, inlet $d_1 = 200$ mm has $p_1 = 150$ kPa. Find throat gauge pressure $p_2$ (kPa) at $d_2 = 100$ mm.'
      ),
      mathContext: 'p_2 = p_1 + \\frac{\\rho}{2}(v_1^2 - v_2^2)',
      kind: 'numeric',
      expectedValue: 137.84,
      tolerance: 0.4,
      unit: 'kPa',
      inputHint: t('数値を入力', 'Enter a number'),
      hint: t(
        '$v_1 \\approx 1.273$ m/s、$v_2 = 4v_1 \\approx 5.093$ m/s。動圧増加分 $\\frac{\\rho}{2}(v_2^2 - v_1^2) \\approx 12.16$ kPa だけ静圧が低下します。',
        '$v_1 \\approx 1.273$ m/s and $v_2 = 4v_1 \\approx 5.093$ m/s. Static pressure drops by the dynamic pressure gain $\\frac{\\rho}{2}(v_2^2 - v_1^2) \\approx 12.16$ kPa.'
      ),
      steps: [
        {
          label: t('両断面の流速を求める', 'Compute both velocities'),
          math: 'v_1 \\approx 1.273\\text{ m/s},\\quad v_2 \\approx 5.093\\text{ m/s}',
        },
        {
          label: t('ベルヌーイ式から $p_2$ を計算する', 'Solve for $p_2$'),
          math: 'p_2 = 150 + \\frac{1000(1.273^2 - 5.093^2)}{2000} \\approx 137.84\\text{ kPa}',
        },
      ],
      answerSummary: '$p_2 \\approx 137.84$ kPa',
      onApplyPreset: () =>
        applyPreset({
          d1Mm: 200,
          d2Mm: 100,
          dischargeM3s: 0.04,
          z1M: 2,
          z2M: 2,
          p1Kpa: 150,
          headLossM: 0,
          manometerSG: 13.6,
        }),
    },
    {
      id: 'bern-ch1-q3',
      title: t(
        '問3：ピトー管の速度水頭（よどみ点水位上昇 $\\Delta h$）',
        'Q3: Pitot Tube Velocity Head $\\Delta h$'
      ),
      category: t('ピトー管・EGL/HGL', 'Pitot Tube & EGL/HGL'),
      difficulty: 'basic',
      intentTag: 'calculation',
      statement: t(
        '流速 $v_1 = 4.0$ m/s の水流にピトー管を設置したとき、静圧孔と総圧孔の水頭差（速度水頭 $v_1^2/(2g)$）を $g = 9.80665$ m/s² として求めよ (m)。',
        'A Pitot tube measures a stream moving at $v_1 = 4.0$ m/s. Using $g = 9.80665$ m/s², find the velocity head difference $v_1^2/(2g)$ (m) between stagnation and static taps.'
      ),
      mathContext: '\\Delta h_{\\text{Pitot}} = \\frac{v_1^2}{2g},\\quad g = 9.80665\\text{ m/s}^2',
      kind: 'numeric',
      expectedValue: 0.816,
      tolerance: 0.01,
      unit: 'm',
      inputHint: t('小数3桁程度で入力', 'Enter to ~3 decimals'),
      hint: t(
        '$4^2 / (2 \\times 9.80665) = 16 / 19.6133$ を計算します。',
        'Evaluate $4^2 / (2 \\times 9.80665) = 16 / 19.6133$.'
      ),
      steps: [
        {
          label: t('速度水頭式に代入する', 'Evaluate velocity head'),
          math: '\\Delta h = \\frac{4.0^2}{2 \\times 9.80665} \\approx 0.816\\text{ m}',
        },
      ],
      answerSummary: '$\\Delta h \\approx 0.816$ m',
      onApplyPreset: () =>
        applyPreset({
          d1Mm: 200,
          d2Mm: 120,
          dischargeM3s: 0.12566,
          z1M: 1,
          z2M: 1,
          p1Kpa: 100,
          headLossM: 0,
          manometerSG: 13.6,
        }),
    },
    {
      id: 'bern-ch1-q4',
      title: t(
        '問4：水銀U字管マノメータの読み $\\Delta h$',
        'Q4: Mercury U-Tube Manometer Deflection $\\Delta h$'
      ),
      category: t('差圧計・マノメータ', 'Manometer Reading'),
      difficulty: 'standard',
      intentTag: 'calculation',
      statement: t(
        'ベンチュリ管2断面間の動水勾配線（HGL）差が $\\Delta H_p = 1.26$ m のとき、比重 $s_m = 13.6$ の水銀を用いたU字管マノメータの液面差 $\\Delta h$ (m) を求めよ。',
        'When the piezometric head (HGL) drop across a Venturi meter is $\\Delta H_p = 1.26$ m, find the deflection $\\Delta h$ (m) in a mercury U-tube manometer ($s_m = 13.6$).'
      ),
      mathContext: '\\Delta H_p = (s_m - 1)\\Delta h \\implies \\Delta h = \\frac{\\Delta H_p}{s_m - 1}',
      kind: 'numeric',
      expectedValue: 0.1,
      tolerance: 0.005,
      unit: 'm',
      inputHint: t('数値を入力', 'Enter a number'),
      hint: t(
        '水柱と水銀柱の密度差比 $(s_m - 1) = 12.6$ で $\\Delta H_p = 1.26$ m を割ります。',
        'Divide $\\Delta H_p = 1.26$ m by the relative specific gravity difference $(s_m - 1) = 12.6$.'
      ),
      steps: [
        {
          label: t('マノメータ換算式を適用する', 'Apply the differential manometer relation'),
          math: '\\Delta h = \\frac{1.26}{13.6 - 1} = 0.100\\text{ m}',
        },
      ],
      answerSummary: '$\\Delta h = 0.10$ m',
      onApplyPreset: () =>
        applyPreset({
          d1Mm: 200,
          d2Mm: 100,
          dischargeM3s: 0.04,
          z1M: 2,
          z2M: 2,
          p1Kpa: 150,
          headLossM: 0,
          manometerSG: 13.6,
        }),
    },
  ];
}

export function buildBernCh1ParametricTemplates(
  applyPreset: (preset: BernCh1Preset) => void,
  t: TranslateFn
): ParametricExerciseTemplate[] {
  return [
    {
      id: 'bern-ch1-var-p2',
      label: t('ベンチュリ絞り部圧力の類題', 'Venturi Throat Pressure Variant'),
      difficulty: 'standard',
      build: (seed) => {
        const rng = createRng(seed);
        const q = roundTo(randInt(rng, 2, 6) * 0.01, 2);
        const p1 = randInt(rng, 10, 22) * 10;
        const preset: BernCh1Preset = {
          d1Mm: 200,
          d2Mm: 100,
          dischargeM3s: q,
          z1M: 2,
          z2M: 2,
          p1Kpa: p1,
          headLossM: 0,
          manometerSG: 13.6,
        };
        const res = solveVenturiBernoulli(preset);
        const ans = roundTo(res.p2Kpa, 2);
        return {
          id: 'bern-ch1-var-p2',
          isGenerated: true,
          category: t('類題（ベルヌーイの定理）', 'Variant (Bernoulli)'),
          difficulty: 'standard',
          intentTag: 'calculation',
          title: t(
            `類題：水平ベンチュリの絞り部静圧 $p_2$（Q=${q} m³/s, p1=${p1} kPa）`,
            `Variant: Venturi Throat Pressure $p_2$ (Q=${q} m³/s, p1=${p1} kPa)`
          ),
          statement: t(
            `水平・無損失（$z_1 = z_2 = 2$ m, $h_L = 0$）のベンチュリ管（$d_1 = 200$ mm, $d_2 = 100$ mm）に流量 $Q = ${q}$ m³/s、流入静圧 $p_1 = ${p1}$ kPa の水が流れるとき、絞り部静圧 $p_2$ (kPa) を求めよ。`,
            `Water flows at $Q = ${q}$ m³/s through a horizontal frictionless Venturi ($d_1 = 200$ mm, $d_2 = 100$ mm, $h_L = 0$) with $p_1 = ${p1}$ kPa. Find throat gauge pressure $p_2$ (kPa).`
          ),
          mathContext: `p_2 = p_1 + \\frac{\\rho}{2}(v_1^2 - v_2^2)`,
          kind: 'numeric',
          expectedValue: ans,
          tolerance: 0.6,
          unit: 'kPa',
          inputHint: t('数値を入力', 'Enter a number'),
          hint: t(
            `流速は $v_1 = ${roundTo(res.v1Ms, 3)}$ m/s、$v_2 = ${roundTo(res.v2Ms, 3)}$ m/s です。`,
            `Velocities are $v_1 = ${roundTo(res.v1Ms, 3)}$ m/s and $v_2 = ${roundTo(res.v2Ms, 3)}$ m/s.`
          ),
          steps: [
            {
              label: t('動圧差を差し引いて $p_2$ を求める', 'Subtract dynamic pressure increase'),
              math: `p_2 = ${p1} - ${roundTo(res.deltaPKpa, 2)} = ${ans}\\text{ kPa}`,
            },
          ],
          answerSummary: `$p_2 = ${ans}$ kPa`,
          onApplyPreset: () => applyPreset(preset),
        };
      },
    },
    {
      id: 'bern-ch1-var-vh',
      label: t('ピトー管速度水頭類題', 'Pitot Velocity Head Variant'),
      difficulty: 'basic',
      build: (seed) => {
        const rng = createRng(seed);
        const v = roundTo(randInt(rng, 2, 10) * 0.5, 1);
        const ans = roundTo((v * v) / (2 * STANDARD_GRAVITY), 3);
        const d1 = 200;
        const q = roundTo(((Math.PI * 0.2 * 0.2) / 4) * v, 4);
        const preset: BernCh1Preset = {
          d1Mm: d1,
          d2Mm: 120,
          dischargeM3s: q,
          z1M: 1,
          z2M: 1,
          p1Kpa: 120,
          headLossM: 0,
          manometerSG: 13.6,
        };
        return {
          id: 'bern-ch1-var-vh',
          isGenerated: true,
          category: t('類題（速度水頭）', 'Variant (Velocity Head)'),
          difficulty: 'basic',
          intentTag: 'calculation',
          title: t(
            `類題：ピトー管の速度水頭（v=${v} m/s）`,
            `Variant: Pitot Velocity Head (v=${v} m/s)`
          ),
          statement: t(
            `流速 $v_1 = ${v}$ m/s の水流に対する速度水頭 $v_1^2 / (2g)$ (m) を $g = 9.80665$ m/s² として求めよ。`,
            `Find the velocity head $v_1^2 / (2g)$ (m) for a stream at $v_1 = ${v}$ m/s using $g = 9.80665$ m/s².`
          ),
          mathContext: `h_v = \\frac{v_1^2}{2g},\\quad g = 9.80665\\text{ m/s}^2`,
          kind: 'numeric',
          expectedValue: ans,
          tolerance: 0.01,
          unit: 'm',
          inputHint: t('小数3桁程度で入力', 'Enter to ~3 decimals'),
          hint: t(
            `$${v}^2 / (2 \\times 9.80665)$ を計算します。`,
            `Evaluate $${v}^2 / (2 \\times 9.80665)$.`
          ),
          steps: [
            {
              label: t('速度水頭を計算する', 'Evaluate velocity head'),
              math: `h_v = \\frac{${v}^2}{2 \\times 9.80665} = ${ans}\\text{ m}`,
            },
          ],
          answerSummary: `$h_v = ${ans}$ m`,
          onApplyPreset: () => applyPreset(preset),
        };
      },
    },
  ];
}

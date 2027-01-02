import {
  solveOrificeJet,
  solveSuddenExpansion,
} from '../../../utils/hydraulicsBernoulliPhysics';
import type { Exercise } from '../../../utils/exerciseUtils';
import type { TranslateFn } from '../../../utils/i18n';
import {
  createRng,
  randInt,
  roundTo,
  type ParametricExerciseTemplate,
} from '../../../utils/parametricEngine';

export interface BernCh2Preset {
  mode: 'orifice' | 'weir' | 'expansion';
  headM: number;
  orificeDiameterMm: number;
  cv: number;
  cc: number;
  dropY0M: number;
  weirType: 'rectangular' | 'v-notch';
  widthM: number;
  notchAngleDeg: number;
  weirCd: number;
  d1Mm: number;
  d2Mm: number;
  dischargeM3s: number;
}

const BASE_PRESET: BernCh2Preset = {
  mode: 'orifice',
  headM: 4,
  orificeDiameterMm: 100,
  cv: 0.98,
  cc: 0.62,
  dropY0M: 1,
  weirType: 'rectangular',
  widthM: 1.5,
  notchAngleDeg: 90,
  weirCd: 0.62,
  d1Mm: 100,
  d2Mm: 200,
  dischargeM3s: 0.04,
};

export function buildBernCh2Exercises(
  applyPreset: (preset: BernCh2Preset) => void,
  t: TranslateFn
): Exercise[] {
  return [
    {
      id: 'bern-ch2-q1',
      title: t(
        '問1：オリフィスの流出流量 $Q$ (L/s)',
        'Q1: Orifice Discharge $Q$ (L/s)'
      ),
      category: t('オリフィス', 'Orifice Flow'),
      difficulty: 'basic',
      intentTag: 'calculation',
      statement: t(
        '作用水頭 $H = 4.0$ m の水槽側壁に設けた円形オリフィス（口径 $d = 100$ mm、流速係数 $C_v = 0.98$、収縮係数 $C_c = 0.62$）の流出流量 $Q$ (L/s) を $g = 9.80665$ m/s² として求めよ。',
        'A circular orifice ($d = 100$ mm, $C_v = 0.98$, $C_c = 0.62$) operates under head $H = 4.0$ m. Using $g = 9.80665$ m/s², find the discharge $Q$ (L/s).'
      ),
      mathContext: 'C_d = C_v C_c,\\quad Q = C_d A_0 \\sqrt{2gH}',
      kind: 'numeric',
      expectedValue: 42.27,
      tolerance: 0.5,
      unit: 'L/s',
      inputHint: t('L/s 単位で入力', 'Enter in L/s'),
      hint: t(
        '流量係数 $C_d = 0.98 \\times 0.62 = 0.6076$、理論流速 $\\sqrt{2gH} \\approx 8.857$ m/s。m³/s を 1000 倍して L/s に換算します。',
        'Discharge coefficient $C_d = 0.98 \\times 0.62 = 0.6076$, theoretical velocity $\\sqrt{2gH} \\approx 8.857$ m/s. Multiply m³/s by 1000 for L/s.'
      ),
      steps: [
        {
          label: t('流量係数と理論流速を計算し $Q$ を求める', 'Evaluate $C_d$, $v_{\\text{theo}}$, and $Q$'),
          math: 'Q = 0.6076 \\times \\frac{\\pi (0.1)^2}{4} \\times \\sqrt{2 \\times 9.80665 \\times 4} \\times 1000 \\approx 42.27\\text{ L/s}',
        },
      ],
      answerSummary: '$Q \\approx 42.27$ L/s',
      onApplyPreset: () => applyPreset({ ...BASE_PRESET, mode: 'orifice' }),
    },
    {
      id: 'bern-ch2-q2',
      title: t(
        '問2：全幅長方形堰の越流流量 $Q$',
        'Q2: Rectangular Weir Discharge $Q$'
      ),
      category: t('長方形堰', 'Rectangular Weir'),
      difficulty: 'standard',
      intentTag: 'calculation',
      statement: t(
        '堰幅 $B = 1.5$ m、越流水頭 $H = 0.30$ m、流量係数 $C_d = 0.62$ の長方形堰における越流流量 $Q$ (m³/s) を $g = 9.80665$ m/s² として求めよ。',
        'Find the discharge $Q$ (m³/s) over a rectangular weir of width $B = 1.5$ m, head $H = 0.30$ m, and $C_d = 0.62$ using $g = 9.80665$ m/s².'
      ),
      mathContext: 'Q = \\frac{2}{3} C_d B \\sqrt{2g}\\, H^{3/2}',
      kind: 'numeric',
      expectedValue: 0.451,
      tolerance: 0.01,
      unit: 'm³/s',
      inputHint: t('小数3桁程度で入力', 'Enter to ~3 decimals'),
      hint: t(
        '$0.30^{3/2} \\approx 0.1643$、$\\sqrt{2g} \\approx 4.4287$ を用います。',
        'Use $0.30^{3/2} \\approx 0.1643$ and $\\sqrt{2g} \\approx 4.4287$.'
      ),
      steps: [
        {
          label: t('長方形堰の公式に代入する', 'Substitute into the rectangular weir formula'),
          math: 'Q = \\frac{2}{3}(0.62)(1.5)\\sqrt{2 \\times 9.80665}(0.30)^{3/2} \\approx 0.451\\text{ m}^3/\\text{s}',
        },
      ],
      answerSummary: '$Q \\approx 0.451$ m³/s',
      onApplyPreset: () =>
        applyPreset({ ...BASE_PRESET, mode: 'weir', weirType: 'rectangular', widthM: 1.5, headM: 0.3, weirCd: 0.62 }),
    },
    {
      id: 'bern-ch2-q3',
      title: t(
        '問3：直角三角堰（Vノッチ）の越流流量 $Q$ (L/s)',
        'Q3: 90° V-Notch Weir Discharge $Q$ (L/s)'
      ),
      category: t('三角堰（Vノッチ）', 'V-Notch Weir'),
      difficulty: 'standard',
      intentTag: 'calculation',
      statement: t(
        '頂角 $\\theta = 90^\\circ$ の三角堰において、越流水頭 $H = 0.25$ m、流量係数 $C_d = 0.60$ のときの越流流量 $Q$ (L/s) を $g = 9.80665$ m/s² として求めよ。',
        'For a $90^\\circ$ V-notch weir with head $H = 0.25$ m and $C_d = 0.60$, find discharge $Q$ (L/s) using $g = 9.80665$ m/s².'
      ),
      mathContext: 'Q = \\frac{8}{15} C_d \\tan\\!\\left(\\frac{\\theta}{2}\\right)\\sqrt{2g}\\,H^{5/2}',
      kind: 'numeric',
      expectedValue: 44.29,
      tolerance: 0.6,
      unit: 'L/s',
      inputHint: t('L/s 単位で入力', 'Enter in L/s'),
      hint: t(
        '$\\theta = 90^\\circ$ なので $\\tan(\\theta/2) = 1$、$H^{5/2} = 0.25^{2.5} = 1/32 = 0.03125$ です。',
        'For $\\theta = 90^\\circ$, $\\tan(\\theta/2) = 1$ and $0.25^{5/2} = 1/32 = 0.03125$.'
      ),
      steps: [
        {
          label: t('三角堰の公式で m³/s を算出し L/s に換算する', 'Compute in m³/s and convert to L/s'),
          math: 'Q = \\frac{8}{15}(0.60)(1)\\sqrt{2 \\times 9.80665}(0.03125) \\times 1000 \\approx 44.29\\text{ L/s}',
        },
      ],
      answerSummary: '$Q \\approx 44.29$ L/s',
      onApplyPreset: () =>
        applyPreset({ ...BASE_PRESET, mode: 'weir', weirType: 'v-notch', notchAngleDeg: 90, headM: 0.25, weirCd: 0.6 }),
    },
    {
      id: 'bern-ch2-q4',
      title: t(
        '問4：ボルダ–カルノー急拡大損失水頭 $h_e$',
        'Q4: Borda–Carnot Sudden Expansion Head Loss $h_e$'
      ),
      category: t('局所損失（急拡大）', 'Sudden Expansion Loss'),
      difficulty: 'exam',
      intentTag: 'calculation',
      statement: t(
        '管径が $d_1 = 100$ mm から $d_2 = 200$ mm へ急拡大する管路に流量 $Q = 0.04$ m³/s の水が流れている。ボルダ–カルノーの式で急拡大損失水頭 $h_e$ (m) を求めよ。',
        'Water flows at $Q = 0.04$ m³/s through a sudden pipe expansion from $d_1 = 100$ mm to $d_2 = 200$ mm. Find the Borda–Carnot head loss $h_e$ (m).'
      ),
      mathContext: 'h_e = \\frac{(v_1 - v_2)^2}{2g},\\quad g = 9.80665\\text{ m/s}^2',
      kind: 'numeric',
      expectedValue: 0.744,
      tolerance: 0.015,
      unit: 'm',
      inputHint: t('小数3桁程度で入力', 'Enter to ~3 decimals'),
      hint: t(
        '$v_1 \\approx 5.093$ m/s、$v_2 = v_1 / 4 \\approx 1.273$ m/s より $v_1 - v_2 \\approx 3.820$ m/s です。',
        '$v_1 \\approx 5.093$ m/s and $v_2 = v_1 / 4 \\approx 1.273$ m/s, so $v_1 - v_2 \\approx 3.820$ m/s.'
      ),
      steps: [
        {
          label: t('ボルダ–カルノー式に代入する', 'Apply the Borda–Carnot formula'),
          math: 'h_e = \\frac{(5.093 - 1.273)^2}{2 \\times 9.80665} \\approx 0.744\\text{ m}',
        },
      ],
      answerSummary: '$h_e \\approx 0.744$ m',
      onApplyPreset: () =>
        applyPreset({ ...BASE_PRESET, mode: 'expansion', d1Mm: 100, d2Mm: 200, dischargeM3s: 0.04 }),
    },
  ];
}

export function buildBernCh2ParametricTemplates(
  applyPreset: (preset: BernCh2Preset) => void,
  t: TranslateFn
): ParametricExerciseTemplate[] {
  return [
    {
      id: 'bern-ch2-var-orifice-reach',
      label: t('オリフィス噴流の水平到達距離類題', 'Orifice Jet Reach Variant'),
      difficulty: 'basic',
      build: (seed) => {
        const rng = createRng(seed);
        const headM = roundTo(randInt(rng, 2, 8) * 0.5, 1);
        const dropY0M = roundTo(randInt(rng, 2, 6) * 0.5, 1);
        const cv = 0.96;
        const res = solveOrificeJet({ headM, orificeDiameterMm: 100, cv, cc: 0.62, dropY0M });
        const ans = roundTo(res.jetReachXM, 2);
        return {
          id: 'bern-ch2-var-orifice-reach',
          isGenerated: true,
          category: t('類題（オリフィス噴流）', 'Variant (Orifice Jet)'),
          difficulty: 'basic',
          intentTag: 'calculation',
          title: t(
            `類題：オリフィス水平到達距離 $X$（H=${headM} m, y0=${dropY0M} m）`,
            `Variant: Jet Horizontal Reach $X$ (H=${headM} m, y0=${dropY0M} m)`
          ),
          statement: t(
            `作用水頭 $H = ${headM}$ m、流速係数 $C_v = ${cv}$ のオリフィスから水平に噴出した水が、鉛直距離 $y_0 = ${dropY0M}$ m 落下したときの水平到達距離 $X$ (m) を求めよ。`,
            `Water exits horizontally from an orifice ($H = ${headM}$ m, $C_v = ${cv}$). Find the horizontal reach $X$ (m) after falling vertically by $y_0 = ${dropY0M}$ m.`
          ),
          mathContext: `X = 2 C_v \\sqrt{H y_0}`,
          kind: 'numeric',
          expectedValue: ans,
          tolerance: 0.05,
          unit: 'm',
          inputHint: t('小数2桁程度で入力', 'Enter to ~2 decimals'),
          hint: t(
            '重力加速度が相殺された幾何公式 $X = 2 C_v \\sqrt{H y_0}$ を用います。',
            'Gravity cancels out, leaving $X = 2 C_v \\sqrt{H y_0}$.'
          ),
          steps: [
            {
              label: t('水平到達距離を計算する', 'Evaluate horizontal reach'),
              math: `X = 2(${cv})\\sqrt{${headM} \\times ${dropY0M}} = ${ans}\\text{ m}`,
            },
          ],
          answerSummary: `$X = ${ans}$ m`,
          onApplyPreset: () => applyPreset({ ...BASE_PRESET, mode: 'orifice', headM, cv, dropY0M }),
        };
      },
    },
    {
      id: 'bern-ch2-var-borda',
      label: t('急拡大損失水頭類題', 'Borda-Carnot Loss Variant'),
      difficulty: 'standard',
      build: (seed) => {
        const rng = createRng(seed);
        const q = roundTo(randInt(rng, 2, 7) * 0.01, 2);
        const preset: BernCh2Preset = {
          ...BASE_PRESET,
          mode: 'expansion',
          d1Mm: 100,
          d2Mm: 200,
          dischargeM3s: q,
        };
        const res = solveSuddenExpansion({ d1Mm: 100, d2Mm: 200, dischargeM3s: q });
        const ans = roundTo(res.headLossM, 3);
        return {
          id: 'bern-ch2-var-borda',
          isGenerated: true,
          category: t('類題（急拡大損失）', 'Variant (Sudden Expansion)'),
          difficulty: 'standard',
          intentTag: 'calculation',
          title: t(
            `類題：ボルダ–カルノー急拡大損失 $h_e$（Q=${q} m³/s）`,
            `Variant: Sudden Expansion Loss $h_e$ (Q=${q} m³/s)`
          ),
          statement: t(
            `管径 $d_1 = 100$ mm から $d_2 = 200$ mm への急拡大管に流量 $Q = ${q}$ m³/s が流れるとき、損失水頭 $h_e$ (m) を $g = 9.80665$ m/s² で求めよ。`,
            `Find the Borda–Carnot head loss $h_e$ (m) for $Q = ${q}$ m³/s expanding from $d_1 = 100$ mm to $d_2 = 200$ mm ($g = 9.80665$ m/s²).`
          ),
          mathContext: `h_e = \\frac{(v_1 - v_2)^2}{2g}`,
          kind: 'numeric',
          expectedValue: ans,
          tolerance: 0.025,
          unit: 'm',
          inputHint: t('小数3桁程度で入力', 'Enter to ~3 decimals'),
          hint: t(
            `$v_1 = ${roundTo(res.v1Ms, 2)}$ m/s、$v_2 = ${roundTo(res.v2Ms, 2)}$ m/s です。`,
            `$v_1 = ${roundTo(res.v1Ms, 2)}$ m/s and $v_2 = ${roundTo(res.v2Ms, 2)}$ m/s.`
          ),
          steps: [
            {
              label: t('損失水頭を算出する', 'Compute head loss'),
              math: `h_e = \\frac{(${roundTo(res.v1Ms, 2)} - ${roundTo(res.v2Ms, 2)})^2}{2 \\times 9.80665} = ${ans}\\text{ m}`,
            },
          ],
          answerSummary: `$h_e = ${ans}$ m`,
          onApplyPreset: () => applyPreset(preset),
        };
      },
    },
  ];
}

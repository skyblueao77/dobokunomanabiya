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
        '中心 $C = (\\sigma_1 + \\sigma_3)/2 = 160$ kPa、半径 $R = (\\sigma_1 - \\sigma_3)/2 = 60$ kPa、円上の角度は $2\\theta = 60^\\circ$ です。',
        'Circle center $C = (\\sigma_1 + \\sigma_3)/2 = 160$ kPa, radius $R = (\\sigma_1 - \\sigma_3)/2 = 60$ kPa, and the angle on Mohr’s circle is $2\\theta = 60^\\circ$.'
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
        "粘着力 $c = 15$ kPa、内部摩擦角 $\\phi = 30^\\circ$ の土に対して、有効拘束圧 $\\sigma'_3 = 100$ kPa で三軸圧縮試験を行った。破壊時の有効最大主応力 $\\sigma'_1$（kPa、小数第2位または整数近似）を求めよ。",
        "A triaxial compression test is run on soil with cohesion $c = 15$ kPa and friction angle $\\phi = 30^\\circ$ at effective confining pressure $\\sigma'_3 = 100$ kPa. Compute the effective major principal stress at failure $\\sigma'_1$ (kPa)."
      ),
      kind: 'numeric',
      expectedValue: 351.96,
      tolerance: 1.0,
      unit: 'kPa',
      inputHint: t('例: 320', 'e.g. 320'),
      hint: t(
        "$\\sigma'_1 = \\sigma'_3 \\tan^2(45^\\circ + \\phi/2) + 2c\\tan(45^\\circ + \\phi/2)$ に $\\tan(60^\\circ) = \\sqrt{3} \\approx 1.732$ を代入します。",
        "Substitute $\\tan(60^\\circ) = \\sqrt{3} \\approx 1.732$ into $\\sigma'_1 = \\sigma'_3 \\tan^2(45^\\circ + \\phi/2) + 2c\\tan(45^\\circ + \\phi/2)$."
      ),
      steps: [
        {
          label: t(
            '破壊時の主応力関係式（Rankine / Mohr-Coulomb 式）を用いる',
            'Use the principal stress relation at failure (Rankine / Mohr–Coulomb)'
          ),
          math: "\\sigma'_1 = \\sigma'_3 \\tan^2\\left(45^\\circ + \\frac{\\phi}{2}\\right) + 2c\\tan\\left(45^\\circ + \\frac{\\phi}{2}\\right)",
        },
        {
          label: t(
            '$\\phi = 30^\\circ$ より $\\tan(45^\\circ + 15^\\circ) = \\tan(60^\\circ) = \\sqrt{3} \\approx 1.732$ を代入する',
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
          inputHint: t(`例: ${ans.toFixed(1)}`, `e.g. ${ans.toFixed(1)}`),
          hint: t(
            `中心 $C = ${roundTo(res.centerTotal, 1)}$ kPa、半径 $R = ${roundTo(res.radius, 1)}$ kPa に対し $2\\theta = ${2 * theta}^\\circ$ を代入します。`,
            `Substitute circle center $C = ${roundTo(res.centerTotal, 1)}$ kPa, radius $R = ${roundTo(res.radius, 1)}$ kPa, and $2\\theta = ${2 * theta}^\\circ$.`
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
          inputHint: t(`例: ${ans.toFixed(1)}`, `e.g. ${ans.toFixed(1)}`),
          hint: t(
            `間隙水圧 $u = ${u}$ kPa により全応力モール円全体が左向きに $u$ だけ平行移動します（半径 $R = ${roundTo(res.radius, 1)}$ kPa は不変）。`,
            `Pore pressure $u = ${u}$ kPa shifts the entire Mohr circle left by $u$ while keeping radius $R = ${roundTo(res.radius, 1)}$ kPa unchanged.`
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

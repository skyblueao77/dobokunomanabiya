import { solve1DBarFem } from '../../utils/matrixFemPhysics';
import type { Exercise } from '../../utils/exerciseUtils';
import type { TranslateFn } from '../../utils/i18n';
import {
  createRng,
  pickOne,
  randInt,
  roundTo,
  type ParametricExerciseTemplate,
} from '../../utils/parametricEngine';

export interface FemCh1Preset {
  length: number;
  areaCm2: number;
  youngsGPa: number;
  bodyForceB: number;
  tipLoadP: number;
  numElements: number;
}

export function buildFemCh1Exercises(
  applyPreset: (preset: FemCh1Preset) => void,
  t: TranslateFn
): Exercise[] {
  return [
    {
      id: 'fem-ch1-q1',
      kind: 'numeric',
      category: t('ガラーキン法（1D棒要素）', 'Galerkin Method (1D Bar)'),
      difficulty: 'basic',
      intentTag: 'calculation',
      title: t(
        '問1：1次元棒要素 FEM の先端変位（ガラーキン法）',
        'Q1: 1D Bar FEM Tip Displacement via Galerkin Formulation'
      ),
      statement: t(
        '左端固定（$u_1 = 0$）、長さ $L = 2.0\\text{ m}$、断面積 $A = 4.0\\text{ cm}^2$、ヤング率 $E = 200\\text{ GPa}$（$EA = 80\\text{ MN}$）の一様棒を2等分（$L_e = 1.0\\text{ m}$）し、物体力 $b = 0$、右端集中荷重 $P = 30\\text{ kN}$ を作用させる。ガラーキン法により求まる先端変位 $u_3$ (mm) を求めよ。',
        'A fixed-left 1D bar ($u_1 = 0$) of length $L = 2.0\\text{ m}$, area $A = 4.0\\text{ cm}^2$, and $E = 200\\text{ GPa}$ ($EA = 80\\text{ MN}$) is divided into 2 equal linear elements ($L_e = 1.0\\text{ m}$) with $b = 0$ and tip load $P = 30\\text{ kN}$. Find the FEM tip displacement $u_3$ (mm).'
      ),
      mathContext:
        '\\mathbf{k}_e = \\frac{EA}{L_e}\\begin{pmatrix}1 & -1 \\\\ -1 & 1\\end{pmatrix},\\qquad u_3 = \\frac{P L}{EA}',
      expectedValue: 0.75,
      tolerance: 0.01,
      unit: 'mm',
      inputHint: t('例: 0.75', 'e.g. 0.75'),
      hint: t(
        '線形1次元棒要素では集中先端荷重・等分布なしの場合、節点変位は厳密解 $PL/(EA)$ と一致します。単位換算 $80\\text{ MN} = 80{,}000\\text{ kN}$、$\\text{m} \\to \\text{mm}$ に注意してください。',
        'For constant $EA$ and $b = 0$, linear bar elements give exact nodal displacements $u_3 = PL/(EA)$. Watch units: $80\\text{ MN} = 80{,}000\\text{ kN}$ and convert meters to millimeters.'
      ),
      steps: [
        {
          label: t('要素剛性係数 $k_e = EA / L_e$ を計算する', 'Compute element axial stiffness $k_e = EA / L_e$'),
          math: 'EA = 200 \\times 10^6\\text{ kN/m}^2 \\times 4.0 \\times 10^{-4}\\text{ m}^2 = 80{,}000\\text{ kN},\\quad k_e = \\frac{80{,}000}{1.0} = 80{,}000\\text{ kN/m}',
        },
        {
          label: t('境界条件後の剛性方程式を解く', 'Solve reduced stiffness equations after $u_1 = 0$'),
          math: 'u_2 = \\frac{30}{80{,}000} = 0.000375\\text{ m},\\quad u_3 = 2u_2 = 0.00075\\text{ m} = 0.75\\text{ mm}',
        },
      ],
      answerSummary: '$u_3 = 0.75\\text{ mm}$',
      onApplyPreset: () =>
        applyPreset({
          length: 2.0,
          areaCm2: 4.0,
          youngsGPa: 200,
          bodyForceB: 0,
          tipLoadP: 30,
          numElements: 2,
        }),
    },
    {
      id: 'fem-ch1-q2',
      kind: 'numeric',
      category: t('形状関数と階段状応力', 'Shape Functions & Stepped Stress'),
      difficulty: 'standard',
      intentTag: 'calculation',
      title: t(
        '問2：線形要素の一定ひずみ・階段状応力分布の検証',
        'Q2: Piecewise-Constant Element Stress under Body Force'
      ),
      statement: t(
        '問1と同じ棒（$L = 2.0\\text{ m},\\; A = 4.0\\text{ cm}^2,\\; E = 200\\text{ GPa}$、2等分 $L_e = 1.0\\text{ m}$）に、先端荷重 $P = 0$、一様軸方向物体力 $b = 16\\text{ kN/m}$ のみを作用させる。第2要素（$1.0\\text{ m} \\le x \\le 2.0\\text{ m}$）内で一定と評価される軸応力 $\\sigma^{(2)}$ (MPa) を求めよ。',
        'Apply only a uniform axial body force $b = 16\\text{ kN/m}$ ($P = 0$) to the same 2-element bar ($L = 2.0\\text{ m}$, $A = 4.0\\text{ cm}^2$, $E = 200\\text{ GPa}$, $L_e = 1.0\\text{ m}$). Find the constant axial stress $\\sigma^{(2)}$ (MPa) recovered inside Element 2 ($1.0\\le x\\le 2.0\\text{ m}$).'
      ),
      mathContext:
        '\\mathbf{f}_e = \\frac{b L_e}{2}\\begin{pmatrix}1 \\\\ 1\\end{pmatrix},\\qquad \\sigma^{(e)} = E\\mathbf{B}\\mathbf{u}_e = E\\frac{u_{e+1}-u_e}{L_e}',
      expectedValue: 20,
      tolerance: 0.1,
      unit: 'MPa',
      inputHint: t('例: 20.0', 'e.g. 20.0'),
      hint: t(
        '第2要素からの等価節点力は節点2・節点3に各 $bL_e/2 = 8\\text{ kN}$。よって $f_3 = 8\\text{ kN}$ となり、第2要素の平均軸力は $N^{(2)} = 8\\text{ kN}$。$A = 4\\text{ cm}^2 = 400\\text{ mm}^2$ で割ります。',
        'Equivalent nodal load from Element 2 puts $bL_e/2 = 8\\text{ kN}$ at Node 3 ($f_3 = 8\\text{ kN}$). Divide $N^{(2)} = 8\\text{ kN} = 8000\\text{ N}$ by $A = 400\\text{ mm}^2$.'
      ),
      steps: [
        {
          label: t('等価節点力と節点変位差を求める', 'Evaluate consistent nodal force and element stretch'),
          math: 'f_3 = \\frac{16 \\times 1.0}{2} = 8\\text{ kN} \\implies u_3 - u_2 = \\frac{f_3}{k_e} = \\frac{8}{80{,}000} = 1.0\\times 10^{-4}\\text{ m}',
        },
        {
          label: t('構成則 $\\sigma^{(2)} = E\\varepsilon^{(2)}$ を計算する', 'Recover constant element stress $\\sigma^{(2)}$'),
          math: '\\sigma^{(2)} = 200\\times 10^3\\text{ MPa} \\times 1.0\\times 10^{-4} = 20.0\\text{ MPa}',
        },
      ],
      answerSummary: '$\\sigma^{(2)} = 20.0\\text{ MPa}$',
      onApplyPreset: () =>
        applyPreset({
          length: 2.0,
          areaCm2: 4.0,
          youngsGPa: 200,
          bodyForceB: 16,
          tipLoadP: 0,
          numElements: 2,
        }),
    },
  ];
}

export function buildFemCh1ParametricTemplates(
  applyPreset: (preset: FemCh1Preset) => void,
  t: TranslateFn
): ParametricExerciseTemplate[] {
  return [
    {
      id: 'fem-ch1-var-tip',
      label: t('1次元棒要素変位類題', '1D Bar FEM Tip Displacement Variant'),
      difficulty: 'basic',
      build: (seed) => {
        const rng = createRng(seed);
        const length = pickOne(rng, [1.5, 2.0, 2.5, 3.0]);
        const areaCm2 = pickOne(rng, [2.0, 4.0, 5.0, 8.0]);
        const youngsGPa = pickOne(rng, [100, 150, 200, 210]);
        const bodyForceB = pickOne(rng, [0, 10, 16, 20]);
        const tipLoadP = randInt(rng, 2, 8) * 10;
        const numElements = pickOne(rng, [2, 3, 4]);
        const res = solve1DBarFem({
          length,
          areaCm2,
          youngsGPa,
          bodyForceB,
          tipLoadP,
          numElements,
        });
        const ans = roundTo(res.nodalDisplacementsMm[numElements], 3);
        const eaKn = youngsGPa * 1e6 * (areaCm2 / 1e4);

        return {
          id: 'fem-ch1-var-tip',
          isGenerated: true,
          category: t('類題（1次元棒要素 FEM）', 'Variant (1D Bar FEM)'),
          difficulty: 'basic',
          intentTag: 'calculation',
          title: t(
            `類題：${numElements}要素分割・等分布物体力を伴う棒の先端変位（L=${length} m）`,
            `Variant: ${numElements}-Element 1D Bar Tip Displacement (L=${length} m)`
          ),
          statement: t(
            `左端固定（$u_1 = 0$）、長さ $L = ${length}$ m、断面積 $A = ${areaCm2}$ cm²、ヤング率 $E = ${youngsGPa}$ GPa の棒を ${numElements} 等分し、物体力 $b = ${bodyForceB}$ kN/m と先端荷重 $P = ${tipLoadP}$ kN を載荷したときの自由端節点変位 $u_{\\text{tip}}$ (mm) を求めよ。`,
            `A fixed-left 1D bar ($L = ${length}$ m, area $A = ${areaCm2}$ cm², $E = ${youngsGPa}$ GPa) is divided into ${numElements} equal elements with body force $b = ${bodyForceB}$ kN/m and tip load $P = ${tipLoadP}$ kN. Compute the free-end nodal displacement (mm).`
          ),
          mathContext: `EA = E A,\\quad u(L) = \\frac{P L + \\frac{1}{2} b L^2}{EA}\\times 1000\\;(\\text{mm})`,
          kind: 'numeric',
          expectedValue: ans,
          tolerance: 0.02,
          unit: 'mm',
          inputHint: t(`例: ${ans.toFixed(2)}`, `e.g. ${ans.toFixed(2)}`),
          hint: t(
            `一様断面棒と整合等価節点力を用いる線形1D要素 FEM の節点変位は厳密解と一致します。$EA = ${roundTo(eaKn, 0)}$ kN です。`,
            `With constant $EA$ and consistent nodal body forces, linear 1D FEM matches exact nodal displacements. Here $EA = ${roundTo(eaKn, 0)}$ kN.`
          ),
          steps: [
            {
              label: t('軸剛性 $EA$ と先端変位を算出する', 'Compute axial rigidity $EA$ and free-end displacement'),
              math: `EA = ${roundTo(eaKn, 0)}\\text{ kN},\\quad u(L) = \\frac{${tipLoadP} \\times ${length} + 0.5 \\times ${bodyForceB} \\times ${length}^2}{${roundTo(eaKn, 0)}}\\times 1000 = ${ans}\\text{ mm}`,
            },
          ],
          answerSummary: `$u(L) = ${ans}$ mm`,
          onApplyPreset: () =>
            applyPreset({
              length,
              areaCm2,
              youngsGPa,
              bodyForceB,
              tipLoadP,
              numElements,
            }),
        };
      },
    },
  ];
}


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
    {
      id: 'fem-ch1-q3',
      title: t(
        '問3：先端荷重と物体力が同時作用する2要素棒の根元側要素応力 $\\sigma^{(1)}$',
        'Q3: Element 1 Axial Stress $\\sigma^{(1)}$ Under Combined Tip Load & Body Force'
      ),
      category: t('要素内応力評価', 'Element Stress Recovery'),
      difficulty: 'standard',
      intentTag: 'combined-application',
      statement: t(
        '左端固定（$u_1 = 0$）、長さ $L = 2.0\\text{ m}$、断面積 $A = 4.0\\text{ cm}^2$、ヤング率 $E = 200\\text{ GPa}$ の一様棒を2等分（$L_e = 1.0\\text{ m}$）し、物体力 $b = 20\\text{ kN/m}$ と先端集中荷重 $P = 40\\text{ kN}$ を載荷する。根元側第1要素の一定軸応力 $\\sigma^{(1)}$ (MPa) を求めよ。',
        'A uniform fixed-left bar ($L = 2.0\\text{ m}$, $A = 4.0\\text{ cm}^2$, $E = 200\\text{ GPa}$) is split into 2 equal linear elements ($L_e = 1.0\\text{ m}$) under body force $b = 20\\text{ kN/m}$ and tip load $P = 40\\text{ kN}$. Compute the constant axial stress $\\sigma^{(1)}$ (MPa) in Element 1.'
      ),
      mathContext: 'f_2 = b L_e = 20,\\; f_3 = P + \\frac{b L_e}{2} = 50\\text{ kN},\\quad N^{(1)} = f_2 + f_3',
      kind: 'numeric',
      expectedValue: 175,
      tolerance: 0.5,
      unit: 'MPa',
      inputHint: t('例: 175', 'e.g. 175'),
      hint: t(
        '第1要素が負担する軸力 $N^{(1)} = P + b\\times(1.5\\text{ m}) = 40 + 30 = 70\\text{ kN}$ を断面積 $A = 4.0\\text{ cm}^2 = 400\\text{ mm}^2$ で割ります（$1\\text{ kN/cm}^2 = 10\\text{ MPa}$）。',
        'Element 1 carries $N^{(1)} = P + b(1.5\\text{ m}) = 70\\text{ kN}$; divide by $A = 4.0\\text{ cm}^2 = 400\\text{ mm}^2$ ($1\\text{ kN/cm}^2 = 10\\text{ MPa}$).'
      ),
      steps: [
        {
          label: t('要素 1 の等価軸力 $N^{(1)}$ と垂直応力 $\\sigma^{(1)}$ を算出する', 'Compute Element-1 axial force $N^{(1)}$ and stress $\\sigma^{(1)}$'),
          math: 'N^{(1)} = 40 + 20\\times 1.5 = 70\\text{ kN},\\quad \\sigma^{(1)} = \\frac{70\\times 1000}{400} = 175.0\\text{ MPa}',
        },
      ],
      answerSummary: '$\\sigma^{(1)} = 175.0$ MPa',
      onApplyPreset: () =>
        applyPreset({
          length: 2.0,
          areaCm2: 4.0,
          youngsGPa: 200,
          bodyForceB: 20,
          tipLoadP: 40,
          numElements: 2,
        }),
    },
    {
      id: 'fem-ch1-q4',
      title: t(
        '問4：2要素モデル中央節点の軸変位 $u_2$ の算定',
        'Q4: Middle-Node Axial Displacement $u_2$ in a 2-Element 1D Bar Mesh'
      ),
      category: t('ガラーキン法（節点変位）', 'Galerkin Nodal Displacements'),
      difficulty: 'exam',
      intentTag: 'calculation',
      statement: t(
        '左端固定（$u_1 = 0$）、長さ $L = 2.0\\text{ m}$、断面積 $A = 6.0\\text{ cm}^2$、$E = 200\\text{ GPa}$（$EA = 120{,}000\\text{ kN}$）の棒を2等分（$L_e = 1.0\\text{ m}$）し、物体力 $b = 24\\text{ kN/m}$、先端荷重 $P = 12\\text{ kN}$ を載荷する。中央節点（$x = 1.0\\text{ m}$）の変位 $u_2$ (mm) を求めよ。',
        'A fixed-left 1D bar ($L = 2.0\\text{ m}$, $A = 6.0\\text{ cm}^2$, $E = 200\\text{ GPa}$, $EA = 120{,}000\\text{ kN}$) uses 2 equal elements ($L_e = 1.0\\text{ m}$) with $b = 24\\text{ kN/m}$ and $P = 12\\text{ kN}$. Find mid-node displacement $u_2$ (mm).'
      ),
      mathContext: 'f_2 + f_3 = (P + b\\cdot 1.5 L_e) = 12 + 36 = 48\\text{ kN},\\quad u_2 = \\frac{f_2 + f_3}{EA/L_e}',
      kind: 'numeric',
      expectedValue: 0.4,
      tolerance: 0.01,
      unit: 'mm',
      inputHint: t('例: 0.40', 'e.g. 0.40'),
      hint: t(
        '節点 2 より右側の総荷重（節点 2 に作用する等価物体力 $12$ kN＋右要素分 $12$ kN＋$f_3 = 24$ kN）合計 $48$ kN がすべて第1要素 $k_1 = 120{,}000$ kN/m に伝わります。',
        'Total nodal load at and right of node 2 is $48$ kN passing through Element 1 stiffness $k_1 = 120{,}000$ kN/m.'
      ),
      steps: [
        {
          label: t('要素剛性 $k_e$ と節点 2 以右の荷重和を求める', 'Compute $k_e$ and summed nodal forces at nodes 2 and 3'),
          math: 'k_e = \\frac{120{,}000}{1.0} = 120{,}000\\text{ kN/m},\\quad f_2 = 24\\text{ kN},\\; f_3 = 12 + 12 = 24\\text{ kN}',
        },
        {
          label: t('節点変位 $u_2$ を mm 換算で求める', 'Solve $u_2 = (f_2 + f_3)/k_e$ in mm'),
          math: 'u_2 = \\frac{24 + 24}{120{,}000} \\times 1000 = 0.40\\text{ mm}',
        },
      ],
      answerSummary: '$u_2 = 0.40$ mm',
      onApplyPreset: () =>
        applyPreset({
          length: 2.0,
          areaCm2: 6.0,
          youngsGPa: 200,
          bodyForceB: 24,
          tipLoadP: 12,
          numElements: 2,
        }),
    },
    {
      id: 'fem-ch1-q5',
      title: t(
        '問5：線形1次元棒要素 FEM の節点変位一致性と応力の階段状近似',
        'Q5: Exact Nodal Displacements vs. Piecewise-Constant Element Stress'
      ),
      category: t('ガラーキン法の性質', 'Galerkin Properties'),
      difficulty: 'basic',
      intentTag: 'concept',
      statement: t(
        '等断面 $EA$ の 1 次元棒に等分布物体力 $b$ を載荷して整合等価節点力（各要素両端に $bL_e/2$）でガラーキン線形 FEM を解いたとき、厳密解との比較で成り立つ性質はどれか。',
        'When solving a constant-$EA$ 1D bar under uniform body force $b$ using linear Galerkin elements with consistent nodal forces ($bL_e/2$), how does the FEM solution compare with exact theory?'
      ),
      kind: 'choice',
      choices: [
        {
          id: 'exact-nodes-stepped-stress',
          label: t(
            '節点位置での変位 $u_h$ は厳密解と完全に一致（超収束）する一方、各要素内の軸応力は一定値（階段状）で近似される',
            'Nodal displacements $u_h$ match the exact continuous solution identically, whereas element stresses are piecewise constant (stepped) across elements'
          ),
        },
        {
          id: 'linear-stress-exact',
          label: t(
            '1次形状関数を微分すると線形関数になるため、軸応力 $\\sigma_h$ も2要素だけで厳密な1次直線に完全一致する',
            'Differentiating linear shape functions yields linear stress, matching exact linear stress with 2 elements'
          ),
        },
        {
          id: 'discontinuous-u',
          label: t(
            'ガラーキン法では節点間の変位連続性が満たされず、隣接要素端で変位が跳びを持つ',
            'Galerkin linear bar elements exhibit discontinuous displacement jumps across shared interior nodes'
          ),
        },
      ],
      correctChoiceId: 'exact-nodes-stepped-stress',
      hint: t(
        '1次多項式の導関数 $dN_i/dx$ は定数です。一方、1次元の自己随伴2階微分問題ではグリーン関数を形状関数が張るため節点値は厳密解に一致します。',
        'Derivatives of linear $C^0$ hat functions are constant per element, while the element Green function property makes nodal displacements exact.'
      ),
      steps: [
        {
          label: t('補間次数と微分後の応力次数を整理する', 'Contrast nodal exactness and derivative order'),
          math: 'u_h(x_i) = u_{\\text{exact}}(x_i),\\qquad \\sigma_h^{(e)} = E\\frac{du_h}{dx} = \\text{const.}',
        },
      ],
      answerSummary: t(
        '節点変位は厳密解と一致し、要素内応力は一定値（階段状）となる',
        'Nodal displacements are exact, while recovered stresses are piecewise constant'
      ),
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


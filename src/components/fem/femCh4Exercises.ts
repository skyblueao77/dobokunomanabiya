import {
  solvePlaneElasticityMesh,
  type PlaneElasticityLoadCase,
  type PlaneElasticityMode,
} from '../../utils/matrixFemPhysics';
import type { Exercise } from '../../utils/exerciseUtils';
import type { TranslateFn } from '../../utils/i18n';
import {
  createRng,
  pickOne,
  randInt,
  roundTo,
  type ParametricExerciseTemplate,
} from '../../utils/parametricEngine';

export interface FemCh4Preset {
  mode: PlaneElasticityMode;
  loadCase: PlaneElasticityLoadCase;
  height: number;
  poisson: number;
  loadMagnitude: number;
  field?: 'sigmaX' | 'vonMises' | 'tauXY';
}

export function buildFemCh4Exercises(
  applyPreset: (preset: FemCh4Preset) => void,
  t: TranslateFn
): Exercise[] {
  return [
    {
      id: 'fem-ch4-q1',
      kind: 'numeric',
      category: t('平面応力パッチテスト', 'Plane-Stress Patch Test'),
      difficulty: 'basic',
      intentTag: 'calculation',
      title: t(
        '問1：平面応力一様引張パッチテストの垂直応力 $\\sigma_x$',
        'Q1: Uniaxial Plane-Stress Patch Test Axial Stress $\\sigma_x$'
      ),
      statement: t(
        '断面高さ $H = 0.4\\text{ m}$、板厚 $t = 0.05\\text{ m}$（断面積 $A_c = H\\cdot t = 0.02\\text{ m}^2$）の平面応力板に、右端一様軸引張荷重合計 $P_x = 500\\text{ kN}$ を作用させる。すべての CST 要素で再現される一定垂直応力 $\\sigma_x$ (MPa) を求めよ。',
        'A plane-stress plate of height $H = 0.4\\text{ m}$ and thickness $t = 0.05\\text{ m}$ ($A_c = 0.02\\text{ m}^2$) carries a total uniform axial tension $P_x = 500\\text{ kN}$. Find the exact uniform stress $\\sigma_x$ (MPa) reproduced across every CST element.'
      ),
      mathContext:
        '\\sigma_x = \\frac{P_x}{H \\cdot t},\\qquad \\mathbf{\\sigma} = \\mathbf{D}\\mathbf{B}\\mathbf{u}_e',
      expectedValue: 25,
      tolerance: 0.2,
      unit: 'MPa',
      inputHint: t('例: 25.0', 'e.g. 25.0'),
      hint: t(
        '$P_x = 500\\text{ kN}$ を断面積 $A_c = 0.4\\times 0.05 = 0.02\\text{ m}^2$ で割ると $25{,}000\\text{ kPa} = 25\\text{ MPa}$ です。定ひずみ三角形要素は一定応力状態を厳密に再現する（パッチテスト合格）ことがわかります。',
        'Divide $P_x = 500\\text{ kN}$ by $A_c = 0.4\\times 0.05 = 0.02\\text{ m}^2$ to obtain $25{,}000\\text{ kPa} = 25\\text{ MPa}$. Constant-strain triangles pass the constant-stress patch test exactly.'
      ),
      steps: [
        {
          label: t('断面積と平均軸応力を計算する', 'Compute cross-sectional area and axial stress'),
          math: 'A_c = 0.4 \\times 0.05 = 0.02\\text{ m}^2,\\quad \\sigma_x = \\frac{500\\text{ kN}}{0.02\\text{ m}^2} = 25{,}000\\text{ kPa} = 25.0\\text{ MPa}',
        },
      ],
      answerSummary: '$\\sigma_x = 25.0\\text{ MPa}$',
      onApplyPreset: () =>
        applyPreset({
          mode: 'plane-stress',
          loadCase: 'uniaxial-tension',
          height: 0.4,
          poisson: 0.25,
          loadMagnitude: 500,
          field: 'sigmaX',
        }),
    },
    {
      id: 'fem-ch4-q2',
      kind: 'numeric',
      category: t('平面応力とポアソン効果', 'Plane Stress & Poisson Effect'),
      difficulty: 'standard',
      intentTag: 'sign-boundary',
      title: t(
        '問2：平面応力下における一軸引張時の横ひずみ比 $\\varepsilon_y / \\varepsilon_x$（ポアソン効果）',
        'Q2: Transverse-to-Axial Strain Ratio $\\varepsilon_y / \\varepsilon_x$ under Plane Stress'
      ),
      statement: t(
        'ポアソン比 $\\nu = 0.25$ の平面応力状態（$\\sigma_z = 0$）で一軸引張（$\\sigma_x = 25\\text{ MPa},\\; \\sigma_y = 0$）が作用するとき、ひずみ比 $\\varepsilon_y / \\varepsilon_x$ を符号付きで求めよ。',
        'Under plane stress ($\\sigma_z = 0$) with Poisson ratio $\\nu = 0.25$ and uniaxial tension ($\\sigma_x = 25\\text{ MPa}$, $\\sigma_y = 0$), find the signed strain ratio $\\varepsilon_y / \\varepsilon_x$.'
      ),
      mathContext:
        '\\varepsilon_x = \\frac{\\sigma_x}{E},\\qquad \\varepsilon_y = -\\frac{\\nu \\sigma_x}{E} \\implies \\frac{\\varepsilon_y}{\\varepsilon_x} = -\\nu',
      expectedValue: -0.25,
      tolerance: 0.01,
      unit: '',
      inputHint: t('例: -0.25', 'e.g. -0.25'),
      hint: t(
        '一軸引張では軸方向に伸びる（$\\varepsilon_x > 0$）と同時に横方向に縮む（$\\varepsilon_y < 0$）ため、比は負の値 $-\\nu$ になります。',
        'Axial elongation ($\\varepsilon_x > 0$) causes lateral Poisson contraction ($\\varepsilon_y < 0$), giving $-\\nu = -0.25$.'
      ),
      steps: [
        {
          label: t('平面応力フックの法則からひずみ比を求める', 'Evaluate ratio from plane-stress Hooke law'),
          math: '\\frac{\\varepsilon_y}{\\varepsilon_x} = \\frac{-\\nu\\sigma_x/E}{\\sigma_x/E} = -\\nu = -0.25',
        },
      ],
      answerSummary: '$\\varepsilon_y / \\varepsilon_x = -0.25$',
      onApplyPreset: () =>
        applyPreset({
          mode: 'plane-stress',
          loadCase: 'uniaxial-tension',
          poisson: 0.25,
          height: 0.4,
          loadMagnitude: 500,
        }),
    },
    {
      id: 'fem-ch4-q3',
      title: t(
        '問3：平面ひずみ状態（$\\varepsilon_z = 0$）における一軸引張時の右端軸変位 $u_x(L)$',
        'Q3: Plane-Strain Axial Elongation $u_x(L)$ Under Uniaxial Stress $\\sigma_x$'
      ),
      category: t('平面ひずみ FEM', 'Plane-Strain FEM'),
      difficulty: 'standard',
      intentTag: 'calculation',
      statement: t(
        '奥行き方向ひずみを拘束した平面ひずみ弾性板（$\\varepsilon_z = 0$、長さ $L = 2.0\\text{ m}$、高さ $H = 0.4\\text{ m}$、ヤング率 $E = 200\\text{ GPa}$、ポアソン比 $\\nu = 0.30$）に、右端一様引張応力 $\\sigma_x = 100\\text{ MPa}$（$\\sigma_y = 0$）を載荷する。CST 要素 FEM が再現する右端軸変位 $u_x(L)$ (mm) を求めよ。',
        'A plane-strain plate ($\\varepsilon_z = 0$, $L = 2.0\\text{ m}$, $H = 0.4\\text{ m}$, $E = 200\\text{ GPa}$, $\\nu = 0.30$) carries uniform uniaxial edge stress $\\sigma_x = 100\\text{ MPa}$ ($\\sigma_y = 0$). Compute the right-edge axial displacement $u_x(L)$ (mm).'
      ),
      mathContext: '\\varepsilon_x = \\frac{1 - \\nu^2}{E}\\sigma_x,\\qquad u_x(L) = \\varepsilon_x L \\times 1000',
      kind: 'numeric',
      expectedValue: 0.91,
      tolerance: 0.015,
      unit: 'mm',
      inputHint: t('例: 0.91', 'e.g. 0.91'),
      hint: t(
        '平面応力では $\\sigma_x/E \\times L = 1.00$ mm ですが、平面ひずみでは奥行き拘束により $1 - \\nu^2 = 1 - 0.09 = 0.91$ 倍に抑えられます。',
        'Under plane stress displacement would be $1.00$ mm; plane-strain out-of-plane restraint scales it by $(1 - \\nu^2) = 0.91$.'
      ),
      steps: [
        {
          label: t('平面ひずみフックの法則から軸ひずみと変位を計算する', 'Evaluate plane-strain $\\varepsilon_x$ and tip elongation'),
          math: '\\varepsilon_x = \\frac{(1 - 0.30^2)\\times 100}{200{,}000} = 4.55\\times 10^{-4} \\implies u_x = 4.55\\times 10^{-4}\\times 2000 = 0.91\\text{ mm}',
        },
      ],
      answerSummary: '$u_x(L) = 0.91$ mm',
      onApplyPreset: () =>
        applyPreset({
          mode: 'plane-strain',
          loadCase: 'uniaxial-tension',
          height: 0.4,
          poisson: 0.3,
          loadMagnitude: 100,
          field: 'sigmaX',
        }),
    },
    {
      id: 'fem-ch4-q4',
      title: t(
        '問4：平面ひずみ状態において奥行き方向に誘起される拘束応力 $\\sigma_z$',
        'Q4: Out-of-Plane Stress $\\sigma_z$ Induced by Plane-Strain Restraint'
      ),
      category: t('平面ひずみの構成則', 'Plane-Strain Constitutive Law'),
      difficulty: 'exam',
      intentTag: 'sign-boundary',
      statement: t(
        'ポアソン比 $\\nu = 0.30$ の平面ひずみ状態（$\\varepsilon_z = 0$）において、面内応力が $\\sigma_x = 100\\text{ MPa},\\; \\sigma_y = 0$（引張正）であるとき、$\varepsilon_z = 0$ を保つために奥行き方向に発生する垂直応力 $\\sigma_z$ (MPa) を求めよ。',
        'Under plane strain ($\\varepsilon_z = 0$) with $\\nu = 0.30$ and in-plane stresses $\\sigma_x = 100\\text{ MPa},\\; \\sigma_y = 0$ (tension positive), calculate the out-of-plane stress $\\sigma_z$ (MPa) needed to enforce zero out-of-plane strain.'
      ),
      mathContext: '\\varepsilon_z = \\frac{1}{E}\\left[\\sigma_z - \\nu(\\sigma_x + \\sigma_y)\\right] = 0 \\implies \\sigma_z = \\nu(\\sigma_x + \\sigma_y)',
      kind: 'numeric',
      expectedValue: 30,
      tolerance: 0.5,
      unit: 'MPa',
      inputHint: t('例: 30.0', 'e.g. 30.0'),
      hint: t(
        '$x$ 方向への引張に伴いポアソン効果で $z$ 方向に縮もうとするのを拘束壁が引っ張って止めるため、同じ引張符号の $\\sigma_z = \\nu\\sigma_x$ が発生します。',
        'Restraining Poisson contraction along $z$ generates tensile stress $\\sigma_z = \\nu(\\sigma_x + \\sigma_y)$.'
      ),
      steps: [
        {
          label: t('3次元フック則に $\\varepsilon_z = 0$ を適用する', 'Set $\\varepsilon_z = 0$ in 3D Hooke law'),
          math: '\\sigma_z = 0.30 \\times (100 + 0) = 30.0\\text{ MPa}',
        },
      ],
      answerSummary: '$\\sigma_z = 30.0$ MPa',
      onApplyPreset: () =>
        applyPreset({
          mode: 'plane-strain',
          loadCase: 'uniaxial-tension',
          height: 0.4,
          poisson: 0.3,
          loadMagnitude: 100,
          field: 'sigmaX',
        }),
    },
    {
      id: 'fem-ch4-q5',
      title: t(
        '問5：定ひずみ三角形（CST）要素における応力・ひずみ補間次数',
        'Q5: Strain & Stress Interpolation Order Inside a CST Element'
      ),
      category: t('CST 要素の基本特性', 'CST Element Properties'),
      difficulty: 'basic',
      intentTag: 'definition',
      statement: t(
        '3節点三角形（CST: Constant Strain Triangle）有限要素の定式化に関する正しい記述はどれか。',
        'Which statement correctly characterizes the 3-node Constant Strain Triangle (CST) finite element?'
      ),
      kind: 'choice',
      choices: [
        {
          id: 'linear-disp-const-strain',
          label: t(
            '要素内の変位場 u, v は座標 x, y の1次関数で補間されるため、B 行列および要素内のひずみ・応力は常に要素内で一定値となる',
            'Because displacements u and v are linear in (x, y), the strain-displacement matrix B, strains, and stresses are strictly constant within each triangle'
          ),
        },
        {
          id: 'quadratic-stress',
          label: t(
            'CST 要素は辺上に中間節点を持つため、要素内の曲げ応力を 2 次曲線として高精度に表現できる',
            'CST elements carry mid-side nodes enabling quadratic bending stress recovery inside a single triangle'
          ),
        },
        {
          id: 'fail-patch',
          label: t(
            'CST 要素は一様引張応力さえ再現できないため、パッチテストに合格しない',
            'CST elements fail the constant-stress patch test under uniform uniaxial tension'
          ),
        },
      ],
      correctChoiceId: 'linear-disp-const-strain',
      hint: t(
        '「Constant Strain Triangle（定ひずみ三角形）」の名称そのものが 1 次変位補間の微分結果を表しています。',
        'The name Constant Strain Triangle reflects taking first spatial derivatives of linear nodal interpolation.'
      ),
      steps: [
        {
          label: t('変位補間とひずみ一定の性質を確認する', 'Confirm linear $u, v$ yields constant $\\mathbf{B}$'),
          math: 'u(x,y) = a_0 + a_1 x + a_2 y \\implies \\boldsymbol{\\varepsilon} = \\mathbf{B}\\mathbf{u}_e = \\text{const.}',
        },
      ],
      answerSummary: t(
        '変位が1次式のためひずみ・応力は要素内で一定（定ひずみ）となり、一様応力パッチテストには厳密合格する',
        'Linear displacement yields constant strain/stress per triangle and passes uniform-stress patch tests exactly'
      ),
    },
  ];
}

export function buildFemCh4ParametricTemplates(
  applyPreset: (preset: FemCh4Preset) => void,
  t: TranslateFn
): ParametricExerciseTemplate[] {
  return [
    {
      id: 'fem-ch4-var-patch',
      label: t('平面ひずみ伸び変位類題', 'Plane-Strain Elongation Variant'),
      difficulty: 'standard',
      build: (seed) => {
        const rng = createRng(seed);
        const height = pickOne(rng, [0.4, 0.5, 0.6, 0.8]);
        const poisson = pickOne(rng, [0.2, 0.25, 0.3, 0.35, 0.4]);
        const sigmaXMPa = randInt(rng, 1, 8) * 50;
        const length = 2.0;
        const thickness = 0.05;
        const youngsGPa = 200;
        const res = solvePlaneElasticityMesh({
          length,
          height,
          thickness,
          youngsGPa,
          poisson,
          nx: 4,
          ny: 2,
          mode: 'plane-strain',
          loadCase: 'uniaxial-tension',
          loadMagnitude: sigmaXMPa,
        });
        const ans = roundTo(res.rightEdgeMeanUxMm, 3);

        return {
          id: 'fem-ch4-var-patch',
          isGenerated: true,
          category: t('類題（平面ひずみ弾性 FEM）', 'Variant (Plane-Strain FEM)'),
          difficulty: 'standard',
          intentTag: 'calculation',
          title: t(
            `類題：平面ひずみ一軸引張（σx=${sigmaXMPa} MPa, ν=${poisson}）の右端軸変位 ux`,
            `Variant: Plane-Strain Uniaxial Elongation ux (sigma=${sigmaXMPa} MPa, nu=${poisson})`
          ),
          statement: t(
            `奥行き方向変位を拘束した平面ひずみ状態（$\\varepsilon_z = 0$、長さ $L = 2.0$ m、高さ $H = ${height}$ m、ヤング率 $E = 200$ GPa、ポアソン比 $\\nu = ${poisson}$）の弾性板右端に、一様引張応力 $\\sigma_x = ${sigmaXMPa}$ MPa（$\\sigma_y = 0$）を作用させた。平面ひずみフックの法則および CST 要素 FEM による右端平均軸変位 $u_x(L)$ (mm) を求めよ。`,
            `A plane-strain elastic plate ($\\varepsilon_z = 0$, length $L = 2.0$ m, height $H = ${height}$ m, $E = 200$ GPa, $\\nu = ${poisson}$) is subjected to a uniform axial tensile stress $\\sigma_x = ${sigmaXMPa}$ MPa ($\\sigma_y = 0$). Compute the right-edge mean axial displacement $u_x(L)$ (mm).`
          ),
          mathContext: `\\varepsilon_x = \\frac{1 - \\nu^2}{E}\\sigma_x,\\qquad u_x(L) = \\varepsilon_x L \\times 1000\\;(\\text{mm})`,
          kind: 'numeric',
          expectedValue: ans,
          tolerance: 0.02,
          unit: 'mm',
          inputHint: t(`例: ${ans.toFixed(3)}`, `e.g. ${ans.toFixed(3)}`),
          hint: t(
            `平面ひずみ（$\\varepsilon_z = 0$）では剛性が見かけ上増し、$\\varepsilon_x = (1 - \\nu^2)\\sigma_x / E$ となります。$E = 200{,}000$ MPa、$L = 2000$ mm で計算してください。`,
            `Under plane strain ($\\varepsilon_z = 0$), effective stiffness increases via $\\varepsilon_x = (1 - \\nu^2)\\sigma_x / E$. Use $E = 200{,}000$ MPa and $L = 2000$ mm.`
          ),
          steps: [
            {
              label: t('平面ひずみ構成則から軸ひずみ $\\varepsilon_x$ を求める', 'Compute axial strain $\\varepsilon_x$ from plane-strain Hooke law'),
              math: `\\varepsilon_x = \\frac{(1 - ${poisson}^2) \\times ${sigmaXMPa}}{200{,}000} = ${roundTo(((1 - poisson * poisson) * sigmaXMPa) / 200000, 6)}`,
            },
            {
              label: t('板長 $L = 2000$ mm を掛けて右端変位 $u_x(L)$ を得る', 'Multiply by $L = 2000$ mm for tip displacement $u_x(L)$'),
              math: `u_x(L) = \\varepsilon_x \\times 2000 = ${ans}\\text{ mm}`,
            },
          ],
          answerSummary: `$u_x(L) = ${ans}$ mm`,
          onApplyPreset: () =>
            applyPreset({
              mode: 'plane-strain',
              loadCase: 'uniaxial-tension',
              height,
              poisson,
              loadMagnitude: sigmaXMPa,
              field: 'sigmaX',
            }),
        };
      },
    },
  ];
}


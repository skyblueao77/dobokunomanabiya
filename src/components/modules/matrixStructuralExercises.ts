import type { Exercise } from '../../utils/exerciseUtils';
import type { TranslateFn } from '../../utils/i18n';
import {
  solveEulerBernoulliBeam2El,
  solveSpringSystem,
  type Beam2ElSupport,
  type SpringTopology,
} from '../../utils/matrixFemPhysics';
import {
  createRng,
  pickOne,
  randInt,
  roundTo,
  type ParametricExerciseTemplate,
} from '../../utils/parametricEngine';

export type MatrixModelMode = 'spring' | 'truss' | 'beam';

export interface MatrixPresetState {
  model: MatrixModelMode;
  springTopology?: SpringTopology;
  k1: number;
  k2: number;
  k3?: number;
  f2: number;
  f3: number;
  trussSpanX: number;
  trussHeightY: number;
  trussNode3X: number;
  trussEA: number;
  trussFx: number;
  trussFy: number;
  beamSupport?: Beam2ElSupport;
  beamSpan: number;
  beamEI: number;
  beamLoad: number;
}

export function buildMatrixStructuralExercises(
  applyPreset: (partial: Partial<MatrixPresetState>) => void,
  t: TranslateFn
): Exercise[] {
  return [
    {
      id: 'matrix-q1',
      title: t(
        '問1：直列2ばね系の全体剛性行列と自由端変位 $u_3$',
        'Q1: 2-Spring Series Stiffness Assembly & Tip Displacement $u_3$'
      ),
      category: t('直接剛性法（1次元ばね）', 'Direct Stiffness (Springs)'),
      difficulty: 'basic',
      intentTag: 'calculation',
      statement: t(
        '節点 1 が固定（$u_1 = 0$）、節点 1–2 間にばね剛性 $k_1 = 200$ kN/m、節点 2–3 間にばね剛性 $k_2 = 100$ kN/m が直列に接続されている。節点 2 の外力 $F_2 = 0$、節点 3 に外力 $F_3 = 40$ kN を作用させたとき、自由端変位 $u_3$ (m) を求めよ。',
        'Node 1 is fixed ($u_1 = 0$), spring $k_1 = 200$ kN/m connects nodes 1–2, and spring $k_2 = 100$ kN/m connects nodes 2–3 in series. With $F_2 = 0$ and $F_3 = 40$ kN, find tip displacement $u_3$ (m).'
      ),
      mathContext:
        '\\mathbf{K}_{ff} = \\begin{pmatrix} k_1 + k_2 & -k_2 \\\\ -k_2 & k_2 \\end{pmatrix} = \\begin{pmatrix} 300 & -100 \\\\ -100 & 100 \\end{pmatrix},\\quad \\mathbf{K}_{ff}\\begin{pmatrix} u_2 \\\\ u_3 \\end{pmatrix} = \\begin{pmatrix} 0 \\\\ 40 \\end{pmatrix}',
      kind: 'numeric',
      expectedValue: 0.6,
      tolerance: 0.01,
      unit: 'm',
      inputHint: t('数値を入力', 'Enter a number'),
      hint: t(
        '第1式 $300 u_2 - 100 u_3 = 0$ より $u_2 = u_3/3$。第2式へ代入して $(200/3) u_3 = 40$ を解くか、直列合成ばね $1/k_{\\text{eq}} = 1/200 + 1/100$ を用います。',
        'From row 1 ($300 u_2 - 100 u_3 = 0$), $u_2 = u_3 / 3$. Substitute into row 2 or sum series flexibilities $1/k_1 + 1/k_2$.'
      ),
      steps: [
        {
          label: t('境界条件 $u_1 = 0$ 適用後の縮小剛性方程式を解く', 'Solve reduced stiffness equations after $u_1 = 0$'),
          math: '300 u_2 - 100 u_3 = 0 \\implies u_2 = \\frac{u_3}{3},\\quad -100\\left(\\frac{u_3}{3}\\right) + 100 u_3 = 40',
        },
        {
          label: t('$u_2, u_3$ を確定する', 'Evaluate $u_2$ and $u_3$'),
          math: '\\frac{200}{3} u_3 = 40 \\implies u_3 = 0.60\\text{ m}\\quad (u_2 = 0.20\\text{ m})',
        },
      ],
      answerSummary: '$u_3 = 0.60\\text{ m}$ ($u_2 = 0.20\\text{ m}$)',
      onApplyPreset: () =>
        applyPreset({
          model: 'spring',
          k1: 200,
          k2: 100,
          f2: 0,
          f3: 40,
        }),
    },
    {
      id: 'matrix-q2',
      title: t(
        '問2：2次元トラス要素の座標変換後の剛性成分 $k_{11}^{(g)}$',
        'Q2: Transformed 2D Truss Element Stiffness Entry $k_{11}^{(g)}$'
      ),
      category: t('座標変換行列', 'Coordinate Transformation'),
      difficulty: 'standard',
      intentTag: 'calculation',
      statement: t(
        '軸剛性係数 $EA/L = 1000$ kN/m の2次元トラス部材が $x$ 軸と $\\theta = 30^\\circ$ の角度をなしている（$\\cos 30^\\circ = \\sqrt{3}/2$）。全体座標系における $4\\times 4$ 要素剛性行列の先頭対角成分 $k_{11}^{(g)} = (EA/L)\\cos^2\\theta$ (kN/m) を求めよ。',
        'A 2D truss member with axial stiffness $EA/L = 1000$ kN/m is inclined at $\\theta = 30^\\circ$ to the $x$-axis ($\\cos 30^\\circ = \\sqrt{3}/2$). Compute the leading diagonal entry $k_{11}^{(g)} = (EA/L)\\cos^2\\theta$ (kN/m) in global coordinates.'
      ),
      mathContext:
        '\\mathbf{k}_e^{(g)} = \\frac{EA}{L}\\begin{pmatrix} c^2 & cs & -c^2 & -cs \\\\ cs & s^2 & -cs & -s^2 \\\\ -c^2 & -cs & c^2 & cs \\\\ -cs & -s^2 & cs & s^2 \\end{pmatrix},\\quad c = \\cos 30^\\circ',
      kind: 'numeric',
      expectedValue: 750,
      tolerance: 1,
      unit: 'kN/m',
      inputHint: t('数値を入力', 'Enter a number'),
      hint: t(
        '$\\cos^2 30^\\circ = (\\sqrt{3}/2)^2 = 3/4 = 0.75$ を $EA/L = 1000$ に掛けます。',
        'Multiply $EA/L = 1000$ by $\\cos^2 30^\\circ = (\\sqrt{3}/2)^2 = 3/4 = 0.75$.'
      ),
      steps: [
        {
          label: t('方向余弦の2乗を計算する', 'Square the direction cosine $c = \\cos 30^\\circ$'),
          math: 'c^2 = \\left(\\frac{\\sqrt{3}}{2}\\right)^2 = \\frac{3}{4} = 0.75',
        },
        {
          label: t('$EA/L$ を掛けて $k_{11}^{(g)}$ を得る', 'Multiply by $EA/L = 1000$ kN/m'),
          math: 'k_{11}^{(g)} = 1000 \\times 0.75 = 750\\text{ kN/m}',
        },
      ],
      answerSummary: '$k_{11}^{(g)} = 750\\text{ kN/m}$',
      onApplyPreset: () =>
        applyPreset({
          model: 'truss',
          trussSpanX: 6,
          trussHeightY: 2,
          trussNode3X: 3,
          trussEA: 20000,
          trussFx: 20,
          trussFy: -30,
        }),
    },
    {
      id: 'matrix-q3',
      title: t(
        '問3：境界条件適用前の全体剛性行列 $\\mathbf{K}$ が特異（$\\det\\mathbf{K}=0$）となる物理的理由',
        'Q3: Why Global Stiffness Matrix $\\mathbf{K}$ Is Singular Before Boundary Conditions'
      ),
      category: t('境界条件と特異性', 'Boundary Conditions & Singularity'),
      difficulty: 'standard',
      intentTag: 'concept',
      statement: t(
        '支点拘束（境界条件）を一切与える前に組み立てた全体剛性行列 $\\mathbf{K}$ は逆行列を持たない（$\\det\\mathbf{K} = 0$）。その物理的理由として正しいものはどれか。',
        'Before imposing any support boundary conditions, the assembled global stiffness matrix $\\mathbf{K}$ has no inverse ($\\det\\mathbf{K} = 0$). Which statement explains the physical reason?'
      ),
      kind: 'choice',
      choices: [
        {
          id: 'rigid-body',
          label: t(
            '構造物全体がひずみを生じない剛体運動（並進・回転）の自由度を含んでおり、変位が一意に定まらないため',
            'The unrestrained structure admits zero-strain rigid-body motions (translations/rotations), so displacements are not unique.'
          ),
        },
        {
          id: 'bad-material',
          label: t(
            'ヤング率 $E$ や断面二次モーメント $I$ の単位が SI 単位系と一致していないため',
            'Young’s modulus $E$ and moment of inertia $I$ use inconsistent SI units.'
          ),
        },
        {
          id: 'asymmetric',
          label: t(
            '全体剛性行列 $\\mathbf{K}$ が常に非対称行列になるため',
            'The global stiffness matrix $\\mathbf{K}$ is always unsymmetric.'
          ),
        },
        {
          id: 'nonlinear',
          label: t(
            '微小変形理論では常に剛性行列がゼロになるため',
            'Small-displacement theory always makes the stiffness matrix identically zero.'
          ),
        },
      ],
      correctChoiceId: 'rigid-body',
      hint: t(
        '支点のないばねや梁をそのまま動かしても伸び・曲げは生じないため、$\\mathbf{K}\\mathbf{u}_{\\text{rigid}} = \\mathbf{0}$ となる非ゼロの変位モードが存在します。',
        'Translating or rotating an unsupported structure produces zero internal strain, giving nonzero modes with $\\mathbf{K}\\mathbf{u}_{\\text{rigid}} = \\mathbf{0}$.'
      ),
      steps: [
        {
          label: t('剛体運動モード $\\mathbf{u}_{\\text{rigid}} \\ne \\mathbf{0}$ の存在', 'Existence of rigid-body displacement modes'),
          math: '\\mathbf{u}_{\\text{rigid}} = c\\,(1,\\ 1,\\ \\dots,\\ 1)^\\top \\implies \\mathbf{K}\\mathbf{u}_{\\text{rigid}} = \\mathbf{0} \\implies \\det\\mathbf{K} = 0',
        },
        {
          label: t('十分な支点拘束で剛体運動を止めると正定値・可逆になる', 'Eliminating rigid-body DOFs via supports makes $\\mathbf{K}_{ff}$ invertible'),
          math: '\\text{Rank}(\\mathbf{K}_{ff}) = n_{\\text{free}} \\implies \\mathbf{u}_f = \\mathbf{K}_{ff}^{-1}\\mathbf{f}_f',
        },
      ],
      answerSummary: t(
        '剛体運動モード（ひずみゼロの並進・回転）が残っているため',
        'Zero-strain rigid-body motion modes remain prior to applying support restraints'
      ),
      onApplyPreset: () =>
        applyPreset({
          model: 'beam',
          beamSpan: 6,
          beamEI: 9000,
          beamLoad: 40,
        }),
    },
    {
      id: 'matrix-q4',
      title: t(
        '問4：並列・直列3ばね系の自由端変位 $u_3$（直接剛性法）',
        'Q4: Tip Displacement $u_3$ of a 3-Spring Parallel–Series System'
      ),
      category: t('直接剛性法（3要素重ね合わせ）', 'Direct Stiffness (3 Springs)'),
      difficulty: 'standard',
      intentTag: 'combined-application',
      statement: t(
        '節点 1 が固定（$u_1 = 0$）され、節点 1–2 間に $k_1 = 100$ kN/m、節点 2–3 間に $k_2 = 100$ kN/m、さらに節点 1–3 間を直接結ぶバイパスばね $k_3 = 150$ kN/m が配置されている（トポロジー：並列＋直列3要素）。$F_2 = 0,\\; F_3 = 50$ kN のとき、節点 3 の変位 $u_3$ (m) を求めよ。',
        'Node 1 is fixed ($u_1 = 0$), with $k_1 = 100$ kN/m (nodes 1–2), $k_2 = 100$ kN/m (nodes 2–3), and a direct bypass spring $k_3 = 150$ kN/m between nodes 1–3. For $F_2 = 0$ and $F_3 = 50$ kN, find tip displacement $u_3$ (m).'
      ),
      mathContext:
        '\\mathbf{K}_{ff} = \\begin{pmatrix} k_1 + k_2 & -k_2 \\\\ -k_2 & k_2 + k_3 \\end{pmatrix} = \\begin{pmatrix} 200 & -100 \\\\ -100 & 250 \\end{pmatrix},\\quad \\mathbf{K}_{ff}\\begin{pmatrix} u_2 \\\\ u_3 \\end{pmatrix} = \\begin{pmatrix} 0 \\\\ 50 \\end{pmatrix}',
      kind: 'numeric',
      expectedValue: 0.25,
      tolerance: 0.005,
      unit: 'm',
      inputHint: t('数値を入力', 'Enter a number'),
      hint: t(
        '直列分枝 $(k_1, k_2)$ の合成剛性 $k_{12} = (100\\times 100)/(100+100) = 50$ kN/m が $k_3 = 150$ kN/m と並列に効くため、全体の等価剛性は $50 + 150 = 200$ kN/m となります。',
        'Series branch $(k_1, k_2)$ has $k_{12} = 50$ kN/m in parallel with $k_3 = 150$ kN/m, giving total stiffness $k_{\\text{eq}} = 200$ kN/m.'
      ),
      steps: [
        {
          label: t('縮小剛性方程式 $\\det(\\mathbf{K}_{ff}) = 40000$ を解く（または合成剛性を使用）', 'Solve $\\mathbf{K}_{ff}\\mathbf{u} = \\mathbf{f}$ or combine parallel branches'),
          math: 'k_{\\text{eq}} = \\frac{100\\times 100}{100+100} + 150 = 200\\text{ kN/m} \\implies u_3 = \\frac{50}{200} = 0.25\\text{ m}\\quad (u_2 = 0.125\\text{ m})',
        },
      ],
      answerSummary: '$u_3 = 0.25$ m ($u_2 = 0.125$ m)',
      onApplyPreset: () =>
        applyPreset({
          model: 'spring',
          springTopology: 'parallel-series-3',
          k1: 100,
          k2: 100,
          k3: 150,
          f2: 0,
          f3: 50,
        }),
    },
    {
      id: 'matrix-q5',
      title: t(
        '問5：対称2次元トラス頂点に鉛直下向き荷重が作用するときの部材軸力 $N_1$',
        'Q5: Member Axial Force $N_1$ in a Symmetric 2D Two-Bar Truss'
      ),
      category: t('2次元トラス FEM', '2D Truss FEM'),
      difficulty: 'exam',
      intentTag: 'calculation',
      statement: t(
        '支点 1 $(0, 0)$ と支点 2 $(6, 0)$ から頂点節点 3 $(3, 4)$ へ同じ断面積・剛性（$EA_1 = EA_2 = 50{,}000$ kN）を持つ2部材トラスが組まれている（部材長 $L = \\sqrt{3^2 + 4^2} = 5$ m）。節点 3 に外力 $F_x = 0,\\; F_y = -80$ kN が作用するとき、部材 1 の軸力 $N_1$ (kN、引張正・圧縮負) を求めよ。',
        'A symmetric 2-bar truss joins pins at $(0, 0)$ and $(6, 0)$ to apex node 3 at $(3, 4)$ (member lengths $L = 5$ m, equal $EA = 50{,}000$ kN). With external load $F_x = 0,\\; F_y = -80$ kN at node 3, find member 1 axial force $N_1$ (kN, tension positive, compression negative).'
      ),
      mathContext: '2 N \\sin\\theta + F_y = 0,\\quad \\sin\\theta = \\frac{4}{5} = 0.80',
      kind: 'numeric',
      expectedValue: -50,
      tolerance: 0.5,
      unit: 'kN',
      inputHint: t('圧縮力には負号を付けて入力', 'Include minus sign for compression'),
      hint: t(
        '対称性と $F_x = 0$ より $N_1 = N_2 = N$ となり、頂点での鉛直つり合いは $2 N \\sin\\theta = 80$ kN（圧縮向き）です。$\\sin\\theta = 4/5$ を代入します。',
        'By symmetry ($F_x = 0$), $N_1 = N_2 = N$ and vertical equilibrium at node 3 gives $2N(4/5) = -80$ kN.'
      ),
      steps: [
        {
          label: t('部材傾斜の方向余弦を求める', 'Compute member direction sine'),
          math: 'L_1 = \\sqrt{3^2 + 4^2} = 5\\text{ m},\\quad \\sin\\theta = \\frac{4}{5} = 0.8',
        },
        {
          label: t('節点 3 の鉛直つり合い（あるいは FEM 変位後処理）から軸力 $N_1$ を解く', 'Solve axial force $N_1$ from node-3 equilibrium'),
          math: 'N_1(0.8) + N_2(0.8) + (-80) = 0 \\implies 1.6 N_1 = -80 \\implies N_1 = -50.0\\text{ kN}',
        },
      ],
      answerSummary: t('$N_1 = -50$ kN（圧縮）', '$N_1 = -50$ kN (compression)'),
      onApplyPreset: () =>
        applyPreset({
          model: 'truss',
          trussSpanX: 6,
          trussHeightY: 4,
          trussNode3X: 3,
          trussEA: 50000,
          trussFx: 0,
          trussFy: -80,
        }),
    },
    {
      id: 'matrix-q6',
      title: t(
        '問6：目標先端変位 $u_3$ を満たす直列ばね剛性 $k_2$ の逆算',
        'Q6: Inverse Design of Spring Stiffness $k_2$ for Target Displacement'
      ),
      category: t('逆算・ばね定数設計', 'Inverse Design'),
      difficulty: 'standard',
      intentTag: 'inverse-design',
      statement: t(
        '節点 1 固定（$u_1 = 0$）の直列 2 ばね系において、ばね 1 の剛性は $k_1 = 300$ kN/m、外力は $F_2 = 0,\\; F_3 = 60$ kN とする。自由端変位をちょうど $u_3 = 0.50$ m に設計するには、ばね 2 の剛性 $k_2$ (kN/m) をいくらにすればよいか。',
        'In a fixed-left 2-spring series system ($u_1 = 0$), spring 1 has $k_1 = 300$ kN/m and applied forces are $F_2 = 0,\\; F_3 = 60$ kN. What stiffness $k_2$ (kN/m) yields exact tip displacement $u_3 = 0.50$ m?'
      ),
      mathContext: 'u_3 = F_3\\left(\\frac{1}{k_1} + \\frac{1}{k_2}\\right)',
      kind: 'numeric',
      expectedValue: 200,
      tolerance: 1,
      unit: 'kN/m',
      inputHint: t('数値を入力', 'Enter a number'),
      hint: t(
        'ばね 1 の伸びは $60 / 300 = 0.20$ m なので、ばね 2 の伸びを $0.50 - 0.20 = 0.30$ m にすれば目標変位に一致します。',
        'Spring 1 stretches by $60/300 = 0.20$ m, leaving $0.30$ m elongation required from spring 2 under $60$ kN.'
      ),
      steps: [
        {
          label: t('直列ばねコンプライアンス和の式を $k_2$ について解く', 'Solve series flexibility sum for $k_2$'),
          math: '\\frac{60}{300} + \\frac{60}{k_2} = 0.50 \\implies \\frac{60}{k_2} = 0.30 \\implies k_2 = 200\\text{ kN/m}',
        },
      ],
      answerSummary: '$k_2 = 200$ kN/m',
      onApplyPreset: () =>
        applyPreset({
          model: 'spring',
          k1: 300,
          k2: 200,
          f2: 0,
          f3: 60,
        }),
    },
    {
      id: 'matrix-q7',
      title: t(
        '問7：左端固定・右端ローラー支持梁の中央たわみ（2要素 Hermite FEM）',
        'Q7: Propped Cantilever Midspan Deflection via 2-Element Hermitian Beam FEM'
      ),
      category: t('梁要素 FEM（不静定境界）', 'Beam FEM (Propped Cantilever)'),
      difficulty: 'exam',
      intentTag: 'calculation',
      statement: t(
        'スパン $L = 8$ m、曲げ剛性 $EI = 8000$ kN·m² の一端固定（左端 $v_1 = \\theta_1 = 0$）・他端ローラー支持（右端 $v_3 = 0$）梁の中央節点 2 に下向き集中荷重 $P = 48$ kN が作用している。2要素梁 FEM が与える中央たわみ $v_2$ (mm) を求めよ。',
        'A 2-element propped cantilever beam ($L = 8$ m, $EI = 8000$ kN·m², fixed left $v_1 = \\theta_1 = 0$, roller right $v_3 = 0$) carries a downward load $P = 48$ kN at center node 2. Find the midspan deflection $v_2$ (mm).'
      ),
      mathContext: 'v_2 = \\frac{7 P L^3}{768 E I} \\times 1000\\;(\\text{mm})',
      kind: 'numeric',
      expectedValue: 28,
      tolerance: 0.2,
      unit: 'mm',
      inputHint: t('数値を入力', 'Enter a number'),
      hint: t(
        '不静定境界でもエルミート梁要素は3次多項式を厳密に表現するため、理論式 $v_{\\text{mid}} = \\frac{7 P L^3}{768 EI}$ と完全に一致します。',
        'Cubic Hermitian beam elements match the exact analytical deflection $v_{\\text{mid}} = \\frac{7 P L^3}{768 EI}$ even for propped cantilevers.'
      ),
      steps: [
        {
          label: t('公式へ数値を代入して mm 換算する', 'Substitute values into analytical/FEM beam solution'),
          math: 'v_2 = \\frac{7 \\times 48 \\times 8^3}{768 \\times 8000} \\times 1000 = \\frac{172032}{6144000} \\times 1000 = 28.0\\text{ mm}',
        },
      ],
      answerSummary: '$v_2 = 28.0$ mm',
      onApplyPreset: () =>
        applyPreset({
          model: 'beam',
          beamSupport: 'propped-cantilever',
          beamSpan: 8,
          beamEI: 8000,
          beamLoad: 48,
        }),
    },
    {
      id: 'matrix-q8',
      title: t(
        '問8：重ね合わせ後の全体剛性行列 K の対称性と正則化（境界条件処理）',
        'Q8: Symmetry and Nonsingularity of Assembled Global Stiffness Matrix K'
      ),
      category: t('マトリックス構造力学の性質', 'Stiffness Matrix Properties'),
      difficulty: 'basic',
      intentTag: 'concept',
      statement: t(
        '線形弾性構造物のダイレクト・スティフネス法で組み立てた全体剛性行列 $\\mathbf{K}$ の数学的性質として、正しい記述はどれか。',
        'Which mathematical property holds for the assembled global stiffness matrix $\\mathbf{K}$ in linear-elastic direct stiffness analysis?'
      ),
      kind: 'choice',
      choices: [
        {
          id: 'symmetric-singular',
          label: t(
            '$\\mathbf{K}$ は常に実対称行列（$K = K^T$）であり、境界条件を課す前は剛体運動モードのため特異（非正則）だが、十分な拘束後に正定値・正則となる',
            '$\\mathbf{K}$ is symmetric ($K = K^T$), singular prior to boundary restraints due to rigid-body modes, and positive definite after eliminating rigid-body DOFs'
          ),
        },
        {
          id: 'skew-symmetric',
          label: t(
            '要素を増やすほど K は歪対称行列になり、境界条件なしでも常に逆行列が存在する',
            'Adding elements makes K skew-symmetric and always invertible even without supports'
          ),
        },
        {
          id: 'beam-needs-10-el',
          label: t(
            '単純梁の中央に集中荷重のみが作用する場合でも、2要素エルミート梁 FEM では正確な中央たわみは求まらない',
            'A 2-element Hermitian beam model cannot compute exact midspan deflection for a single central point load'
          ),
        },
      ],
      correctChoiceId: 'symmetric-singular',
      hint: t(
        'ベッティ・マクスウェルの相反定理により影響係数・剛性係数は対称（$K_{ij} = K_{ji}$）であり、自由運動を止めると対角優位・正定値になります。',
        'Reciprocity guarantees $K_{ij} = K_{ji}$, and restraining rigid-body modes removes zero eigenvalues to yield positive definiteness.'
      ),
      steps: [
        {
          label: t('剛性行列の対称性と正定値化の条件を確認する', 'Confirm symmetry and positive definiteness after support BCs'),
          math: '\\mathbf{K}_{ff}^\\top = \\mathbf{K}_{ff} \\succ 0\\quad (\\text{after removing rigid-body modes})',
        },
      ],
      answerSummary: t(
        'K は実対称行列であり、剛体運動を拘束した後に正定値（正則）になる',
        'K is real symmetric and becomes symmetric positive definite once rigid-body modes are restrained'
      ),
    },
  ];
}

export function buildMatrixStructuralParametricTemplates(
  applyPreset: (partial: Partial<MatrixPresetState>) => void,
  t: TranslateFn
): ParametricExerciseTemplate[] {
  return [
    {
      id: 'matrix-var-spring',
      label: t('直列ばね剛性法類題', 'Series Spring Stiffness Variant'),
      difficulty: 'basic',
      build: (seed) => {
        const rng = createRng(seed);
        const k1 = randInt(rng, 2, 6) * 50;
        const k2 = randInt(rng, 2, 6) * 50;
        const f2 = pickOne(rng, [0, 10, 20, 30]);
        const f3 = randInt(rng, 3, 10) * 10;
        const res = solveSpringSystem({
          topology: 'series-2',
          k1,
          k2,
          k3: 100,
          f2,
          f3,
        });
        const ans = roundTo(res.displacements[2], 3);
        const u2 = roundTo(res.displacements[1], 3);

        return {
          id: 'matrix-var-spring',
          isGenerated: true,
          category: t('類題（直接剛性法 ばね）', 'Variant (Direct Stiffness Springs)'),
          difficulty: 'basic',
          intentTag: 'calculation',
          title: t(
            `類題：直列2ばね系の自由端変位（k1=${k1}, k2=${k2} kN/m）`,
            `Variant: 2-Spring Series Tip Displacement (k1=${k1}, k2=${k2} kN/m)`
          ),
          statement: t(
            `節点 1 が固定（$u_1 = 0$）、節点 1–2 間にばね剛性 $k_1 = ${k1}$ kN/m、節点 2–3 間にばね剛性 $k_2 = ${k2}$ kN/m が直列に接続されている。節点 2 に外力 $F_2 = ${f2}$ kN、節点 3 に外力 $F_3 = ${f3}$ kN を作用させたとき、自由端変位 $u_3$ (m) を求めよ。`,
            `Node 1 is fixed ($u_1 = 0$), spring $k_1 = ${k1}$ kN/m connects nodes 1–2, and spring $k_2 = ${k2}$ kN/m connects nodes 2–3 in series. With $F_2 = ${f2}$ kN and $F_3 = ${f3}$ kN, find the tip displacement $u_3$ (m).`
          ),
          mathContext: `\\begin{pmatrix} k_1 + k_2 & -k_2 \\\\ -k_2 & k_2 \\end{pmatrix}\\begin{pmatrix} u_2 \\\\ u_3 \\end{pmatrix} = \\begin{pmatrix} F_2 \\\\ F_3 \\end{pmatrix}`,
          kind: 'numeric',
          expectedValue: ans,
          tolerance: 0.006,
          unit: 'm',
          inputHint: t('数値を入力', 'Enter a number'),
          hint: t(
            'ばね 1 には合力 $(F_2 + F_3)$ が、ばね 2 には $F_3$ が伝わるため、各ばねの伸び $u_2 = (F_2+F_3)/k_1$ と $(u_3-u_2) = F_3/k_2$ を足し合わせられます。',
            'Spring 1 carries $(F_2 + F_3)$ and spring 2 carries $F_3$, so sum extensions $u_2 = (F_2 + F_3)/k_1$ and $(u_3 - u_2) = F_3/k_2$.'
          ),
          steps: [
            {
              label: t('節点 2 の変位 $u_2 = (F_2 + F_3) / k_1$ を求める', 'Find node-2 displacement $u_2 = (F_2 + F_3) / k_1$'),
              math: `u_2 = \\frac{${f2} + ${f3}}{${k1}} = ${u2}\\text{ m}`,
            },
            {
              label: t('ばね 2 の伸びを加算して自由端変位 $u_3$ を得る', 'Add spring-2 elongation to obtain tip displacement $u_3$'),
              math: `u_3 = u_2 + \\frac{${f3}}{${k2}} = ${ans}\\text{ m}`,
            },
          ],
          answerSummary: `$u_3 = ${ans}$ m`,
          onApplyPreset: () =>
            applyPreset({
              model: 'spring',
              k1,
              k2,
              f2,
              f3,
            }),
        };
      },
    },
    {
      id: 'matrix-var-beam',
      label: t('梁要素たわみ類題', 'Beam Element Deflection Variant'),
      difficulty: 'standard',
      build: (seed) => {
        const rng = createRng(seed + 19);
        const span = pickOne(rng, [4, 6, 8, 10]);
        const ei = pickOne(rng, [4500, 6000, 9000, 12000]);
        const pointLoad = randInt(rng, 2, 8) * 10;
        const res = solveEulerBernoulliBeam2El({
          supportType: 'simple',
          span,
          ei,
          pointLoad,
        });
        const ans = roundTo(res.midspanDeflectionMm, 2);

        return {
          id: 'matrix-var-beam',
          isGenerated: true,
          category: t('類題（梁要素 FEM）', 'Variant (Beam Element FEM)'),
          difficulty: 'standard',
          intentTag: 'calculation',
          title: t(
            `類題：2要素単純梁の中央たわみ（L=${span} m, P=${pointLoad} kN）`,
            `Variant: 2-Element Simply Supported Beam Deflection (L=${span} m, P=${pointLoad} kN)`
          ),
          statement: t(
            `スパン $L = ${span}$ m、曲げ剛性 $EI = ${ei}$ kN·m² の単純支持梁（2要素等分割）の中央節点に下向き集中荷重 $P = ${pointLoad}$ kN が作用している。エルミート梁要素 FEM で求まる中央たわみ $v_{\\text{mid}}$ (mm) を求めよ。`,
            `A simply supported 2-element beam ($L = ${span}$ m, flexural rigidity $EI = ${ei}$ kN·m²) carries a downward midspan load $P = ${pointLoad}$ kN at the center node. Compute the midspan deflection $v_{\\text{mid}}$ (mm) from Hermitian beam FEM.`
          ),
          mathContext: `v_{\\text{mid}} = \\frac{P L^3}{48 E I} \\times 1000\\;(\\text{mm})`,
          kind: 'numeric',
          expectedValue: ans,
          tolerance: Math.max(0.15, roundTo(ans * 0.015, 2)),
          unit: 'mm',
          inputHint: t('数値を入力', 'Enter a number'),
          hint: t(
            '3次エルミート形状関数を用いるため、中央集中荷重に対する2要素 FEM の節点たわみは厳密解 $PL^3/(48EI)$ と一致します。',
            'Because cubic Hermitian shape functions contain the exact deflected shape for piecewise point loads, the FEM midspan deflection matches $PL^3/(48EI)$ exactly.'
          ),
          steps: [
            {
              label: t('梁要素の厳密解公式へ代入して m から mm へ換算する', 'Evaluate midspan deflection in mm'),
              math: `v_{\\text{mid}} = \\frac{${pointLoad} \\times ${span}^3}{48 \\times ${ei}} \\times 1000 = ${ans}\\text{ mm}`,
            },
          ],
          answerSummary: `$v_{\\text{mid}} = ${ans}$ mm`,
          onApplyPreset: () =>
            applyPreset({
              model: 'beam',
              beamSpan: span,
              beamEI: ei,
              beamLoad: pointLoad,
            }),
        };
      },
    },
  ];
}


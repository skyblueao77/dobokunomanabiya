import type { Exercise } from '../../utils/exerciseUtils';
import type { TranslateFn } from '../../utils/i18n';

export type MatrixModelMode = 'spring' | 'truss' | 'beam';

export interface MatrixPresetState {
  model: MatrixModelMode;
  k1: number;
  k2: number;
  f2: number;
  f3: number;
  trussSpanX: number;
  trussHeightY: number;
  trussNode3X: number;
  trussEA: number;
  trussFx: number;
  trussFy: number;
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
      inputHint: t('例: 0.60', 'e.g. 0.60'),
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
      inputHint: t('例: 750', 'e.g. 750'),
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
  ];
}

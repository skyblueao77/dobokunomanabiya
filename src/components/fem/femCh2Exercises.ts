import type { ExcelFemMode } from '../../utils/matrixFemPhysics';
import type { Exercise } from '../../utils/exerciseUtils';
import type { TranslateFn } from '../../utils/i18n';

export interface FemCh2Preset {
  mode: ExcelFemMode;
  ea1: number;
  ea2: number;
  f2: number;
  f3: number;
  selectedRef?: string;
}

export function buildFemCh2Exercises(
  applyPreset: (preset: FemCh2Preset) => void,
  t: TranslateFn
): Exercise[] {
  return [
    {
      id: 'fem-ch2-q1',
      kind: 'numeric',
      category: t('Excel MINVERSE / MMULT 計算', 'Excel MINVERSE / MMULT'),
      difficulty: 'standard',
      intentTag: 'calculation',
      title: t(
        '問1：Excel MMULT / MINVERSE シートの節点変位 $u_3$（セル G16）',
        'Q1: Excel MMULT / MINVERSE Displacement Result $u_3$ at Cell G16'
      ),
      statement: t(
        '1次元2要素モデルで $EA_1 = 200$ kN、$EA_2 = 200$ kN、要素長 $L_1 = L_2 = 1.0$ m、外力 $F_2 = 30$ kN、$F_3 = 20$ kN のとき、セル G16 の数式 =INDEX(MMULT(D15:E16,F11:F12),2,1) が返す先端変位 $u_3$ (m) を求めよ。',
        'In the 1D 2-element sheet with $EA_1 = EA_2 = 200$ kN, $L_1 = L_2 = 1.0$ m, $F_2 = 30$ kN, and $F_3 = 20$ kN, find tip displacement $u_3$ (m) returned in cell G16 by =INDEX(MMULT(D15:E16,F11:F12),2,1).'
      ),
      mathContext:
        '\\mathbf{K}_{ff} = \\begin{pmatrix} 400 & -200 \\\\ -200 & 200 \\end{pmatrix},\\quad \\mathbf{K}_{ff}^{-1} = \\begin{pmatrix} 0.005 & 0.005 \\\\ 0.005 & 0.010 \\end{pmatrix}',
      expectedValue: 0.35,
      tolerance: 0.005,
      unit: 'm',
      inputHint: t('例: 0.35', 'e.g. 0.35'),
      hint: t(
        'セル D16:E16（逆行列の第2行）は $[0.005,\\; 0.010]$ です。外力ベクトル $[30;\\; 20]$ と内積（MMULT の第2行）を取ると $0.005\\times 30 + 0.010\\times 20$ になります。',
        'Row 2 of MINVERSE(B15:C16) in D16:E16 is $[0.005,\\; 0.010]$. Taking its dot product with $[30;\\; 20]$ gives $0.005\\times 30 + 0.010\\times 20$.'
      ),
      steps: [
        {
          label: t('逆剛性行列を MINVERSE で求める', 'Invert $\\mathbf{K}_{ff}$ via MINVERSE'),
          math: '\\mathbf{K}_{ff}^{-1} = \\frac{1}{400\\times 200 - (-200)^2}\\begin{pmatrix}200 & 200 \\\\ 200 & 400\\end{pmatrix} = \\begin{pmatrix}0.005 & 0.005 \\\\ 0.005 & 0.010\\end{pmatrix}',
        },
        {
          label: t('MMULT で変位ベクトルを掛け合わせる', 'Multiply by nodal force vector via MMULT'),
          math: 'u_2 = 0.005(30)+0.005(20) = 0.25\\text{ m},\\qquad u_3 = 0.005(30)+0.010(20) = 0.35\\text{ m}',
        },
      ],
      answerSummary: 'G16 ($u_3$) = $0.3500\\text{ m}$',
      onApplyPreset: () =>
        applyPreset({
          mode: '1d-bar-2el',
          ea1: 200,
          ea2: 200,
          f2: 30,
          f3: 20,
          selectedRef: 'G16',
        }),
    },
    {
      id: 'fem-ch2-q2',
      kind: 'choice',
      category: t('境界条件と特異行列', 'Boundary Conditions & Singularity'),
      difficulty: 'basic',
      intentTag: 'concept',
      title: t(
        '問2：Excel で境界条件適用前の全体行列に MINVERSE を使うとエラーになる理由',
        'Q2: Why Applying MINVERSE to Unrestrained Global K Fails in Excel'
      ),
      statement: t(
        '固定条件（$u_1 = 0$）による行・列削除を行う前の 3×3 全体剛性行列（セル範囲 B10:D12）に対して直接 =MINVERSE(B10:D12) を実行すると Excel でエラーになる。その数理的理由として正しいものはどれか。',
        'Why does running =MINVERSE(B10:D12) directly on the unrestrained 3×3 global stiffness matrix before removing fixed DOF rows/columns return a #NUM! or #VALUE! error in Excel?'
      ),
      choices: [
        {
          id: 'singular-bc',
          label: t(
            '支点拘束がない全体剛性行列 K は剛体並進モード（u = const）を含み行列式が 0（特異行列）で逆行列が存在しないため',
            'Unrestrained K allows rigid-body translation (det K = 0, singular matrix) so no matrix inverse exists until fixed DOFs are partitioned out'
          ),
        },
        {
          id: 'odd-size',
          label: t(
            'Excel の MINVERSE 関数は 2×2 以下の偶数サイズ行列しか計算できない仕様であるため',
            'Excel MINVERSE only supports 2×2 or even-sized matrices'
          ),
        },
        {
          id: 'negative-diag',
          label: t(
            'ばね剛性の非対角項が負の数値を含むと逆行列が定義できないため',
            'Negative off-diagonal stiffness entries make matrix inversion undefined'
          ),
        },
      ],
      correctChoiceId: 'singular-bc',
      hint: t(
        '第1行・第2行・第3行を足すとすべて 0 になる（全節点が同じだけ移動しても伸びが 0）ことから $\\det\\mathbf{K} = 0$ を確認できます。',
        'Summing all columns of unconstrained K gives $[0, 0, 0]^\\top$, meaning rigid-body translation causes zero force and $\\det\\mathbf{K} = 0$.'
      ),
      steps: [
        {
          label: t('剛体運動の零空間を確認する', 'Verify rigid-body nullspace'),
          math: '\\mathbf{K}\\begin{pmatrix}1 \\\\ 1 \\\\ 1\\end{pmatrix} = \\begin{pmatrix}0 \\\\ 0 \\\\ 0\\end{pmatrix} \\implies \\det\\mathbf{K} = 0',
        },
      ],
      answerSummary: t(
        '剛体運動により det(K) = 0 となるため（境界条件で $\\mathbf{K}_{ff}$ に縮約してから MINVERSE を適用する）',
        'Singular global K (det K = 0 due to rigid-body motion) — partition to $\\mathbf{K}_{ff}$ before MINVERSE'
      ),
    },
  ];
}

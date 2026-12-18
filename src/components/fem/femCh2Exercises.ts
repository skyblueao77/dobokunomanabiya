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
    {
      id: 'fem-ch2-q3',
      title: t(
        '問3：剛性が異なる2要素棒モデルの節点2変位 $u_2$（セル G15）',
        'Q3: Node-2 Displacement $u_2$ at Cell G15 for Unequal Bar Stiffnesses'
      ),
      category: t('Excel MINVERSE / MMULT', 'Excel Solver Sheet'),
      difficulty: 'standard',
      intentTag: 'calculation',
      statement: t(
        '1次元2要素 Excel モデルで、要素 1 の剛性パラメータ $EA_1 = 300$ kN、要素 2 の剛性パラメータ $EA_2 = 150$ kN、要素長 $L_1 = L_2 = 1.0$ m、外力 $F_2 = 15$ kN、$F_3 = 30$ kN を入力した。固定端 $u_1 = 0$ のもとでセル G15 に計算される中間節点変位 $u_2$ (m) を求めよ。',
        'In the 1D 2-element Excel sheet with $EA_1 = 300$ kN, $EA_2 = 150$ kN, $L_1 = L_2 = 1.0$ m, $F_2 = 15$ kN, and $F_3 = 30$ kN ($u_1 = 0$), compute the node-2 displacement $u_2$ (m) shown at cell G15.'
      ),
      mathContext:
        '\\mathbf{K}_{ff} = \\begin{pmatrix} k_1 + k_2 & -k_2 \\\\ -k_2 & k_2 \\end{pmatrix} = \\begin{pmatrix} 450 & -150 \\\\ -150 & 150 \\end{pmatrix},\\quad u_2 = \\frac{F_2 + F_3}{k_1}',
      kind: 'numeric',
      expectedValue: 0.15,
      tolerance: 0.005,
      unit: 'm',
      inputHint: t('例: 0.15', 'e.g. 0.15'),
      hint: t(
        '2式を足し合わせると $k_1 u_2 = F_2 + F_3$ となり、第1要素が $F_2 + F_3 = 45$ kN をすべて受け持つため $u_2 = 45 / 300$ となります。',
        'Adding both reduced equations eliminates $u_3$ cleanly: $k_1 u_2 = F_2 + F_3 = 45$ kN, so $u_2 = 45/300$.'
      ),
      steps: [
        {
          label: t('要素剛性 $k_1, k_2$ と縮小剛性方程式を解く', 'Evaluate stiffnesses and solve for $u_2$ (cell G15)'),
          math: 'k_1 = 300,\\; k_2 = 150 \\implies 300 u_2 = 15 + 30 = 45 \\implies u_2 = 0.1500\\text{ m}',
        },
      ],
      answerSummary: 'G15 ($u_2$) = $0.1500$ m',
      onApplyPreset: () =>
        applyPreset({
          mode: '1d-bar-2el',
          ea1: 300,
          ea2: 150,
          f2: 15,
          f3: 30,
          selectedRef: 'G15',
        }),
    },
    {
      id: 'fem-ch2-q4',
      title: t(
        '問4：反力計算セル G18（$R_1 = -N_1$）の符号付き値',
        'Q4: Fixed-End Reaction Force $R_1$ at Excel Cell G18'
      ),
      category: t('反力計算・全体つり合い', 'Reactions & Equilibrium'),
      difficulty: 'exam',
      intentTag: 'sign-boundary',
      statement: t(
        '1次元2要素モデルで $EA_1 = EA_2 = 200$ kN、$L_1 = L_2 = 1.0$ m、節点 2 に外力 $F_2 = +40$ kN（右向き）、節点 3 に圧縮力 $F_3 = -10$ kN（左向き）を作用させた。セル G18（数式 =-B18）が返す固定端反力 $R_1$ (kN、正軸向き正) を符号付きで求めよ。',
        'In the 1D 2-element sheet ($EA_1 = EA_2 = 200$ kN, $L_1 = L_2 = 1.0$ m), apply $F_2 = +40$ kN (rightward) and $F_3 = -10$ kN (leftward). Find the signed fixed support reaction $R_1$ (kN) evaluated by formula =-B18 at cell G18.'
      ),
      mathContext: 'R_1 + F_2 + F_3 = 0 \\implies R_1 = -(F_2 + F_3) = -N_1',
      kind: 'numeric',
      expectedValue: -30,
      tolerance: 0.2,
      unit: 'kN',
      inputHint: t('負号を含めて入力（例: -30）', 'Include sign (e.g. -30)'),
      hint: t(
        '第1要素の軸力 $N_1$（セル B18）は $F_2 + F_3 = +30$ kN の引張となるため、固定壁が棒を左向きに引き留める反力 $R_1 = -N_1$ は負の値になります。',
        'Element 1 carries tension $N_1 = F_2 + F_3 = +30$ kN (cell B18), so the wall pulls leftward ($R_1 = -N_1 = -30$ kN).'
      ),
      steps: [
        {
          label: t('要素 1 の軸力 B18 と反力 G18 = -B18 を確認する', 'Compute axial force in B18 and reaction G18 = -B18'),
          math: 'N_1 = 40 + (-10) = 30\\text{ kN} \\implies R_1 = -30.0\\text{ kN}',
        },
      ],
      answerSummary: 'G18 ($R_1$) = $-30.0$ kN',
      onApplyPreset: () =>
        applyPreset({
          mode: '1d-bar-2el',
          ea1: 200,
          ea2: 200,
          f2: 40,
          f3: -10,
          selectedRef: 'G18',
        }),
    },
    {
      id: 'fem-ch2-q5',
      title: t(
        '問5：Excel の配列数式 INDEX(MMULT(MINVERSE(...), ...), i, 1) の利点',
        'Q5: Combining INDEX with MINVERSE & MMULT in Spreadsheet FEM'
      ),
      category: t('Excel 実装のコツ', 'Spreadsheet Implementation'),
      difficulty: 'basic',
      intentTag: 'definition',
      statement: t(
        '互換性のある Excel や Google スプレッドシートで表形式の連立一次方程式を解く際、`=INDEX(MMULT(D15:E16, F11:F12), 2, 1)` のように `INDEX` で包む設計の実務的な理由として正しいものはどれか。',
        'Why do portable engineering spreadsheets wrap array matrix operations as `=INDEX(MMULT(D15:E16, F11:F12), 2, 1)`?'
      ),
      kind: 'choice',
      choices: [
        {
          id: 'single-cell-compat',
          label: t(
            '旧バージョンの Excel の配列数式（Ctrl+Shift+Enter）やスピル衝突（#SPILL! エラー）を避けつつ、単一セルごとに安全に第 i 行を取り出せるため',
            'It safely extracts row i into a single scalar cell without relying on dynamic spill arrays (#SPILL!) or legacy Ctrl+Shift+Enter array selection'
          ),
        },
        {
          id: 'faster-sparse',
          label: t(
            'INDEX を使うと密行列を自動的にスパース行列（帯行列）へ変換して 0 要素の計算を省略するため',
            'INDEX converts dense matrices into sparse banded storage inside Excel automatically'
          ),
        },
        {
          id: 'required-for-symmetric',
          label: t(
            'MMULT 関数が対称行列に対しては INDEX なしだと常にゼロを返す仕様になっているため',
            'MMULT returns zeros on symmetric matrices unless wrapped inside INDEX'
          ),
        },
      ],
      correctChoiceId: 'single-cell-compat',
      hint: t(
        'シートの各行にラベルと計算結果を 1 セルずつ明確に配置し、レガシー Excel でもエラーなく数式評価できるようにするテクニックです。',
        'Pulling a scalar component per row avoids spill collisions across labeled table rows in both legacy and modern spreadsheets.'
      ),
      steps: [
        {
          label: t('配列スピル回避と行インデックス指定の仕組みを確認する', 'Verify scalar extraction and spill safety'),
          math: '\\text{INDEX}(\\mathbf{A}\\mathbf{b},\\; r,\\; 1) = (\\mathbf{A}\\mathbf{b})_r',
        },
      ],
      answerSummary: t(
        'スピル衝突や旧式 CSE 配列入力の手間を避け、単一セルに確実に第 i 成分を取り出すため',
        'Prevents #SPILL! / CSE issues by extracting row i cleanly into individual labeled cells'
      ),
    },
  ];
}

import type { Exercise } from '../../utils/exerciseUtils';
import type { TranslateFn } from '../../utils/i18n';

export type LpCh2PresetId = 'standard-3var' | 'neg-coeff' | 'two-phase';

export function buildLpCh2Exercises(
  selectPreset: (id: LpCh2PresetId) => void,
  t: TranslateFn
): Exercise[] {
  return [
    {
      id: 'lp-ch2-q1',
      title: t(
        '問1：負係数を含む制約がある LP のシンプレックス法',
        'Q1: Simplex Method with Negative Constraint Coefficients'
      ),
      category: t('最小比テストとシンプレックス法', 'Minimum-Ratio Test & Simplex'),
      difficulty: 'standard',
      intentTag: 'sign-boundary',
      statement: t(
        '次の線形計画問題をシンプレックス法で解く。初回反復で $x_2$ を進入変数に選んだとき、最小比テスト（$b/a$）の適用ルールに注意しながら反復を進め、目的関数 $z$ の最適値を求めよ。',
        'Solve the LP below with the simplex method. When entering $x_2$ first, apply the minimum-ratio ($b/a$) exclusion rule carefully and find the optimal objective value $z^*$.'
      ),
      mathContext:
        '\\max_{x_1, x_2} 2x_1 + 5x_2 \\quad\\text{s.t. } -x_1 + x_2 \\le 4,\\; x_1 + 2x_2 \\le 14,\\; 3x_1 - x_2 \\le 15,\\; x_1, x_2 \\ge 0',
      kind: 'numeric',
      expectedValue: 34,
      tolerance: 0.2,
      unit: '',
      inputHint: t(
        '第3制約の $x_2$ 係数は $-1 \\le 0$ のため最小比テストの計算対象から除外します。',
        'In row 3, the coefficient of $x_2$ is $-1 \\le 0$, so exclude row 3 from the ratio test.'
      ),
      hint: t(
        '初回は $x_2$ が進入し、第1制約の最小比 $4/1=4$ が最小なので $s_1$ が退出して $(x_1, x_2)=(0, 4)$ へ移動。次に $x_1$ が進入し $(2, 6)$ で最適になります。',
        'First, $x_2$ enters and leaves $s_1$ via min ratio $4/1 = 4$, moving to $(0, 4)$. Next, $x_1$ enters to reach optimality at $(2, 6)$.'
      ),
      steps: [
        {
          label: t(
            '反復1：$x_2$ 列を進入列に選び、最小比を計算（第3行は係数 $-1 \\le 0$ のため除外）',
            'Iteration 1: Enter $x_2$ and compute ratios (exclude row 3 since coeff. $-1 \\le 0$)'
          ),
          math: t(
            '\\text{第1行: } \\frac{4}{1}=4,\\quad \\text{第2行: } \\frac{14}{2}=7,\\quad \\text{第3行: 除外} \\implies \\text{最小比 } 4\\text{（}s_1\\text{ 退出）}',
            '\\text{Row 1: } \\frac{4}{1}=4,\\quad \\text{Row 2: } \\frac{14}{2}=7,\\quad \\text{Row 3: Excl.} \\implies \\min = 4\\text{ (}s_1\\text{ leaves)}'
          ),
        },
        {
          label: t(
            '反復2：$x_1$ を進入させると $(x_1, x_2) = (2, 6)$ に到達し、全 $z$ 行係数が非負となる',
            'Iteration 2: Entering $x_1$ reaches $(x_1, x_2) = (2, 6)$ with all $z$-row coefficients $\\ge 0$'
          ),
          math: 'z^* = 2(2) + 5(6) = 34',
        },
      ],
      answerSummary: t(
        '最適値 $z^* = 34$（最適解 $x_1 = 2,\\; x_2 = 6$）',
        'Optimal $z^* = 34$ (solution $x_1 = 2,\\; x_2 = 6$)'
      ),
      onApplyPreset: () => selectPreset('neg-coeff'),
    },
    {
      id: 'lp-ch2-q2',
      title: t(
        '問2：3変数標準線形計画問題の最適値',
        'Q2: Optimal Value of a 3-Variable Standard LP'
      ),
      category: t('シンプレックスタブロー', 'Simplex Tableau'),
      difficulty: 'standard',
      intentTag: 'calculation',
      statement: t(
        '次の3変数線形計画問題を等式標準形に直し、シンプレックス法を適用して目的関数 $z$ の最適値を求めよ。',
        'Convert the following 3-variable LP into standard equality form and find its optimal objective value $z^*$ using the simplex method.'
      ),
      mathContext:
        '\\max_{x_1, x_2, x_3} 5x_1 + 3x_2 + 7x_3 \\quad\\text{s.t. } 2x_1 + x_2 + 2x_3 \\le 24,\\; x_1 + 2x_2 + 3x_3 \\le 30,\\; x_1,x_2,x_3 \\ge 0',
      kind: 'numeric',
      expectedValue: 78,
      tolerance: 0.2,
      unit: '',
      inputHint: t(
        '最も利益単価の高い $x_3$ から進入させ、続いて $x_1$ を進入させます。',
        'Enter $x_3$ (highest unit coefficient) first, then pivot $x_1$ into the basis.'
      ),
      hint: t(
        '反復1で $x_3$ が第2行 ($30/3=10$) から進入し、反復2で $x_1$ が第1行から進入すると基底 $(x_1, x_3) = (3, 9)$ に到達します。',
        'In step 1, $x_3$ enters row 2 ($30/3 = 10$); in step 2, $x_1$ enters row 1 to yield basic solution $(x_1, x_3) = (3, 9)$.'
      ),
      steps: [
        {
          label: t(
            '反復1：$x_3$ を進入させ $s_2$ を退出させる（基底: $s_1=4,\\; x_3=10,\\; z=70$）',
            'Iteration 1: Enter $x_3$, leave $s_2$ (basis: $s_1=4,\\; x_3=10,\\; z=70$)'
          ),
          math: '\\min\\left(\\frac{24}{2},\\ \\frac{30}{3}\\right) = 10 \\implies x_3 = 10',
        },
        {
          label: t(
            '反復2：$z$ 行で唯一負の $x_1$ を進入させ $s_1$ を退出させる',
            'Iteration 2: Enter $x_1$ (the only negative $z$-row entry), leave $s_1$'
          ),
          math: 'x_1 = 3,\\ x_2 = 0,\\ x_3 = 9 \\implies z^* = 5(3) + 3(0) + 7(9) = 78',
        },
      ],
      answerSummary: t(
        '最適値 $z^* = 78$（$x_1 = 3,\\; x_2 = 0,\\; x_3 = 9$）',
        'Optimal $z^* = 78$ ($x_1 = 3,\\; x_2 = 0,\\; x_3 = 9$)'
      ),
      onApplyPreset: () => selectPreset('standard-3var'),
    },
    {
      id: 'lp-ch2-q3',
      title: t(
        '問3：$\\ge$ 制約を含む最小化 LP（二段階シンプレックス法）の最適値',
        'Q3: Minimum Cost via Two-Phase Simplex with $\\ge$ Constraints'
      ),
      category: t('二段階シンプレックス法', 'Two-Phase Simplex'),
      difficulty: 'exam',
      intentTag: 'combined-application',
      statement: t(
        '次の最小化線形計画問題（$\\ge$ 制約あり）を二段階法で解き、最小値 $z^*$ を求めよ。',
        'Solve the following minimization LP containing $\\ge$ constraints using Two-Phase Simplex and find the optimal objective value $z^*$.'
      ),
      mathContext: '\\min_{x_1, x_2} 5x_1 + 6x_2 \\quad\\text{s.t. } x_1 + 2x_2 \\ge 8,\\; 3x_1 + 2x_2 \\ge 12,\\; x_1, x_2 \\ge 0',
      kind: 'numeric',
      expectedValue: 28,
      tolerance: 0.2,
      unit: '',
      inputHint: t('数値を入力', 'Enter a number'),
      hint: t(
        '原点は実行不可能なので人為変数 $a_1, a_2$ で第1段階 $a_1=a_2=0$ にした後、第2段階で最適解 $(x_1, x_2) = (2, 3)$ に到達します。',
        'Because the origin is infeasible, Phase I drives $a_1=a_2=0$ and Phase II reaches $(x_1, x_2) = (2, 3)$.'
      ),
      steps: [
        {
          label: t('2つの制約等式の交点（Phase II 最適解）を求める', 'Locate the optimal corner $(x_1, x_2) = (2, 3)$'),
          math: 'x_1 + 2x_2 = 8,\\; 3x_1 + 2x_2 = 12 \\implies 2x_1 = 4 \\implies x_1 = 2,\\; x_2 = 3',
        },
        {
          label: t('最小目的関数値を算出する', 'Compute minimum objective value $z^*$'),
          math: 'z^* = 5(2) + 6(3) = 10 + 18 = 28',
        },
      ],
      answerSummary: '$z^* = 28$ ($x_1 = 2, x_2 = 3$)',
      onApplyPreset: () => selectPreset('two-phase'),
    },
    {
      id: 'lp-ch2-q4',
      title: t(
        '問4：3変数2制約最大化 LP のシンプレックス反復による最適値',
        'Q4: Simplex Solution of a 3-Variable, 2-Constraint Maximization LP'
      ),
      category: t('多変数シンプレックス法', 'Multivariate Simplex'),
      difficulty: 'standard',
      intentTag: 'calculation',
      statement: t(
        '$\\max 6x_1 + 3x_2 + 2x_3,\\; \\text{s.t. } x_1 + x_2 + x_3 \\le 12,\\; 2x_1 + x_2 \\le 16,\\; x_1, x_2, x_3 \\ge 0$ に対し、シンプレックス法を適用して最適値 $z^*$ を求めよ。',
        'Apply the simplex method to $\\max 6x_1 + 3x_2 + 2x_3$ subject to $x_1 + x_2 + x_3 \\le 12$, $2x_1 + x_2 \\le 16$, and $x_1, x_2, x_3 \\ge 0$, and find $z^*$.'
      ),
      mathContext: '\\max 6x_1 + 3x_2 + 2x_3 \\quad\\text{s.t. } x_1 + x_2 + x_3 \\le 12,\\; 2x_1 + x_2 \\le 16,\\; x_j \\ge 0',
      kind: 'numeric',
      expectedValue: 56,
      tolerance: 0.2,
      unit: '',
      inputHint: t('数値を入力', 'Enter a number'),
      hint: t(
        'まず最大利益係数 $6$ の $x_1$ を第2行（$16/2 = 8$）から進入させ、残余容量 $12 - 8 = 4$ を使って $x_3$ を進入させます。',
        'Enter $x_1$ first into row 2 ($16/2 = 8$), then fill the remaining capacity ($12 - 8 = 4$) by entering $x_3$.'
      ),
      steps: [
        {
          label: t('最適基底 $(x_1, x_3) = (8, 4),\\; x_2 = 0$ を求める', 'Obtain optimal basis $(x_1, x_3) = (8, 4),\\; x_2 = 0$'),
          math: 'x_1 = 8,\\; x_3 = 12 - 8 = 4 \\implies z^* = 6(8) + 3(0) + 2(4) = 56',
        },
      ],
      answerSummary: '$z^* = 56$ ($x_1 = 8, x_2 = 0, x_3 = 4$)',
      onApplyPreset: () => selectPreset('standard-3var'),
    },
    {
      id: 'lp-ch2-q5',
      title: t(
        '問5：シンプレックス法の最小比テストと非有界（Unbounded）判定規約',
        'Q5: Minimum-Ratio Test Exclusion Rule & Unboundedness Criterion'
      ),
      category: t('シンプレックス判定基準', 'Simplex Stopping & Pivot Rules'),
      difficulty: 'basic',
      intentTag: 'concept',
      statement: t(
        '標準形の最大化シンプレックスタブローで $z$ 行に負の係数を持つ進入列が見つかったとき、退出行の選定と非有界判定に関する正しいルールはどれか。',
        'When a maximization simplex tableau identifies an entering column with a negative $z$-row coefficient, what is the correct leaving-row and unboundedness rule?'
      ),
      kind: 'choice',
      choices: [
        {
          id: 'positive-pivot-ratio',
          label: t(
            '最小比 $b_i / a_{i,p}$ は必ずピボット列要素 $a_{i,p} > 0$ の行だけを対象に計算し、その列の係数がすべて $0$ 以下（$a_{i,p} \\le 0$）なら非有界（解なし）と判定する',
            'Compute ratios $b_i / a_{i,p}$ strictly over rows with $a_{i,p} > 0$; if every entry in the entering column satisfies $a_{i,p} \\le 0$, the LP is unbounded'
          ),
        },
        {
          id: 'negative-pivot-min',
          label: t(
            '分母が負であっても比 $b_i / a_{i,p}$ が最も負に近い行を優先してピボット行に選ぶ',
            'Rows with negative entries $a_{i,p} < 0$ should also enter the ratio test by choosing the most negative ratio'
          ),
        },
        {
          id: 'divide-by-zero-allowed',
          label: t(
            '係数が $a_{i,p} = 0$ の行でも比を無限大として最小比テストの候補に加える必要がある',
            'Even when $a_{i,p} = 0$, the row remains eligible as a leaving-variable candidate'
          ),
        },
      ],
      correctChoiceId: 'positive-pivot-ratio',
      hint: t(
        '新しい基底変数を $\\theta \\ge 0$ 増やしたとき既存基底変数が $\\mathbf{x}_B - \\mathbf{a}_p\\theta$ と変化するため、減る（$a_{i,p} > 0$）行だけが非負条件の上限を与えます。',
        'Increasing entering variable $\\theta$ shifts basic values to $b_i - a_{i,p}\\theta$; only $a_{i,p} > 0$ decreases $b_i$ toward zero.'
      ),
      steps: [
        {
          label: t('非負維持の条件式から比の定義を確認する', 'Derive positive-pivot restriction from nonnegativity'),
          math: 'x_{B,i} = b_i - a_{i,p}\\theta \\ge 0 \\implies \\theta_{\\max} = \\min_{i:\\,a_{i,p} > 0} \\frac{b_i}{a_{i,p}}',
        },
      ],
      answerSummary: t(
        'ピボット列要素 $a_{i,p} > 0$ の行のみで $b_i / a_{i,p}$ を比較し、全行で $a_{i,p} \\le 0$ なら非有界と判定する',
        'Test ratios strictly where $a_{i,p} > 0$; if all $a_{i,p} \\le 0$, the problem is unbounded'
      ),
    },
  ];
}

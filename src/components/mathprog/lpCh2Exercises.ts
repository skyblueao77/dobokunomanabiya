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
  ];
}

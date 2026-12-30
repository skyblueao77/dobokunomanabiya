import type { Exercise } from '../../utils/exerciseUtils';
import type { TranslateFn } from '../../utils/i18n';

export interface FemCh3Preset {
  bcDemo?: 'unconstrained' | 'isostatic-3dof' | 'symmetry-half';
  length?: number;
  height?: number;
}

export function buildFemCh3Exercises(
  t: TranslateFn,
  applyPreset?: (preset: FemCh3Preset) => void
): Exercise[] {
  return [
    {
      id: 'fem-ch3-q1',
      kind: 'choice',
      category: t('収束性とエネルギー下界', 'Convergence & Energy Bounds'),
      difficulty: 'standard',
      intentTag: 'concept',
      title: t(
        '問1：適合変位ベース FEM の収束性と剛性評価（上下界の性質）',
        'Q1: Monotonic Stiff-Side Convergence of Conforming Displacement FEM'
      ),
      statement: t(
        '同じ境界条件・荷重を受ける弾性体に対して、適合変位ベースの有限要素（1D線形要素や2D定ひずみ三角形 CST 要素）でメッシュを細分化（$h$-refinement）するとき、計算される変位・コンプライアンスの収束挙動として正しいものはどれか。',
        'For an elastic body discretized with conforming displacement-based finite elements (such as 1D linear bars or 2D CST triangles), how does the computed displacement converge under mesh refinement ($h$-refinement)?'
      ),
      choices: [
        {
          id: 'softer-upper-bound',
          label: t(
            'モデルが実際より柔らかく（変位が大きく）評価されるため、細分化すると変位が減少して厳密解へ収束する',
            'Discrete FEM always underestimates stiffness (larger displacement) and converges from above'
          ),
        },
        {
          id: 'stiffer-lower-bound',
          label: t(
            'モデルが実際より硬く（変位が小さく）評価される下界解となり、細分化につれて下側から厳密解へ収束する',
            'Discrete FEM overestimates stiffness (smaller displacement / lower bound on strain energy) and converges monotonically from below toward the exact solution'
          ),
        },
        {
          id: 'coarse-exact',
          label: t(
            'メッシュが粗い 1×1 分割でも曲げせん断ロッキングが起きないため、1要素で厳密たわみと一致する',
            'Even a coarse 1×1 CST mesh matches Euler-Bernoulli bending deflection exactly without locking'
          ),
        },
      ],
      correctChoiceId: 'stiffer-lower-bound',
      hint: t(
        '最小ポテンシャルエネルギーの原理により、許容変位を要素内の単純な補間空間に制限すると、ひずみエネルギーの下界（剛性の過大評価＝変位過小）となります。',
        'By Minimum Total Potential Energy, restricting admissible displacements to piecewise polynomials yields a stiffer model (smaller displacements) that converges upward toward exact compliance.'
      ),
      steps: [
        {
          label: t('変分原理に基づく下界性', 'Variational lower-bound property'),
          math: '\\Pi(u_{\\text{exact}}) \\le \\Pi(u_h) \\implies U(u_h) \\le U(u_{\\text{exact}}) \\implies |v_h| \\le |v_{\\text{exact}}|',
        },
      ],
      answerSummary: t(
        '適合変位 FEM は実際より硬め（変位過小＝下界）になり、メッシュ細分化で下から厳密解へ近づく',
        'Conforming displacement FEM is overly stiff (lower bound on displacement) and converges from below'
      ),
    },
    {
      id: 'fem-ch3-q2',
      kind: 'choice',
      category: t('境界条件と剛体自由度', 'Boundary Conditions & Rigid Modes'),
      difficulty: 'basic',
      intentTag: 'definition',
      title: t(
        '問2：2次元平面弾性モデルの剛体変位を完全に拘束する最小自由度数',
        'Q2: Minimum Boundary Conditions to Eliminate 2D Rigid-Body Modes'
      ),
      statement: t(
        '2次元平面弾性（$x$-$y$ 平面内）の有限要素モデルにおいて、全体剛性行列 $\\mathbf{K}$ の特異性（剛体運動モード）を取り除くために拘束が必要な最小の独立自由度数はいくつか。',
        'In a 2D plane-elasticity FEM model, what is the minimum number of non-collinear displacement DOFs that must be restrained to remove all rigid-body motions and make $\\mathbf{K}_{ff}$ invertible?'
      ),
      choices: [
        {
          id: 'six-dof',
          label: t(
            '6自由度（3次元と同様に6つの剛体自由度が存在するため）',
            '6 DOFs (identical to 3D solid mechanics)'
          ),
        },
        {
          id: 'two-dof',
          label: t(
            '2自由度（1節点のみピン固定 $u=v=0$ とすれば面内回転も自動的に止まる）',
            '2 DOFs (pinning one node u=v=0 automatically prevents in-plane rotation)'
          ),
        },
        {
          id: 'three-dof',
          label: t(
            '3自由度（x並進、y並進、面内回転の3つの剛体運動を止めるピン＋ローラー拘束など）',
            '3 DOFs (blocking x-translation, y-translation, and in-plane rotation — e.g., pin u=v=0 at one node plus v=0 at a distinct node)'
          ),
        },
      ],
      correctChoiceId: 'three-dof',
      hint: t(
        '2次元平面内の剛体運動は「$x$ 方向並進」「$y$ 方向並進」「$z$ 軸周り回転」の3種類です。',
        'Rigid-body motions in a 2D plane consist of two translations ($T_x, T_y$) and one in-plane rotation ($R_z$).'
      ),
      steps: [
        {
          label: t('2次元剛体自由度の構成', 'Count independent 2D rigid-body modes'),
          math: '\\text{Modes}(2\\text{D}) = \\{T_x,\\; T_y,\\; R_z\\} \\implies n_{\\text{min}} = 3',
        },
      ],
      answerSummary: t(
        '最小 3 自由度（ピン 2 成分 ＋ 離れた節点のローラー 1 成分）',
        'Minimum 3 DOFs (one pin u=v=0 plus one non-collinear roller support)'
      ),
      onApplyPreset: applyPreset ? () => applyPreset({ bcDemo: 'isostatic-3dof' }) : undefined,
    },
    {
      id: 'fem-ch3-q3',
      title: t(
        '問3：CST メッシュのせん断ロッキング比較基準となる梁理論先端たわみ',
        'Q3: Euler–Bernoulli Benchmark Tip Deflection for CST Shear Locking Comparison'
      ),
      category: t('せん断ロッキング基準解', 'Shear-Locking Benchmark'),
      difficulty: 'standard',
      intentTag: 'calculation',
      statement: t(
        '粗い CST 要素（3節点定ひずみ三角形要素。詳細は第4章で導入）の曲げ剛性過大評価（せん断ロッキング）を評価するため、長さ $L = 2.0\\text{ m}$、高さ $H = 0.4\\text{ m}$、板厚 $t = 0.05\\text{ m}$（$I = tH^3/12$）、ヤング率 $E = 200\\text{ GPa}$ の長方形片持ち板の先端に下向きせん断荷重合計 $P = 100\\text{ kN}$ を載荷する。初等梁理論に基づく先端たわみ基準解 $\\delta_{\\text{beam}} = \\frac{P L^3}{3 E I}$ (mm) を求めよ。',
        'To quantify shear locking in coarse CST (3-node Constant Strain Triangle; detailed in Ch. 4) meshes, consider a cantilever plate ($L = 2.0\\text{ m}$, height $H = 0.4\\text{ m}$, thickness $t = 0.05\\text{ m}$, $E = 200\\text{ GPa}$) under a downward tip shear load $P = 100\\text{ kN}$. Find the Euler–Bernoulli benchmark tip deflection $\\delta_{\\text{beam}} = \\frac{P L^3}{3 E I}$ (mm).'
      ),
      mathContext: 'I = \\frac{t H^3}{12},\\quad \\delta_{\\text{beam}} = \\frac{P L^3}{3 E I} \\times 1000\\;(\\text{mm})',
      kind: 'numeric',
      expectedValue: 5.0,
      tolerance: 0.05,
      unit: 'mm',
      inputHint: t('数値を入力', 'Enter a number'),
      hint: t(
        'まず長方形断面の $I = tH^3/12$ を求め、単位（$E$ は GPa → kPa、$P$ は kN、最後に m → mm）を揃えて $PL^3/(3EI)$ へ代入します。',
        'Compute $I = tH^3/12$ first, convert units consistently ($E$ from GPa to kPa, output m to mm), and evaluate $PL^3/(3EI)$.'
      ),
      steps: [
        {
          label: t('曲げ剛性 $EI$ を計算する', 'Evaluate flexural rigidity $EI$'),
          math: 'I = \\frac{0.05 \\times 0.4^3}{12} = \\frac{1}{3750}\\text{ m}^4,\\quad EI = 200\\times 10^6 \\times \\frac{1}{3750} = \\frac{160{,}000}{3}\\text{ kN}\\cdot\\text{m}^2',
        },
        {
          label: t('初等梁の先端たわみを mm 換算する', 'Evaluate Euler–Bernoulli tip deflection in mm'),
          math: '\\delta_{\\text{beam}} = \\frac{100 \\times 2.0^3}{3 \\times (160{,}000/3)} \\times 1000 = \\frac{800}{160{,}000}\\times 1000 = 5.00\\text{ mm}',
        },
      ],
      answerSummary: '$\\delta_{\\text{beam}} = 5.00$ mm',
      onApplyPreset: applyPreset ? () => applyPreset({ length: 2.0, height: 0.4 }) : undefined,
    },
    {
      id: 'fem-ch3-q4',
      title: t(
        '問4：低次平面要素におけるせん断ロッキングの発生メカニズム',
        'Q4: Physical Mechanism of Shear Locking in Low-Order 2D Elements'
      ),
      category: t('数値ロッキング対策', 'Shear Locking Remedies'),
      difficulty: 'exam',
      intentTag: 'concept',
      statement: t(
        '定ひずみ三角形 (CST) 要素や完全積分4節点双線形 (Q4) 要素で細い梁の純曲げを少ない要素数で解析すると、理論解に比べてたわみが極端に小さく計算される「せん断ロッキング (Shear Locking)」が起きる。その直接的な理由として正しいものはどれか。',
        'When modeling pure bending of a slender beam with coarse CST or full-integration 4-node Q4 elements, computed deflections are drastically smaller than beam theory. What causes this "shear locking"?'
      ),
      kind: 'choice',
      choices: [
        {
          id: 'parasitic-shear',
          label: t(
            '1次変位補間が純曲げの放物線曲面を表現できず、曲げ変形に伴って非物理的な寄生せん断ひずみ γxy ≠ 0 が発生して曲げエネルギーに加えて過大なせん断エネルギーを消費するため',
            'Linear displacement interpolation cannot curve into exact bending arcs and induces spurious parasitic shear strain γxy ≠ 0, artificially stiffening the element by absorbing energy in shear'
          ),
        },
        {
          id: 'zero-poisson',
          label: t(
            'ポアソン比 ν = 0.25 が 0 でないため、体積ロッキングではなく必ずゼロ除算エラーが起きるため',
            'Nonzero Poisson ratio ν = 0.25 triggers floating-point zero division errors inside D'
          ),
        },
        {
          id: 'over-soft',
          label: t(
            '要素内のひずみがゼロになりすぎるため剛性が低下し、逆に過大な変位が出ることがせん断ロッキングである',
            'Shear locking means elements become excessively soft and yield unphysically huge deflections'
          ),
        },
      ],
      correctChoiceId: 'parasitic-shear',
      hint: t(
        '純曲げでは $\\gamma_{xy} = 0$ であるべきなのに、直線辺を持つ低次要素は傾きしか表現できず $\\gamma_{xy} \\ne 0$ が生じます。',
        'Pure bending has zero transverse shear strain, yet straight-sided linear elements force nonzero shear strain under bending rotation.'
      ),
      steps: [
        {
          label: t('寄生せん断項による過剰剛性化と対策（高次要素・低減積分）を確認する', 'Note parasitic shear stiffening and remedies (Q8, SRI)'),
          math: 'U_{\\text{FEM}} = U_{\\text{bend}} + U_{\\text{parasitic shear}} \\gg U_{\\text{bend}}',
        },
      ],
      answerSummary: t(
        '低次補間が曲率を表せず寄生せん断ひずみ γxy ≠ 0 が生じて剛性が過大評価されるため',
        'Linear interpolation produces spurious parasitic shear strain γxy ≠ 0 under bending, artificially stiffening the mesh'
      ),
    },
    {
      id: 'fem-ch3-q5',
      title: t(
        '問5：ガウス・ルジャンドル数値積分の積分次数とアワーグラスモードのトレードオフ',
        'Q5: Gauss Quadrature Degree Exactness vs. Reduced-Integration Hourglass Modes'
      ),
      category: t('数値積分と精度管理', 'Numerical Integration'),
      difficulty: 'standard',
      intentTag: 'definition',
      statement: t(
        'アイソパラメトリック有限要素の剛性行列積分 $\\int \\mathbf{B}^T \\mathbf{D} \\mathbf{B} \\det\\mathbf{J}\\,d\\xi\\,d\\eta$ に用いるガウス数値積分について、正しい記述はどれか。',
        'Which statement accurately describes Gauss–Legendre quadrature rules in isoparametric finite element stiffness integration?'
      ),
      kind: 'choice',
      choices: [
        {
          id: 'one-point-always-best',
          label: t(
            'どのような高次要素（8節点 Q8 や2次三角形 T6）でも1点ガウス積分で常に完全厳密解が得られ、特異モードは絶対に出ない',
            '1-point Gauss integration is exact for Q8 and T6 elements and never exhibits spurious zero-energy modes'
          ),
        },
        {
          id: 'exact-2n-minus-1',
          label: t(
            '1次元 n 点ガウス積分は 2n - 1 次以下の多項式を厳密に積分でき、Q4 要素で1点低減積分のみを行うとせん断ロッキングは消えるがゼロエネルギー変形（アワーグラスモード）を生じる恐れがある',
            'An n-point 1D Gauss rule integrates polynomials up to degree 2n - 1 exactly; using 1-point reduced integration on Q4 removes locking but can trigger zero-energy hourglass modes'
          ),
        },
        {
          id: 'gauss-only-linear',
          label: t(
            'ガウス積分の積分点は要素の節点（隅角点）上のみに配置される決まりである',
            'Gauss quadrature sampling points are strictly located at element corner nodes'
          ),
        },
      ],
      correctChoiceId: 'exact-2n-minus-1',
      hint: t(
        '1点積分は $2(1)-1=1$ 次まで、2点積分は $2(2)-1=3$ 次まで正確です。計算点が少なすぎると剛性行列の階数（rank）が不足します。',
        '$n$ Gauss points integrate degree $2n-1$ polynomials exactly; under-integration reduces stiffness matrix rank.'
      ),
      steps: [
        {
          label: t('ガウス求積の厳密次数公式と低減積分の注意点を整理する', 'Recall exact polynomial degree formula and rank deficiency risk'),
          math: '\\text{Exact degree} = 2n - 1,\\qquad \\text{Rank deficiency} \\implies \\text{Hourglass zero-energy modes}',
        },
      ],
      answerSummary: t(
        'n 点ガウス積分は 2n - 1 次まで厳密で、低減積分にはアワーグラスモード対策が必要',
        'n-point Gauss rule is exact to degree 2n - 1; full reduction risks rank-deficient hourglass modes'
      ),
    },
  ];
}

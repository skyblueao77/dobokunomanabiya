import type { Exercise } from '../../utils/exerciseUtils';
import type { TranslateFn } from '../../utils/i18n';

export function buildFemCh3Exercises(t: TranslateFn): Exercise[] {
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
          id: 'stiffer-lower-bound',
          label: t(
            'モデルが実際より硬く（変位が小さく）評価される下界解となり、細分化につれて下側から厳密解へ収束する',
            'Discrete FEM overestimates stiffness (smaller displacement / lower bound on strain energy) and converges monotonically from below toward the exact solution'
          ),
        },
        {
          id: 'softer-upper-bound',
          label: t(
            'モデルが実際より柔らかく（変位が大きく）評価されるため、細分化すると変位が減少して厳密解へ収束する',
            'Discrete FEM always underestimates stiffness (larger displacement) and converges from above'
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
          id: 'three-dof',
          label: t(
            '3自由度（x並進、y並進、面内回転の3つの剛体運動を止めるピン＋ローラー拘束など）',
            '3 DOFs (blocking x-translation, y-translation, and in-plane rotation — e.g., pin u=v=0 at one node plus v=0 at a distinct node)'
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
          id: 'six-dof',
          label: t(
            '6自由度（3次元と同様に6つの剛体自由度が存在するため）',
            '6 DOFs (identical to 3D solid mechanics)'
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
    },
  ];
}

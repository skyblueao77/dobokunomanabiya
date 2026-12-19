import type { SignConvention, StressTensor3D } from '../../utils/continuumPhysics';
import type { Exercise } from '../../utils/exerciseUtils';
import type { TranslateFn } from '../../utils/i18n';

export interface Ch1StressPreset {
  convention: SignConvention;
  tensor: StressTensor3D;
}

export function buildCh1StressTensorExercises(
  applyPreset: (preset: Ch1StressPreset) => void,
  t: TranslateFn
): Exercise[] {
  return [
    {
      id: 'ch1-q1',
      title: t(
        '問1：応力テンソルの独立成分が6個になる物理的理由',
        'Q1: Why Does the 3D Stress Tensor Have Only 6 Independent Components?'
      ),
      category: t('対称性・つり合い', 'Symmetry & Equilibrium'),
      difficulty: 'basic',
      intentTag: 'concept',
      statement: t(
        '3次元空間の応力テンソルは $3\\times 3$ の9成分で表されるが、独立な成分は6個に減る（$\\tau_{xy} = \\tau_{yx}$ など）。その理由として正しいものはどれか。',
        'A 3D stress tensor is a $3\\times 3$ matrix (9 entries), yet reduces to 6 independent components ($\\tau_{xy} = \\tau_{yx}$, etc.). What physical principle explains this?'
      ),
      kind: 'choice',
      choices: [
        {
          id: 'a',
          label: t(
            '微小要素まわりの力のモーメントのつり合いが成り立つため',
            'Moment (angular momentum) equilibrium about the infinitesimal element center'
          ),
        },
        {
          id: 'b',
          label: t(
            '地盤が等方弾性体でありポアソン比が 0.5 であるため',
            'Soil is isotropic elastic with Poisson’s ratio equal to 0.5'
          ),
        },
        {
          id: 'c',
          label: t(
            '体積力（自重）が鉛直方向にしか働かないため',
            'Body force (gravity) acts strictly in the vertical direction'
          ),
        },
        {
          id: 'd',
          label: t(
            '主応力座標系では垂直応力がすべて等しくなるため',
            'Normal stresses are always equal in principal coordinates'
          ),
        },
      ],
      correctChoiceId: 'a',
      hint: t(
        '微小立方体の中心まわりの回転（角運動量のつり合い）を考えます。体積力や慣性モーメントは辺長の高次の微小量として消えます。',
        'Consider rotational moment equilibrium about the cube center; body forces and inertia vanish as higher-order infinitesimals.'
      ),
      steps: [
        {
          label: t(
            '微小立方体 $(dx, dy, dz)$ の中心まわりのモーメントのつり合い式を立てる',
            'Write moment equilibrium about the center of an element $(dx, dy, dz)$'
          ),
          math: '\\sum M_z = (\\tau_{xy}\\,dy\\,dz)\\cdot dx - (\\tau_{yx}\\,dx\\,dz)\\cdot dy = 0',
        },
        {
          label: t(
            '体積 $dx\\,dy\\,dz$ で割ると対称性が導かれる',
            'Divide by volume $dx\\,dy\\,dz$ to obtain tensor symmetry'
          ),
          math: '\\tau_{xy} = \\tau_{yx},\\quad \\tau_{yz} = \\tau_{zy},\\quad \\tau_{zx} = \\tau_{xz}',
        },
      ],
      answerSummary: t(
        '微小要素まわりのモーメントのつり合い（対称性 $\\tau_{ij} = \\tau_{ji}$）',
        'Moment equilibrium of the infinitesimal element (symmetry $\\tau_{ij} = \\tau_{ji}$)'
      ),
    },
    {
      id: 'ch1-q2',
      title: t('問2：圧縮正規約と引張正規約の変換', 'Q2: Converting Tension-Positive to Compression-Positive'),
      category: t('符号規約', 'Sign Conventions'),
      difficulty: 'basic',
      intentTag: 'sign-boundary',
      statement: t(
        '連続体力学（引張正）の解析で、ある土要素の応力状態が $\\sigma_z = -180$ kPa, $\\sigma_x = -90$ kPa, $\\tau_{zx} = 30$ kPa と得られた。日本の土質力学教科書（圧縮正）の規約に読み替えたときの鉛直応力 $\\sigma_z$ の値はいくらか。',
        'In a tension-positive continuum FEM output, a soil element has $\\sigma_z = -180$ kPa, $\\sigma_x = -90$ kPa, $\\tau_{zx} = 30$ kPa. What is the vertical stress $\\sigma_z$ under compression-positive (+) geotechnical conventions?'
      ),
      kind: 'numeric',
      expectedValue: 180,
      tolerance: 0.5,
      unit: 'kPa',
      inputHint: t(
        '圧縮を正（＋）として数値を入力してください。',
        'Enter value with compression positive (+).'
      ),
      hint: t(
        '引張正で負（−）の値は圧縮状態を表します。圧縮正の規約では符号を反転します。',
        'Negative values under tension-positive represent compression; flip the sign for compression-positive.'
      ),
      steps: [
        {
          label: t('符号規約の変換式を適用する', 'Apply sign conversion rule'),
          math: t(
            '\\sigma^{(\\text{圧縮正})} = -\\sigma^{(\\text{引張正})}',
            '\\sigma^{(\\text{comp.+})} = -\\sigma^{(\\text{tens.+})}'
          ),
        },
        {
          label: t(
            '$\\sigma_z = -180$ kPa を圧縮正へ変換する',
            'Convert $\\sigma_z = -180$ kPa to compression-positive'
          ),
          math: t(
            '\\sigma_z^{(\\text{圧縮正})} = -(-180) = +180\\text{ kPa}',
            '\\sigma_z^{(\\text{comp.+})} = -(-180) = +180\\text{ kPa}'
          ),
        },
      ],
      answerSummary: t('180 kPa（圧縮）', '180 kPa (compression)'),
      onApplyPreset: () =>
        applyPreset({
          convention: 'compression',
          tensor: { sxx: 90, syy: 90, szz: 180, txy: 0, tyz: 0, tzx: -30 },
        }),
    },
    {
      id: 'ch1-q3',
      title: t(
        '問3：コーシーの応力公式 $\\mathbf{t} = \\boldsymbol{\\sigma}\\mathbf{n}$ による任意斜面上の垂直応力 $\\sigma_n$',
        'Q3: Normal Stress $\\sigma_n$ on an Inclined 3D Plane via Cauchy Formula'
      ),
      category: t('コーシーの応力ベクトル', 'Cauchy Traction Vector'),
      difficulty: 'standard',
      intentTag: 'calculation',
      statement: t(
        '圧縮正の応力テンソルで $\\sigma_x = 100$ kPa, $\\sigma_y = 100$ kPa, $\\sigma_z = 200$ kPa, $\\tau_{zx} = 40$ kPa, $\\tau_{xy} = \\tau_{yz} = 0$ が作用している。単位法線ベクトル $\\mathbf{n} = (0.6,\\; 0,\\; 0.8)^T$ を持つ斜面に作用する垂直応力 $\\sigma_n = \\mathbf{n}^T \\boldsymbol{\\sigma} \\mathbf{n}$（kPa）を求めよ（応力ベクトル $\\mathbf{t} = \\boldsymbol{\\sigma}\\mathbf{n}$ の導出詳細は第2章で学習）。',
        'A compression-positive stress tensor has $\\sigma_x = 100$ kPa, $\\sigma_y = 100$ kPa, $\\sigma_z = 200$ kPa, $\\tau_{zx} = 40$ kPa, and $\\tau_{xy} = \\tau_{yz} = 0$. Find the normal stress $\\sigma_n = \\mathbf{n}^T \\boldsymbol{\\sigma} \\mathbf{n}$ (kPa) on the plane with unit normal $\\mathbf{n} = (0.6,\\; 0,\\; 0.8)^T$ (see Ch. 2 for the full derivation of Cauchy’s formula $\\mathbf{t} = \\boldsymbol{\\sigma}\\mathbf{n}$).'
      ),
      kind: 'numeric',
      expectedValue: 202.4,
      tolerance: 0.5,
      unit: 'kPa',
      inputHint: t('数値を入力', 'Enter a number'),
      hint: t(
        'まず $\\mathbf{t} = \\boldsymbol{\\sigma}\\mathbf{n}$ の各成分 $(t_x, t_y, t_z)$ を計算し、さらに $\\sigma_n = t_x n_x + t_y n_y + t_z n_z$ の内積をとります。',
        'First compute $\\mathbf{t} = \\boldsymbol{\\sigma}\\mathbf{n}$, then evaluate the inner product $\\sigma_n = \\mathbf{t}\\cdot\\mathbf{n}$.'
      ),
      steps: [
        {
          label: t('コーシー公式で応力ベクトル $\\mathbf{t}$ を計算する', 'Compute traction vector $\\mathbf{t} = \\boldsymbol{\\sigma}\\mathbf{n}$'),
          math: 't_x = 100(0.6) + 40(0.8) = 92\\text{ kPa},\\quad t_z = 40(0.6) + 200(0.8) = 184\\text{ kPa}',
        },
        {
          label: t('法線方向へ射影して垂直応力 $\\sigma_n$ を求める', 'Project onto $\\mathbf{n}$ for normal stress $\\sigma_n$'),
          math: '\\sigma_n = 92(0.6) + 184(0.8) = 55.2 + 147.2 = 202.4\\text{ kPa}',
        },
      ],
      answerSummary: '$\\sigma_n = 202.4$ kPa',
      onApplyPreset: () =>
        applyPreset({
          convention: 'compression',
          tensor: { sxx: 100, syy: 100, szz: 200, txy: 0, tyz: 0, tzx: 40 },
        }),
    },
    {
      id: 'ch1-q4',
      title: t(
        '問4：せん断応力成分 $\\tau_{zx}$ を圧縮正から引張正へ変換する',
        'Q4: Sign Conversion of Shear Component $\\tau_{zx}$ Across Conventions'
      ),
      category: t('符号規約・せん断成分', 'Sign Conventions & Shear'),
      difficulty: 'standard',
      intentTag: 'sign-boundary',
      statement: t(
        '土質力学（圧縮正）の座標定義で $\\sigma_x = 150$ kPa, $\\sigma_y = 120$ kPa, $\\sigma_z = 220$ kPa, $\\tau_{zx} = -45$ kPa, $\\tau_{xy} = \\tau_{yz} = 0$ と表された応力状態がある。テンソル全体の符号を反転させる連続体・FEM（引張正）側へ変換したとき、$\\tau_{zx}$ の値（kPa）はいくらか。',
        'A soil stress tensor under compression-positive (+) convention reads $\\sigma_x = 150$ kPa, $\\sigma_y = 120$ kPa, $\\sigma_z = 220$ kPa, $\\tau_{zx} = -45$ kPa, $\\tau_{xy} = \\tau_{yz} = 0$. What is $\\tau_{zx}$ (kPa) after flipping the tensor sign to tension-positive convention?'
      ),
      kind: 'numeric',
      expectedValue: 45,
      tolerance: 0.5,
      unit: 'kPa',
      inputHint: t('数値を入力', 'Enter a number'),
      hint: t(
        '座標軸の正方向を保ったまま圧縮正と引張正を切り替えると、垂直応力・せん断応力を含むテンソル全成分の符号が一斉に反転します。',
        'Switching between compression-positive and tension-positive signs multiplies the entire stress tensor by $-1$.'
      ),
      steps: [
        {
          label: t('応力テンソルの全成分符号を反転する', 'Flip signs of all stress tensor components'),
          math: '\\tau_{zx}^{(\\text{tension+})} = -\\tau_{zx}^{(\\text{comp.+})} = -(-45) = +45\\text{ kPa}',
        },
      ],
      answerSummary: t('$\\tau_{zx} = +45$ kPa（全成分符号反転）', '$\\tau_{zx} = +45$ kPa (full tensor sign flip)'),
      onApplyPreset: () =>
        applyPreset({
          convention: 'tension',
          tensor: { sxx: -150, syy: -120, szz: -220, txy: 0, tyz: 0, tzx: 45 },
        }),
    },
    {
      id: 'ch1-q5',
      title: t(
        '問5：コーシー応力ベクトル $\\mathbf{t}$ の垂直・せん断分解とつり合い条件',
        'Q5: Decomposition of Cauchy Traction $\\mathbf{t}$ & Continuum Equilibrium'
      ),
      category: t('連続体力学の公理', 'Continuum Axioms'),
      difficulty: 'basic',
      intentTag: 'definition',
      statement: t(
        '任意断面の単位外向き法線 $\\mathbf{n}$ に作用する応力ベクトル $\\mathbf{t} = \\boldsymbol{\\sigma}\\mathbf{n}$（コーシーの公式。導出詳細は第2章で学習）とその成分分解に関する記述として正しいものはどれか。',
        'Which statement accurately describes the Cauchy traction vector $\\mathbf{t} = \\boldsymbol{\\sigma}\\mathbf{n}$ (full derivation in Ch. 2) on an inclined plane with unit normal $\\mathbf{n}$?'
      ),
      kind: 'choice',
      choices: [
        {
          id: 'orthogonal-sum',
          label: t(
            '垂直応力 $\\sigma_n = \\mathbf{t}\\cdot\\mathbf{n}$ と面内せん断応力ベクトル $\\boldsymbol{\\tau}_n = \\mathbf{t} - \\sigma_n\\mathbf{n}$ は直交するため、ピタゴラスの定理 $|\\mathbf{t}|^2 = \\sigma_n^2 + \\tau_n^2$ が常に成り立つ',
            'Because normal stress $\\sigma_n = \\mathbf{t}\\cdot\\mathbf{n}$ and in-plane shear traction $\\boldsymbol{\\tau}_n = \\mathbf{t} - \\sigma_n\\mathbf{n}$ are orthogonal, $|\\mathbf{t}|^2 = \\sigma_n^2 + \\tau_n^2$ always holds'
          ),
        },
        {
          id: 'sum-direct',
          label: t(
            '応力ベクトルの大きさ $|\\mathbf{t}|$ は常に単純和 $\\sigma_n + \\tau_n$ に等しい',
            'The traction magnitude $|\\mathbf{t}|$ always equals the algebraic sum $\\sigma_n + \\tau_n$'
          ),
        },
        {
          id: 'normal-independent',
          label: t(
            'ある点の応力ベクトル $\\mathbf{t}$ は切断面の法線方向 $\\mathbf{n}$ に依存せず常に同じ向きになる',
            'At a given point, traction $\\mathbf{t}$ does not depend on the cut plane normal $\\mathbf{n}$'
          ),
        },
      ],
      correctChoiceId: 'orthogonal-sum',
      hint: t(
        '$\\mathbf{t}$ を法線方向成分 $\\sigma_n \\mathbf{n}$ と接線面成分 $\\boldsymbol{\\tau}_n$ に直交射影分解している点に注目します。',
        'Note that $\\sigma_n \\mathbf{n}$ and $\\boldsymbol{\\tau}_n$ form an orthogonal vector decomposition of $\\mathbf{t}$.'
      ),
      steps: [
        {
          label: t('直交分解と大きさの関係式を確認する', 'Verify orthogonal decomposition and magnitude identity'),
          math: '\\mathbf{t} = \\sigma_n\\mathbf{n} + \\boldsymbol{\\tau}_n,\\quad \\mathbf{n}\\cdot\\boldsymbol{\\tau}_n = 0 \\implies |\\mathbf{t}|^2 = \\sigma_n^2 + \\tau_n^2',
        },
      ],
      answerSummary: t(
        '$\\mathbf{t} = \\sigma_n\\mathbf{n} + \\boldsymbol{\\tau}_n$ は直交分解であり $|\\mathbf{t}|^2 = \\sigma_n^2 + \\tau_n^2$ が成り立つ',
        '$\\mathbf{t} = \\sigma_n\\mathbf{n} + \\boldsymbol{\\tau}_n$ is an orthogonal decomposition satisfying $|\\mathbf{t}|^2 = \\sigma_n^2 + \\tau_n^2$'
      ),
    },
  ];
}

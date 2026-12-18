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
  ];
}

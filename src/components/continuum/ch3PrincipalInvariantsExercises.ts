import type { StressTensor3D } from '../../utils/continuumPhysics';
import type { Exercise } from '../../utils/exerciseUtils';
import type { TranslateFn } from '../../utils/i18n';

export interface Ch3PrincipalPreset {
  tensor: StressTensor3D;
}

export function buildCh3PrincipalInvariantsExercises(
  applyPreset: (preset: Ch3PrincipalPreset) => void,
  t: TranslateFn
): Exercise[] {
  return [
    {
      id: 'ch3-q1',
      title: t(
        '問1：固有値計算なしで応力の第1不変量 $I_1$ を求める',
        'Q1: Finding First Stress Invariant $I_1$ Without Eigenvalues'
      ),
      category: t('応力の不変量', 'Stress Invariants'),
      difficulty: 'basic',
      intentTag: 'definition',
      statement: t(
        'ある地盤内の応力テンソル（圧縮正）が $\\sigma_x = 150$ kPa, $\\sigma_y = 90$ kPa, $\\sigma_z = 90$ kPa, $\\tau_{xy} = 40$ kPa, $\\tau_{yz} = \\tau_{zx} = 0$ であるとき、第1不変量 $I_1 = \\sigma_1 + \\sigma_2 + \\sigma_3$ を求めよ。',
        'For a compression-positive stress tensor $\\sigma_x = 150$ kPa, $\\sigma_y = 90$ kPa, $\\sigma_z = 90$ kPa, $\\tau_{xy} = 40$ kPa, $\\tau_{yz} = \\tau_{zx} = 0$, compute the first stress invariant $I_1 = \\sigma_1 + \\sigma_2 + \\sigma_3$.'
      ),
      kind: 'numeric',
      expectedValue: 330,
      tolerance: 0.5,
      unit: 'kPa',
      inputHint: t(
        '$I_1$ は座標系によらず対角成分の和と一致することを利用します。',
        'Use the trace invariance of $I_1$ regardless of coordinate orientation.'
      ),
      hint: t(
        '固有値 $\\sigma_1, \\sigma_2, \\sigma_3$ をわざわざ求める必要はありません。$I_1 = \\mathrm{tr}(\\boldsymbol{\\sigma}) = \\sigma_x + \\sigma_y + \\sigma_z$ です。',
        'You do not need to compute the eigenvalues: $I_1 = \\mathrm{tr}(\\boldsymbol{\\sigma}) = \\sigma_x + \\sigma_y + \\sigma_z$.'
      ),
      steps: [
        {
          label: t(
            '第1不変量 $I_1$ の定義（テンソルのトレース）を用いる',
            'Use the trace definition of $I_1$'
          ),
          math: 'I_1 = \\sigma_1 + \\sigma_2 + \\sigma_3 = \\sigma_x + \\sigma_y + \\sigma_z',
        },
        {
          label: t('成分を代入する', 'Substitute diagonal components'),
          math: 'I_1 = 150 + 90 + 90 = 330\\text{ kPa}',
        },
      ],
      answerSummary: '330 kPa',
      onApplyPreset: () =>
        applyPreset({
          tensor: { sxx: 150, syy: 90, szz: 90, txy: 40, tyz: 0, tzx: 0 },
        }),
    },
    {
      id: 'ch3-q2',
      title: t(
        '問2：三軸圧縮状態における偏差応力 $q = \\sqrt{3J_2}$',
        'Q2: Deviatoric Stress $q = \\sqrt{3J_2}$ in Triaxial Compression'
      ),
      category: t('等方成分と偏差成分', 'Mean vs. Deviatoric Stress'),
      difficulty: 'standard',
      intentTag: 'calculation',
      statement: t(
        '三軸圧縮試験（軸対称状態）において、主応力が $\\sigma_1 = 240$ kPa, $\\sigma_2 = \\sigma_3 = 120$ kPa である。平均主応力 $p$ と偏差応力 $q = \\sqrt{3J_2}$ のうち、$q$ の値を求めよ。',
        'In an axisymmetric triaxial compression state with principal stresses $\\sigma_1 = 240$ kPa and $\\sigma_2 = \\sigma_3 = 120$ kPa, compute the deviatoric stress $q = \\sqrt{3J_2}$ (kPa).'
      ),
      kind: 'numeric',
      expectedValue: 120,
      tolerance: 0.5,
      unit: 'kPa',
      inputHint: t(
        '三軸条件 ($\\sigma_2 = \\sigma_3$) における $J_2$ または $q$ の式を計算してください。',
        'Evaluate $J_2$ or $q$ under triaxial symmetry ($\\sigma_2 = \\sigma_3$).'
      ),
      hint: t(
        '$J_2 = [(\\sigma_1-\\sigma_2)^2 + (\\sigma_2-\\sigma_3)^2 + (\\sigma_3-\\sigma_1)^2] / 6$ です。$\\sigma_2 = \\sigma_3$ のときは $q = \\sigma_1 - \\sigma_3$ に一致します。',
        '$J_2 = [(\\sigma_1-\\sigma_2)^2 + (\\sigma_2-\\sigma_3)^2 + (\\sigma_3-\\sigma_1)^2] / 6$, which simplifies to $q = \\sigma_1 - \\sigma_3$ when $\\sigma_2 = \\sigma_3$.'
      ),
      steps: [
        {
          label: t('第2偏差応力不変量 $J_2$ を求める', 'Compute second deviatoric invariant $J_2$'),
          math: 'J_2 = \\frac{1}{6}\\left[(240-120)^2 + (120-120)^2 + (120-240)^2\\right] = \\frac{2\\times 120^2}{6} = 4800\\text{ kPa}^2',
        },
        {
          label: t('偏差応力 $q = \\sqrt{3J_2}$ を計算する', 'Compute deviatoric stress $q = \\sqrt{3J_2}$'),
          math: 'q = \\sqrt{3 \\times 4800} = \\sqrt{14400} = 120\\text{ kPa}\\quad (= \\sigma_1 - \\sigma_3)',
        },
      ],
      answerSummary: t(
        '120 kPa (平均主応力 $p = 160$ kPa)',
        '120 kPa (mean stress $p = 160$ kPa)'
      ),
      onApplyPreset: () =>
        applyPreset({
          tensor: { sxx: 120, syy: 120, szz: 240, txy: 0, tyz: 0, tzx: 0 },
        }),
    },
    {
      id: 'ch3-q3',
      title: t(
        '問3：真三軸応力状態における第2偏差応力不変量 $J_2$',
        'Q3: Second Deviatoric Invariant $J_2$ Under True Triaxial Stresses'
      ),
      category: t('偏差応力不変量', 'Deviatoric Invariants'),
      difficulty: 'standard',
      intentTag: 'calculation',
      statement: t(
        '真三軸応力状態で主応力が $\\sigma_1 = 210$ kPa, $\\sigma_2 = 150$ kPa, $\\sigma_3 = 90$ kPa（せん断応力成分 0）となっている。第2偏差応力不変量 $J_2$（kPa²）を求めよ。',
        'A true triaxial soil state has principal stresses $\\sigma_1 = 210$ kPa, $\\sigma_2 = 150$ kPa, $\\sigma_3 = 90$ kPa (zero off-diagonal shear). Calculate the second deviatoric stress invariant $J_2$ (kPa²).'
      ),
      kind: 'numeric',
      expectedValue: 3600,
      tolerance: 10,
      unit: 'kPa²',
      inputHint: t('数値を入力', 'Enter a number'),
      hint: t(
        '$J_2 = \\frac{1}{6}\\left[(\\sigma_1-\\sigma_2)^2 + (\\sigma_2-\\sigma_3)^2 + (\\sigma_3-\\sigma_1)^2\\right]$ に差 $60, 60, -120$ を代入します。',
        'Substitute differences $60, 60, -120$ into $J_2 = \\frac{1}{6}[(\\sigma_1-\\sigma_2)^2 + (\\sigma_2-\\sigma_3)^2 + (\\sigma_3-\\sigma_1)^2]$.'
      ),
      steps: [
        {
          label: t('各主応力差の2乗和を求める', 'Sum squares of principal stress differences'),
          math: 'J_2 = \\frac{1}{6}\\left[(210-150)^2 + (150-90)^2 + (90-210)^2\\right] = \\frac{3600 + 3600 + 14400}{6} = 3600\\text{ kPa}^2',
        },
      ],
      answerSummary: '$J_2 = 3600$ kPa² ($p = 150$ kPa, $q \\approx 103.92$ kPa)',
      onApplyPreset: () =>
        applyPreset({
          tensor: { sxx: 210, syy: 150, szz: 90, txy: 0, tyz: 0, tzx: 0 },
        }),
    },
    {
      id: 'ch3-q4',
      title: t(
        '問4：せん断応力を含む 3D 応力テンソルの最大せん断応力 $\\tau_{\\max}$',
        'Q4: Maximum Shear Stress $\\tau_{\\max}$ of a 3D Tensor with Shear'
      ),
      category: t('主応力と最大せん断応力', 'Principal & Max Shear Stress'),
      difficulty: 'exam',
      intentTag: 'combined-application',
      statement: t(
        '3次元応力テンソルが $\\sigma_x = 160$ kPa, $\\sigma_y = 100$ kPa, $\\sigma_z = 100$ kPa, $\\tau_{xy} = 40$ kPa, $\\tau_{yz} = \\tau_{zx} = 0$ であるとき、3つの主応力 $\\sigma_1 \\ge \\sigma_2 \\ge \\sigma_3$ を求め、最大せん断応力 $\\tau_{\\max} = (\\sigma_1 - \\sigma_3)/2$（kPa）を算出せよ。',
        'Given $\\sigma_x = 160$ kPa, $\\sigma_y = 100$ kPa, $\\sigma_z = 100$ kPa, $\\tau_{xy} = 40$ kPa, and $\\tau_{yz} = \\tau_{zx} = 0$, compute the three principal stresses $\\sigma_1 \\ge \\sigma_2 \\ge \\sigma_3$ and find the overall maximum shear stress $\\tau_{\\max} = (\\sigma_1 - \\sigma_3)/2$ (kPa).'
      ),
      kind: 'numeric',
      expectedValue: 50,
      tolerance: 0.5,
      unit: 'kPa',
      inputHint: t('数値を入力', 'Enter a number'),
      hint: t(
        '$x$-$y$ 平面の2次固有値から $130 \\pm \\sqrt{30^2 + 40^2} = 180, 80$ kPa が得られ、第3主応力 $\\sigma_z = 100$ kPa が中間主応力 $\\sigma_2$ になります。',
        'Plane-$xy$ eigenvalues give $130 \\pm \\sqrt{30^2 + 40^2} = 180, 80$ kPa, while $\\sigma_z = 100$ kPa sits as intermediate $\\sigma_2$.'
      ),
      steps: [
        {
          label: t('3主応力を降順に並べる', 'Sort principal stresses in descending order'),
          math: '\\sigma_1 = 180\\text{ kPa},\\quad \\sigma_2 = 100\\text{ kPa},\\quad \\sigma_3 = 80\\text{ kPa}',
        },
        {
          label: t('最大主応力差から $\\tau_{\\max}$ を計算する', 'Evaluate $\\tau_{\\max}$ from $\\sigma_1$ and $\\sigma_3$'),
          math: '\\tau_{\\max} = \\frac{\\sigma_1 - \\sigma_3}{2} = \\frac{180 - 80}{2} = 50.0\\text{ kPa}',
        },
      ],
      answerSummary: '$\\tau_{\\max} = 50.0$ kPa ($\\sigma_{1,2,3} = 180, 100, 80$ kPa)',
      onApplyPreset: () =>
        applyPreset({
          tensor: { sxx: 160, syy: 100, szz: 100, txy: 40, tyz: 0, tzx: 0 },
        }),
    },
    {
      id: 'ch3-q5',
      title: t(
        '問5：平均主応力 $p$ と偏差応力 $q$ の地盤力学的役割',
        'Q5: Physical Roles of Mean Stress $p$ vs. Deviatoric Stress $q$'
      ),
      category: t('等方・偏差分解の意味', 'Isotropic–Deviatoric Split'),
      difficulty: 'basic',
      intentTag: 'concept',
      statement: t(
        '応力テンソルを等方成分 $p\\boldsymbol{\\delta}$ と偏差成分 $\\mathbf{s}$ に分解 $\\boldsymbol{\\sigma} = p\\boldsymbol{\\delta} + \\mathbf{s}$ する地盤力学上の意義として正しいものはどれか。',
        'What is the geomechanical significance of decomposing the stress tensor into isotropic $p\\boldsymbol{\\delta}$ and deviatoric $\\mathbf{s}$ parts ($\\boldsymbol{\\sigma} = p\\boldsymbol{\\delta} + \\mathbf{s}$)?'
      ),
      kind: 'choice',
      choices: [
        {
          id: 'p-vol-q-shear',
          label: t(
            '平均有効応力 $p\'$ は主に体積変化（圧密・拘束圧による剛性増加）を支配し、偏差不変量 $J_2$（または $q$）は形状変化・せん断ひずみと降伏破壊を支配する',
            'Mean effective stress $p\'$ primarily governs volumetric compression and confining stiffness, whereas deviatoric $J_2$ (or $q$) governs shear distortion and yielding'
          ),
        },
        {
          id: 'only-p-fails',
          label: t(
            '等方圧密状態（$q = 0$ で $p\'$ だけを増加）では、せん断破壊が最も起きやすい',
            'Pure isotropic compression ($q = 0$ with rising $p\'$) is the most critical trigger for shear failure'
          ),
        },
        {
          id: 'j2-depends-rotation',
          label: t(
            '偏差応力不変量 $J_2$ は座標軸を回転させるたびに値が変化する非不変量である',
            'Deviatoric invariant $J_2$ changes whenever the coordinate axes are rotated'
          ),
        },
      ],
      correctChoiceId: 'p-vol-q-shear',
      hint: t(
        '完全等方圧（$q=0$）は粒子間接触を増やして密実化させますが、せん断すべりを起こすのは主応力差 $q$ です。',
        'Isotropic pressure densifies the skeleton, whereas principal stress differences $q$ drive slip and shear distortion.'
      ),
      steps: [
        {
          label: t('分解式の物理的解釈を確認する', 'Confirm physical role of each invariant'),
          math: '\\boldsymbol{\\sigma} = p\\mathbf{I} + \\mathbf{s},\\quad p = \\frac{I_1}{3}\\;(\\text{volumetric}),\\quad q = \\sqrt{3J_2}\\;(\\text{shear/distortion})',
        },
      ],
      answerSummary: t(
        '$p$ は体積変形・拘束を支配し、偏差不変量 $q = \\sqrt{3J_2}$ はせん断変形・破壊を支配する不変量である',
        '$p$ governs volumetric compression while invariant $q = \\sqrt{3J_2}$ governs shear distortion and failure'
      ),
    },
  ];
}

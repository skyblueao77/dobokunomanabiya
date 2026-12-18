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
  ];
}

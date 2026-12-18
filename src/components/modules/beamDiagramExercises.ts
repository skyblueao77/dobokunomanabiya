import type { BeamInputs } from '../../utils/civilPhysics';
import type { Exercise } from '../../utils/exerciseUtils';
import type { TranslateFn } from '../../utils/i18n';

export function buildBeamExercises(
  applyPreset: (next: BeamInputs) => void,
  t: TranslateFn
): Exercise[] {
  return [
    {
      id: 'beam-q1',
      category: t('集中荷重の基本', 'Point Load Fundamentals'),
      difficulty: 'basic',
      intentTag: 'calculation',
      title: t(
        '問1：中央集中荷重を受ける単純梁の最大曲げモーメント',
        'Q1: Max Bending Moment Under Midspan Point Load'
      ),
      statement: t(
        'スパン $L = 6$ m の単純梁の中央（$a = 3$ m）に集中荷重 $P = 40$ kN（等分布荷重 $w = 0$）が作用している。最大曲げモーメント $M_{\\max}$（kN·m）を求めよ。',
        'A simply supported beam of span $L = 6$ m carries a center point load $P = 40$ kN at $a = 3$ m ($w = 0$). Compute the maximum bending moment $M_{\\max}$ (kN·m).'
      ),
      kind: 'numeric',
      expectedValue: 60,
      tolerance: 0.5,
      unit: 'kN·m',
      inputHint: t('例: 45', 'e.g. 45'),
      hint: t(
        '対称載荷なので支点反力は $R_A = R_B = P/2$ となり、中央断面での曲げモーメントは $M_{\\max} = PL/4$ です。',
        'By symmetry, $R_A = R_B = P/2$, so the midspan bending moment is $M_{\\max} = PL/4$.'
      ),
      steps: [
        {
          label: t('支点反力を求める', 'Compute support reactions'),
          math: 'R_A = R_B = \\frac{P}{2} = \\frac{40}{2} = 20\\text{ kN}',
        },
        {
          label: t(
            '中央断面 $x = 3$ m の曲げモーメントを計算する',
            'Compute the bending moment at midspan $x = 3$ m'
          ),
          math: 'M_{\\max} = R_A \\cdot \\frac{L}{2} = \\frac{PL}{4} = \\frac{40 \\times 6}{4} = 60\\text{ kN}\\cdot\\text{m}',
        },
      ],
      answerSummary: '$M_{\\max} = 60$ kN·m',
      onApplyPreset: () => applyPreset({ span: 6, pointLoad: 40, loadPos: 3, udl: 0 }),
    },
    {
      id: 'beam-q2',
      category: t('等分布荷重', 'Uniformly Distributed Load'),
      difficulty: 'basic',
      intentTag: 'calculation',
      title: t(
        '問2：全スパン等分布荷重を受ける単純梁の最大曲げモーメント',
        'Q2: Max Bending Moment Under Full-Span UDL'
      ),
      statement: t(
        'スパン $L = 8$ m の単純梁に全スパン等分布荷重 $w = 6$ kN/m（集中荷重 $P = 0$）が作用している。最大曲げモーメント $M_{\\max}$（kN·m）を求めよ。',
        'A simply supported beam of span $L = 8$ m carries a full-span UDL $w = 6$ kN/m ($P = 0$). Compute the maximum bending moment $M_{\\max}$ (kN·m).'
      ),
      kind: 'numeric',
      expectedValue: 48,
      tolerance: 0.5,
      unit: 'kN·m',
      inputHint: t('例: 36', 'e.g. 36'),
      hint: t(
        '等分布荷重のみの単純梁では中央（$x = L/2$）で $V = 0$ となり、$M_{\\max} = wL^2/8$ となります。',
        'Under UDL only, $V = 0$ at midspan ($x = L/2$), giving $M_{\\max} = wL^2/8$.'
      ),
      steps: [
        {
          label: t('支点反力を求める', 'Compute support reactions'),
          math: 'R_A = R_B = \\frac{wL}{2} = \\frac{6 \\times 8}{2} = 24\\text{ kN}',
        },
        {
          label: t(
            '中央断面 $x = 4$ m の曲げモーメントを求める',
            'Compute the bending moment at midspan $x = 4$ m'
          ),
          math: 'M_{\\max} = \\frac{wL^2}{8} = \\frac{6 \\times 8^2}{8} = 48\\text{ kN}\\cdot\\text{m}',
        },
      ],
      answerSummary: '$M_{\\max} = 48$ kN·m',
      onApplyPreset: () => applyPreset({ span: 8, pointLoad: 0, loadPos: 4, udl: 6 }),
    },
    {
      id: 'beam-q3',
      category: t('複合荷重・支点反力', 'Combined Loading & Reactions'),
      difficulty: 'standard',
      intentTag: 'combined-application',
      title: t(
        '問3：偏心集中荷重と等分布荷重が同時作用するときの左支点反力',
        'Q3: Left Reaction Under Combined Eccentric Point Load & UDL'
      ),
      statement: t(
        'スパン $L = 6$ m の単純梁において、左端から $a = 2$ m の位置に集中荷重 $P = 30$ kN、全スパンに等分布荷重 $w = 4$ kN/m が同時に作用している。左支点反力 $R_A$（kN）を求めよ。',
        'A simply supported beam ($L = 6$ m) carries a point load $P = 30$ kN at $a = 2$ m from the left support plus a full-span UDL $w = 4$ kN/m. Compute the left support reaction $R_A$ (kN).'
      ),
      kind: 'numeric',
      expectedValue: 32,
      tolerance: 0.2,
      unit: 'kN',
      inputHint: t('例: 25', 'e.g. 25'),
      hint: t(
        '右支点 B まわりのモーメントのつり合い $\\Sigma M_B = 0$ から $R_A = P(L - a)/L + wL/2$ を計算します。',
        'Moment equilibrium about support B ($\\Sigma M_B = 0$) gives $R_A = P(L - a)/L + wL/2$.'
      ),
      steps: [
        {
          label: t(
            '支点 B まわりのモーメントのつり合い式を立てる',
            'Write moment equilibrium about support B'
          ),
          math: 'R_A \\cdot L - P(L - a) - wL \\cdot \\frac{L}{2} = 0',
        },
        {
          label: t(
            '数値を代入して $R_A$ を求める',
            'Substitute values to compute $R_A$'
          ),
          math: 'R_A = \\frac{30 \\times (6 - 2)}{6} + \\frac{4 \\times 6}{2} = 20 + 12 = 32\\text{ kN}',
        },
      ],
      answerSummary: '$R_A = 32$ kN',
      onApplyPreset: () => applyPreset({ span: 6, pointLoad: 30, loadPos: 2, udl: 4 }),
    },
  ];
}

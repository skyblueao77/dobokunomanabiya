import type { InfluenceTarget } from '../../utils/structuralEnergyPhysics';
import type { Exercise } from '../../utils/exerciseUtils';
import type { TranslateFn } from '../../utils/i18n';

export interface EnergyCh3Preset {
  span: number;
  x1?: number;
  x2?: number;
  recP1?: number;
  recP2?: number;
  target?: InfluenceTarget;
  sectionXc?: number;
  loadPosX?: number;
  loadP1?: number;
  loadP2?: number;
  liveUdl?: number;
}

export function buildEnergyCh3Exercises(
  applyPreset: (preset: EnergyCh3Preset) => void,
  t: TranslateFn
): Exercise[] {
  return [
    {
      id: 'energy-ch3-q1',
      title: t(
        '問1：ベッティの相反定理を用いたたわみの算定',
        "Q1: Deflection via Betti's Reciprocal Theorem"
      ),
      category: t('相反定理', 'Reciprocal Theorem'),
      difficulty: 'basic',
      intentTag: 'calculation',
      statement: t(
        '線形弾性梁において、点 A に下向き荷重 $P_1 = 20$ kN を作用させたとき点 B の下向き変位が $\\delta_{BA} = 6.0$ mm であった。次に点 B にのみ下向き荷重 $P_2 = 30$ kN を作用させたとき、点 A に生じる下向き変位 $\\delta_{AB}$ (mm) を求めよ。',
        'On a linear elastic beam, a downward force $P_1 = 20$ kN at point A causes a downward deflection $\\delta_{BA} = 6.0$ mm at point B. When only a downward force $P_2 = 30$ kN acts at point B, find the downward deflection $\\delta_{AB}$ (mm) at point A.'
      ),
      mathContext: 'P_1 \\delta_{AB} = P_2 \\delta_{BA}',
      kind: 'numeric',
      expectedValue: 9.0,
      tolerance: 0.05,
      unit: 'mm',
      inputHint: t('例: 9.0', 'e.g. 9.0'),
      hint: t(
        'ベッティの相反定理 $P_1\\,\\delta_{AB} = P_2\\,\\delta_{BA}$ に $P_1 = 20$ kN、$P_2 = 30$ kN、$\\delta_{BA} = 6.0$ mm を代入します。',
        'Substitute $P_1 = 20$ kN, $P_2 = 30$ kN, and $\\delta_{BA} = 6.0$ mm into $P_1\\,\\delta_{AB} = P_2\\,\\delta_{BA}$.'
      ),
      steps: [
        {
          label: t('ベッティの相反定理の式を立てる', "Write Betti's reciprocal work equality"),
          math: '20 \\times \\delta_{AB} = 30 \\times 6.0',
        },
        {
          label: t('$\\delta_{AB}$ について解く', 'Solve for $\\delta_{AB}$'),
          math: '\\delta_{AB} = \\frac{30 \\times 6.0}{20} = 9.0\\text{ mm}',
        },
      ],
      answerSummary: '$\\delta_{AB} = 9.0\\text{ mm}$',
      onApplyPreset: () =>
        applyPreset({
          span: 10,
          x1: 2.5,
          x2: 7.0,
          recP1: 20,
          recP2: 30,
        }),
    },
    {
      id: 'energy-ch3-q2',
      title: t(
        '問2：曲げモーメント影響線を用いた移動荷重最大値の算定',
        'Q2: Maximum Bending Moment Using an Influence Line'
      ),
      category: t('影響線と移動荷重', 'Influence Lines'),
      difficulty: 'standard',
      intentTag: 'calculation',
      statement: t(
        'スパン $L = 10$ m の単純梁において、左端から $x_C = 4$ m の断面 C を考える。この梁上を単独集中荷重 $P = 50$ kN が移動するとき、断面 C に生じる最大曲げモーメント $M_{C,\\max}$ (kN·m) を影響線の縦距から求めよ（等分布荷重 $w = 0$）。',
        'Consider section C at $x_C = 4$ m on a simply supported beam of span $L = 10$ m. A single moving point load $P = 50$ kN crosses the span ($w = 0$). Using the influence line ordinate for $M_C$, find the maximum bending moment $M_{C,\\max}$ (kN·m).'
      ),
      mathContext: 'I_{M_C}(x_C) = \\frac{x_C (L - x_C)}{L},\\quad M_{C,\\max} = P \\cdot I_{M_C}(x_C)',
      kind: 'numeric',
      expectedValue: 120,
      tolerance: 0.5,
      unit: 'kN·m',
      inputHint: t('例: 120', 'e.g. 120'),
      hint: t(
        '$M_C$ の影響線は $x = x_C = 4$ m で頂点 $x_C(L - x_C)/L = 4 \\times 6 / 10 = 2.4$ m をとる三角形です。',
        'The influence line for $M_C$ peaks at $x = x_C = 4$ m with ordinate $x_C(L - x_C)/L = 4 \\times 6 / 10 = 2.4$ m.'
      ),
      steps: [
        {
          label: t('影響線の最大縦距を求める', 'Compute peak influence ordinate at $x = x_C$'),
          math: 'I_{M_C}(4) = \\frac{4 \\times (10 - 4)}{10} = 2.4\\text{ m}',
        },
        {
          label: t('移動集中荷重を頂点位置に載荷する', 'Place the moving load at the peak ordinate'),
          math: 'M_{C,\\max} = 50 \\times 2.4 = 120\\text{ kN}\\cdot\\text{m}',
        },
      ],
      answerSummary: '$M_{C,\\max} = 120\\text{ kN}\\cdot\\text{m}$',
      onApplyPreset: () =>
        applyPreset({
          span: 10,
          target: 'MC',
          sectionXc: 4,
          loadPosX: 4,
          loadP1: 50,
          loadP2: 0,
          liveUdl: 0,
        }),
    },
  ];
}

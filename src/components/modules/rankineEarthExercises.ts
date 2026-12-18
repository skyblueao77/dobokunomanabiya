import type { RankineInputs } from '../../utils/civilPhysics';
import type { Exercise } from '../../utils/exerciseUtils';
import type { TranslateFn } from '../../utils/i18n';

export function buildRankineExercises(
  applyPreset: (next: RankineInputs, nextMode?: 'active' | 'passive') => void,
  t: TranslateFn
): Exercise[] {
  return [
    {
      id: 'rankine-q1',
      category: t('砂質土の主働土圧合力', 'Sandy Soil Active Thrust'),
      difficulty: 'basic',
      intentTag: 'calculation',
      title: t(
        '問1：砂質土（$c = 0,\\ q = 0$）における主働土圧合力 $P_a$',
        'Q1: Active Earth Pressure Resultant $P_a$ in Cohesionless Soil'
      ),
      statement: t(
        '擁壁高さ $H = 4$ m、背面土の単位体積重量 $\\gamma = 18$ kN/m³、内部摩擦角 $\\phi = 30^\\circ$、粘着力 $c = 0$、上載荷重 $q = 0$ のとき、ランキン主働土圧合力 $P_a$（kN/m）を求めよ。',
        'For a vertical retaining wall of height $H = 4$ m retaining dry sand with unit weight $\\gamma = 18$ kN/m³, friction angle $\\phi = 30^\\circ$, cohesion $c = 0$, and surcharge $q = 0$, compute the Rankine active resultant force $P_a$ (kN/m).'
      ),
      kind: 'numeric',
      expectedValue: 48,
      tolerance: 0.5,
      unit: 'kN/m',
      inputHint: t('例: 35', 'e.g. 35'),
      hint: t(
        '$\\phi = 30^\\circ$ のとき $K_a = \\tan^2(45^\\circ - 15^\\circ) = \\tan^2(30^\\circ) = 1/3$、合力 $P_a = \\frac{1}{2}\\gamma H^2 K_a$ です。',
        'With $\\phi = 30^\\circ$, $K_a = \\tan^2(45^\\circ - 15^\\circ) = \\tan^2(30^\\circ) = 1/3$ and $P_a = \\frac{1}{2}\\gamma H^2 K_a$.'
      ),
      steps: [
        {
          label: t('主働土圧係数 $K_a$ を求める', 'Compute active coefficient $K_a$'),
          math: 'K_a = \\tan^2\\left(45^\\circ - \\frac{30^\\circ}{2}\\right) = \\tan^2(30^\\circ) = \\frac{1}{3} \\approx 0.333',
        },
        {
          label: t(
            '三角形土圧分布の面積から合力 $P_a$ を求める',
            'Compute resultant force $P_a$ from the triangular pressure diagram area'
          ),
          math: 'P_a = \\frac{1}{2}\\gamma H^2 K_a = \\frac{1}{2} \\times 18 \\times 4^2 \\times \\frac{1}{3} = 48\\text{ kN/m}',
        },
      ],
      answerSummary: t(
        '$P_a = 48$ kN/m（作用高さ $y_a = H/3 \\approx 1.33$ m）',
        '$P_a = 48$ kN/m (line of action $y_a = H/3 \\approx 1.33$ m above base)'
      ),
      onApplyPreset: () =>
        applyPreset({ height: 4, gamma: 18, phi: 30, c: 0, q: 0 }, 'active'),
    },
    {
      id: 'rankine-q2',
      category: t('上載荷重と合力作用位置', 'Surcharge & Line of Action'),
      difficulty: 'standard',
      intentTag: 'calculation',
      title: t(
        '問2：上載荷重があるときの主働土圧合力の作用高さ $y_a$',
        'Q2: Height of Active Resultant $y_a$ Under Uniform Surcharge'
      ),
      statement: t(
        '擁壁高さ $H = 6$ m、$\\gamma = 20$ kN/m³、$\\phi = 30^\\circ$、$c = 0$ の砂質土地盤に地表面上載荷重 $q = 40$ kPa が作用している（台形土圧分布）。主働土圧合力の壁底からの作用高さ $y_a$（m）を求めよ。',
        'A uniform surface surcharge $q = 40$ kPa acts on sandy backfill ($H = 6$ m, $\\gamma = 20$ kN/m³, $\\phi = 30^\\circ$, $c = 0$), forming a trapezoidal distribution. Find the height $y_a$ (m) of $P_a$ measured from the wall base.'
      ),
      kind: 'numeric',
      expectedValue: 2.4,
      tolerance: 0.05,
      unit: 'm',
      inputHint: t('例: 1.8', 'e.g. 1.8'),
      hint: t(
        '台形分布の図心高さは $y_a = \\frac{H}{3}\\cdot\\frac{2p_{\\text{top}} + p_{\\text{bot}}}{p_{\\text{top}} + p_{\\text{bot}}}$ です。$q=40,\\ \\gamma H=120$ より $p_{\\text{top}} : p_{\\text{bot}} = 1 : 4$ となります。',
        'For a trapezoid, centroid height from the base is $y_a = \\frac{H}{3}\\cdot\\frac{2p_{\\text{top}} + p_{\\text{bot}}}{p_{\\text{top}} + p_{\\text{bot}}}$. Since $q=40$ and $\\gamma H=120$, $p_{\\text{top}} : p_{\\text{bot}} = 1 : 4$.'
      ),
      steps: [
        {
          label: t(
            '壁頂と壁底の主働土圧強度の比を求める',
            'Find the ratio of top to bottom active pressure'
          ),
          math: 'p_a(0) = 40 K_a,\\quad p_a(6) = (40 + 20 \\times 6)K_a = 160 K_a \\implies p_a(0):p_a(6) = 1:4',
        },
        {
          label: t(
            '台形の図心公式から壁底からの高さ $y_a$ を算出する',
            'Compute height $y_a$ above the base using the trapezoid centroid formula'
          ),
          math: 'y_a = \\frac{H}{3}\\cdot\\frac{2p_a(0) + p_a(6)}{p_a(0) + p_a(6)} = \\frac{6}{3}\\cdot\\frac{2(1) + 4}{1 + 4} = 2 \\times \\frac{6}{5} = 2.40\\text{ m}',
        },
      ],
      answerSummary: '$y_a = 2.40$ m',
      onApplyPreset: () =>
        applyPreset({ height: 6, gamma: 20, phi: 30, c: 0, q: 40 }, 'active'),
    },
    {
      id: 'rankine-q3',
      category: t('粘性土の引張亀裂深さ', 'Tension Crack Depth in Clay'),
      difficulty: 'exam',
      intentTag: 'sign-boundary',
      title: t(
        '問3：非排水粘土（$\\phi = 0^\\circ$）の引張亀裂深さ $z_0$',
        'Q3: Tension Crack Depth $z_0$ in Undrained Clay ($\\phi = 0^\\circ$)'
      ),
      statement: t(
        '擁壁高さ $H = 5$ m、$\\gamma = 18$ kN/m³、$\\phi = 0^\\circ$、粘着力 $c = 18$ kPa、上載荷重 $q = 0$ の粘性土地盤における引張亀裂深さ $z_0$（m）を求めよ。',
        'For cohesive backfill with $H = 5$ m, $\\gamma = 18$ kN/m³, $\\phi = 0^\\circ$, cohesion $c = 18$ kPa, and $q = 0$, compute the theoretical tension crack depth $z_0$ (m).'
      ),
      kind: 'numeric',
      expectedValue: 2.0,
      tolerance: 0.05,
      unit: 'm',
      inputHint: t('例: 1.5', 'e.g. 1.5'),
      hint: t(
        '$\\phi = 0^\\circ$ のとき $K_a = \\tan^2(45^\\circ) = 1$ なので、$p_a(z) = \\gamma z - 2c = 0$ を解くと $z_0 = 2c/\\gamma$ です。',
        'For $\\phi = 0^\\circ$, $K_a = \\tan^2(45^\\circ) = 1$, so $p_a(z) = \\gamma z - 2c = 0$ gives $z_0 = 2c/\\gamma$.'
      ),
      steps: [
        {
          label: t(
            '$\\phi = 0^\\circ$ より主働土圧係数 $K_a = 1$ を得る',
            'Since $\\phi = 0^\\circ$, active earth pressure coefficient $K_a = 1$'
          ),
          math: 'K_a = \\tan^2(45^\\circ) = 1',
        },
        {
          label: t(
            '$p_a(z_0) = 0$ より引張亀裂深さ $z_0$ を求める',
            'Solve $p_a(z_0) = 0$ for tension crack depth $z_0$'
          ),
          math: 'z_0 = \\frac{2c}{\\gamma\\sqrt{K_a}} = \\frac{2 \\times 18}{18 \\times 1} = 2.0\\text{ m}',
        },
      ],
      answerSummary: '$z_0 = 2.0$ m',
      onApplyPreset: () =>
        applyPreset({ height: 5, gamma: 18, phi: 0, c: 18, q: 0 }, 'active'),
    },
  ];
}

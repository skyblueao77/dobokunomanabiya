import type { Exercise } from '../../utils/exerciseUtils';
import type { TranslateFn } from '../../utils/i18n';

export type LpCh5Preset =
  | { kind: 'transport'; supply: [number, number, number]; expandC: number }
  | { kind: 'assign' };

export function buildLpCh5Exercises(
  applyPreset: (preset: LpCh5Preset) => void,
  t: TranslateFn
): Exercise[] {
  return [
    {
      id: 'lp-ch5-q1',
      title: t(
        '問1：プラント乙の出荷能力増強に伴う最小総輸送費用の算出',
        'Q1: New Minimum Total Transport Cost After Expanding Plant B Capacity'
      ),
      category: t(
        '輸送問題とシャドー・プライス',
        'Transportation Problem & Shadow Prices'
      ),
      difficulty: 'standard',
      intentTag: 'calculation',
      statement: t(
        '初期条件（供給能力 甲=40, 乙=28, 丙=22、需要 25, 25, 30、最小総費用 365 万円、各プラントのシャドー・プライス 甲=0, 乙=2, 丙=7 万円/単位）において、プラント乙の出荷能力を 28 台から 29 台へ 1 単位増強したときの新しい最小総輸送費用（万円）を求めよ。',
        'Under the baseline setup (supply capacities Plant A = 40, Plant B = 28, Plant C = 22; demands 25, 25, 30; minimum total cost 365 [10k JPY]; plant shadow prices A = 0, B = 2, C = 7 [10k JPY/unit]), determine the new minimum total transport cost (in 10k JPY) when Plant B capacity increases by 1 unit from 28 to 29 trucks.'
      ),
      mathContext: t(
        '\\Delta C_{\\text{輸送}} = -(\\text{シャドー・プライス}) \\times \\Delta S_2 \\quad (\\Delta S_2 = 1)',
        '\\Delta C_{\\text{trans}} = -(\\text{shadow price}) \\times \\Delta S_2 \\quad (\\Delta S_2 = 1)'
      ),
      kind: 'numeric',
      expectedValue: 363,
      tolerance: 0.2,
      unit: t('万円', '10k JPY'),
      inputHint: t(
        'プラント乙のシャドー・プライス 2 万円/単位は、能力が 1 台増えたときの総輸送費用の減少額を表します。',
        'Plant B has a shadow price of 2 (10k JPY/unit), meaning total transport cost decreases by 2 for each extra truck of capacity.'
      ),
      hint: t(
        '初期最小費用 365 万円から、シャドー・プライス 2 万円を引きます。また実際にルートを見ると甲→現場2(単価7)が1台減り、乙→現場2(単価5)が1台増えるため差額 -2 万円になります。',
        'Subtract the shadow price 2 (10k JPY) from the baseline 365 (10k JPY). Rerouting shifts 1 truck from A→Site 2 (unit cost 7) to B→Site 2 (unit cost 5), giving a net change of −2.'
      ),
      steps: [
        {
          label: t(
            'シャドー・プライス（2万円/単位）による減少額を確認する',
            'Compute the cost reduction using the shadow price (2 × 10k JPY/unit)'
          ),
          math: t(
            '365 - 2 \\times 1 = 363\\text{ 万円}',
            '365 - 2 \\times 1 = 363\\text{ (10k JPY)}'
          ),
        },
        {
          label: t(
            '輸送ルートの入れ替えでも検算する（甲→現場2が 5→4 台、乙→現場2が 20→21 台）',
            'Verify by route swap (Plant A→Site 2: 5→4 trucks, Plant B→Site 2: 20→21 trucks)'
          ),
          math: t(
            '\\Delta C = (5 - 7) \\times 1 = -2\\text{ 万円} \\implies 363\\text{ 万円（なお大幅増強時は基底変化に注意）}',
            '\\Delta C = (5 - 7) \\times 1 = -2\\text{ (10k JPY)} \\implies 363\\text{ (large expansions can change the basis)}'
          ),
        },
      ],
      answerSummary: t(
        '363 万円（増強前 365 万円から 2 万円減少）',
        '363 (10k JPY) — down by 2 from the baseline 365'
      ),
      onApplyPreset: () =>
        applyPreset({
          kind: 'transport',
          supply: [40, 29, 22],
          expandC: 1,
        }),
    },
    {
      id: 'lp-ch5-q2',
      title: t(
        '問2：3×3 正方割当問題（パトロール車 3 台 → 橋梁 3 箇所）の最小合計距離',
        'Q2: Minimum Total Distance in a 3×3 Patrol-to-Bridge Assignment Problem'
      ),
      category: t(
        '割当問題（マンハッタン距離）',
        'Assignment Problem (Manhattan Distance)'
      ),
      difficulty: 'exam',
      intentTag: 'combined-application',
      statement: t(
        '緊急パトロール車 $\\mathrm{A}(1,1),\\; \\mathrm{B}(2,5),\\; \\mathrm{C}(5,5)$ から、点検対象橋梁 $\\mathrm{P}(4,5),\\; \\mathrm{Q}(7,7),\\; \\mathrm{R}(1,4)$ へ各車 1 箇所ずつ（1 対 1）割り当てる。マンハッタン距離 $d((x_1,y_1),(x_2,y_2)) = |x_1 - x_2| + |y_1 - y_2|$ に基づく全体最適解の合計移動距離の最小値（km）を求めよ。',
        'Assign 3 emergency patrol vehicles $\\mathrm{A}(1,1),\\; \\mathrm{B}(2,5),\\; \\mathrm{C}(5,5)$ one-to-one to 3 target bridges $\\mathrm{P}(4,5),\\; \\mathrm{Q}(7,7),\\; \\mathrm{R}(1,4)$. Using Manhattan distance $d((x_1,y_1),(x_2,y_2)) = |x_1 - x_2| + |y_1 - y_2|$, find the minimum total travel distance (km) under global optimization.'
      ),
      mathContext:
        'd_{AP}=7,\\ d_{AQ}=12,\\ d_{AR}=3,\\quad d_{BP}=2,\\ d_{BQ}=7,\\ d_{BR}=2,\\quad d_{CP}=1,\\ d_{CQ}=4,\\ d_{CR}=5',
      kind: 'numeric',
      expectedValue: 9,
      tolerance: 0.1,
      unit: 'km',
      inputHint: t(
        '近い順に $\\mathrm{C} \\to \\mathrm{P}$ (1 km) を確定する貪欲法（合計 15 km）ではなく、全 6 通りの組合せを比較します。',
        'Do not lock in the shortest greedy pair $\\mathrm{C} \\to \\mathrm{P}$ (1 km), which leads to 15 km; evaluate all 6 permutations instead.'
      ),
      hint: t(
        '車Aは橋梁Qから非常に遠い（12 km）ため、車Cを橋梁Q(4 km)に回し、車Aを橋梁R(3 km)、車Bを橋梁P(2 km)へ割り当てます。',
        'Vehicle A is far from Bridge Q (12 km). Assign Vehicle C to Q (4 km), Vehicle A to R (3 km), and Vehicle B to P (2 km).'
      ),
      steps: [
        {
          label: t(
            '貪欲法（最短ペア順確定）の結果を確認する',
            'Check the greedy heuristic (commit shortest edge first)'
          ),
          math: t(
            '\\text{C→P (1) + B→R (2) + A→Q (12) = 15 km（最大単車距離 12 km）}',
            '\\text{C→P (1) + B→R (2) + A→Q (12) = 15 km (max single leg 12 km)}'
          ),
        },
        {
          label: t(
            '全体最適解（A→R, B→P, C→Q）の合計距離を求める',
            'Evaluate the globally optimal assignment (A→R, B→P, C→Q)'
          ),
          math: t(
            'd_{AR} + d_{BP} + d_{CQ} = 3 + 2 + 4 = 9\\text{ km（最大単車距離も 4 km へ短縮）}',
            'd_{AR} + d_{BP} + d_{CQ} = 3 + 2 + 4 = 9\\text{ km (max single leg reduced to 4 km)}'
          ),
        },
      ],
      answerSummary: t(
        '9 km（A→R: 3 km, B→P: 2 km, C→Q: 4 km。貪欲法 15 km より 6 km 短縮）',
        '9 km (A→R: 3 km, B→P: 2 km, C→Q: 4 km — 6 km shorter than the 15 km greedy assignment)'
      ),
      onApplyPreset: () => applyPreset({ kind: 'assign' }),
    },
  ];
}

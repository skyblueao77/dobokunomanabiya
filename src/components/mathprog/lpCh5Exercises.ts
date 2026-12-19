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
    {
      id: 'lp-ch5-q3',
      title: t(
        '問3：2供給源×2需要地 輸送問題の最小総輸送コスト算出',
        'Q3: Minimum Total Cost of a 2×2 Construction Material Transportation Problem'
      ),
      category: t('輸送問題の最適配分', 'Transportation Optimization'),
      difficulty: 'basic',
      intentTag: 'calculation',
      statement: t(
        '生コン工場1（供給 20 m³）・工場2（供給 30 m³）から、現場1（需要 25 m³）・現場2（需要 25 m³）へ出荷する。輸送単価（千円/m³）が $c_{11}=4, c_{12}=7, c_{21}=6, c_{22}=5$ のとき、需要を満たす最小総輸送コスト（千円）を求めよ。',
        'Plants 1 and 2 (supplies 20 and 30 m³) deliver concrete to Sites 1 and 2 (demands 25 and 25 m³) with unit costs $c_{11}=4, c_{12}=7, c_{21}=6, c_{22}=5$ (kJPY/m³). Find the minimum total transportation cost (kJPY).'
      ),
      mathContext: 'c = \\begin{pmatrix} 4 & 7 \\\\ 6 & 5 \\end{pmatrix},\\quad S = [20, 30],\\quad D = [25, 25]',
      kind: 'numeric',
      expectedValue: 235,
      tolerance: 0.5,
      unit: t('千円', 'kJPY'),
      inputHint: t('数値を入力', 'Enter a number'),
      hint: t(
        '最安ルート $c_{11}=4$ に $x_{11}=20$ を満載し、現場1の不足分 $5$ を $x_{21}=5$、現場2の $25$ を $x_{22}=25$ に割り当てます。',
        'Maximize shipment on cheapest edge $c_{11}=4$ ($x_{11}=20$), then assign $x_{21}=5$ and $x_{22}=25$.'
      ),
      steps: [
        {
          label: t('最適輸送量と最小総コストを計算する', 'Evaluate optimal shipments and total cost'),
          math: 'C_{\\min} = 20(4) + 0(7) + 5(6) + 25(5) = 80 + 30 + 125 = 235',
        },
      ],
      answerSummary: t('235 千円（$x_{11}=20, x_{21}=5, x_{22}=25$）', '235 kJPY ($x_{11}=20, x_{21}=5, x_{22}=25$)'),
      onApplyPreset: () =>
        applyPreset({ kind: 'transport', supply: [40, 28, 22], expandC: 0 }),
    },
    {
      id: 'lp-ch5-q4',
      title: t(
        '問4：貪欲法（最短ペア順確定）と全体最適割当の合計距離差（ギャップ）',
        'Q4: Optimality Gap Saved Over Greedy Heuristic in 3×3 Patrol Assignment'
      ),
      category: t('貪欲法 vs 全体最適化', 'Greedy Heuristic vs. Global Optimum'),
      difficulty: 'standard',
      intentTag: 'combined-application',
      statement: t(
        'パトロール車 $V_1(0,0), V_2(3,0), V_3(5,3)$ を橋梁 $T_1(2,0), T_2(4,1), T_3(9,3)$ へマンハッタン距離基準で1対1割当する（距離表：$V_1:[2,5,12],\\; V_2:[1,2,9],\\; V_3:[6,3,4]$ km）。近い組から順に確定する貪欲法（$V_2\\to T_1$, $V_3\\to T_2$, $V_1\\to T_3$）と比べ、全体最適化で合計距離を何 km 短縮できるか。',
        'Assign patrol vehicles $V_1(0,0), V_2(3,0), V_3(5,3)$ 1-to-1 to bridges $T_1(2,0), T_2(4,1), T_3(9,3)$ with Manhattan distances $V_1:[2,5,12],\\; V_2:[1,2,9],\\; V_3:[6,3,4]$ km. How many km does global optimization save compared with greedy assignment ($V_2\\to T_1$, $V_3\\to T_2$, $V_1\\to T_3$)?'
      ),
      mathContext: 'D = \\begin{pmatrix} 2 & 5 & 12 \\\\ 1 & 2 & 9 \\\\ 6 & 3 & 4 \\end{pmatrix}',
      kind: 'numeric',
      expectedValue: 8,
      tolerance: 0.1,
      unit: 'km',
      inputHint: t('数値を入力', 'Enter a number'),
      hint: t(
        '貪欲法合計は $1 + 3 + 12 = 16$ km ですが、全体最適解 $V_1\\to T_1\\,(2) + V_2\\to T_2\\,(2) + V_3\\to T_3\\,(4)$ は合計 $8$ km になります。',
        'Greedy assignment sums to $1 + 3 + 12 = 16$ km, whereas global optimum $V_1\\to T_1(2) + V_2\\to T_2(2) + V_3\\to T_3(4) = 8$ km.'
      ),
      steps: [
        {
          label: t('貪欲法と全体最適の差（短縮距離ギャップ）を計算する', 'Subtract optimal total distance from greedy total distance'),
          math: '\\text{Gap} = D_{\\text{greedy}} - D_{\\text{opt}} = (1 + 3 + 12) - (2 + 2 + 4) = 16 - 8 = 8\\text{ km}',
        },
      ],
      answerSummary: t('8 km 短縮（貪欲 16 km → 全体最適 8 km）', '8 km saved (greedy 16 km → optimal 8 km)'),
      onApplyPreset: () => applyPreset({ kind: 'assign' }),
    },
    {
      id: 'lp-ch5-q5',
      title: t(
        '問5：輸送・割当問題の整数性（完全ユニモジュラ性）',
        'Q5: Integrality Property (Total Unimodularity) in Network Assignment LPs'
      ),
      category: t('ネットワーク LP の構造', 'Total Unimodularity'),
      difficulty: 'exam',
      intentTag: 'concept',
      statement: t(
        '供給量・需要量が整数（割当問題ではすべて 1）である輸送問題・割当問題を連続変数の線形計画問題として解いたとき、得られる端点最適解について成り立つ性質はどれか。',
        'When a transportation or assignment problem with integer supplies/demands is solved as a continuous LP ($x_{ij} \\ge 0$), what holds for its corner optimal solutions?'
      ),
      kind: 'choice',
      choices: [
        {
          id: 'totally-unimodular',
          label: t(
            '係数行列が完全ユニモジュラ性（部分正方行列式が $0, \\pm 1$）を持つため、整数制約を明示せず LP として解いても端点解が自動的にすべて整数（割当問題なら $0$ か $1$）になる',
            'Because its constraint matrix is totally unimodular (determinants in $\\{0, \\pm 1\\}$), basic optimal LP solutions are automatically integer-valued ($0$ or $1$ for assignment) without branch-and-bound'
          ),
        },
        {
          id: 'needs-rounding',
          label: t(
            'LP 連続緩和の最適解には常に $0.5$ などの分数割当が含まれるため、実務では必ず分枝限定法または四捨五入が必須である',
            'Continuous LP solutions generally contain fractional $0.5$ assignments, requiring branch-and-bound rounding'
          ),
        },
        {
          id: 'only-greedy-integer',
          label: t(
            '輸送台数や割当数が整数値になるのは貪欲法を用いた場合だけであり、シンプレックス法では非整数になる',
            'Only greedy heuristics produce integer shipments, whereas simplex outputs non-integer flows'
          ),
        },
      ],
      correctChoiceId: 'totally-unimodular',
      hint: t(
        'ネットワークのノード・アーク接続行列の任意の小行列式が $0, +1, -1$ しかとらないという著しい性質（Total Unimodularity）に着目します。',
        'Recall that network node-arc incidence matrices are totally unimodular, guaranteeing integer vertices.'
      ),
      steps: [
        {
          label: t('完全ユニモジュラ性と基底行列逆行列の整数性を確認する', 'Confirm $B^{-1}$ integrality under total unimodularity'),
          math: '\\det(B) = \\pm 1,\\; \\mathbf{b}\\in\\mathbb{Z}^m \\implies \\mathbf{x}_B = B^{-1}\\mathbf{b} \\in \\mathbb{Z}^m',
        },
      ],
      answerSummary: t(
        '完全ユニモジュラ性により、整数供給・需要の LP 最適端点解は自動的に整数（割当なら $0/1$）となる',
        'Total unimodularity guarantees integer LP vertices ($0/1$ for assignment) automatically when supplies/demands are integers'
      ),
    },
  ];
}

import React, { useMemo, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { useI18n } from '../../utils/i18n';
import {
  formatRational,
  round2,
  solveAssignmentManhattan,
  solveTransportation,
  type GridPoint,
} from '../../utils/mathProgramming';
import { SliderInput } from '../SliderInput';
import { MathFormula } from '../MathFormula';
import { MathText } from '../MathText';
import { ChapterExercisePanel, type ContinuumExercise } from '../continuum/ChapterExercisePanel';

interface LpCh5Props {
  completedIds: string[];
  onToggleDone: (id: string) => void;
  onMarkDone: (id: string) => void;
}

const TRANSPORT_COSTS = [
  [4, 7, 11],
  [6, 5, 8],
  [9, 6, 3],
];
const DEMAND = [25, 25, 30];
const DEFAULT_SUPPLY: [number, number, number] = [40, 28, 22];

export const LpCh5TransportAssign: React.FC<LpCh5Props> = ({
  completedIds,
  onToggleDone,
  onMarkDone,
}) => {
  const { isEn, t } = useI18n();

  const plantNames = useMemo(
    () => [t('プラント甲', 'Plant A'), t('プラント乙', 'Plant B'), t('プラント丙', 'Plant C')],
    [t]
  );
  const plantSvgNames = useMemo(
    () => [t('プラント甲', 'Plt A'), t('プラント乙', 'Plt B'), t('プラント丙', 'Plt C')],
    [t]
  );
  const siteNames = useMemo(
    () => [t('現場 1', 'Site 1'), t('現場 2', 'Site 2'), t('現場 3', 'Site 3')],
    [t]
  );

  // 2A: 輸送問題
  const [supply, setSupply] = useState<[number, number, number]>([...DEFAULT_SUPPLY]);
  const [expandC, setExpandC] = useState(1);

  const trRes = useMemo(
    () => solveTransportation(TRANSPORT_COSTS, supply, DEMAND),
    [supply]
  );
  const trExpanded = useMemo(
    () => solveTransportation(TRANSPORT_COSTS, [supply[0], supply[1], supply[2] + expandC], DEMAND),
    [supply, expandC]
  );

  // 2B: 割当問題（言語切替時も座標を保持しつつ表示ラベルを即時反映）
  const [vehCCoords, setVehCCoords] = useState<[number, number]>([5, 5]);
  const [assignMode, setAssignMode] = useState<'both' | 'optimal' | 'greedy'>('both');

  const vehicles = useMemo<GridPoint[]>(
    () => [
      { id: 'A', label: t('車A', 'Vehicle A'), x: 1, y: 1 },
      { id: 'B', label: t('車B', 'Vehicle B'), x: 2, y: 5 },
      { id: 'C', label: t('車C', 'Vehicle C'), x: vehCCoords[0], y: vehCCoords[1] },
    ],
    [t, vehCCoords]
  );
  const vehicleSvgLabels = useMemo(
    () => [t('車A', 'Veh A'), t('車B', 'Veh B'), t('車C', 'Veh C')],
    [t]
  );
  const targetBridges = useMemo<GridPoint[]>(
    () => [
      { id: 'P', label: t('橋梁P', 'Bridge P'), x: 4, y: 5 },
      { id: 'Q', label: t('橋梁Q', 'Bridge Q'), x: 7, y: 7 },
      { id: 'R', label: t('橋梁R', 'Bridge R'), x: 1, y: 4 },
    ],
    [t]
  );
  const bridgeSvgLabels = useMemo(
    () => [t('橋梁P', 'Br P'), t('橋梁Q', 'Br Q'), t('橋梁R', 'Br R')],
    [t]
  );

  const assignRes = useMemo(
    () => solveAssignmentManhattan(vehicles, targetBridges),
    [vehicles, targetBridges]
  );

  const resetTransport = () => {
    setSupply([...DEFAULT_SUPPLY]);
    setExpandC(1);
  };

  const resetAssign = () => {
    setVehCCoords([5, 5]);
    setAssignMode('both');
  };

  const exercises = useMemo<ContinuumExercise[]>(
    () => [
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
        statement: t(
          '初期条件（供給能力 甲=40, 乙=28, 丙=22、需要 25, 25, 30、最小総費用 365 万円、各プラントのシャドー・プライス 甲=0, 乙=2, 丙=7 万円/単位）において、プラント乙の出荷能力を 28 台から 29 台へ 1 単位増強したときの新しい最小総輸送費用（万円）を求めよ。',
          'Under the baseline setup (supply capacities Plant A = 40, Plant B = 28, Plant C = 22; demands 25, 25, 30; minimum total cost 365 [10k JPY]; plant shadow prices A = 0, B = 2, C = 7 [10k JPY/unit]), determine the new minimum total transport cost (in 10k JPY) when Plant B capacity increases by 1 unit from 28 to 29 trucks.'
        ),
        mathContext: isEn
          ? '\\Delta C_{\\text{trans}} = -(\\text{shadow price}) \\times \\Delta S_2 \\quad (\\Delta S_2 = 1)'
          : '\\Delta C_{\\text{輸送}} = -(\\text{シャドー・プライス}) \\times \\Delta S_2 \\quad (\\Delta S_2 = 1)',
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
            math: isEn
              ? '365 - 2 \\times 1 = 363\\text{ (10k JPY)}'
              : '365 - 2 \\times 1 = 363\\text{ 万円}',
          },
          {
            label: t(
              '輸送ルートの入れ替えでも検算する（甲→現場2が 5→4 台、乙→現場2が 20→21 台）',
              'Verify by route swap (Plant A→Site 2: 5→4 trucks, Plant B→Site 2: 20→21 trucks)'
            ),
            math: isEn
              ? '\\Delta C = (5 - 7) \\times 1 = -2\\text{ (10k JPY)} \\implies 363\\text{ (large expansions can change the basis)}'
              : '\\Delta C = (5 - 7) \\times 1 = -2\\text{ 万円} \\implies 363\\text{ 万円（なお大幅増強時は基底変化に注意）}',
          },
        ],
        answerSummary: t(
          '363 万円（増強前 365 万円から 2 万円減少）',
          '363 (10k JPY) — down by 2 from the baseline 365'
        ),
        onApplyPreset: () => {
          setSupply([40, 29, 22]);
          setExpandC(1);
        },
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
            math: isEn
              ? '\\text{C→P (1) + B→R (2) + A→Q (12) = 15 km (max single leg 12 km)}'
              : '\\text{C→P (1) + B→R (2) + A→Q (12) = 15 km（最大単車距離 12 km）}',
          },
          {
            label: t(
              '全体最適解（A→R, B→P, C→Q）の合計距離を求める',
              'Evaluate the globally optimal assignment (A→R, B→P, C→Q)'
            ),
            math: isEn
              ? 'd_{AR} + d_{BP} + d_{CQ} = 3 + 2 + 4 = 9\\text{ km (max single leg reduced to 4 km)}'
              : 'd_{AR} + d_{BP} + d_{CQ} = 3 + 2 + 4 = 9\\text{ km（最大単車距離も 4 km へ短縮）}',
          },
        ],
        answerSummary: t(
          '9 km（A→R: 3 km, B→P: 2 km, C→Q: 4 km。貪欲法 15 km より 6 km 短縮）',
          '9 km (A→R: 3 km, B→P: 2 km, C→Q: 4 km — 6 km shorter than the 15 km greedy assignment)'
        ),
        onApplyPreset: resetAssign,
      },
    ],
    [isEn, t]
  );

  const shadowLinearSaving = trRes.supplyShadowPrices[2] * expandC;
  const actualSaving =
    trExpanded.feasible && trRes.feasible ? trRes.totalCost - trExpanded.totalCost : 0;

  return (
    <div className="space-y-6">
      {/* 1. 理解パート */}
      <section className="app-surface rounded-xl p-5 space-y-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2.5">
          <h2 className="text-base sm:text-lg font-bold">
            {t(
              '1. 理解：ネットワーク輸送計画と割当最適化（局所貪欲法の限界）',
              '1. Understand: Network Transportation & Assignment Optimization (Limits of Greedy Selection)'
            )}
          </h2>
          <span className="rounded-md bg-blue-500/15 px-2.5 py-0.5 text-xs font-semibold text-blue-700 dark:text-blue-300 border border-blue-500/30">
            {t('第5章：輸送問題と割当問題', 'Chapter 5: Transportation & Assignment')}
          </span>
        </div>

        <div className="@container">
          <div className="grid grid-cols-1 @2xl:grid-cols-2 gap-4 text-sm leading-relaxed">
            <div className="app-surface-subtle rounded-lg p-4 space-y-2">
              <h3 className="font-bold text-sm">
                {t(
                  '輸送問題とシャドー・プライスの投資判断',
                  'Transportation Model & Shadow Price for Capacity Investment'
                )}
              </h3>
              <p className="text-xs app-text-muted">
                {isEn ? (
                  <>
                    This model minimizes total transport cost{' '}
                    <MathFormula math="\sum c_{ij} x_{ij}" /> while respecting each plant&apos;s
                    supply cap <MathFormula math="S_i" /> and each site&apos;s demand{' '}
                    <MathFormula math="D_j" />. The shadow price on a supply constraint tells you
                    how much total cost drops per unit of added capacity—directly informing
                    expansion vs. capital cost decisions (remembering that large increases shift
                    the basis).
                  </>
                ) : (
                  <>
                    各拠点 <MathFormula math="i" /> の供給上限 <MathFormula math="S_i" />{' '}
                    と需要地 <MathFormula math="j" /> の要求量 <MathFormula math="D_j" />{' '}
                    を満たしつつ総輸送費 <MathFormula math="\sum c_{ij} x_{ij}" />{' '}
                    を最小化する問題です。供給制約のシャドー・プライスは「能力を1単位増強したときに輸送費がいくら減るか」を示し、設備増強コストとの比較に直結します（ただし大幅増強時は基底が変化します）。
                  </>
                )}
              </p>
            </div>

            <div className="app-surface-subtle rounded-lg p-4 space-y-2">
              <h3 className="font-bold text-sm">
                {t(
                  '割当問題：なぜ「近い順」は失敗するのか？',
                  'Assignment Problem: Why Nearest-First Greedy Fails'
                )}
              </h3>
              <p className="text-xs app-text-muted">
                {isEn ? (
                  <>
                    In one-to-one dispatching, a <strong>greedy heuristic</strong> that commits the
                    shortest pair one at a time can steal a vehicle critically needed elsewhere,
                    forcing a distant unit into a huge detour. Global optimization evaluates all
                    pairings simultaneously.
                  </>
                ) : (
                  <>
                    1対1の配車・割当で「最も近いペアを1組確定して次を選ぶ」
                    <strong>貪欲法</strong>
                    は、他の対象にとって重要な担い手を先に奪ってしまい、残された対象の距離が跳ね上がることがあります。全体最適ではすべての組合せを同時に評価します。
                  </>
                )}
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-lg border border-indigo-500/35 bg-indigo-500/10 p-4 space-y-1.5 text-xs leading-relaxed">
          <div className="font-bold text-indigo-800 dark:text-indigo-200">
            {t(
              '技術者倫理とモデル化の限界（効率性 vs 公平性・安全性・レジリエンス）',
              'Engineering Ethics & Modeling Limits (Efficiency vs. Equity, Safety & Resilience)'
            )}
          </div>
          <p className="app-text-muted">
            {isEn ? (
              <>
                An &quot;optimal solution&quot; in math programming is optimal only with respect
                to the{' '}
                <strong>single chosen objective and deterministic assumptions</strong>. In
                emergency inspection dispatch, minimizing total distance (efficiency) can conflict
                with minimizing worst-case response time or prioritizing aging bridges (equity and
                safety). Likewise, real logistics must weigh <MathFormula math="\mathrm{CO}_2" />,
                noise, driver hours, demand uncertainty, and disaster redundancy (resilience).
              </>
            ) : (
              <>
                数理計画における「最適解」は、設定した
                <strong>単一の目的関数と確定的な前提のもとでの最適</strong>
                に過ぎません。たとえば緊急点検配車では「総移動距離の最小化（効率性）」と「最も遅れる現場への最大到着時間の最小化・重要度の高い老朽橋梁の優先（公平性・安全性）」が対立し得ます。また、輸送計画でも費用だけでなく環境負荷（
                <MathFormula math="\mathrm{CO}_2" />
                ・騒音）、労務時間規制、需要変動や災害時の冗長能力（レジリエンス）を含めた総合的な技術的判断が求められます。
              </>
            )}
          </p>
        </div>
      </section>

      {/* 2A. 生コンクリート輸送計画シミュレーター */}
      <section className="app-surface rounded-xl p-5 space-y-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2.5">
          <div>
            <h2 className="text-sm sm:text-base font-bold">
              {t(
                '2A. 想像：生コンクリート資材輸送ネットワーク＆能力増強シミュレーション',
                '2A. Imagine: Ready-Mix Concrete Transport Network & Capacity Expansion Simulator'
              )}
            </h2>
            <p className="text-xs app-text-muted">
              {t(
                `需要合計 ${DEMAND.reduce((a, b) => a + b, 0)} 単位（現場1:25, 現場2:25, 現場3:30）。供給能力を変えると輸送ルートとシャドー・プライスが即時更新されます。`,
                `Total demand: ${DEMAND.reduce((a, b) => a + b, 0)} units (Site 1: 25, Site 2: 25, Site 3: 30). Adjusting plant capacities updates optimal flows and shadow prices live.`
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={resetTransport}
            className="interactive-btn app-surface-subtle inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            {t('初期値へ戻す', 'Reset')}
          </button>
        </div>

        <div className="simulator-grid grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-5 space-y-3">
            {plantNames.map((pName, idx) => (
              <SliderInput
                key={idx}
                label={t(`${pName} 出荷能力`, `${pName} Capacity`)}
                symbol={`S${idx + 1}`}
                symbolTex={`S_{${idx + 1}}`}
                unit={t('台', 'trucks')}
                value={supply[idx]}
                min={10}
                max={50}
                step={1}
                onChange={(v) => {
                  const next: [number, number, number] = [...supply] as [number, number, number];
                  next[idx] = v;
                  setSupply(next);
                }}
              />
            ))}

            <div className="app-surface-subtle rounded-lg p-3.5 space-y-2 border-t border-[var(--border-subtle)]">
              <SliderInput
                label={t('プラント丙 追加増強テスト', 'Plant C Extra Expansion Test')}
                symbol="+ΔS3"
                symbolTex="+\Delta S_3"
                unit={t('台', 'trucks')}
                value={expandC}
                min={1}
                max={15}
                step={1}
                onChange={setExpandC}
              />
              <div className="text-xs space-y-1 font-mono-num">
                <div>
                  {t(
                    `シャドー・プライス線形予測（${formatRational(trRes.supplyShadowPrices[2])}×${expandC}）：`,
                    `Shadow-price linear forecast (${formatRational(trRes.supplyShadowPrices[2])}×${expandC}):`
                  )}
                  <strong>
                    {' '}
                    {t(
                      `${formatRational(shadowLinearSaving)} 万円減`,
                      `−${formatRational(shadowLinearSaving)} (10k JPY)`
                    )}
                  </strong>
                </div>
                <div>
                  {t('真のLP再最適化による削減額：', 'Actual LP re-optimization saving:')}
                  <strong className="text-blue-700 dark:text-blue-300">
                    {' '}
                    {t(
                      `${formatRational(actualSaving)} 万円減`,
                      `−${formatRational(actualSaving)} (10k JPY)`
                    )}
                  </strong>
                  {Math.abs(shadowLinearSaving - actualSaving) > 1e-5 && (
                    <span className="ml-1.5 text-amber-700 dark:text-amber-300 font-bold">
                      {t('（基底変化あり！）', '(Basis shifted!)')}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 space-y-4">
            {/* 二部グラフSVG */}
            <div className="app-surface-subtle rounded-xl p-3 flex flex-col items-center">
              <div className="w-full flex flex-wrap items-center justify-between gap-2 px-1 pb-2 text-xs">
                <span className="font-bold">{t('最適輸送フロー図', 'Optimal Transport Flow')}</span>
                <span className="font-mono-num font-bold text-emerald-700 dark:text-emerald-300">
                  {trRes.feasible
                    ? t(
                        `最小総輸送費用: ${formatRational(trRes.totalCost)} 万円`,
                        `Min total cost: ${formatRational(trRes.totalCost)} (10k JPY)`
                      )
                    : t(
                        '供給合計が需要合計(80)未満のため実行不能',
                        'Infeasible: total supply is below total demand (80)'
                      )}
                </span>
              </div>
              <svg
                viewBox="0 0 460 220"
                className="w-full max-w-[460px] h-auto select-none"
                role="img"
                aria-label={t(
                  'プラント甲乙丙から現場1・2・3への最適輸送フロー図',
                  'Optimal transport flow bipartite network from Plants A, B, C to Sites 1, 2, 3'
                )}
              >
                {/* 辺（輸送量 > 0） */}
                {trRes.feasible &&
                  plantSvgNames.map((_, i) =>
                    siteNames.map((__, j) => {
                      const flow = trRes.shipments[i][j];
                      if (flow <= 1e-6) return null;
                      const x1 = 128;
                      const y1 = 42 + i * 68;
                      const x2 = 332;
                      const y2 = 42 + j * 68;
                      const mx = x1 + (x2 - x1) * (0.42 + (i - j) * 0.06);
                      const my = y1 + (y2 - y1) * (0.42 + (i - j) * 0.06);
                      return (
                        <g key={`edge-${i}-${j}`}>
                          <line
                            x1={x1}
                            y1={y1}
                            x2={x2}
                            y2={y2}
                            stroke="var(--diagram-blue)"
                            strokeWidth={Math.max(1.8, Math.min(8, flow / 4.5))}
                            strokeOpacity="0.72"
                          />
                          <rect
                            x={mx - 18}
                            y={my - 9}
                            width={36}
                            height={18}
                            rx={4}
                            fill="var(--diagram-halo)"
                            stroke="var(--diagram-blue)"
                            strokeWidth="1"
                          />
                          <text
                            x={mx}
                            y={my + 4}
                            textAnchor="middle"
                            className="text-xs font-bold fill-current font-mono-num"
                          >
                            {round2(flow)}
                          </text>
                        </g>
                      );
                    })
                  )}

                {/* 供給ノード */}
                {plantSvgNames.map((name, i) => (
                  <g key={`p-${i}`}>
                    <rect
                      x={12}
                      y={22 + i * 68}
                      width={116}
                      height={40}
                      rx={8}
                      fill="var(--diagram-halo)"
                      stroke="var(--diagram-teal)"
                      strokeWidth="1.8"
                    />
                    <text x={70} y={39 + i * 68} textAnchor="middle" className="text-xs font-bold fill-current">
                      {name} ({supply[i]})
                    </text>
                    <text
                      x={70}
                      y={55 + i * 68}
                      textAnchor="middle"
                      className="text-xs fill-[var(--diagram-teal)] font-mono-num font-semibold"
                    >
                      {t(
                        `SP: ${formatRational(trRes.supplyShadowPrices[i])} 万円`,
                        `SP: ${formatRational(trRes.supplyShadowPrices[i])}×10k`
                      )}
                    </text>
                  </g>
                ))}

                {/* 需要ノード */}
                {siteNames.map((name, j) => (
                  <g key={`s-${j}`}>
                    <rect
                      x={332}
                      y={22 + j * 68}
                      width={116}
                      height={40}
                      rx={8}
                      fill="var(--diagram-halo)"
                      stroke="var(--diagram-indigo)"
                      strokeWidth="1.8"
                    />
                    <text x={390} y={40 + j * 68} textAnchor="middle" className="text-xs font-bold fill-current">
                      {name}
                    </text>
                    <text
                      x={390}
                      y={55 + j * 68}
                      textAnchor="middle"
                      className="text-xs fill-[var(--text-muted)] font-mono-num"
                    >
                      {t(`需要 ${DEMAND[j]} 台`, `Demand: ${DEMAND[j]}`)}
                    </text>
                  </g>
                ))}
              </svg>
            </div>

            {/* 輸送費＆最適輸送量テーブル */}
            <div
              tabIndex={0}
              role="region"
              aria-label={t(
                '輸送費および最適輸送量テーブル',
                'Unit transport costs and optimal shipment flows table'
              )}
              className="overflow-x-auto overscroll-x-contain rounded-lg border border-[var(--border-subtle)]"
            >
              <table className="w-full border-collapse text-xs font-mono-num">
                <thead>
                  <tr className="app-surface-subtle border-b border-[var(--border-subtle)]">
                    <th scope="col" className="px-2.5 py-2 text-left">
                      {t('拠点', 'Plant')}
                    </th>
                    {siteNames.map((s, j) => (
                      <th key={j} scope="col" className="px-2.5 py-2 text-right">
                        {t(`${s}（費用/輸送量）`, `${s} (Cost/Flow)`)}
                      </th>
                    ))}
                    <th scope="col" className="px-2.5 py-2 text-right">
                      {t('シャドー・プライス', 'Shadow Price')}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {plantNames.map((p, i) => (
                    <tr key={i}>
                      <th scope="row" className="px-2.5 py-2 text-left font-bold">
                        {p}
                      </th>
                      {siteNames.map((_, j) => (
                        <td key={`${i}-${j}`} className="px-2.5 py-2 text-right">
                          <span className="app-text-muted">
                            {t(`${TRANSPORT_COSTS[i][j]}万円`, `${TRANSPORT_COSTS[i][j]}×10k`)}
                          </span>{' '}
                          /{' '}
                          <strong
                            className={
                              trRes.shipments[i][j] > 1e-6
                                ? 'text-blue-700 dark:text-blue-300'
                                : 'app-text-muted'
                            }
                          >
                            {round2(trRes.shipments[i][j])}
                          </strong>
                        </td>
                      ))}
                      <td className="px-2.5 py-2 text-right font-bold text-emerald-700 dark:text-emerald-300">
                        {t(
                          `${formatRational(trRes.supplyShadowPrices[i])} 万円/単位`,
                          `${formatRational(trRes.supplyShadowPrices[i])} (10k/u)`
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      {/* 2B. 緊急パトロール車割当シミュレーター */}
      <section className="app-surface rounded-xl p-5 space-y-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2.5">
          <div>
            <h2 className="text-sm sm:text-base font-bold">
              {t(
                '2B. 想像：格子道路網での緊急パトロール車割当（全体最適 vs 貪欲法）',
                '2B. Imagine: Emergency Patrol Dispatch on a Grid Network (Global Optimal vs. Greedy)'
              )}
            </h2>
            <p className="text-xs app-text-muted">
              <MathText
                text={t(
                  '車両と橋梁のマンハッタン距離 $|x_1 - x_2| + |y_1 - y_2|$ を使い、順番確定の貪欲法と全体最適の差を比較します。',
                  'Compare nearest-first greedy matching against global optimality using Manhattan grid distance $|x_1 - x_2| + |y_1 - y_2|$.'
                )}
              />
            </p>
          </div>
          <button
            type="button"
            onClick={resetAssign}
            className="interactive-btn app-surface-subtle inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            {t('初期座標へ戻す', 'Reset Coords')}
          </button>
        </div>

        <div className="simulator-grid grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-5 space-y-3">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'both', label: t('両方重ね比較', 'Overlay Both') },
                  { id: 'optimal', label: t('全体最適のみ', 'Global Optimal') },
                  { id: 'greedy', label: t('貪欲法のみ', 'Greedy Only') },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setAssignMode(m.id)}
                  className={`rounded-md px-2.5 py-1.5 text-xs font-semibold border cursor-pointer ${
                    assignMode === m.id
                      ? 'bg-blue-700 text-white border-blue-700'
                      : 'app-surface-subtle border-[var(--border-control)]'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <div className="app-surface-subtle rounded-lg p-3 space-y-2">
              <div className="text-xs font-bold">
                {t(
                  '車C（橋梁Pに近い待機車両）の座標調整',
                  'Adjust Vehicle C Coordinates (parked near Bridge P)'
                )}
              </div>
              <SliderInput
                label={t('車C の x 座標', 'Vehicle C x-coordinate')}
                symbol="xC"
                symbolTex="x_C"
                unit="km"
                value={vehCCoords[0]}
                min={0}
                max={8}
                step={1}
                onChange={(nx) => setVehCCoords(([, y]) => [nx, y])}
              />
              <SliderInput
                label={t('車C の y 座標', 'Vehicle C y-coordinate')}
                symbol="yC"
                symbolTex="y_C"
                unit="km"
                value={vehCCoords[1]}
                min={0}
                max={8}
                step={1}
                onChange={(ny) => setVehCCoords(([x]) => [x, ny])}
              />
            </div>

            {/* マンハッタン距離表 */}
            <div
              tabIndex={0}
              role="region"
              aria-label={t('マンハッタン距離表', 'Manhattan distance matrix table')}
              className="overflow-x-auto overscroll-x-contain rounded-lg border border-[var(--border-subtle)]"
            >
              <table className="w-full border-collapse text-xs font-mono-num">
                <thead>
                  <tr className="app-surface-subtle border-b border-[var(--border-subtle)]">
                    <th scope="col" className="px-3 py-1.5 text-left">
                      {t('マンハッタン距離 (km)', 'Manhattan Dist. (km)')}
                    </th>
                    {targetBridges.map((b) => (
                      <th key={b.id} scope="col" className="px-3 py-1.5 text-right">
                        {b.label} ({b.x},{b.y})
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {vehicles.map((v, vi) => (
                    <tr key={v.id}>
                      <th scope="row" className="px-3 py-1.5 text-left font-bold">
                        {v.label} ({v.x},{v.y})
                      </th>
                      {targetBridges.map((b, ti) => (
                        <td key={`${v.id}-${b.id}`} className="px-3 py-1.5 text-right">
                          {assignRes.distanceMatrix[vi][ti]}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* 結果比較カード */}
            <div className="@container">
              <div className="grid grid-cols-1 @sm:grid-cols-2 gap-2.5 text-xs font-mono-num">
                <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-3 space-y-1">
                  <div className="font-bold text-emerald-800 dark:text-emerald-200">
                    {t('全体最適', 'Global Optimal')}: {assignRes.optimal.totalDistance} km
                  </div>
                  {assignRes.optimal.pairs.map((p) => (
                    <div key={`op-${p.targetIndex}`}>
                      {p.vehicleLabel} → {p.targetLabel} ({p.distance} km)
                    </div>
                  ))}
                </div>
                <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 space-y-1">
                  <div className="font-bold text-amber-800 dark:text-amber-200">
                    {t('貪欲法', 'Greedy')}: {assignRes.greedy.totalDistance} km
                  </div>
                  {assignRes.greedy.pairs.map((p) => (
                    <div key={`gr-${p.targetIndex}`}>
                      {p.vehicleLabel} → {p.targetLabel} ({p.distance} km)
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 app-surface-subtle rounded-xl p-4 flex flex-col items-center">
            {(() => {
              const gw = 380;
              const gh = 340;
              const pad = 34;
              const stepPx = (gw - pad * 2) / 8;
              const gx = (x: number) => pad + x * stepPx;
              const gy = (y: number) => gh - pad - y * stepPx;

              return (
                <svg
                  viewBox={`0 0 ${gw} ${gh}`}
                  className="w-full max-w-[390px] h-auto select-none"
                  role="img"
                  aria-label={t(
                    '格子道路網における緊急パトロール車と橋梁の位置およびマンハッタン移動経路',
                    'Grid street map showing patrol vehicles, target bridges, and Manhattan dispatch routes'
                  )}
                >
                  {/* 格子 */}
                  {Array.from({ length: 9 }, (_, i) => (
                    <g key={`g-${i}`}>
                      <line
                        x1={gx(i)}
                        y1={gy(0)}
                        x2={gx(i)}
                        y2={gy(8)}
                        stroke="currentColor"
                        strokeOpacity="0.16"
                      />
                      <line
                        x1={gx(0)}
                        y1={gy(i)}
                        x2={gx(8)}
                        y2={gy(i)}
                        stroke="currentColor"
                        strokeOpacity="0.16"
                      />
                      <text x={gx(i)} y={gy(0) + 15} textAnchor="middle" className="text-xs fill-[var(--text-muted)] font-mono-num">
                        {i}
                      </text>
                      <text x={gx(0) - 10} y={gy(i) + 3} textAnchor="end" className="text-xs fill-[var(--text-muted)] font-mono-num">
                        {i}
                      </text>
                    </g>
                  ))}

                  {/* 貪欲法L字ルート */}
                  {(assignMode === 'both' || assignMode === 'greedy') &&
                    assignRes.greedy.pairs.map((p) => {
                      const v = vehicles[p.vehicleIndex];
                      const target = targetBridges[p.targetIndex];
                      return (
                        <polyline
                          key={`gr-line-${p.targetIndex}`}
                          points={`${gx(v.x)},${gy(v.y)} ${gx(v.x)},${gy(target.y)} ${gx(target.x)},${gy(target.y)}`}
                          fill="none"
                          stroke="var(--diagram-amber)"
                          strokeWidth="2.8"
                          strokeDasharray="6 4"
                        />
                      );
                    })}

                  {/* 全体最適L字ルート */}
                  {(assignMode === 'both' || assignMode === 'optimal') &&
                    assignRes.optimal.pairs.map((p) => {
                      const v = vehicles[p.vehicleIndex];
                      const target = targetBridges[p.targetIndex];
                      return (
                        <polyline
                          key={`opt-line-${p.targetIndex}`}
                          points={`${gx(v.x)},${gy(v.y)} ${gx(target.x)},${gy(v.y)} ${gx(target.x)},${gy(target.y)}`}
                          fill="none"
                          stroke="var(--diagram-emerald)"
                          strokeWidth="2.8"
                        />
                      );
                    })}

                  {/* 車両マーカー */}
                  {vehicles.map((v, idx) => (
                    <g key={v.id}>
                      <circle
                        cx={gx(v.x)}
                        cy={gy(v.y)}
                        r="7"
                        fill="var(--diagram-blue)"
                        stroke="var(--diagram-halo)"
                        strokeWidth="2"
                      />
                      <text
                        x={v.x >= 7 ? gx(v.x) - 10 : gx(v.x) + 10}
                        y={gy(v.y) + 4}
                        textAnchor={v.x >= 7 ? 'end' : 'start'}
                        className="text-xs font-bold fill-current"
                      >
                        {vehicleSvgLabels[idx]}
                      </text>
                    </g>
                  ))}

                  {/* 橋梁マーカー */}
                  {targetBridges.map((b, idx) => (
                    <g key={b.id}>
                      <polygon
                        points={`${gx(b.x)},${gy(b.y) - 8} ${gx(b.x) + 8},${gy(b.y)} ${gx(b.x)},${gy(b.y) + 8} ${gx(b.x) - 8},${gy(b.y)}`}
                        fill="var(--diagram-red)"
                        stroke="var(--diagram-halo)"
                        strokeWidth="1.5"
                      />
                      <text x={gx(b.x) - 10} y={gy(b.y) - 10} textAnchor="end" className="text-xs font-bold fill-current">
                        {bridgeSvgLabels[idx]}
                      </text>
                    </g>
                  ))}
                </svg>
              );
            })()}
            <div className="flex flex-wrap items-center justify-center gap-4 text-xs app-text-muted pt-2">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-0.5 w-4 bg-[var(--diagram-emerald)] inline-block" aria-hidden="true" />
                {t('全体最適', 'Global Optimal')} ({assignRes.optimal.totalDistance} km)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-0.5 w-4 bg-[var(--diagram-amber)] inline-block" aria-hidden="true" />
                {t('貪欲法', 'Greedy')} ({assignRes.greedy.totalDistance} km)
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 3. 演習パート */}
      <ChapterExercisePanel
        chapterTitle={t(
          '第5章：輸送問題と割当問題（ネットワーク計画）',
          'Chapter 5: Transportation & Assignment Problems (Network Planning)'
        )}
        exercises={exercises}
        completedIds={completedIds}
        onToggleDone={onToggleDone}
        onMarkDone={onMarkDone}
      />
    </div>
  );
};

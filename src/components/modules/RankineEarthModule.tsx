import React, { useCallback, useId, useMemo, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import type { StandardUnitModuleProps } from '../../data/unitRegistry';
import { getSubjectMeta, getSubjectName } from '../../data/curriculum';
import {
  calculateRankineEarthPressure,
  type RankineInputs,
} from '../../utils/civilPhysics';
import { buildRoutePath, getSearchParamFromLocation } from '../../utils/router';
import { readLocationClampedParam, useUnitQuerySync } from '../../utils/unitQueryParams';
import { SliderInput } from '../SliderInput';
import { MathFormula } from '../MathFormula';
import { MathText } from '../MathText';
import { SvgMathText } from '../svg/SvgMathText';
import { DraftingDefs } from '../svg/DraftingDefs';
import { getDraftingIds } from '../svg/draftingIds';
import { UnitHeaderShell } from '../UnitHeaderShell';
import { UnitAssumptionsCard } from '../UnitAssumptionsCard';
import { ResultSummaryStrip, UnitTabsProvider } from '../UnitTabs';
import { StandaloneIntroCard } from '../StandaloneIntroCard';
import { SimulatorStageCard } from '../SimulatorStageCard';
import { ChapterExercisePanel } from '../continuum/ChapterExercisePanel';
import { useI18n } from '../../utils/i18n';
import { scrollToTopSafe } from '../../utils/mediaQuery';
import { buildRankineExercises, buildRankineParametricTemplates } from './rankineEarthExercises';

const DEFAULT_RANKINE: RankineInputs = {
  height: 5,
  gamma: 18,
  phi: 30,
  c: 0,
  q: 10,
};

const RANKINE_PRESETS: {
  label: string;
  labelEn: string;
  inputs: RankineInputs;
  mode?: 'active' | 'passive';
}[] = [
  {
    label: '砂質土（$c=0$・標準）',
    labelEn: 'Sandy Soil ($c=0$, Std)',
    inputs: { height: 5, gamma: 18, phi: 30, c: 0, q: 0 },
    mode: 'active',
  },
  {
    label: '粘性土・引張亀裂あり',
    labelEn: 'Cohesive (Tension Crack)',
    inputs: { height: 6, gamma: 17, phi: 15, c: 15, q: 0 },
    mode: 'active',
  },
  {
    label: '密な砂（φ=35°）',
    labelEn: 'Dense Sand (φ=35°)',
    inputs: { height: 5, gamma: 19, phi: 35, c: 0, q: 20 },
    mode: 'active',
  },
  {
    label: '軟弱粘土（自立検討）',
    labelEn: 'Soft Clay (Tension Zone)',
    inputs: { height: 4, gamma: 16, phi: 0, c: 20, q: 0 },
    mode: 'active',
  },
];

function parseInitialRankineState(): { inputs: RankineInputs; mode: 'active' | 'passive' } {
  try {
    const rawMode = getSearchParamFromLocation('mode');
    return {
      inputs: {
        height: readLocationClampedParam('H', DEFAULT_RANKINE.height, 1, 12),
        gamma: readLocationClampedParam('g', DEFAULT_RANKINE.gamma, 14, 22),
        phi: readLocationClampedParam('phi', DEFAULT_RANKINE.phi, 0, 45),
        c: readLocationClampedParam('c', DEFAULT_RANKINE.c, 0, 40),
        q: readLocationClampedParam('q', DEFAULT_RANKINE.q, 0, 50),
      },
      mode: rawMode === 'passive' ? 'passive' : 'active',
    };
  } catch {
    return { inputs: DEFAULT_RANKINE, mode: 'active' };
  }
}

export const RankineEarthModule: React.FC<StandardUnitModuleProps> = ({
  unitId,
  isCompleted,
  onToggleUnitComplete,
  completedExerciseIds,
  onToggleExerciseDone,
  onMarkExerciseDone,
  onBackToPortal,
  onOpenFeedback,
}) => {
  const { locale, isEn, t } = useI18n();
  const unitPath = buildRoutePath('rankine-earth-pressure', 'all', '', locale);
  const [initialState] = useState(() => parseInitialRankineState());
  const [inputs, setInputs] = useState<RankineInputs>(initialState.inputs);
  const [mode, setMode] = useState<'active' | 'passive'>(initialState.mode);
  const res = useMemo(() => calculateRankineEarthPressure(inputs), [inputs]);
  const svgUid = useId();
  const draftIds = getDraftingIds(svgUid);
  const arrowAmberId = `${svgUid}-rankine-amber`;
  const arrowResultId = `${svgUid}-rankine-result`;

  const isDefault =
    mode === 'active' &&
    inputs.height === DEFAULT_RANKINE.height &&
    inputs.gamma === DEFAULT_RANKINE.gamma &&
    inputs.phi === DEFAULT_RANKINE.phi &&
    inputs.c === DEFAULT_RANKINE.c &&
    inputs.q === DEFAULT_RANKINE.q;
  useUnitQuerySync(
    unitPath,
    isDefault
      ? null
      : {
          H: String(inputs.height),
          g: String(inputs.gamma),
          phi: String(inputs.phi),
          c: String(inputs.c),
          q: String(inputs.q),
          mode,
        }
  );

  const applyPresetAndScroll = useCallback(
    (preset: RankineInputs, nextMode: 'active' | 'passive' = 'active') => {
      setInputs(preset);
      setMode(nextMode);
      scrollToTopSafe();
    },
    []
  );

  const exercises = useMemo(
    () => buildRankineExercises(applyPresetAndScroll, t),
    [applyPresetAndScroll, t]
  );
  const parametricTemplates = useMemo(
    () => buildRankineParametricTemplates(applyPresetAndScroll, t),
    [applyPresetAndScroll, t]
  );

  const isActive = mode === 'active';
  const wallTopY = 56;
  const wallBotY = 236;
  const wallHpx = wallBotY - wallTopY;

  const currentTop = isActive ? Math.max(0, res.paTop) : res.ppTop;
  const currentBot = isActive ? Math.max(0, res.paBottom) : res.ppBottom;
  const maxP = Math.max(currentBot, currentTop, 20);
  const scaleW = 155 / maxP;

  const z0Px = isActive ? (res.tensionCrackDepth / inputs.height) * wallHpx : 0;
  const topWidth = currentTop * scaleW;
  const botWidth = currentBot * scaleW;

  const resultantForce = isActive ? res.totalActiveForce : res.totalPassiveForce;
  const resultantHeight = isActive ? res.activeForceHeight : res.passiveForceHeight;
  const resultantY =
    resultantHeight !== null ? wallBotY - (resultantHeight / inputs.height) * wallHpx : null;

  const diagramStroke = isActive ? 'var(--diagram-blue)' : 'var(--diagram-teal)';
  const diagramFill = isActive ? 'var(--diagram-blue-fill)' : 'var(--diagram-teal-fill)';

  return (
    <div className="space-y-6">
      <UnitHeaderShell
        unitId={unitId}
        subjectTheme="soil"
        subjectName={getSubjectName(getSubjectMeta('soil'), locale)}
        title={t('土質力学｜ランキン土圧（主働・受働土圧）', 'Soil Mechanics | Rankine Earth Pressure (Active & Passive)')}
        description={
          <MathText
            text={t(
              '擁壁背面に作用する主働土圧係数 $K_a$・受働土圧係数 $K_p$・引張亀裂深さ・合力および作用位置をリアルタイム計算します。',
              'Compute Rankine active/passive coefficients $K_a$ and $K_p$, tension crack depth $z_0$, resultant thrust, and line of action in real time.'
            )}
          />
        }
        isCompleted={isCompleted}
        onToggleUnitComplete={onToggleUnitComplete}
        onBackToPortal={onBackToPortal}
        onResetDefaults={() => {
          setInputs(DEFAULT_RANKINE);
          setMode('active');
        }}
        onOpenFeedback={onOpenFeedback}
      />

      <UnitTabsProvider
        exerciseCount={exercises.length}
        solvedCount={completedExerciseIds.length}
      >
        {({ activeTab, panelId, activeTabId }) => (
          <div
            id={panelId}
            role="tabpanel"
            aria-labelledby={activeTabId}
            data-active-tab={activeTab}
            className="unit-tab-content"
          >
            <div data-unit-tab-section="notes" className="space-y-3">
              <StandaloneIntroCard
                defaultOpen
                quickTakeaway={t(
                  '壁が背面土から少し離れると「主働土圧（最小）」、逆に土へ押し込むと「受働土圧（最大）」が働く。',
                  'Yielding away from backfill mobilizes minimum active pressure; pushing into soil mobilizes maximum passive resistance.'
                )}
                conventionLabel={t('土質力学：圧縮正（＋）', 'Soil Mech.: Comp. (+)')}
                points={[
                  t(
                    '土は引張に抵抗できないため、主働係数 $K_a = \\tan^2(45^\\circ - \\phi/2) < 1$、受働係数 $K_p = \\tan^2(45^\\circ + \\phi/2) = 1/K_a > 1$ の関係がある。',
                    'Active coefficient $K_a = \\tan^2(45^\\circ - \\phi/2) < 1$ is always smaller than passive $K_p = \\tan^2(45^\\circ + \\phi/2) = 1/K_a > 1$.'
                  ),
                  t(
                    '砂質土では土圧分布が深さに比例した三角形となり、合力は下から $H/3$ の高さに作用する。',
                    'In cohesionless sand, lateral pressure rises linearly with depth, so the resultant acts at $H/3$ from the base.'
                  ),
                  t(
                    '粘着力 $c > 0$ があると地表面付近の主働土圧計算値が負になるが、引張応力を負担できず亀裂が生じるため引張亀裂深さ $z_0$ 以深のみを積分する。',
                    'Cohesion $c > 0$ produces negative computed active pressure near the surface; soil cracks rather than sustaining tension, so only depth below $z_0$ contributes.'
                  ),
                ]}
                fieldTitle={t('擁壁の転倒・滑動照査と根入れ抵抗', 'Retaining-Wall Stability & Embedment')}
                fieldConnection={t(
                  '重力式擁壁やもたれ式擁壁では、背面の主働土圧 $P_a$ が壁を「倒そう・滑らせよう」とする外力になり、前面の根入れ土の受働土圧 $P_p$ がそれを受け止める抵抗力になる。裏込め砂の摩擦角 $\\phi$ や上載荷重 $q$ の影響が設計断面を左右する。',
                  'In retaining-wall design, backfill active thrust $P_a$ drives sliding and overturning, while front embedment passive resistance $P_p$ helps resist movement. Backfill friction angle $\\phi$ and surface surcharge $q$ directly dictate required wall weight and footing width.'
                )}
              />
              <UnitAssumptionsCard unitId={unitId} subjectTheme="soil" defaultOpen />
            </div>

            <div data-unit-tab-section="sim" className="simulator-grid simulator-workspace">
        <SimulatorStageCard
          title={
            <h2 className="text-xs sm:text-sm font-semibold">
              {t(
                `${isActive ? '主働土圧分布図' : '受働土圧分布図'}（鉛直背面壁）`,
                `${isActive ? 'Active' : 'Passive'} Earth Pressure Distribution (Vertical Wall)`
              )}
            </h2>
          }
          statusBadge={
            <span className="text-[11px] sm:text-xs font-num font-bold text-blue-700 dark:text-blue-300">
              <MathText
                text={t(
                  `合力 $${isActive ? 'P_a' : 'P_p'} = ${resultantForce}$ kN/m${resultantHeight !== null ? ` ($y = ${resultantHeight}$ m)` : ''}`,
                  `$${isActive ? 'P_a' : 'P_p'} = ${resultantForce}$ kN/m${resultantHeight !== null ? ` ($y = ${resultantHeight}$ m)` : ''}`
                )}
              />
            </span>
          }
          footer={
            <div className="app-surface-subtle border-x-0 border-b-0 px-3 py-1.5 sm:px-4 flex flex-wrap items-center justify-between gap-2">
              <div
                  role="group"
                  aria-label={t('表示する土圧モード', 'Earth pressure mode')}
                  className="inline-flex rounded-lg border border-[var(--border-control)] overflow-hidden text-xs"
                >
                  <button
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => setMode('active')}
                    className={`px-2.5 py-1 font-semibold cursor-pointer ${
                      isActive ? 'bg-blue-700 text-white' : 'app-surface border-0'
                    }`}
                  >
                    <MathText text={t('主働土圧 $P_a$', 'Active $P_a$')} />
                  </button>
                  <button
                    type="button"
                    aria-pressed={!isActive}
                    onClick={() => setMode('passive')}
                    className={`px-2.5 py-1 font-semibold cursor-pointer border-l border-[var(--border-control)] ${
                      !isActive ? 'bg-teal-700 text-white' : 'app-surface border-y-0 border-r-0'
                    }`}
                  >
                    <MathText text={t('受働土圧 $P_p$', 'Passive $P_p$')} />
                  </button>
                </div>
            </div>
          }
        >
          <svg
              viewBox="0 0 560 288"
              className="w-full h-auto block select-none"
              role="img"
              aria-label={t(
                `高さ ${inputs.height} m の擁壁背面のランキン${isActive ? '主働' : '受働'}土圧分布図。合力 ${resultantForce} kN/m${resultantHeight !== null ? `、壁底からの作用高さ ${resultantHeight} m` : '（全高引張域）'}。`,
                `Rankine ${isActive ? 'active' : 'passive'} earth pressure diagram behind a ${inputs.height} m wall. Resultant ${resultantForce} kN/m${resultantHeight !== null ? ` at height ${resultantHeight} m above base` : ' (full-height tension zone)'}.`
              )}
            >
              <defs>
                <DraftingDefs idPrefix={svgUid} />
                <marker
                  id={arrowAmberId}
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="5"
                  markerHeight="5"
                  orient="auto"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--diagram-amber)" />
                </marker>
                <marker
                  id={arrowResultId}
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--diagram-red)" />
                </marker>
              </defs>

              {/* 背面土パターン */}
              <rect
                x="150"
                y={wallTopY}
                width="370"
                height={wallBotY - wallTopY}
                fill={`url(#${draftIds.soilDots})`}
              />
              {/* 擁壁基礎下の地盤ハッチング */}
              <rect
                x="70"
                y={wallBotY}
                width="450"
                height="12"
                fill={`url(#${draftIds.hatchGround})`}
              />
              {/* 地盤面 */}
              <line
                x1="150"
                y1={wallTopY}
                x2="520"
                y2={wallTopY}
                stroke="currentColor"
                strokeOpacity="0.72"
                strokeWidth="2"
              />
              {/* 上載荷重矢印 */}
              {inputs.q > 0 &&
                [200, 250, 300, 350, 400].map((x) => (
                  <line
                    key={x}
                    x1={x}
                    y1="26"
                    x2={x}
                    y2={wallTopY - 5}
                    stroke="var(--diagram-amber)"
                    strokeWidth="1.8"
                    markerEnd={`url(#${arrowAmberId})`}
                  />
                ))}
              {inputs.q > 0 && (
                <text
                  x="300"
                  y="19"
                  textAnchor="middle"
                  stroke="var(--diagram-halo)"
                  strokeWidth="3.5"
                  strokeLinejoin="round"
                  paintOrder="stroke"
                  className="text-xs font-semibold fill-[var(--diagram-amber)] font-num"
                >
                  {t(`上載荷重 q = ${inputs.q} kPa`, `Surcharge q = ${inputs.q} kPa`)}
                </text>
              )}

              {/* 擁壁本体（コンクリートハッチング） */}
              <polygon
                points={`120,${wallTopY} 150,${wallTopY} 150,${wallBotY} 95,${wallBotY}`}
                fill={`url(#${draftIds.hatchConcrete})`}
                stroke="currentColor"
                strokeOpacity="0.78"
                strokeWidth="2"
              />

              {/* 引張亀裂深さ z0（主働モードのみ） */}
              {isActive && res.tensionCrackDepth > 0 && (
                <>
                  <line
                    x1="150"
                    y1={wallTopY + z0Px}
                    x2="350"
                    y2={wallTopY + z0Px}
                    stroke="var(--diagram-red)"
                    strokeDasharray="4 3"
                    strokeWidth="1.5"
                  />
                  <SvgMathText
                    x={res.isFullHeightTension || z0Px >= 18 ? 158 : 356}
                    y={
                      res.isFullHeightTension
                        ? wallBotY + 18
                        : z0Px >= 18
                          ? wallTopY + z0Px - 6
                          : wallTopY + z0Px + 12
                    }
                    textAnchor="start"
                    paintOrder="stroke"
                    stroke="var(--diagram-halo)"
                    strokeWidth="3.5"
                    className="text-xs font-semibold fill-[var(--diagram-red)] font-num"
                    text={
                      res.isFullHeightTension
                        ? t(
                            `全高引張域 (理論 z_0 = ${res.theoreticalTensionCrackDepth} m ≥ H)`,
                            `Full tension zone (z_0 = ${res.theoreticalTensionCrackDepth} m ≥ H)`
                          )
                        : t(
                            `引張亀裂 z_0 = ${res.tensionCrackDepth} m`,
                            `Tension crack z_0 = ${res.tensionCrackDepth} m`
                          )
                    }
                  />
                </>
              )}

              {/* 土圧分布（正圧領域） */}
              {!(isActive && res.isFullHeightTension) ? (
                <g>
                  <polygon
                    points={`150,${wallTopY + z0Px} ${150 + topWidth},${wallTopY + z0Px} ${
                      150 + botWidth
                    },${wallBotY} 150,${wallBotY}`}
                    fill={diagramFill}
                    stroke={diagramStroke}
                    strokeWidth="2"
                  />
                  {topWidth > 0 && (
                    <SvgMathText
                      x={158 + topWidth}
                      y={wallTopY + z0Px + 17}
                      paintOrder="stroke"
                      stroke="var(--diagram-halo)"
                      strokeWidth="3.5"
                      className="text-xs font-semibold font-num"
                      style={{ fill: diagramStroke }}
                      text={`${isActive ? 'p_a(0)' : 'p_p(0)'} = ${isActive ? res.paTop : res.ppTop} kPa`}
                    />
                  )}
                  <SvgMathText
                    x={154 + botWidth}
                    y={wallBotY + 18}
                    paintOrder="stroke"
                    stroke="var(--diagram-halo)"
                    strokeWidth="3.5"
                    className="text-xs font-bold font-num"
                    style={{ fill: diagramStroke }}
                    text={`${isActive ? 'p_a(H)' : 'p_p(H)'} = ${isActive ? res.paBottom : res.ppBottom} kPa`}
                  />
                </g>
              ) : (
                <SvgMathText
                  x="275"
                  y={(wallTopY + wallBotY) / 2}
                  textAnchor="middle"
                  paintOrder="stroke"
                  stroke="var(--diagram-halo)"
                  strokeWidth="4"
                  className="text-xs font-bold fill-[var(--diagram-red)]"
                  text={t(
                    '粘着力により全高で p_a(z) ≤ 0（自立可能域・P_a = 0 kN/m）',
                    'p_a(z) ≤ 0 over full height (Self-standing, P_a = 0 kN/m)'
                  )}
                />
              )}

              {/* 合力ベクトルと作用位置高さ y_a / y_p */}
              {resultantY !== null && resultantHeight !== null && (
                <g>
                  <line
                    x1={Math.max(245, 150 + botWidth + 40)}
                    y1={resultantY}
                    x2="155"
                    y2={resultantY}
                    stroke="var(--diagram-red)"
                    strokeWidth="2.5"
                    markerEnd={`url(#${arrowResultId})`}
                  />
                  <SvgMathText
                    x={Math.max(250, 150 + botWidth + 46)}
                    y={resultantY + 4}
                    paintOrder="stroke"
                    stroke="var(--diagram-halo)"
                    strokeWidth="3.5"
                    className="text-xs font-bold fill-[var(--diagram-red)] font-num"
                    text={`${isActive ? 'P_a' : 'P_p'} = ${resultantForce} kN/m`}
                  />
                  <line
                    x1="150"
                    y1={wallBotY}
                    x2="72"
                    y2={wallBotY}
                    stroke="var(--diagram-muted)"
                    strokeDasharray="2 2"
                    strokeWidth="1"
                  />
                  <line
                    x1="150"
                    y1={resultantY}
                    x2="72"
                    y2={resultantY}
                    stroke="var(--diagram-red)"
                    strokeDasharray="2 2"
                    strokeWidth="1"
                  />
                  <line
                    x1="80"
                    y1={resultantY}
                    x2="80"
                    y2={wallBotY}
                    stroke="var(--diagram-red)"
                    strokeWidth="1.5"
                  />
                  <SvgMathText
                    x="74"
                    y={(resultantY + wallBotY) / 2 + 4}
                    textAnchor="end"
                    paintOrder="stroke"
                    stroke="var(--diagram-halo)"
                    strokeWidth="3.5"
                    className="text-[11px] font-bold fill-[var(--diagram-red)] font-num"
                    text={`${isActive ? 'y_a' : 'y_p'} = ${resultantHeight} m`}
                  />
                </g>
              )}

              {/* 擁壁高さ H 寸法線・ラベル */}
              <g stroke="var(--diagram-muted)" strokeWidth="1">
                <line x1="2" y1={wallTopY} x2="2" y2={wallBotY} />
                <line x1="-2" y1={wallTopY} x2="6" y2={wallTopY} />
                <line x1="-2" y1={wallBotY} x2="6" y2={wallBotY} />
              </g>
              <text
                x="56"
                y={wallTopY + 26}
                textAnchor="middle"
                stroke="var(--diagram-halo)"
                strokeWidth="3.5"
                strokeLinejoin="round"
                paintOrder="stroke"
                className="text-xs font-semibold fill-current font-num"
              >
                H = {inputs.height} m
              </text>
            </svg>
        </SimulatorStageCard>

        <aside className="simulator-controls app-surface rounded-xl p-3 sm:p-4 space-y-2.5 sm:space-y-4">
          <h2 className="text-sm font-bold border-b border-[var(--border-subtle)] pb-2">
            {t('擁壁・背面土パラメータ', 'Wall & Backfill Parameters')}
          </h2>
          <div className="space-y-1.5">
            <p className="text-xs font-semibold app-text-muted">
              {t('典型ケース（ワンクリック読込）', 'Typical Presets (1-Click Load)')}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {RANKINE_PRESETS.map((preset) => {
                const isActive =
                  inputs.height === preset.inputs.height &&
                  inputs.gamma === preset.inputs.gamma &&
                  inputs.phi === preset.inputs.phi &&
                  inputs.c === preset.inputs.c &&
                  inputs.q === preset.inputs.q &&
                  (!preset.mode || mode === preset.mode);
                return (
                  <button
                    key={preset.label}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => {
                      setInputs(preset.inputs);
                      if (preset.mode) setMode(preset.mode);
                    }}
                    className={`interactive-btn rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer border ${
                      isActive
                        ? 'bg-blue-700 text-white border-blue-800 dark:bg-blue-600 dark:border-blue-500'
                        : 'app-surface-subtle border-transparent'
                    }`}
                  >
                    <MathText text={isEn ? preset.labelEn : preset.label} />
                  </button>
                );
              })}
              </div>
            </div>
            <SliderInput
              label={t('擁壁高さ', 'Wall Height')}
              symbol="H"
              symbolTex="H"
              unit="m"
              value={inputs.height}
              min={1}
              max={12}
              step={0.5}
              onChange={(v) => setInputs((p) => ({ ...p, height: v }))}
            />
            <SliderInput
              label={t('単位体積重量', 'Soil Unit Weight')}
              symbol="γ"
              symbolTex="\gamma"
              unit="kN/m³"
              value={inputs.gamma}
              min={14}
              max={22}
              step={0.5}
              onChange={(v) => setInputs((p) => ({ ...p, gamma: v }))}
            />
            <SliderInput
              label={t('内部摩擦角', 'Friction Angle')}
              symbol="φ"
              symbolTex="\phi"
              unit="°"
              value={inputs.phi}
              min={0}
              max={45}
              step={1}
              onChange={(v) => setInputs((p) => ({ ...p, phi: v }))}
            />
            <SliderInput
              label={t('粘着力', 'Cohesion')}
              symbol="c"
              symbolTex="c"
              unit="kPa"
              value={inputs.c}
              min={0}
              max={40}
              step={1}
              onChange={(v) => setInputs((p) => ({ ...p, c: v }))}
            />
            <SliderInput
              label={t('地表面上載荷重', 'Surface Surcharge')}
              symbol="q"
              symbolTex="q"
              unit="kPa"
              value={inputs.q}
              min={0}
              max={50}
              step={2}
              onChange={(v) => setInputs((p) => ({ ...p, q: v }))}
            />
        </aside>

        <div className="simulator-details space-y-4 sm:space-y-6">
            <details className="app-surface rounded-xl px-4 py-2 text-xs group">
              <summary className="diagram-summary flex items-center justify-between cursor-pointer font-semibold app-text-muted py-1 list-none">
                <span>
                  {t('数値一覧', 'Numerical summary')}
                </span>
                <ChevronDown className="h-3.5 w-3.5 transition-transform duration-150 group-open:rotate-180" aria-hidden="true" />
              </summary>
              <dl className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-2 pb-1 font-num">
                <div><dt className="app-text-muted"><MathText text={t('土圧係数 $K_a / K_p$', 'Coeff. $K_a / K_p$')} /></dt><dd className="font-bold">{res.ka} / {res.kp}</dd></div>
                <div><dt className="app-text-muted"><MathText text={t('主働土圧強度 $p_a(0) / p_a(H)$', 'Active $p_a(0) / p_a(H)$')} /></dt><dd className="font-bold">{res.paTop} / {res.paBottom} kPa</dd></div>
                <div><dt className="app-text-muted"><MathText text={t('引張亀裂深さ $z_0$', 'Tension Crack $z_0$')} /></dt><dd className="font-bold">{res.tensionCrackDepth} m ({t('理論', 'theor.')} {res.theoreticalTensionCrackDepth} m)</dd></div>
                <div><dt className="app-text-muted"><MathText text={t('主働合力 $P_a / y_a$', 'Active $P_a / y_a$')} /></dt><dd className="font-bold">{res.totalActiveForce} kN/m / {res.activeForceHeight !== null ? `${res.activeForceHeight} m` : '—'}</dd></div>
                <div><dt className="app-text-muted"><MathText text={t('受働土圧強度 $p_p(0) / p_p(H)$', 'Passive $p_p(0) / p_p(H)$')} /></dt><dd className="font-bold">{res.ppTop} / {res.ppBottom} kPa</dd></div>
                <div><dt className="app-text-muted"><MathText text={t('受働合力 $P_p / y_p$', 'Passive $P_p / y_p$')} /></dt><dd className="font-bold">{res.totalPassiveForce} kN/m / {res.passiveForceHeight} m</dd></div>
              </dl>
            </details>

          <section className="@container app-surface rounded-sm overflow-hidden">
            <div className="app-surface-subtle px-3 sm:px-4 py-2">
              <h2 className="text-sm font-semibold">
                {t('途中計算', 'Step-by-step calculation')}
              </h2>
            </div>
            <ResultSummaryStrip
              items={[
                { label: '$K_a$', value: `${res.ka}` },
                { label: '$K_p$', value: `${res.kp}` },
                {
                  label: '$P_a$',
                  value:
                    res.activeForceHeight !== null
                      ? `${res.totalActiveForce} kN/m ($y_a=${res.activeForceHeight}$ m)`
                      : '0 kN/m',
                  tone: 'accent',
                },
                { label: '$P_p$', value: `${res.totalPassiveForce} kN/m ($y_p=${res.passiveForceHeight}$ m)` },
              ]}
            />
            {isActive && res.isFullHeightTension && (
              <p
                role="status"
                className="mx-3 mt-2 sm:mx-4 rounded-sm border border-[var(--border-subtle)] bg-[color-mix(in_oklab,var(--diagram-amber),transparent_92%)] px-3 py-1.5 text-xs leading-relaxed"
              >
                <MathText
                  text={t(
                    `理論上の引張亀裂深さ $z_0 = ${res.theoreticalTensionCrackDepth}$ m が壁高 $H = ${inputs.height}$ m を超えるため、主働土圧の計算値は全高で負となり $P_a = 0$ kN/m（理論上は自立可能）になります。実務設計では亀裂への雨水浸入による水圧や最低土圧係数等を別途考慮します。`,
                    `Theoretical tension crack depth $z_0 = ${res.theoreticalTensionCrackDepth}$ m exceeds wall height $H = ${inputs.height}$ m, so active pressure is negative over the full height and $P_a = 0$ kN/m (theoretically self-standing). In practice, check crack water pressure and minimum earth pressure requirements.`
                  )}
                />
              </p>
            )}
            <div className="p-3 sm:p-4 grid grid-cols-1 @2xl:grid-cols-2 gap-3 text-sm">
              <div className="app-surface-subtle rounded-sm p-3 space-y-1 min-w-0">
                <h3 className="text-xs font-semibold app-text-muted">
                  {t('1. 主働・受働土圧係数', '1. Active & Passive Coefficients')}
                </h3>
                <MathFormula
                  wrap
                  math={`K_a = \\tan^2\\left(45^\\circ - \\frac{${inputs.phi}^\\circ}{2}\\right) = ${res.ka}`}
                />
                <MathFormula
                  wrap
                  math={`K_p = \\tan^2\\left(45^\\circ + \\frac{${inputs.phi}^\\circ}{2}\\right) = ${res.kp}`}
                />
              </div>
              <div className="app-surface-subtle rounded-sm p-3 space-y-1 min-w-0">
                <h3 className="text-xs font-semibold app-text-muted">
                  {t('2. 土圧強度・合力・作用高さ', '2. Pressures, Resultants & Line of Action')}
                </h3>
                <MathFormula
                  wrap
                  math={`p_a(H) = (${inputs.q} + ${inputs.gamma}\\times${inputs.height})K_a - 2(${inputs.c})\\sqrt{K_a} = ${res.paBottom}\\text{ kPa}`}
                />
                <MathFormula
                  wrap
                  math={
                    res.activeForceHeight !== null
                      ? `P_a = ${res.totalActiveForce}\\text{ kN/m}\\ (y_a = ${res.activeForceHeight}\\text{ m})`
                      : `P_a = 0\\text{ kN/m}\\ (z_{0,\\text{th}} = ${res.theoreticalTensionCrackDepth}\\text{ m} \\ge H)`
                  }
                />
                <MathFormula
                  wrap
                  math={`P_p = ${res.totalPassiveForce}\\text{ kN/m}\\ (y_p = ${res.passiveForceHeight}\\text{ m})`}
                />
              </div>
            </div>
          </section>
        </div>
      </div>

            <ChapterExercisePanel
              chapterTitle={t('ランキン土圧（主働・受働土圧）', 'Rankine Earth Pressure (Active & Passive)')}
              heading={t(
                `演習問題（全${exercises.length}問）`,
                `Practice problems (${exercises.length} questions)`
              )}
              progressLabel={t('演習達成', 'Exercises')}
              exercises={exercises}
              parametricTemplates={parametricTemplates}
              completedIds={completedExerciseIds}
              onToggleDone={onToggleExerciseDone}
              onMarkDone={onMarkExerciseDone}
            />
          </div>
        )}
      </UnitTabsProvider>
    </div>
  );
};

export default RankineEarthModule;

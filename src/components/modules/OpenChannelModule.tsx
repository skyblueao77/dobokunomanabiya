import React, { useCallback, useMemo, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import type { StandardUnitModuleProps } from '../../data/unitRegistry';
import { getSubjectMeta, getSubjectName } from '../../data/curriculum';
import {
  calculateOpenChannelFlow,
  formatFlowRegime,
  type ChannelInputs,
} from '../../utils/civilPhysics';
import { buildRoutePath } from '../../utils/router';
import { readLocationClampedParam, useUnitQuerySync } from '../../utils/unitQueryParams';
import { useI18n } from '../../utils/i18n';
import { scrollToTopSafe } from '../../utils/mediaQuery';
import { SliderInput } from '../SliderInput';
import { MathFormula } from '../MathFormula';
import { MathText } from '../MathText';
import { UnitHeaderShell } from '../UnitHeaderShell';
import { UnitAssumptionsCard } from '../UnitAssumptionsCard';
import { ResultSummaryStrip, UnitTabsProvider } from '../UnitTabs';
import { StandaloneIntroCard } from '../StandaloneIntroCard';
import { SimulatorStageCard } from '../SimulatorStageCard';
import { ChapterExercisePanel } from '../continuum/ChapterExercisePanel';
import { HydraulicsNavStrip } from '../hydraulics/HydraulicsNavStrip';
import { buildOpenChannelExercises, buildOpenChannelParametricTemplates } from './openChannelExercises';

const DEFAULT_CHANNEL: ChannelInputs = {
  bottomWidth: 2.0,
  depth: 1.0,
  sideSlope: 1.0,
  slopeRatio: 0.001,
  roughness: 0.015,
};

const CHANNEL_PRESETS: { label: string; labelEn: string; inputs: ChannelInputs }[] = [
  {
    label: 'コンクリート長方形（常流）',
    labelEn: 'Concrete Rect. (Subcritical)',
    inputs: { bottomWidth: 2.0, depth: 1.0, sideSlope: 0, slopeRatio: 0.001, roughness: 0.015 },
  },
  {
    label: '急勾配水路（射流）',
    labelEn: 'Steep Chute (Supercritical)',
    inputs: { bottomWidth: 1.5, depth: 0.6, sideSlope: 0, slopeRatio: 0.015, roughness: 0.013 },
  },
  {
    label: '河川台形断面（1:2）',
    labelEn: 'Trapezoidal Canal (1:2)',
    inputs: { bottomWidth: 3.0, depth: 1.5, sideSlope: 2.0, slopeRatio: 0.0005, roughness: 0.025 },
  },
];

function parseInitialChannelInputs(): ChannelInputs {
  try {
    return {
      bottomWidth: readLocationClampedParam('B', DEFAULT_CHANNEL.bottomWidth, 0.5, 6),
      depth: readLocationClampedParam('h', DEFAULT_CHANNEL.depth, 0.2, 3),
      sideSlope: readLocationClampedParam('m', DEFAULT_CHANNEL.sideSlope, 0, 2.5),
      slopeRatio: readLocationClampedParam('I', DEFAULT_CHANNEL.slopeRatio, 0.0005, 0.02),
      roughness: readLocationClampedParam('n', DEFAULT_CHANNEL.roughness, 0.01, 0.04),
    };
  } catch {
    return DEFAULT_CHANNEL;
  }
}

export const OpenChannelModule: React.FC<StandardUnitModuleProps> = ({
  unitId,
  isCompleted,
  onToggleUnitComplete,
  completedExerciseIds,
  onToggleExerciseDone,
  onMarkExerciseDone,
  onBackToPortal,
  onNavigateUnit,
  onOpenFeedback,
}) => {
  const { locale, isEn, t } = useI18n();
  const unitPath = buildRoutePath('open-channel-flow', 'all', '', locale);
  const [inputs, setInputs] = useState<ChannelInputs>(() => parseInitialChannelInputs());
  const res = useMemo(() => calculateOpenChannelFlow(inputs), [inputs]);
  const regimeLabel = formatFlowRegime(res.regimeCode, locale);

  const isDefault =
    inputs.bottomWidth === DEFAULT_CHANNEL.bottomWidth &&
    inputs.depth === DEFAULT_CHANNEL.depth &&
    inputs.sideSlope === DEFAULT_CHANNEL.sideSlope &&
    inputs.slopeRatio === DEFAULT_CHANNEL.slopeRatio &&
    inputs.roughness === DEFAULT_CHANNEL.roughness;
  useUnitQuerySync(
    unitPath,
    isDefault
      ? null
      : {
          B: String(inputs.bottomWidth),
          h: String(inputs.depth),
          m: String(inputs.sideSlope),
          I: String(inputs.slopeRatio),
          n: String(inputs.roughness),
        }
  );

  const applyPresetAndScroll = useCallback((preset: ChannelInputs) => {
    setInputs(preset);
    scrollToTopSafe();
  }, []);

  const exercises = useMemo(
    () => buildOpenChannelExercises(applyPresetAndScroll, t),
    [applyPresetAndScroll, t]
  );
  const parametricTemplates = useMemo(
    () => buildOpenChannelParametricTemplates(applyPresetAndScroll, t),
    [applyPresetAndScroll, t]
  );

  const svgW = 480;
  const svgH = 250;
  const cx = svgW / 2;
  const bottomY = 200;
  const maxDrawW = svgW - 64;
  const maxDrawH = 148;

  const wallHeightM = Math.max(inputs.depth * 1.25, inputs.depth + 0.35, 1.2);
  const totalTopWallM = inputs.bottomWidth + 2 * inputs.sideSlope * wallHeightM;
  const scale = Math.min(maxDrawW / Math.max(totalTopWallM, 1), maxDrawH / wallHeightM);

  const bPx = inputs.bottomWidth * scale;
  const hPx = inputs.depth * scale;
  const sidePx = inputs.sideSlope * inputs.depth * scale;
  const wallH = wallHeightM * scale;
  const wallSide = inputs.sideSlope * wallHeightM * scale;
  const waterSurfaceY = bottomY - hPx;
  const labelFitsInsideWater = hPx >= 28;

  const regimeBadgeClass =
    res.regime === '射流 (Supercritical)'
      ? 'bg-red-500/15 text-red-800 dark:text-red-300 border-red-500/35'
      : res.regime === '限界流 (Critical)'
        ? 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/40'
        : 'bg-blue-500/15 text-blue-800 dark:text-blue-300 border-blue-500/30';
  const regimeDotColor =
    res.regime === '射流 (Supercritical)'
      ? 'var(--diagram-red)'
      : res.regime === '限界流 (Critical)'
        ? 'var(--diagram-amber)'
        : 'var(--diagram-blue)';

  return (
    <div className="space-y-6">
      <UnitHeaderShell
        unitId={unitId}
        subjectTheme="hydraulics"
        subjectName={getSubjectName(getSubjectMeta('hydraulics'), locale)}
        title={t('水理学｜開水路等流・マニングの公式', "Hydraulics | Uniform Open-Channel Flow & Manning's Formula")}
        description={
          <MathText
            text={t(
              '台形・長方形断面の通水断面積 $A$、潤辺 $P$、径深 $R$、平均流速 $v$、流量 $Q$、フルード数 $Fr$ をリアルタイム計算します（$g = 9.80665$ m/s²、下り勾配 $I > 0$）。',
              "Compute flow area $A$, wetted perimeter $P$, hydraulic radius $R$, Manning mean velocity $v$, discharge $Q$, and Froude number $Fr$ ($g = 9.80665\\text{ m/s}^2$, downward slope $I > 0$)."
            )}
          />
        }
        isCompleted={isCompleted}
        onToggleUnitComplete={onToggleUnitComplete}
        onBackToPortal={onBackToPortal}
        onResetDefaults={() => setInputs(DEFAULT_CHANNEL)}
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
                  '開水路の等流流速は、勾配 $I$ の平方根・径深 $R$ の2/3乗に比例し、粗度係数 $n$ が大きいほど遅くなる。',
                  'Uniform open-channel velocity scales with $I^{1/2}$ and $R^{2/3}$, decreasing as Manning roughness $n$ increases.'
                )}
                conventionLabel={t('水理学：g=9.80665 · 下り勾配 I>0', 'Hydraulics: g=9.80665 · Slope I>0')}
                points={[
                  t(
                    'マニングの公式 $v = \\frac{1}{n} R^{2/3} I^{1/2}$ は、重力による下り駆動力と壁面摩擦抵抗がつり合う「等流」の流速を表す。',
                    "Manning's formula $v = \\frac{1}{n} R^{2/3} I^{1/2}$ gives steady uniform velocity where downslope gravity balances wall friction."
                  ),
                  t(
                    '径深 $R = A / P$ は「断面積 ÷ 潤辺」。同じ面積なら水に接する壁面が短い（円や幅・水深比が最適な台形）ほど流れやすい。',
                    'Hydraulic radius $R = A/P$ measures flow efficiency: less wetted perimeter for the same area means higher velocity.'
                  ),
                  t(
                    'フルード数 $Fr = v/\\sqrt{g D_h}$ が $1$ 未満なら常流（穏やか）、$1$ を超えると射流（速く浅い）。',
                    'Froude number $Fr < 1$ indicates subcritical (tranquil) flow; $Fr > 1$ indicates supercritical (rapid) flow.'
                  ),
                ]}
                fieldTitle={t('河川護岸・排水側溝・農業用水路の断面設計', 'Drainage Ditches, Canals & River Channels')}
                fieldConnection={t(
                  '道路の U 字側溝・雨水管渠・農業用水路の通水能力（設計流量 $Q$ を安全に流せる水深か）はマニング式で決まる。コンクリート護岸（$n \\approx 0.013$）と植生河道（$n \\approx 0.035$）で流速・必要断面が大きく変わる。',
                  'Design capacity of roadside ditches, storm culverts, and irrigation canals is checked with Manning’s formula. Roughness $n$ shifts markedly between concrete linings ($n \\approx 0.013$) and vegetated channels ($n \\approx 0.035$), governing required channel size.'
                )}
              />
              <UnitAssumptionsCard unitId={unitId} subjectTheme="hydraulics" defaultOpen />
            </div>

            <div data-unit-tab-section="sim" className="simulator-grid simulator-workspace">
        <SimulatorStageCard
          title={
            <h2 className="text-xs sm:text-sm font-semibold">
              {t('水路横断面図', 'Channel cross section')}
            </h2>
          }
          statusBadge={
            <span
              className={`inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-bold px-2.5 py-0.5 rounded-sm border ${regimeBadgeClass}`}
            >
              <span
                className="h-2 w-2 rounded-full shrink-0"
                style={{ backgroundColor: regimeDotColor }}
                aria-hidden="true"
              />
              <MathText text={`${regimeLabel} ($Fr = ${res.froudeNumber}$)`} />
            </span>
          }
        >
          <svg
              viewBox={`0 0 ${svgW} ${svgH}`}
              className="w-full h-auto block select-none"
              role="img"
              aria-label={t(
                `底幅 ${inputs.bottomWidth} m、水深 ${inputs.depth} m、法面勾配 1:${inputs.sideSlope} の開水路断面。通水断面積 A=${res.area} m²、平均流速 v=${res.velocity} m/s、流量 Q=${res.discharge} m³/s、${res.regime}（Fr=${res.froudeNumber}）。`,
                `Open channel cross section (B=${inputs.bottomWidth} m, h=${inputs.depth} m, slope 1:${inputs.sideSlope}). Area A=${res.area} m², velocity v=${res.velocity} m/s, discharge Q=${res.discharge} m³/s, ${regimeLabel} (Fr=${res.froudeNumber}).`
              )}
            >
              {/* 水域 */}
              <polygon
                points={`${cx - bPx / 2 - sidePx},${waterSurfaceY} ${cx + bPx / 2 + sidePx},${waterSurfaceY} ${cx + bPx / 2},${bottomY} ${cx - bPx / 2},${bottomY}`}
                fill="var(--diagram-blue-fill)"
                stroke="var(--diagram-blue)"
                strokeWidth="2"
              />
              {/* 水面マーク（▽） */}
              <polygon
                points={`${cx},${waterSurfaceY} ${cx - 5},${waterSurfaceY - 7} ${cx + 5},${waterSurfaceY - 7}`}
                fill="none"
                stroke="var(--diagram-blue)"
                strokeWidth="1.5"
              />
              {/* 水路枠 */}
              <polyline
                points={`${cx - bPx / 2 - wallSide},${bottomY - wallH} ${cx - bPx / 2},${bottomY} ${
                  cx + bPx / 2
                },${bottomY} ${cx + bPx / 2 + wallSide},${bottomY - wallH}`}
                fill="none"
                stroke="currentColor"
                strokeWidth="3"
              />
              {/* 水面幅 T 寸法線 */}
              <line
                x1={cx - bPx / 2 - sidePx}
                y1={Math.max(24, waterSurfaceY - 16)}
                x2={cx + bPx / 2 + sidePx}
                y2={Math.max(24, waterSurfaceY - 16)}
                stroke="var(--diagram-muted)"
                strokeDasharray="3 3"
                strokeWidth="1"
              />
              <text
                x={cx}
                y={Math.max(18, waterSurfaceY - 21)}
                textAnchor="middle"
                paintOrder="stroke"
                stroke="var(--diagram-halo)"
                strokeWidth={3.5}
                className="text-xs font-semibold fill-[var(--diagram-muted)] font-num"
              >
                {t(
                  `水面幅 T = ${res.topWidth} m${inputs.sideSlope > 0 ? `（法面 1:${inputs.sideSlope}）` : '（長方形）'}`,
                  `Top width T = ${res.topWidth} m (${inputs.sideSlope > 0 ? `side 1:${inputs.sideSlope}` : 'rectangular'})`
                )}
              </text>
              {/* 底幅 B ラベル */}
              <text
                x={cx}
                y={bottomY + 22}
                textAnchor="middle"
                className="text-xs font-bold fill-current font-num"
              >
                {t(
                  `底幅 B = ${inputs.bottomWidth} m ／ 潤辺 P = ${res.wettedPerimeter} m`,
                  `Bottom B = ${inputs.bottomWidth} m / Wetted P = ${res.wettedPerimeter} m`
                )}
              </text>
              {/* 水深・断面積ラベル */}
              <text
                x={cx}
                y={labelFitsInsideWater ? bottomY - hPx / 2 + 4 : bottomY + 40}
                textAnchor="middle"
                paintOrder="stroke"
                stroke="var(--diagram-halo)"
                strokeWidth={3.5}
                className="text-xs font-bold fill-[var(--diagram-blue)] font-num"
              >
                h = {inputs.depth} m (A = {res.area} m²)
              </text>
            </svg>
        </SimulatorStageCard>

        <aside className="simulator-controls app-surface rounded-xl p-3 sm:p-4 space-y-2.5 sm:space-y-4">
          <h2 className="text-sm font-bold border-b border-[var(--border-subtle)] pb-2">
            {t('水路断面・水理定数', 'Channel Geometry & Hydraulic Parameters')}
          </h2>
          <div className="space-y-1.5">
            <p className="text-xs font-semibold app-text-muted">
              {t('典型ケース（ワンクリック読込）', 'Typical Presets (1-Click Load)')}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {CHANNEL_PRESETS.map((preset) => {
                const isActive =
                  inputs.bottomWidth === preset.inputs.bottomWidth &&
                  inputs.depth === preset.inputs.depth &&
                  inputs.sideSlope === preset.inputs.sideSlope &&
                  inputs.slopeRatio === preset.inputs.slopeRatio &&
                  inputs.roughness === preset.inputs.roughness;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => setInputs(preset.inputs)}
                    className={`interactive-btn rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer border ${
                      isActive
                        ? 'bg-blue-700 text-white border-blue-800 dark:bg-blue-600 dark:border-blue-500'
                        : 'app-surface-subtle border-transparent'
                    }`}
                  >
                    {isEn ? preset.labelEn : preset.label}
                  </button>
                );
              })}
            </div>
          </div>
          <SliderInput
            label={t('底幅', 'Bottom Width')}
            symbol="B"
            symbolTex="B"
            unit="m"
            value={inputs.bottomWidth}
            min={0.5}
            max={6}
            step={0.1}
            onChange={(v) => setInputs((p) => ({ ...p, bottomWidth: v }))}
          />
          <SliderInput
            label={t('水深', 'Flow Depth')}
            symbol="h"
            symbolTex="h"
            unit="m"
            value={inputs.depth}
            min={0.2}
            max={3}
            step={0.05}
            onChange={(v) => setInputs((p) => ({ ...p, depth: v }))}
          />
          <SliderInput
            label={t('法面勾配 (1:m)', 'Side Slope (1V:mH)')}
            symbol="m"
            symbolTex="m"
            unit="-"
            value={inputs.sideSlope}
            min={0}
            max={2.5}
            step={0.25}
            onChange={(v) => setInputs((p) => ({ ...p, sideSlope: v }))}
          />
          <SliderInput
            label={t('水路勾配', 'Downward Bed Slope')}
            symbol="I"
            symbolTex="I"
            unit="-"
            value={inputs.slopeRatio}
            min={0.0005}
            max={0.02}
            step={0.0005}
            onChange={(v) => setInputs((p) => ({ ...p, slopeRatio: v }))}
          />
          <SliderInput
            label={t('粗度係数', "Manning's Roughness")}
            symbol="n"
            symbolTex="n"
            unit="-"
            value={inputs.roughness}
            min={0.01}
            max={0.04}
            step={0.001}
            onChange={(v) => setInputs((p) => ({ ...p, roughness: v }))}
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
                <div><dt className="app-text-muted"><MathText text={t('通水断面積 $A$', 'Flow Area $A$')} /></dt><dd className="font-bold">{res.area} m²</dd></div>
                <div><dt className="app-text-muted"><MathText text={t('潤辺 $P$', 'Wetted Perimeter $P$')} /></dt><dd className="font-bold">{res.wettedPerimeter} m</dd></div>
                <div><dt className="app-text-muted"><MathText text={t('径深 $R = A/P$', 'Hydraulic Radius $R$')} /></dt><dd className="font-bold">{res.hydraulicRadius} m</dd></div>
                <div><dt className="app-text-muted"><MathText text={t('水面幅 $T$', 'Top Width $T$')} /></dt><dd className="font-bold">{res.topWidth} m</dd></div>
                <div><dt className="app-text-muted"><MathText text={t('平均流速 $v$ / 流量 $Q$', 'Velocity $v$ / Discharge $Q$')} /></dt><dd className="font-bold">{res.velocity} m/s / {res.discharge} m³/s</dd></div>
                <div><dt className="app-text-muted"><MathText text={t('フルード数 $Fr$', 'Froude Number $Fr$')} /></dt><dd className="font-bold">{res.froudeNumber} ({regimeLabel})</dd></div>
              </dl>
            </details>

          <section className="app-surface rounded-sm overflow-hidden">
            <div className="app-surface-subtle px-3 sm:px-4 py-2">
              <h2 className="text-sm font-semibold">
                {t('途中計算', "Step-by-step calculation")}
              </h2>
            </div>
            <ResultSummaryStrip
              items={[
                { label: '$Q$', value: `${res.discharge} m³/s`, tone: 'accent' },
                { label: '$v$', value: `${res.velocity} m/s` },
                { label: '$R$', value: `${res.hydraulicRadius} m` },
                { label: '$Fr$', value: `${res.froudeNumber}` },
                { label: t('流況', 'Regime'), value: regimeLabel },
              ]}
            />
            <div className="@container p-3 sm:p-4">
              <div className="grid grid-cols-1 @2xl:grid-cols-2 gap-3 text-sm">
                <div className="app-surface-subtle rounded-sm p-3 space-y-1 min-w-0">
                  <h3 className="text-xs font-semibold app-text-muted">
                    <MathText text={t('1. 断面諸量（$A, P, R$）', '1. Section Properties ($A, P, R$)')} />
                  </h3>
                  <MathFormula
                    wrap
                    math={`\\begin{aligned} A &= (B + mh)h \\\\ &= (${inputs.bottomWidth} + ${inputs.sideSlope}\\times${inputs.depth})\\times${inputs.depth} = ${res.area}\\text{ m}^2 \\end{aligned}`}
                  />
                  <MathFormula
                    wrap
                    math={`P = B + 2h\\sqrt{1+m^2} = ${res.wettedPerimeter}\\text{ m}`}
                  />
                  <MathFormula
                    wrap
                    math={`R = \\frac{A}{P} = ${res.hydraulicRadius}\\text{ m}`}
                  />
                </div>
                <div className="app-surface-subtle rounded-sm p-3 space-y-1 min-w-0">
                  <h3 className="text-xs font-semibold app-text-muted">
                    {t('2. 平均流速・流量・フルード数', '2. Mean Velocity, Discharge & Froude Number')}
                  </h3>
                  <MathFormula
                    wrap
                    math={`\\begin{aligned} v &= \\frac{1}{n}R^{2/3}I^{1/2} \\\\ &= \\frac{1}{${inputs.roughness}}(${res.hydraulicRadius})^{2/3}(${inputs.slopeRatio})^{1/2} = ${res.velocity}\\text{ m/s} \\end{aligned}`}
                  />
                  <MathFormula
                    wrap
                    math={`Q = A \\cdot v = ${res.discharge}\\text{ m}^3/\\text{s}`}
                  />
                  <MathFormula
                    wrap
                    math={`Fr = \\frac{v}{\\sqrt{g(A/T)}} = ${res.froudeNumber}`}
                  />
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>

            <ChapterExercisePanel
              chapterTitle={t('開水路等流・マニングの公式', "Uniform Open-Channel Flow & Manning's Formula")}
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
      <HydraulicsNavStrip currentUnitId={unitId} onNavigateUnit={onNavigateUnit} />
    </div>
  );
};

export default OpenChannelModule;

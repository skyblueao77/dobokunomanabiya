import React, { useEffect, useMemo, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import type { StandardUnitModuleProps } from '../../data/unitRegistry';
import {
  calculateOpenChannelFlow,
  formatFlowRegime,
  type ChannelInputs,
} from '../../utils/civilPhysics';
import {
  buildRoutePath,
  getSearchParamFromLocation,
  normalizePathname,
} from '../../utils/router';
import { useI18n } from '../../utils/i18n';
import { SliderInput } from '../SliderInput';
import { MathFormula } from '../MathFormula';
import { MathText } from '../MathText';
import { UnitHeaderShell } from '../UnitHeaderShell';
import {
  ChapterExercisePanel,
  type ContinuumExercise,
} from '../continuum/ChapterExercisePanel';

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
    const num = (key: string, fallback: number) => {
      const val = getSearchParamFromLocation(key);
      if (val === null) return fallback;
      const parsed = Number(val);
      return Number.isFinite(parsed) ? parsed : fallback;
    };
    return {
      bottomWidth: Math.max(0.5, Math.min(6, num('B', DEFAULT_CHANNEL.bottomWidth))),
      depth: Math.max(0.2, Math.min(3, num('h', DEFAULT_CHANNEL.depth))),
      sideSlope: Math.max(0, Math.min(2.5, num('m', DEFAULT_CHANNEL.sideSlope))),
      slopeRatio: Math.max(0.0005, Math.min(0.02, num('I', DEFAULT_CHANNEL.slopeRatio))),
      roughness: Math.max(0.01, Math.min(0.04, num('n', DEFAULT_CHANNEL.roughness))),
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
  onOpenFeedback,
}) => {
  const { locale, isEn, t } = useI18n();
  const unitPath = buildRoutePath('open-channel-flow', 'all', '', locale);
  const [inputs, setInputs] = useState<ChannelInputs>(() => parseInitialChannelInputs());
  const res = useMemo(() => calculateOpenChannelFlow(inputs), [inputs]);
  const regimeLabel = formatFlowRegime(res.regimeCode, locale);

  useEffect(() => {
    if (normalizePathname(window.location.pathname) !== unitPath) {
      return;
    }
    const isDefault =
      inputs.bottomWidth === DEFAULT_CHANNEL.bottomWidth &&
      inputs.depth === DEFAULT_CHANNEL.depth &&
      inputs.sideSlope === DEFAULT_CHANNEL.sideSlope &&
      inputs.slopeRatio === DEFAULT_CHANNEL.slopeRatio &&
      inputs.roughness === DEFAULT_CHANNEL.roughness;
    if (isDefault) {
      if (window.location.pathname + window.location.search !== unitPath) {
        window.history.replaceState(null, '', unitPath);
      }
      return;
    }
    const params = new URLSearchParams({
      B: String(inputs.bottomWidth),
      h: String(inputs.depth),
      m: String(inputs.sideSlope),
      I: String(inputs.slopeRatio),
      n: String(inputs.roughness),
    });
    const nextUrl = `${unitPath}?${params.toString()}`;
    if (window.location.pathname + window.location.search !== nextUrl) {
      window.history.replaceState(null, '', nextUrl);
    }
  }, [inputs, unitPath]);

  const applyPresetAndScroll = (preset: ChannelInputs) => {
    setInputs(preset);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const exercises = useMemo<ContinuumExercise[]>(
    () => [
      {
        id: 'channel-q1',
        category: t('長方形断面の径深', 'Hydraulic Radius (Rectangular)'),
        title: t(
          '問1：長方形開水路の径深 $R$ を求める',
          'Q1: Hydraulic Radius $R$ of a Rectangular Channel'
        ),
        statement: t(
          '底幅 $B = 2.0$ m、水深 $h = 1.0$ m の長方形開水路（法面勾配 $m = 0$）において、径深 $R = A / P$（m）を求めよ。',
          'For a rectangular open channel of bottom width $B = 2.0$ m and depth $h = 1.0$ m ($m = 0$), compute the hydraulic radius $R = A / P$ (m).'
        ),
        kind: 'numeric',
        expectedValue: 0.5,
        tolerance: 0.02,
        unit: 'm',
        inputHint: t('例: 0.8', 'e.g. 0.8'),
        hint: t(
          '長方形断面では通水断面積 $A = B \\cdot h$、潤辺 $P = B + 2h$ です。',
          'For a rectangular section, flow area $A = B \\cdot h$ and wetted perimeter $P = B + 2h$.'
        ),
        steps: [
          {
            label: t(
              '通水断面積 $A$ と潤辺 $P$ を求める',
              'Compute flow area $A$ and wetted perimeter $P$'
            ),
            math: 'A = B \\cdot h = 2.0 \\times 1.0 = 2.0\\text{ m}^2,\\quad P = B + 2h = 2.0 + 2(1.0) = 4.0\\text{ m}',
          },
          {
            label: t('径深 $R = A / P$ を計算する', 'Compute hydraulic radius $R = A / P$'),
            math: 'R = \\frac{A}{P} = \\frac{2.0}{4.0} = 0.50\\text{ m}',
          },
        ],
        answerSummary: '$R = 0.50$ m',
        onApplyPreset: () =>
          applyPresetAndScroll({
            bottomWidth: 2.0,
            depth: 1.0,
            sideSlope: 0,
            slopeRatio: 0.001,
            roughness: 0.015,
          }),
      },
      {
        id: 'channel-q2',
        category: t('台形断面の通水断面積', 'Trapezoidal Flow Area'),
        title: t(
          '問2：台形開水路の通水断面積 $A$ を求める',
          'Q2: Flow Area $A$ of a Trapezoidal Channel'
        ),
        statement: t(
          '底幅 $B = 2.0$ m、水深 $h = 1.0$ m、法面勾配 $1:m$（$m = 1.0$）の台形開水路において、通水断面積 $A$（m²）を求めよ。',
          'For a trapezoidal open channel with bottom width $B = 2.0$ m, depth $h = 1.0$ m, and side slope $1:m$ ($m = 1.0$), compute the cross-sectional flow area $A$ (m²).'
        ),
        kind: 'numeric',
        expectedValue: 3.0,
        tolerance: 0.05,
        unit: 'm²',
        inputHint: t('例: 4.5', 'e.g. 4.5'),
        hint: t(
          '台形断面の上底（水面幅）は $T = B + 2mh$ なので、$A = (B + mh)h$ で求められます。',
          'With top width $T = B + 2mh$, the trapezoidal area is $A = (B + mh)h$.'
        ),
        steps: [
          {
            label: t(
              '台形断面の面積公式に代入する',
              'Substitute into the trapezoidal area formula'
            ),
            math: 'A = (B + mh)h = (2.0 + 1.0 \\times 1.0) \\times 1.0 = 3.0\\text{ m}^2',
          },
        ],
        answerSummary: '$A = 3.0$ m²',
        onApplyPreset: () =>
          applyPresetAndScroll({
            bottomWidth: 2.0,
            depth: 1.0,
            sideSlope: 1.0,
            slopeRatio: 0.001,
            roughness: 0.015,
          }),
      },
      {
        id: 'channel-q3',
        category: t('フルード数と流況判定', 'Froude Number & Flow Regime'),
        title: t(
          '問3：急勾配水路における流況（常流／限界流／射流）の判定',
          'Q3: Flow Regime Classification in a Steep Channel'
        ),
        statement: t(
          '底幅 $B = 1.5$ m、水深 $h = 0.6$ m の長方形水路（$m = 0$）で、水路勾配 $I = 0.015$、粗度係数 $n = 0.013$ の等流が生じている。フルード数 $Fr$ に基づく流況として正しいものを選べ。',
          'Uniform flow occurs in a rectangular channel ($B = 1.5$ m, $h = 0.6$ m, $m = 0$) with downward bed slope $I = 0.015$ and Manning roughness $n = 0.013$. Select the correct Froude flow regime.'
        ),
        kind: 'choice',
        choices: [
          {
            id: 'sub',
            label: t(
              '常流（$Fr < 1$）：流速が波速より遅く、下流の影響が上流へ伝わる',
              'Subcritical ($Fr < 1$): flow slower than wave celerity; downstream controls upstream'
            ),
          },
          {
            id: 'crit',
            label: t(
              '限界流（$Fr \\approx 1$）：比エネルギーが最小となる遷移状態',
              'Critical ($Fr \\approx 1$): transitional state minimizing specific energy'
            ),
          },
          {
            id: 'super',
            label: t(
              '射流（$Fr > 1$）：流速が波速より速く、上流側が流れを支配する',
              'Supercritical ($Fr > 1$): flow faster than wave celerity; upstream controls flow'
            ),
          },
        ],
        correctChoiceId: 'super',
        hint: t(
          '$R = 0.9 / 2.7 = 1/3$ m より $v \\approx 4.53$ m/s、波速 $\\sqrt{gh} \\approx 2.43$ m/s なので $Fr$ を比較してみましょう。',
          '$R = 0.9 / 2.7 = 1/3$ m yields $v \\approx 4.53$ m/s, while gravity wave speed $\\sqrt{gh} \\approx 2.43$ m/s; compare the ratio $Fr$.'
        ),
        steps: [
          {
            label: t(
              'マニングの公式から平均流速 $v$ を求める',
              "Compute mean velocity $v$ from Manning's formula"
            ),
            math: 'R = \\frac{1.5 \\times 0.6}{1.5 + 1.2} = 0.33\\text{ m},\\quad v = \\frac{1}{0.013}R^{2/3}(0.015)^{1/2} \\approx 4.53\\text{ m/s}',
          },
          {
            label: t('フルード数 $Fr$ を算出して判定する', 'Compute Froude number $Fr$'),
            math: t(
              'Fr = \\frac{4.53}{\\sqrt{9.81 \\times 0.6}} \\approx 1.87 > 1 \\implies \\text{射流 (Supercritical)}',
              'Fr = \\frac{4.53}{\\sqrt{9.81 \\times 0.6}} \\approx 1.87 > 1 \\implies \\text{Supercritical}'
            ),
          },
        ],
        answerSummary: t('射流（$Fr \\approx 1.87 > 1$）', 'Supercritical ($Fr \\approx 1.87 > 1$)'),
        onApplyPreset: () =>
          applyPresetAndScroll({
            bottomWidth: 1.5,
            depth: 0.6,
            sideSlope: 0,
            slopeRatio: 0.015,
            roughness: 0.013,
          }),
      },
    ],
    [t]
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
        subjectName={t('水理学', 'Hydraulics')}
        title={t('水理学｜開水路等流・マニングの公式', "Hydraulics | Uniform Open-Channel Flow & Manning's Formula")}
        description={
          <MathText
            text={t(
              '台形・長方形断面の通水断面積 $A$、潤辺 $P$、径深 $R$、平均流速 $v$、流量 $Q$、フルード数 $Fr$ をリアルタイム計算します。',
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

      <div className="simulator-grid grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
        <aside className="simulator-controls lg:col-span-4 app-surface rounded-xl p-4 space-y-4">
          <h2 className="text-sm font-bold border-b border-[var(--border-subtle)] pb-2">
            {t('水路断面・水理定数', 'Channel Geometry & Hydraulic Parameters')}
          </h2>
          <div className="space-y-1.5">
            <p className="text-xs font-semibold app-text-muted">
              {t('典型ケース（ワンクリック読込）', 'Typical Presets (1-Click Load)')}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {CHANNEL_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => setInputs(preset.inputs)}
                  className="interactive-btn app-surface-subtle rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer"
                >
                  {isEn ? preset.labelEn : preset.label}
                </button>
              ))}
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

        <div className="lg:col-span-8 space-y-6">
          <div className="app-surface rounded-xl overflow-hidden">
            <div className="app-surface-subtle border-x-0 border-t-0 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold">
                {t('水路横断面図（自動縮尺）', 'Channel Cross Section (Auto-Scaled)')}
              </h2>
              <span
                className={`inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-0.5 rounded-full border ${regimeBadgeClass}`}
              >
                <span
                  className="h-2 w-2 rounded-full shrink-0"
                  style={{ backgroundColor: regimeDotColor }}
                  aria-hidden="true"
                />
                <MathText text={`${regimeLabel} ($Fr = ${res.froudeNumber}$)`} />
              </span>
            </div>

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
                className="text-xs font-semibold fill-[var(--diagram-muted)] font-mono-num"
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
                className="text-xs font-bold fill-current font-mono-num"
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
                className="text-xs font-bold fill-[var(--diagram-blue)] font-mono-num"
              >
                h = {inputs.depth} m (A = {res.area} m²)
              </text>
            </svg>

            <details className="border-t border-[var(--border-subtle)] px-4 py-2 text-xs group">
              <summary className="diagram-summary flex items-center justify-between cursor-pointer font-semibold app-text-muted py-1 list-none">
                <span>
                  {t(
                    '図解の数値サマリー（スクリーンリーダー・検算用）',
                    'Numerical Summary (Screen Reader & Verification)'
                  )}
                </span>
                <ChevronDown className="h-3.5 w-3.5 transition-transform duration-150 group-open:rotate-180" aria-hidden="true" />
              </summary>
              <dl className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-2 pb-1 font-mono-num">
                <div><dt className="app-text-muted"><MathText text={t('通水断面積 $A$', 'Flow Area $A$')} /></dt><dd className="font-bold">{res.area} m²</dd></div>
                <div><dt className="app-text-muted"><MathText text={t('潤辺 $P$', 'Wetted Perimeter $P$')} /></dt><dd className="font-bold">{res.wettedPerimeter} m</dd></div>
                <div><dt className="app-text-muted"><MathText text={t('径深 $R = A/P$', 'Hydraulic Radius $R$')} /></dt><dd className="font-bold">{res.hydraulicRadius} m</dd></div>
                <div><dt className="app-text-muted"><MathText text={t('水面幅 $T$', 'Top Width $T$')} /></dt><dd className="font-bold">{res.topWidth} m</dd></div>
                <div><dt className="app-text-muted"><MathText text={t('平均流速 $v$ / 流量 $Q$', 'Velocity $v$ / Discharge $Q$')} /></dt><dd className="font-bold">{res.velocity} m/s / {res.discharge} m³/s</dd></div>
                <div><dt className="app-text-muted"><MathText text={t('フルード数 $Fr$', 'Froude Number $Fr$')} /></dt><dd className="font-bold">{res.froudeNumber} ({regimeLabel})</dd></div>
              </dl>
            </details>
          </div>

          <section className="app-surface rounded-xl p-4 space-y-3">
            <h2 className="text-sm font-semibold">
              {t('途中計算ステップ（マニングの公式と流況）', "Step-by-Step Calculation (Manning's Formula & Regime)")}
            </h2>
            <div className="@container grid grid-cols-1 @2xl:grid-cols-2 gap-3 text-sm">
              <div className="app-surface-subtle rounded-lg p-3 space-y-1 min-w-0">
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
              <div className="app-surface-subtle rounded-lg p-3 space-y-1 min-w-0">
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
          </section>
        </div>
      </div>

      <ChapterExercisePanel
        chapterTitle={t('開水路等流・マニングの公式', "Uniform Open-Channel Flow & Manning's Formula")}
        heading={t('テスト対策・オリジナル演習問題（全3問）', 'Practice Problems (3 Questions)')}
        progressLabel={t('演習達成', 'Exercises')}
        exercises={exercises}
        completedIds={completedExerciseIds}
        onToggleDone={onToggleExerciseDone}
        onMarkDone={onMarkExerciseDone}
      />
    </div>
  );
};

export default OpenChannelModule;

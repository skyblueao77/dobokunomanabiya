import React, { useCallback, useMemo, useState } from 'react';
import { ChevronDown, RotateCcw } from 'lucide-react';
import {
  computeGvfDirectStep,
  type GvfComputationInputs,
  type GvfStopReason,
} from '../../../utils/hydraulicsGvfPhysics';
import { useI18n } from '../../../utils/i18n';
import { scrollToTopSafe } from '../../../utils/mediaQuery';
import { roundTo } from '../../../utils/parametricEngine';
import { getSearchParamFromLocation } from '../../../utils/router';
import { readClampedSearchParam } from '../../../utils/unitQueryParams';
import { SliderInput } from '../../SliderInput';
import { CopyShareButton } from '../../CopyShareButton';
import { MathFormula } from '../../MathFormula';
import { MathText } from '../../MathText';
import { SvgMathText } from '../../svg/SvgMathText';
import { ChapterExercisePanel } from '../../continuum/ChapterExercisePanel';
import {
  buildGvfCh3Exercises,
  buildGvfCh3ParametricTemplates,
} from './gvfCh3Exercises';
import type { StandardChapterProps } from '../../CourseModuleShell';

const DEFAULT_GVF: GvfComputationInputs = {
  discharge: 6,
  width: 3,
  roughness: 0.015,
  bedSlope: 0.001,
  boundaryDepth: 1.8,
  reachLength: 300,
};

function parseNum(key: string, fallback: number, min: number, max: number): number {
  const raw = getSearchParamFromLocation(key);
  const params = new URLSearchParams();
  if (raw !== null) params.set(key, raw);
  return readClampedSearchParam(params, key, fallback, min, max, { emptyAsFallback: true });
}

function readInitialInputs(): GvfComputationInputs {
  return {
    discharge: parseNum('Q', DEFAULT_GVF.discharge, 1, 25),
    width: parseNum('B', DEFAULT_GVF.width, 1, 10),
    roughness: parseNum('n', DEFAULT_GVF.roughness, 0.01, 0.05),
    bedSlope: parseNum('I0', DEFAULT_GVF.bedSlope, -0.005, 0.02),
    boundaryDepth: parseNum('hb', DEFAULT_GVF.boundaryDepth, 0.2, 3.5),
    reachLength: parseNum('L', DEFAULT_GVF.reachLength, 40, 1000),
  };
}

const PRESETS: { label: string; labelEn: string; inputs: GvfComputationInputs }[] = [
  { label: 'M1（堰背水）', labelEn: 'M1 (Weir Backwater)', inputs: DEFAULT_GVF },
  { label: 'M2（自由落下）', labelEn: 'M2 (Free Overfall)', inputs: { ...DEFAULT_GVF, boundaryDepth: 0.85, reachLength: 200 } },
  { label: 'S2（急勾配水路）', labelEn: 'S2 (Steep Chute)', inputs: { ...DEFAULT_GVF, bedSlope: 0.01, boundaryDepth: 0.68, reachLength: 120 } },
  { label: 'M3（ゲート流出）', labelEn: 'M3 (Sluice Gate)', inputs: { ...DEFAULT_GVF, boundaryDepth: 0.4, reachLength: 100 } },
];

export const GvfCh3Computation: React.FC<StandardChapterProps> = ({
  completedIds,
  onToggleDone,
  onMarkDone,
}) => {
  const { t, isEn } = useI18n();
  const [inputs, setInputs] = useState<GvfComputationInputs>(() => readInitialInputs());
  const res = useMemo(() => computeGvfDirectStep(inputs), [inputs]);

  const applyPreset = useCallback((next: GvfComputationInputs) => {
    setInputs(next);
    scrollToTopSafe();
  }, []);

  const exercises = useMemo(() => buildGvfCh3Exercises(applyPreset, t), [applyPreset, t]);
  const parametricTemplates = useMemo(
    () => buildGvfCh3ParametricTemplates(applyPreset, t),
    [applyPreset, t]
  );

  const shareUrl = useCallback(() => {
    if (typeof window === 'undefined') return '';
    const u = new URL(window.location.href);
    u.searchParams.set('Q', String(inputs.discharge));
    u.searchParams.set('B', String(inputs.width));
    u.searchParams.set('n', String(inputs.roughness));
    u.searchParams.set('I0', String(inputs.bedSlope));
    u.searchParams.set('hb', String(inputs.boundaryDepth));
    u.searchParams.set('L', String(inputs.reachLength));
    return u.toString();
  }, [inputs]);

  const stopLabel = (reason: GvfStopReason) => {
    switch (reason) {
      case 'reach-completed':
        return t('目標距離に到達', 'Reached target length');
      case 'normal-approached':
        return t('等流水深へ漸近', 'Approached normal depth');
      case 'critical-approached':
        return t('限界水深付近で停止', 'Stopped near critical depth');
      case 'critical-boundary':
        return t('境界水深が限界付近', 'Boundary depth near critical');
      case 'uniform-flow':
        return t('等流状態', 'Uniform flow');
      case 'min-depth-reached':
        return t('最小計算水深に到達', 'Reached minimum depth');
      case 'max-steps':
        return t('最大ステップ到達', 'Reached max steps');
    }
  };

  // Longitudinal SVG profile
  const svgW = 500;
  const svgH = 228;
  const padL = 52;
  const padR = 24;
  const padT = 30;
  const padB = 34;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;

  const totalL = Math.max(res.totalTrackedLength, 1);
  const allZ = res.stations.flatMap((s) => [
    s.bedZ,
    s.waterSurfaceZ,
    s.bedZ + res.classification.criticalDepth,
    ...(res.classification.normalDepth !== null ? [s.bedZ + res.classification.normalDepth] : []),
  ]);
  const minZ = Math.min(...allZ) - 0.15;
  const maxZ = Math.max(...allZ) + 0.25;
  const spanZ = Math.max(0.5, maxZ - minZ);

  const sx = (x: number) => padL + (x / totalL) * plotW;
  const sy = (z: number) => padT + plotH - ((z - minZ) / spanZ) * plotH;

  const bedPoints = res.stations.map((s) => `${sx(s.x)},${sy(s.bedZ)}`).join(' ');
  const wsPoints = res.stations.map((s) => `${sx(s.x)},${sy(s.waterSurfaceZ)}`).join(' ');
  const waterPoly = [
    ...res.stations.map((s) => `${sx(s.x)},${sy(s.waterSurfaceZ)}`),
    ...[...res.stations].reverse().map((s) => `${sx(s.x)},${sy(s.bedZ)}`),
  ].join(' ');
  const hcPoints = res.stations
    .map((s) => `${sx(s.x)},${sy(s.bedZ + res.classification.criticalDepth)}`)
    .join(' ');
  const h0Points =
    res.classification.normalDepth !== null
      ? res.stations
          .map((s) => `${sx(s.x)},${sy(s.bedZ + res.classification.normalDepth!)}`)
          .join(' ')
      : '';

  return (
    <div className="space-y-6">
      <section data-unit-tab-section="notes" className="app-surface rounded-xl p-4 sm:p-5 space-y-3">
        <h2 className="text-base sm:text-lg font-bold">
          {t('直接ステップ法（Direct Step Method）', 'Direct Step Method for Water-Surface Profiles')}
        </h2>
        <p className="text-xs sm:text-sm app-text-muted leading-relaxed">
          <MathText
            text={t(
              '断面変化が一様な水路では、水深を少しずつ変化させたときの比エネルギー差 $\\Delta E$ と平均摩擦勾配 $\\bar{I}_e$ から区間距離 $\\Delta x$ を直接求められます。数値安定性のため、常流（$Fr < 1$）は下流支配断面から上流へ、射流（$Fr > 1$）は上流支配断面から下流へ追跡します。',
              'In prismatic channels, step water depth incrementally and compute reach distance $\\Delta x$ directly from the specific-energy change $\\Delta E$ and mean friction slope $\\bar{I}_e$. March upstream from a downstream control in subcritical flow ($Fr < 1$), and downstream from an upstream control in supercritical flow ($Fr > 1$).'
            )}
          />
        </p>
        <div className="app-surface-subtle rounded-lg px-3 py-2 overflow-x-auto">
          <MathFormula
            wrap
            math="\Delta x = \frac{E_2 - E_1}{I_0 - \bar{I}_e}, \qquad \bar{I}_e = \frac{I_{e1} + I_{e2}}{2}"
          />
        </div>
      </section>
      <div className="simulator-grid grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
        <aside className="simulator-controls lg:col-span-4 app-surface rounded-xl p-4 space-y-4">
          <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2">
            <h2 className="text-sm font-bold">{t('直接ステップ計算条件', 'Direct-Step Parameters')}</h2>
            <div className="flex items-center gap-1.5">
              <CopyShareButton
                compact
                getTextToCopy={shareUrl}
                label={t('共有', 'Share')}
                ariaLabel={t('共有（計算条件のリンクをコピー）', 'Share (copy calculation parameters link)')}
              />
              <button
                type="button"
                onClick={() => setInputs(DEFAULT_GVF)}
                className="interactive-btn app-surface-subtle inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-medium cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                {t('初期値', 'Reset')}
              </button>
            </div>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => setInputs(p.inputs)}
                className="interactive-btn app-surface-subtle rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer"
              >
                {isEn ? p.labelEn : p.label}
              </button>
            ))}
          </div>
          <SliderInput label={t('流量', 'Discharge')} symbol="Q" symbolTex="Q" unit="m³/s" value={inputs.discharge} min={1} max={25} step={0.5} onChange={(v) => setInputs((p) => ({ ...p, discharge: v }))} />
          <SliderInput label={t('水路幅', 'Width')} symbol="B" symbolTex="B" unit="m" value={inputs.width} min={1} max={10} step={0.5} onChange={(v) => setInputs((p) => ({ ...p, width: v }))} />
          <SliderInput label={t('粗度係数', 'Roughness')} symbol="n" symbolTex="n" unit="-" value={inputs.roughness} min={0.01} max={0.05} step={0.001} onChange={(v) => setInputs((p) => ({ ...p, roughness: v }))} />
          <SliderInput label={t('水路床勾配', 'Bed Slope')} symbol="I0" symbolTex="I_0" unit="-" value={inputs.bedSlope} min={-0.005} max={0.02} step={0.0005} onChange={(v) => setInputs((p) => ({ ...p, bedSlope: v }))} />
          <SliderInput label={t('境界水深', 'Boundary Depth')} symbol="hb" symbolTex="h_b" unit="m" value={inputs.boundaryDepth} min={0.2} max={3.5} step={0.05} onChange={(v) => setInputs((p) => ({ ...p, boundaryDepth: v }))} />
          <SliderInput label={t('追跡距離', 'Reach Length')} symbol="L" symbolTex="L" unit="m" value={inputs.reachLength} min={40} max={1000} step={20} onChange={(v) => setInputs((p) => ({ ...p, reachLength: v }))} />
        </aside>

        <div className="lg:col-span-8 space-y-5">
          <div className="app-surface rounded-xl overflow-hidden">
            <div className="app-surface-subtle border-x-0 border-t-0 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold">
                {t('縦断水面プロファイル（直接ステップ法）', 'Longitudinal Water-Surface Profile (Direct Step)')}
              </h2>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center rounded-md bg-blue-500/15 border border-blue-500/35 px-2 py-0.5 text-xs font-bold text-blue-800 dark:text-blue-200">
                  {res.classification.profileType}
                </span>
                <span className="inline-flex items-center rounded-md app-surface px-2 py-0.5 text-xs font-semibold">
                  {stopLabel(res.stopReason)}
                </span>
              </div>
            </div>
            <div className="p-3">
              <svg
                viewBox={`0 0 ${svgW} ${svgH}`}
                className="w-full h-auto block select-none"
                role="img"
                aria-label={t(
                  `直接ステップ法の水面縦断図。水面形 ${res.classification.profileType}、追跡距離 ${roundTo(res.totalTrackedLength, 1)}m、停止理由 ${stopLabel(res.stopReason)}。`,
                  `Direct-step longitudinal water-surface profile. Type ${res.classification.profileType}, tracked length ${roundTo(res.totalTrackedLength, 1)} m, status: ${stopLabel(res.stopReason)}.`
                )}
              >
                {/* Water body */}
                {res.stations.length >= 2 && (
                  <polygon points={waterPoly} fill="var(--diagram-blue-fill)" />
                )}
                {/* Normal depth line */}
                {h0Points && res.stations.length >= 2 && (
                  <polyline points={h0Points} fill="none" stroke="var(--diagram-teal)" strokeWidth="1.5" strokeDasharray="6 4" />
                )}
                {/* Critical depth line */}
                {res.stations.length >= 2 && (
                  <polyline points={hcPoints} fill="none" stroke="var(--diagram-red)" strokeWidth="1.5" strokeDasharray="4 3" />
                )}
                {/* Water surface */}
                {res.stations.length >= 2 && (
                  <polyline points={wsPoints} fill="none" stroke="var(--diagram-blue)" strokeWidth="2.6" />
                )}
                {/* Channel bed */}
                {res.stations.length >= 2 && (
                  <polyline points={bedPoints} fill="none" stroke="currentColor" strokeWidth="2.6" />
                )}
                {/* Y axis */}
                <line x1={padL} y1={padT} x2={padL} y2={padT + plotH} stroke="currentColor" strokeOpacity="0.4" />
                <SvgMathText x={padL - 6} y={padT + 8} textAnchor="end" className="text-[10px] font-num fill-[var(--diagram-muted)]" text={`${roundTo(maxZ, 2)}`} />
                <SvgMathText x={padL - 6} y={padT + plotH} textAnchor="end" className="text-[10px] font-num fill-[var(--diagram-muted)]" text={`${roundTo(minZ, 2)}`} />
                {/* X axis */}
                <text x={padL} y={svgH - 12} className="text-[11px] font-num fill-[var(--diagram-muted)]">x = 0 m</text>
                <text x={svgW - padR} y={svgH - 12} textAnchor="end" className="text-[11px] font-num fill-[var(--diagram-muted)]">
                  x = {roundTo(res.totalTrackedLength, 1)} m
                </text>
                {/* Marching badge */}
                <text x={(padL + svgW - padR) / 2} y="17" textAnchor="middle" className="text-xs font-bold fill-current">
                  {res.marchDirection === 'upstream'
                    ? t('← 追跡方向：下流端から上流へ（常流）', '← Marching upstream from downstream control (subcritical)')
                    : t('→ 追跡方向：上流端から下流へ（射流）', '→ Marching downstream from upstream control (supercritical)')}
                </text>
              </svg>
            </div>
            <details className="border-t border-[var(--border-subtle)] px-4 py-2 text-xs group">
              <summary className="diagram-summary flex items-center justify-between cursor-pointer font-semibold app-text-muted py-1 list-none">
                <span>{t(`区間計算テーブル（${res.stations.length} 断面）`, `Station Computation Table (${res.stations.length} stations)`)}</span>
                <ChevronDown className="h-3.5 w-3.5 transition-transform duration-150 group-open:rotate-180" aria-hidden="true" />
              </summary>
              <div className="overflow-x-auto pt-2 max-h-64 overflow-y-auto">
                <table className="w-full text-left font-num border-collapse">
                  <caption className="visually-hidden">{t('直接ステップ法 断面別計算結果', 'Direct-step method station results')}</caption>
                  <thead>
                    <tr className="border-b border-[var(--border-subtle)]">
                      <th scope="col" className="py-1 pr-2">x (m)</th>
                      <th scope="col" className="py-1 pr-2">h (m)</th>
                      <th scope="col" className="py-1 pr-2">E (m)</th>
                      <th scope="col" className="py-1 pr-2"><MathText text="$I_e$" /></th>
                      <th scope="col" className="py-1">Fr</th>
                    </tr>
                  </thead>
                  <tbody>
                    {res.stations.map((s, idx) => (
                      <tr key={idx} className="border-b border-[var(--border-subtle)] last:border-b-0">
                        <th scope="row" className="py-1 pr-2 font-normal">{roundTo(s.x, 1)}</th>
                        <td className="py-1 pr-2 font-semibold">{roundTo(s.depth, 3)}</td>
                        <td className="py-1 pr-2">{roundTo(s.specificEnergy, 3)}</td>
                        <td className="py-1 pr-2">{s.frictionSlope.toFixed(5)}</td>
                        <td className="py-1">{roundTo(s.froude, 2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </details>
          </div>

          <section className="app-surface rounded-xl p-4 space-y-2.5">
            <h2 className="text-sm font-semibold">{t('直接ステップ法の更新式と基準水深', 'Direct-Step Formula & Reference Depths')}</h2>
            <MathFormula wrap math={`\\Delta x = \\frac{E_2 - E_1}{I_0 - \\bar{I}_e},\\quad \\bar{I}_e = \\frac{I_{e1} + I_{e2}}{2}`} />
            <p className="text-xs app-text-muted font-num">
              <MathText
                text={t(
                  `限界水深 $h_c = ${roundTo(res.classification.criticalDepth, 3)}$ m、等流水深 $h_0 = ${res.classification.normalDepth !== null ? `${roundTo(res.classification.normalDepth, 3)}$ m` : '\\text{なし}'}$、追跡距離 $${roundTo(res.totalTrackedLength, 1)}$ m`,
                  `Critical depth $h_c = ${roundTo(res.classification.criticalDepth, 3)}$ m, normal depth $h_0 = ${res.classification.normalDepth !== null ? `${roundTo(res.classification.normalDepth, 3)}$ m` : '\\text{none}'}$, tracked length $${roundTo(res.totalTrackedLength, 1)}$ m`
                )}
              />
            </p>
          </section>
        </div>
      </div>

      <ChapterExercisePanel
        chapterTitle={t('Ch.3 水面形計算（直接ステップ法）', 'Ch.3 Profile Computation (Direct Step)')}
        heading={t(`第3章 演習問題（全${exercises.length}問）`, `Ch.3 Practice Problems (${exercises.length} Questions)`)}
        progressLabel={t('演習達成', 'Exercises')}
        exercises={exercises}
        parametricTemplates={parametricTemplates}
        completedIds={completedIds}
        onToggleDone={onToggleDone}
        onMarkDone={onMarkDone}
      />
    </div>
  );
};

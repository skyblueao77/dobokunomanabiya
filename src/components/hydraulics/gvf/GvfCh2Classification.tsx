import React, { useCallback, useMemo, useState } from 'react';
import { ChevronDown, RotateCcw } from 'lucide-react';
import {
  classifyGvfProfile,
  type GvfClassificationInputs,
} from '../../../utils/hydraulicsGvfPhysics';
import { useI18n } from '../../../utils/i18n';
import { scrollToTopSafe } from '../../../utils/mediaQuery';
import { roundTo } from '../../../utils/parametricEngine';
import { SliderInput } from '../../SliderInput';
import { MathText } from '../../MathText';
import { SvgMathText } from '../../svg/SvgMathText';
import { ChapterExercisePanel } from '../../continuum/ChapterExercisePanel';
import {
  buildGvfCh2Exercises,
  buildGvfCh2ParametricTemplates,
} from './gvfCh2Exercises';
import type { StandardChapterProps } from '../../CourseModuleShell';

const DEFAULT_INPUTS: GvfClassificationInputs = {
  discharge: 6,
  width: 3,
  roughness: 0.015,
  bedSlope: 0.001,
  depth: 1.8,
};

const PROFILE_PRESETS: { label: string; inputs: GvfClassificationInputs }[] = [
  { label: 'M1', inputs: { ...DEFAULT_INPUTS, bedSlope: 0.001, depth: 1.8 } },
  { label: 'M2', inputs: { ...DEFAULT_INPUTS, bedSlope: 0.001, depth: 0.9 } },
  { label: 'M3', inputs: { ...DEFAULT_INPUTS, bedSlope: 0.001, depth: 0.45 } },
  { label: 'S1', inputs: { ...DEFAULT_INPUTS, bedSlope: 0.01, depth: 1.2 } },
  { label: 'S2', inputs: { ...DEFAULT_INPUTS, bedSlope: 0.01, depth: 0.65 } },
  { label: 'S3', inputs: { ...DEFAULT_INPUTS, bedSlope: 0.01, depth: 0.35 } },
  { label: 'H2', inputs: { ...DEFAULT_INPUTS, bedSlope: 0, depth: 1.2 } },
  { label: 'A2', inputs: { ...DEFAULT_INPUTS, bedSlope: -0.002, depth: 1.2 } },
];

export const GvfCh2Classification: React.FC<StandardChapterProps> = ({
  completedIds,
  onToggleDone,
  onMarkDone,
}) => {
  const { t } = useI18n();
  const [inputs, setInputs] = useState<GvfClassificationInputs>(DEFAULT_INPUTS);
  const res = useMemo(() => classifyGvfProfile(inputs), [inputs]);

  const applyPreset = useCallback((next: GvfClassificationInputs) => {
    setInputs(next);
    scrollToTopSafe();
  }, []);

  const exercises = useMemo(() => buildGvfCh2Exercises(applyPreset, t), [applyPreset, t]);
  const parametricTemplates = useMemo(
    () => buildGvfCh2ParametricTemplates(applyPreset, t),
    [applyPreset, t]
  );

  // Schematic zone diagram SVG
  const x0 = 56;
  const x1 = 412;
  const bedYLeft = res.slopeClass === 'A' ? 168 : res.slopeClass === 'H' ? 156 : res.slopeClass === 'S' ? 132 : 146;
  const bedYRight = res.slopeClass === 'A' ? 148 : res.slopeClass === 'H' ? 156 : res.slopeClass === 'S' ? 174 : 162;

  const hUpper = res.normalDepth !== null ? Math.max(res.normalDepth, res.criticalDepth) : res.criticalDepth;
  const hLower = res.normalDepth !== null ? Math.min(res.normalDepth, res.criticalDepth) : res.criticalDepth;
  const maxD = Math.max(inputs.depth, hUpper, 1.5) * 1.22;
  const plotH = 112;
  const dPx = (d: number) => Math.min(plotH, Math.max(6, (d / maxD) * plotH));

  const slopeTitle =
    res.slopeClass === 'M'
      ? t('緩勾配 (Mild: h0 > hc)', 'Mild Slope (M: h0 > hc)')
      : res.slopeClass === 'S'
        ? t('急勾配 (Steep: h0 < hc)', 'Steep Slope (S: h0 < hc)')
        : res.slopeClass === 'C'
          ? t('限界勾配 (Critical: h0 ≈ hc)', 'Critical Slope (C: h0 ≈ hc)')
          : res.slopeClass === 'H'
            ? t('水平水路 (Horizontal: I0 = 0)', 'Horizontal Slope (H: I0 = 0)')
            : t('逆勾配水路 (Adverse: I0 < 0)', 'Adverse Slope (A: I0 < 0)');

  const curvePath = (() => {
    const hL = res.isRising
      ? Math.max(0.15, inputs.depth - 0.16 * maxD)
      : Math.min(maxD * 0.96, inputs.depth + 0.16 * maxD);
    const hR = res.isRising
      ? Math.min(maxD * 0.96, inputs.depth + 0.16 * maxD)
      : Math.max(0.15, inputs.depth - 0.16 * maxD);
    const yL = bedYLeft - dPx(hL);
    const yR = bedYRight - dPx(hR);
    const yM = (yL + yR) / 2 + (res.isRising ? -6 : 6);
    return `M ${x0} ${yL} Q ${(x0 + x1) / 2} ${yM} ${x1} ${yR}`;
  })();

  const activeZoneText =
    res.profileType === 'uniform'
      ? t('等流 (h = h0)', 'Uniform Flow (h = h0)')
      : res.profileType === 'critical'
        ? t('限界水深付近 (h ≈ hc)', 'Near Critical (h ≈ hc)')
        : res.profileType.endsWith('1')
          ? t('第1領域 (Zone 1: h > h0, hc)', 'Zone 1 (h > h0, hc)')
          : res.profileType.endsWith('2')
            ? t('第2領域 (Zone 2: 中間域)', 'Zone 2 (intermediate)')
            : t('第3領域 (Zone 3: h < h0, hc)', 'Zone 3 (h < h0, hc)');

  return (
    <div className="space-y-6">
      <section data-unit-tab-section="notes" className="app-surface rounded-xl p-4 sm:p-5 space-y-3">
        <h2 className="text-base sm:text-lg font-bold">
          {t('水面形分類（M・S・C・H・A 型）', 'Water-Surface Profile Classification (M, S, C, H, A)')}
        </h2>
        <p className="text-xs sm:text-sm app-text-muted leading-relaxed">
          <MathText
            text={t(
              'まず河床勾配を等流水深 $h_0$ と限界水深 $h_c$ の大小関係から緩勾配（M: $h_0 > h_c$）、急勾配（S: $h_0 < h_c$）、限界勾配（C: $h_0 = h_c$）、水平（H: $I_0 = 0$）、逆勾配（A: $I_0 < 0$）に分け、次に現在水深 $h$ が属する領域（1: 両方より上、2: 間、3: 両方より下）で水面形を判定します。',
              'First classify the channel slope by comparing normal depth $h_0$ and critical depth $h_c$ into Mild (M), Steep (S), Critical (C), Horizontal (H: $I_0 = 0$), or Adverse (A: $I_0 < 0$). Then determine Zone 1 (above both), Zone 2 (between), or Zone 3 (below both) from water depth $h$.'
            )}
          />
        </p>
      </section>
      <div className="simulator-grid grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
        <aside className="simulator-controls lg:col-span-4 app-surface rounded-xl p-4 space-y-4">
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2">
            <h2 className="text-sm font-bold">{t('水面形分類チェッカー', 'Profile Classifier')}</h2>
            <button
              type="button"
              onClick={() => setInputs(DEFAULT_INPUTS)}
              className="interactive-btn app-surface-subtle inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-medium cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              {t('初期値', 'Reset')}
            </button>
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {PROFILE_PRESETS.map((p) => {
              const active = res.profileType === p.label;
              return (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => setInputs(p.inputs)}
                  className={`interactive-btn rounded-md px-2 py-1.5 text-xs font-bold cursor-pointer border ${
                    active
                      ? 'bg-blue-700 text-white border-blue-700'
                      : 'app-surface-subtle border-[var(--border-subtle)]'
                  }`}
                >
                  {p.label}
                </button>
              );
            })}
          </div>
          <SliderInput label={t('流量', 'Discharge')} symbol="Q" symbolTex="Q" unit="m³/s" value={inputs.discharge} min={1} max={25} step={0.5} onChange={(v) => setInputs((p) => ({ ...p, discharge: v }))} />
          <SliderInput label={t('水路幅', 'Channel Width')} symbol="B" symbolTex="B" unit="m" value={inputs.width} min={1} max={10} step={0.5} onChange={(v) => setInputs((p) => ({ ...p, width: v }))} />
          <SliderInput label={t('水路床勾配', 'Bed Slope')} symbol="I0" symbolTex="I_0" unit="-" value={inputs.bedSlope} min={-0.005} max={0.02} step={0.0005} onChange={(v) => setInputs((p) => ({ ...p, bedSlope: v }))} />
          <SliderInput label={t('水深', 'Depth')} symbol="h" symbolTex="h" unit="m" value={inputs.depth} min={0.2} max={3.0} step={0.05} onChange={(v) => setInputs((p) => ({ ...p, depth: v }))} />
          <p className="text-xs app-text-muted">
            <MathText text={`$h_{\\text{lower}} = ${roundTo(hLower, 2)}$ m / $h_{\\text{upper}} = ${roundTo(hUpper, 2)}$ m`} />
          </p>
        </aside>

        <div className="lg:col-span-8 space-y-5">
          <div className="app-surface rounded-xl overflow-hidden">
            <div className="app-surface-subtle border-x-0 border-t-0 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold">{slopeTitle}</h2>
              <span className="inline-flex items-center rounded-md bg-blue-500/15 border border-blue-500/35 px-2.5 py-0.5 text-xs font-bold text-blue-800 dark:text-blue-200">
                {res.profileType} · {activeZoneText}
              </span>
            </div>
            <div className="p-3">
              <svg
                viewBox="0 0 460 198"
                className="w-full h-auto block select-none"
                role="img"
                aria-label={t(
                  `水面形分類模式図。${slopeTitle}、現在の分類 ${res.profileType}（${activeZoneText}）。`,
                  `Water-surface profile schematic. ${slopeTitle}, current classification ${res.profileType} (${activeZoneText}).`
                )}
              >
                {/* Critical line */}
                <line
                  x1={x0}
                  y1={bedYLeft - dPx(res.criticalDepth)}
                  x2={x1}
                  y2={bedYRight - dPx(res.criticalDepth)}
                  stroke="var(--diagram-red)"
                  strokeWidth="1.6"
                  strokeDasharray="4 3"
                />
                <SvgMathText
                  x={x1 + 6}
                  y={bedYRight - dPx(res.criticalDepth) + 4}
                  className="text-[11px] font-num font-bold fill-[var(--diagram-red)]"
                  text="h_c"
                />
                {/* Normal line */}
                {res.normalDepth !== null && (
                  <>
                    <line
                      x1={x0}
                      y1={bedYLeft - dPx(res.normalDepth)}
                      x2={x1}
                      y2={bedYRight - dPx(res.normalDepth)}
                      stroke="var(--diagram-teal)"
                      strokeWidth="1.6"
                      strokeDasharray="6 4"
                    />
                    <SvgMathText
                      x={x1 + 6}
                      y={bedYRight - dPx(res.normalDepth) + 4}
                      className="text-[11px] font-num font-bold fill-[var(--diagram-teal)]"
                      text="h_0"
                    />
                  </>
                )}
                {/* Representative profile curve */}
                <path d={curvePath} fill="none" stroke="var(--diagram-blue)" strokeWidth="2.8" />
                {/* Bed */}
                <line x1={x0} y1={bedYLeft} x2={x1} y2={bedYRight} stroke="currentColor" strokeWidth="2.8" />
                <text x={x0} y="186" className="text-xs font-semibold fill-[var(--diagram-muted)]">
                  {t('上流', 'Upstream')}
                </text>
                <text x={x1} y="186" textAnchor="end" className="text-xs font-semibold fill-[var(--diagram-muted)]">
                  {t('下流', 'Downstream')}
                </text>
                <text x="234" y="24" textAnchor="middle" className="text-xs font-bold fill-[var(--diagram-blue)]">
                  {res.profileType}:{' '}
                  {res.marchDirection === 'upstream'
                    ? t('常流（下流→上流追跡）', 'Subcritical (march upstream)')
                    : t('射流（上流→下流追跡）', 'Supercritical (march downstream)')}
                </text>
              </svg>
            </div>
            <details className="border-t border-[var(--border-subtle)] px-4 py-2 text-xs group">
              <summary className="diagram-summary flex items-center justify-between cursor-pointer font-semibold app-text-muted py-1 list-none">
                <span>{t('水面形分類一覧表（M / S / C / H / A）', 'Profile Classification Matrix (M / S / C / H / A)')}</span>
                <ChevronDown className="h-3.5 w-3.5 transition-transform duration-150 group-open:rotate-180" aria-hidden="true" />
              </summary>
              <div className="overflow-x-auto pt-2">
                <table className="w-full text-left border-collapse">
                  <caption className="visually-hidden">{t('漸変流の水面形分類表', 'GVF profile classification matrix')}</caption>
                  <thead>
                    <tr className="border-b border-[var(--border-subtle)]">
                      <th scope="col" className="py-1 pr-2">{t('勾配区分', 'Slope')}</th>
                      <th scope="col" className="py-1 pr-2">{t('第1領域', 'Zone 1')}</th>
                      <th scope="col" className="py-1 pr-2">{t('第2領域', 'Zone 2')}</th>
                      <th scope="col" className="py-1">{t('第3領域', 'Zone 3')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-b border-[var(--border-subtle)]">
                      <th scope="row" className="py-1 pr-2 font-semibold">{t('緩勾配 (M)', 'Mild (M)')}</th>
                      <td>M1 ({t('せき上げ', 'rising')})</td>
                      <td>M2 ({t('低下', 'falling')})</td>
                      <td>M3 ({t('せき上げ', 'rising')})</td>
                    </tr>
                    <tr className="border-b border-[var(--border-subtle)]">
                      <th scope="row" className="py-1 pr-2 font-semibold">{t('急勾配 (S)', 'Steep (S)')}</th>
                      <td>S1 ({t('せき上げ', 'rising')})</td>
                      <td>S2 ({t('低下', 'falling')})</td>
                      <td>S3 ({t('せき上げ', 'rising')})</td>
                    </tr>
                    <tr className="border-b border-[var(--border-subtle)]">
                      <th scope="row" className="py-1 pr-2 font-semibold">{t('限界勾配 (C)', 'Critical (C)')}</th>
                      <td>C1 ({t('せき上げ', 'rising')})</td>
                      <td>—</td>
                      <td>C3 ({t('せき上げ', 'rising')})</td>
                    </tr>
                    <tr className="border-b border-[var(--border-subtle)]">
                      <th scope="row" className="py-1 pr-2 font-semibold">{t('水平 (H)', 'Horizontal (H)')}</th>
                      <td>—</td>
                      <td>H2 ({t('低下', 'falling')})</td>
                      <td>H3 ({t('せき上げ', 'rising')})</td>
                    </tr>
                    <tr>
                      <th scope="row" className="py-1 pr-2 font-semibold">{t('逆勾配 (A)', 'Adverse (A)')}</th>
                      <td>—</td>
                      <td>A2 ({t('低下', 'falling')})</td>
                      <td>A3 ({t('せき上げ', 'rising')})</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </details>
          </div>
        </div>
      </div>

      <ChapterExercisePanel
        chapterTitle={t('Ch.2 水面形の分類（M・S・C・H・A）', 'Ch.2 Water-Surface Profile Classification')}
        heading={t(`第2章 演習問題（全${exercises.length}問）`, `Ch.2 Practice Problems (${exercises.length} Questions)`)}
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

import React, { useCallback, useMemo, useState } from 'react';
import { ChevronDown, RotateCcw } from 'lucide-react';
import {
  calculateCompoundChannelFlow,
  type CompoundChannelInputs,
} from '../../../utils/hydraulicsCompoundPhysics';
import { useI18n } from '../../../utils/i18n';
import { scrollToTopSafe } from '../../../utils/mediaQuery';
import { roundTo } from '../../../utils/parametricEngine';
import { SliderInput } from '../../SliderInput';
import { MathFormula } from '../../MathFormula';
import { MathText } from '../../MathText';
import { SvgMathText } from '../../svg/SvgMathText';
import { ChapterExercisePanel } from '../../continuum/ChapterExercisePanel';
import {
  buildCompoundCh1Exercises,
  buildCompoundCh1ParametricTemplates,
} from './compoundCh1Exercises';
import type { StandardChapterProps } from '../../CourseModuleShell';

const DEFAULT_COMPOUND: CompoundChannelInputs = {
  mainWidth: 4,
  bankHeight: 1.5,
  floodWidthLeft: 6,
  floodWidthRight: 6,
  depth: 2.5,
  slope: 0.001,
  mainRoughness: 0.025,
  floodRoughness: 0.04,
};

const PRESETS: { label: string; labelEn: string; inputs: CompoundChannelInputs }[] = [
  { label: '越流・標準複断面', labelEn: 'Overbank (Standard)', inputs: DEFAULT_COMPOUND },
  { label: '低水路のみ（平水）', labelEn: 'In-Bank Only', inputs: { ...DEFAULT_COMPOUND, depth: 1.2 } },
  { label: '広大高水敷（植生密）', labelEn: 'Wide Vegetated Floodplain', inputs: { ...DEFAULT_COMPOUND, floodWidthLeft: 10, floodWidthRight: 10, floodRoughness: 0.06, depth: 2.2 } },
];

export const CompoundCh1Uniform: React.FC<StandardChapterProps> = ({
  completedIds,
  onToggleDone,
  onMarkDone,
}) => {
  const { t, isEn } = useI18n();
  const [inputs, setInputs] = useState<CompoundChannelInputs>(DEFAULT_COMPOUND);

  const res = useMemo(() => calculateCompoundChannelFlow(inputs), [inputs]);

  const applyPreset = useCallback((next: CompoundChannelInputs) => {
    setInputs(next);
    scrollToTopSafe();
  }, []);

  const exercises = useMemo(() => buildCompoundCh1Exercises(applyPreset, t), [applyPreset, t]);
  const parametricTemplates = useMemo(
    () => buildCompoundCh1ParametricTemplates(applyPreset, t),
    [applyPreset, t]
  );

  // Auto-scaled compound cross-section SVG
  const svgW = 480;
  const svgH = 225;
  const bedY = 185;
  const totalW = inputs.floodWidthLeft + inputs.mainWidth + inputs.floodWidthRight;
  const maxDrawH = 128;
  const maxDrawW = svgW - 60;
  const topDrawM = Math.max(inputs.depth * 1.2, inputs.bankHeight + 0.8, 2.5);
  const scale = Math.min(maxDrawW / Math.max(totalW, 1), maxDrawH / topDrawM);

  const startX = (svgW - totalW * scale) / 2;
  const xL1 = startX;
  const xL2 = xL1 + inputs.floodWidthLeft * scale;
  const xR1 = xL2 + inputs.mainWidth * scale;
  const xR2 = xR1 + inputs.floodWidthRight * scale;
  const bankTopY = bedY - inputs.bankHeight * scale;
  const waterY = bedY - inputs.depth * scale;
  const wallTopY = bedY - topDrawM * scale;

  return (
    <div className="space-y-6">
      <section data-unit-tab-section="notes" className="app-surface rounded-xl p-4 sm:p-5 space-y-3">
        <h2 className="text-base sm:text-lg font-bold">
          {t('複断面開水路の等流計算（分割断面法）', 'Uniform Flow in Compound Open Channels (Divided-Channel Method)')}
        </h2>
        <p className="text-xs sm:text-sm app-text-muted leading-relaxed">
          <MathText
            text={t(
              '低水路と高水敷で粗度係数や水深が大きく異なる場合、断面を分割して各副断面のマニング則流量を合算します。その際、低水路と高水敷の間の仮想鉛直境界面は水同士が接する面であるため、潤辺 $P_i$ には含めません。片側のみ高水敷がない場合は、壁側を水面高さ $h$ まで潤辺に加算します。',
              'When the main channel and floodplains differ significantly in depth or Manning roughness, split the cross-section and sum each sub-section discharge. Exclude imaginary vertical water-to-water dividing planes from each wetted perimeter $P_i$; on sides without a floodplain, include the full vertical wall up to water depth $h$.'
            )}
          />
        </p>
        <div className="app-surface-subtle rounded-lg px-3 py-2 overflow-x-auto">
          <MathFormula
            wrap
            math="Q = \sum_{i} \frac{1}{n_i} A_i R_i^{2/3} I^{1/2}, \qquad \alpha = \frac{\sum Q_i v_i^2}{Q V^2} \ge 1"
          />
        </div>
      </section>
      <div className="simulator-grid grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
        <aside className="simulator-controls lg:col-span-4 app-surface rounded-xl p-4 space-y-4">
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2">
            <h2 className="text-sm font-bold">{t('複断面ジオメトリ・粗度', 'Compound Section & Roughness')}</h2>
            <button
              type="button"
              onClick={() => setInputs(DEFAULT_COMPOUND)}
              className="interactive-btn app-surface-subtle inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-medium cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              {t('初期値', 'Reset')}
            </button>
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
          <SliderInput label={t('水深（低水路床基準）', 'Depth (from main bed)')} symbol="h" symbolTex="h" unit="m" value={inputs.depth} min={0.4} max={4.0} step={0.1} onChange={(v) => setInputs((p) => ({ ...p, depth: v }))} />
          <SliderInput label={t('低水路幅', 'Main Width')} symbol="B1" symbolTex="B_1" unit="m" value={inputs.mainWidth} min={2} max={10} step={0.5} onChange={(v) => setInputs((p) => ({ ...p, mainWidth: v }))} />
          <SliderInput label={t('河岸高', 'Bank Height')} symbol="hb" symbolTex="h_b" unit="m" value={inputs.bankHeight} min={0.5} max={3.0} step={0.1} onChange={(v) => setInputs((p) => ({ ...p, bankHeight: v }))} />
          <SliderInput label={t('高水敷幅（片側）', 'Floodplain Width (each)')} symbol="Bf" symbolTex="B_f" unit="m" value={inputs.floodWidthLeft} min={0} max={12} step={0.5} onChange={(v) => setInputs((p) => ({ ...p, floodWidthLeft: v, floodWidthRight: v }))} />
          <SliderInput label={t('低水路粗度', 'Main Roughness')} symbol="n1" symbolTex="n_1" unit="-" value={inputs.mainRoughness} min={0.012} max={0.05} step={0.001} onChange={(v) => setInputs((p) => ({ ...p, mainRoughness: v }))} />
          <SliderInput label={t('高水敷粗度', 'Floodplain Roughness')} symbol="n2" symbolTex="n_2" unit="-" value={inputs.floodRoughness} min={0.015} max={0.08} step={0.005} onChange={(v) => setInputs((p) => ({ ...p, floodRoughness: v }))} />
          <SliderInput label={t('水路勾配', 'Bed Slope')} symbol="I" symbolTex="I" unit="-" value={inputs.slope} min={0.0002} max={0.005} step={0.0002} onChange={(v) => setInputs((p) => ({ ...p, slope: v }))} />
        </aside>

        <div className="lg:col-span-8 space-y-5">
          <div className="app-surface rounded-xl overflow-hidden">
            <div className="app-surface-subtle border-x-0 border-t-0 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold">{t('複断面横断面図（領域分割・境界面破線）', 'Compound Cross Section (Divided Zones)')}</h2>
              <span className="text-xs font-num font-bold">
                Q = {roundTo(res.totalDischarge, 2)} m³/s (<MathText text={`$\\alpha = ${roundTo(res.alpha, 2)}$`} />)
              </span>
            </div>
            <div className="p-3">
              <svg
                viewBox={`0 0 ${svgW} ${svgH}`}
                className="w-full h-auto block select-none"
                role="img"
                aria-label={t(
                  `複断面開水路。全流量${roundTo(res.totalDischarge, 2)}m³/s、低水路${roundTo(res.main.sharePercent, 1)}%、高水敷${roundTo(res.floodSharePercent, 1)}%、エネルギー補正係数α=${roundTo(res.alpha, 2)}。`,
                  `Compound open channel. Total discharge ${roundTo(res.totalDischarge, 2)} m³/s, main channel ${roundTo(res.main.sharePercent, 1)}%, floodplains ${roundTo(res.floodSharePercent, 1)}%, Coriolis alpha=${roundTo(res.alpha, 2)}.`
                )}
              >
                {/* Floodplain water */}
                {res.isOverbank && (
                  <>
                    <rect x={xL1} y={waterY} width={xL2 - xL1} height={bankTopY - waterY} fill="var(--diagram-teal)" fillOpacity="0.22" />
                    <rect x={xR1} y={waterY} width={xR2 - xR1} height={bankTopY - waterY} fill="var(--diagram-teal)" fillOpacity="0.22" />
                  </>
                )}
                {/* Main channel water */}
                <rect x={xL2} y={waterY} width={xR1 - xL2} height={bedY - waterY} fill="var(--diagram-blue-fill)" />
                {/* Water surface line */}
                <line x1={res.isOverbank ? xL1 : xL2} y1={waterY} x2={res.isOverbank ? xR2 : xR1} y2={waterY} stroke="var(--diagram-blue)" strokeWidth="2.2" />
                {/* Imaginary vertical dividing interfaces (excluded from P_i) */}
                {res.isOverbank && (
                  <>
                    <line x1={xL2} y1={waterY} x2={xL2} y2={bankTopY} stroke="var(--diagram-amber)" strokeWidth="1.8" strokeDasharray="4 3" />
                    <line x1={xR1} y1={waterY} x2={xR1} y2={bankTopY} stroke="var(--diagram-amber)" strokeWidth="1.8" strokeDasharray="4 3" />
                  </>
                )}
                {/* Channel walls */}
                <polyline
                  points={`${xL1},${wallTopY} ${xL1},${bankTopY} ${xL2},${bankTopY} ${xL2},${bedY} ${xR1},${bedY} ${xR1},${bankTopY} ${xR2},${bankTopY} ${xR2},${wallTopY}`}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.8"
                />
                <SvgMathText
                  x={(xL2 + xR1) / 2}
                  y={bedY + 20}
                  textAnchor="middle"
                  className="text-xs font-num font-bold fill-[var(--diagram-blue)]"
                  text={`Main: ${roundTo(res.main.sharePercent, 0)}%`}
                />
                {res.isOverbank && inputs.floodWidthLeft > 0 && (
                  <>
                    <SvgMathText
                      x={(xL1 + xL2) / 2}
                      y={bankTopY + 18}
                      textAnchor="middle"
                      className="text-[11px] font-num font-semibold fill-[var(--diagram-teal)]"
                      text={`L: ${roundTo(res.left.sharePercent, 0)}%`}
                    />
                    <SvgMathText
                      x={(xR1 + xR2) / 2}
                      y={bankTopY + 18}
                      textAnchor="middle"
                      className="text-[11px] font-num font-semibold fill-[var(--diagram-teal)]"
                      text={`R: ${roundTo(res.right.sharePercent, 0)}%`}
                    />
                  </>
                )}
                <SvgMathText
                  x={svgW / 2}
                  y={Math.max(16, waterY - 8)}
                  textAnchor="middle"
                  paintOrder="stroke"
                  stroke="var(--diagram-halo)"
                  strokeWidth={3.5}
                  className="text-xs font-num font-bold fill-current"
                  text={`h = ${inputs.depth} m${res.isOverbank ? ` (h_f = ${roundTo(res.floodDepth, 2)} m)` : ''}`}
                />
              </svg>
            </div>
            <details className="border-t border-[var(--border-subtle)] px-4 py-2 text-xs group">
              <summary className="diagram-summary flex items-center justify-between cursor-pointer font-semibold app-text-muted py-1 list-none">
                <span>{t('領域別水理諸元', 'Sub-section table')}</span>
                <ChevronDown className="h-3.5 w-3.5 transition-transform duration-150 group-open:rotate-180" aria-hidden="true" />
              </summary>
              <div className="overflow-x-auto pt-2">
                <table className="w-full text-left font-num border-collapse">
                  <caption className="visually-hidden">{t('複断面領域別計算結果', 'Compound section sub-area results')}</caption>
                  <thead>
                    <tr className="border-b border-[var(--border-subtle)]">
                      <th scope="col" className="py-1 pr-2">{t('領域', 'Zone')}</th>
                      <th scope="col" className="py-1 pr-2">A (m²)</th>
                      <th scope="col" className="py-1 pr-2">P (m)</th>
                      <th scope="col" className="py-1 pr-2">R (m)</th>
                      <th scope="col" className="py-1 pr-2">v (m/s)</th>
                      <th scope="col" className="py-1">Q (m³/s)</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-b border-[var(--border-subtle)]">
                      <th scope="row" className="py-1 pr-2 font-semibold">{t('低水路', 'Main')}</th>
                      <td>{roundTo(res.main.area, 2)}</td>
                      <td>{roundTo(res.main.wettedPerimeter, 2)}</td>
                      <td>{roundTo(res.main.hydraulicRadius, 2)}</td>
                      <td>{roundTo(res.main.velocity, 2)}</td>
                      <td>{roundTo(res.main.discharge, 2)} ({roundTo(res.main.sharePercent, 1)}%)</td>
                    </tr>
                    <tr className="border-b border-[var(--border-subtle)]">
                      <th scope="row" className="py-1 pr-2 font-semibold">{t('左高水敷', 'Left FP')}</th>
                      <td>{roundTo(res.left.area, 2)}</td>
                      <td>{roundTo(res.left.wettedPerimeter, 2)}</td>
                      <td>{roundTo(res.left.hydraulicRadius, 2)}</td>
                      <td>{roundTo(res.left.velocity, 2)}</td>
                      <td>{roundTo(res.left.discharge, 2)} ({roundTo(res.left.sharePercent, 1)}%)</td>
                    </tr>
                    <tr>
                      <th scope="row" className="py-1 pr-2 font-semibold">{t('右高水敷', 'Right FP')}</th>
                      <td>{roundTo(res.right.area, 2)}</td>
                      <td>{roundTo(res.right.wettedPerimeter, 2)}</td>
                      <td>{roundTo(res.right.hydraulicRadius, 2)}</td>
                      <td>{roundTo(res.right.velocity, 2)}</td>
                      <td>{roundTo(res.right.discharge, 2)} ({roundTo(res.right.sharePercent, 1)}%)</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </details>
          </div>

          <section className="app-surface rounded-xl p-4 space-y-2">
            <h2 className="text-sm font-semibold">{t('途中式（合成流量とエネルギー補正係数）', 'Step-by-Step Divided Channel Formulas')}</h2>
            <div className="@container">
              <div className="grid grid-cols-1 @2xl:grid-cols-2 gap-3 text-sm">
                <div className="app-surface-subtle rounded-lg p-3 min-w-0">
                  <MathFormula wrap math={`Q = \\sum Q_i = ${roundTo(res.totalDischarge, 2)}\\text{ m}^3/\\text{s},\\quad \\bar{v} = \\frac{Q}{A} = ${roundTo(res.meanVelocity, 2)}\\text{ m/s}`} />
                </div>
                <div className="app-surface-subtle rounded-lg p-3 min-w-0">
                  <MathFormula wrap math={`\\alpha = \\frac{\\sum Q_i v_i^2}{Q\\bar{v}^2} = ${roundTo(res.alpha, 3)}`} />
                </div>
              </div>
            </div>
            <p className="text-xs app-text-muted">
              <MathText
                text={t(
                  `参考：単一断面とみなして $n_1$ のみで計算すると $Q_{\\text{naive}} = ${roundTo(res.singleSectionNaiveQ, 2)}$ m³/s となり、実際の分割計算と乖離します。`,
                  `Reference: treating the entire cross section as one area with $n_1$ yields $Q_{\\text{naive}} = ${roundTo(res.singleSectionNaiveQ, 2)}$ m³/s, diverging from divided flow.`
                )}
              />
            </p>
          </section>
        </div>
      </div>

      <ChapterExercisePanel
        chapterTitle={t('Ch.1 複断面水路の等流', 'Ch.1 Compound Open-Channel Uniform Flow')}
        heading={t(`第1章 演習問題（全${exercises.length}問）`, `Ch.1 Practice Problems (${exercises.length} Questions)`)}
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

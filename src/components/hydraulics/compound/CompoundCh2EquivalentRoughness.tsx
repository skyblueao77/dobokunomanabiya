import React, { useCallback, useMemo, useState } from 'react';
import { ChevronDown, RotateCcw } from 'lucide-react';
import {
  calculateEquivalentRoughness,
  type EquivalentRoughnessInputs,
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
  buildCompoundCh2Exercises,
  buildCompoundCh2ParametricTemplates,
} from './compoundCh2Exercises';
import type { StandardChapterProps } from '../../CourseModuleShell';

const DEFAULT_EQ: EquivalentRoughnessInputs = {
  segments: [
    { perimeter: 4, roughness: 0.015 },
    { perimeter: 4, roughness: 0.04 },
    { perimeter: 0, roughness: 0.03 },
  ],
  area: 8,
  slope: 0.001,
};

export const CompoundCh2EquivalentRoughness: React.FC<StandardChapterProps> = ({
  completedIds,
  onToggleDone,
  onMarkDone,
}) => {
  const { t } = useI18n();
  const [inputs, setInputs] = useState<EquivalentRoughnessInputs>(DEFAULT_EQ);

  const res = useMemo(() => calculateEquivalentRoughness(inputs), [inputs]);

  const applyPreset = useCallback((next: EquivalentRoughnessInputs) => {
    const padded = [
      next.segments[0] ?? { perimeter: 0, roughness: 0.015 },
      next.segments[1] ?? { perimeter: 0, roughness: 0.04 },
      next.segments[2] ?? { perimeter: 0, roughness: 0.03 },
    ];
    setInputs({ ...next, segments: padded });
    scrollToTopSafe();
  }, []);

  const exercises = useMemo(() => buildCompoundCh2Exercises(applyPreset, t), [applyPreset, t]);
  const parametricTemplates = useMemo(
    () => buildCompoundCh2ParametricTemplates(applyPreset, t),
    [applyPreset, t]
  );

  const updateSeg = (idx: number, patch: { perimeter?: number; roughness?: number }) => {
    setInputs((prev) => ({
      ...prev,
      segments: prev.segments.map((s, i) => (i === idx ? { ...s, ...patch } : s)),
    }));
  };

  const segColors = ['var(--diagram-blue)', 'var(--diagram-teal)', 'var(--diagram-amber)'];
  const segLabels = [
    t('区間1（河床）', 'Zone 1 (Bed)'),
    t('区間2（護岸・側壁）', 'Zone 2 (Banks)'),
    t('区間3（植生帯）', 'Zone 3 (Vegetation)'),
  ];

  return (
    <div className="space-y-6">
      <section data-unit-tab-section="notes" className="app-surface rounded-xl p-4 sm:p-5 space-y-3">
        <h2 className="text-base sm:text-lg font-bold">
          {t('合成粗度係数（Horton–Einstein 式）', 'Equivalent Roughness (Horton–Einstein Formula)')}
        </h2>
        <p className="text-xs sm:text-sm app-text-muted leading-relaxed">
          <MathText
            text={t(
              '河床・護岸・植生帯のように潤辺ごとの粗度係数 $n_i$ が異なる単断面水路では、各副断面の平均流速が等しいという仮定から等価粗度係数 $n_{\\text{eq}}$ を導きます。べき乗 $3/2$ の凸性により、$n_{\\text{eq}}$ は常に潤辺加重算術平均以上になります。',
              'When bed, banks, and vegetation zones carry different Manning roughness values $n_i$, assuming equal sub-area mean velocities gives the Horton–Einstein equivalent roughness $n_{\\text{eq}}$. By convexity of $n^{3/2}$, $n_{\\text{eq}}$ is always greater than or equal to the perimeter-weighted arithmetic mean.'
            )}
          />
        </p>
        <div className="app-surface-subtle rounded-lg px-3 py-2 overflow-x-auto">
          <MathFormula
            wrap
            math="n_{\text{eq}} = \left(\frac{\sum_i P_i n_i^{3/2}}{\sum_i P_i}\right)^{2/3}"
          />
        </div>
      </section>
      <div className="simulator-grid grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
        <aside className="simulator-controls lg:col-span-4 app-surface rounded-xl p-4 space-y-4">
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2">
            <h2 className="text-sm font-bold">{t('潤辺区間ごとの粗度設定', 'Perimeter Zone Roughness')}</h2>
            <button
              type="button"
              onClick={() => setInputs(DEFAULT_EQ)}
              className="interactive-btn app-surface-subtle inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-medium cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              {t('初期値', 'Reset')}
            </button>
          </div>
          {inputs.segments.map((seg, idx) => (
            <div key={idx} className="app-surface-subtle rounded-lg p-2.5 space-y-2">
              <p className="text-xs font-bold">{segLabels[idx]}</p>
              <SliderInput label={t('潤辺', 'Perimeter')} symbol={`P${idx + 1}`} symbolTex={`P_${idx + 1}`} unit="m" value={seg.perimeter} min={0} max={12} step={0.5} onChange={(v) => updateSeg(idx, { perimeter: v })} />
              <SliderInput label={t('粗度係数', 'Roughness')} symbol={`n${idx + 1}`} symbolTex={`n_${idx + 1}`} unit="-" value={seg.roughness} min={0.01} max={0.08} step={0.001} onChange={(v) => updateSeg(idx, { roughness: v })} />
            </div>
          ))}
          <SliderInput label={t('通水断面積', 'Flow Area')} symbol="A" symbolTex="A" unit="m²" value={inputs.area} min={1} max={40} step={0.5} onChange={(v) => setInputs((p) => ({ ...p, area: v }))} />
          <SliderInput label={t('水路勾配', 'Slope')} symbol="I" symbolTex="I" unit="-" value={inputs.slope} min={0.0002} max={0.005} step={0.0002} onChange={(v) => setInputs((p) => ({ ...p, slope: v }))} />
        </aside>

        <div className="lg:col-span-8 space-y-5">
          <div className="app-surface rounded-xl overflow-hidden">
            <div className="app-surface-subtle border-x-0 border-t-0 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold">{t('抵抗寄与率バー（Horton–Einstein）', 'Resistance Share (Horton–Einstein)')}</h2>
              <span className="text-xs font-num font-bold">
                <MathText text={`$n_e = ${roundTo(res.equivalentRoughness, 4)}$`} />
              </span>
            </div>
            <div className="p-3">
              <svg
                viewBox="0 0 460 155"
                className="w-full h-auto block select-none"
                role="img"
                aria-label={t(
                  `Horton–Einstein 等価粗度 n_e=${roundTo(res.equivalentRoughness, 4)}、算術平均=${roundTo(res.arithmeticRoughness, 4)}、流量 Q=${roundTo(res.discharge, 2)} m³/s。`,
                  `Horton-Einstein equivalent roughness n_e=${roundTo(res.equivalentRoughness, 4)}, arithmetic mean=${roundTo(res.arithmeticRoughness, 4)}, discharge Q=${roundTo(res.discharge, 2)} m³/s.`
                )}
              >
                {inputs.segments.map((_seg, idx) => {
                  const y = 20 + idx * 38;
                  const share = res.weightedContributions[idx] ?? 0;
                  const barW = Math.max(0, (share / 100) * 230);
                  return (
                    <g key={idx}>
                      <text x="140" y={y + 16} textAnchor="end" className="text-xs font-semibold fill-current">
                        {segLabels[idx]}
                      </text>
                      <rect x="150" y={y} width="230" height="22" rx="4" fill="currentColor" fillOpacity="0.08" />
                      <rect x="150" y={y} width={barW} height="22" rx="4" fill={segColors[idx]} />
                      <SvgMathText
                        x="388"
                        y={y + 16}
                        className="text-xs font-num font-bold fill-current"
                        text={`${roundTo(share, 1)}%`}
                      />
                    </g>
                  );
                })}
                <SvgMathText
                  x="230"
                  y="146"
                  textAnchor="middle"
                  className="text-xs font-num font-semibold fill-[var(--diagram-muted)]"
                  text={`n_e = ${roundTo(res.equivalentRoughness, 4)} >= n_{arith} = ${roundTo(res.arithmeticRoughness, 4)}`}
                />
              </svg>
            </div>
            <details className="border-t border-[var(--border-subtle)] px-4 py-2 text-xs group">
              <summary className="diagram-summary flex items-center justify-between cursor-pointer font-semibold app-text-muted py-1 list-none">
                <span>{t('換算水理数値一覧', 'Hydraulic summary')}</span>
                <ChevronDown className="h-3.5 w-3.5 transition-transform duration-150 group-open:rotate-180" aria-hidden="true" />
              </summary>
              <dl className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 pb-1 font-num">
                <div><dt className="app-text-muted"><MathText text="$n_e$" /></dt><dd className="font-bold">{roundTo(res.equivalentRoughness, 4)}</dd></div>
                <div><dt className="app-text-muted"><MathText text={t('算術平均 $\\bar{n}$', 'Arithmetic $\\bar{n}$')} /></dt><dd className="font-bold">{roundTo(res.arithmeticRoughness, 4)}</dd></div>
                <div><dt className="app-text-muted"><MathText text={t('径深 $R$', 'Radius $R$')} /></dt><dd className="font-bold">{roundTo(res.hydraulicRadius, 3)} m</dd></div>
                <div><dt className="app-text-muted"><MathText text={t('流量 $Q$', 'Discharge $Q$')} /></dt><dd className="font-bold">{roundTo(res.discharge, 2)} m³/s</dd></div>
              </dl>
            </details>
          </div>

          <section className="app-surface rounded-xl p-4 space-y-2.5">
            <h2 className="text-sm font-semibold">{t('途中式（Horton–Einstein の等価粗度）', 'Step-by-Step Horton–Einstein Formula')}</h2>
            <MathFormula wrap math={`n_e = \\left(\\frac{\\sum P_i n_i^{3/2}}{\\sum P_i}\\right)^{2/3} = ${roundTo(res.equivalentRoughness, 4)}`} />
            <MathFormula wrap math={`v = \\frac{1}{n_e} R^{2/3} I^{1/2} = ${roundTo(res.meanVelocity, 3)}\\text{ m/s},\\quad Q = A v = ${roundTo(res.discharge, 2)}\\text{ m}^3/\\text{s}`} />
          </section>
        </div>
      </div>

      <ChapterExercisePanel
        chapterTitle={t('Ch.2 等価粗度（Horton–Einstein 式）', 'Ch.2 Equivalent Roughness (Horton–Einstein)')}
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

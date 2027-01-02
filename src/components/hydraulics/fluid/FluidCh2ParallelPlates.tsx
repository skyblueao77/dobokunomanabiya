import React, { useCallback, useMemo, useState } from 'react';
import { ChevronDown, RotateCcw } from 'lucide-react';
import {
  calculateParallelPlateFlow,
  type ParallelPlateInputs,
} from '../../../utils/hydraulicsFluidPhysics';
import { useI18n } from '../../../utils/i18n';
import { scrollToTopSafe } from '../../../utils/mediaQuery';
import { roundTo } from '../../../utils/parametricEngine';
import { SliderInput } from '../../SliderInput';
import { MathFormula } from '../../MathFormula';
import { MathText } from '../../MathText';
import { ChapterExercisePanel } from '../../continuum/ChapterExercisePanel';
import {
  buildFluidCh2Exercises,
  buildFluidCh2ParametricTemplates,
} from './fluidCh2Exercises';
import type { StandardChapterProps } from '../../CourseModuleShell';

const DEFAULT_PLATE: ParallelPlateInputs = {
  gapHeight: 0.02,
  upperVelocity: 0.1,
  pressureGradient: -60,
  kinematicViscosity: 1.0e-5,
  density: 1000,
};

const PRESETS: { label: string; labelEn: string; inputs: ParallelPlateInputs }[] = [
  {
    label: '合成（順圧力勾配）',
    labelEn: 'Combined (Favorable)',
    inputs: DEFAULT_PLATE,
  },
  {
    label: '純クエット (dp/dx=0)',
    labelEn: 'Pure Couette (dp/dx=0)',
    inputs: { gapHeight: 0.01, upperVelocity: 0.2, pressureGradient: 0, kinematicViscosity: 1.0e-4, density: 900 },
  },
  {
    label: '純ポアズイユ (U=0)',
    labelEn: 'Pure Poiseuille (U=0)',
    inputs: { gapHeight: 0.02, upperVelocity: 0, pressureGradient: -60, kinematicViscosity: 1.0e-5, density: 1000 },
  },
  {
    label: '逆圧力勾配（逆流あり）',
    labelEn: 'Adverse Gradient (Backflow)',
    inputs: { gapHeight: 0.01, upperVelocity: 0.1, pressureGradient: 1200, kinematicViscosity: 1.0e-4, density: 1000 },
  },
];

export const FluidCh2ParallelPlates: React.FC<StandardChapterProps> = ({
  completedIds,
  onToggleDone,
  onMarkDone,
}) => {
  const { t, isEn } = useI18n();
  const [inputs, setInputs] = useState<ParallelPlateInputs>(DEFAULT_PLATE);

  const res = useMemo(() => calculateParallelPlateFlow(inputs), [inputs]);

  const applyPreset = useCallback((next: ParallelPlateInputs) => {
    setInputs(next);
    scrollToTopSafe();
  }, []);

  const exercises = useMemo(
    () => buildFluidCh2Exercises(applyPreset, t),
    [applyPreset, t]
  );
  const parametricTemplates = useMemo(
    () => buildFluidCh2ParametricTemplates(applyPreset, t),
    [applyPreset, t]
  );

  const modeLabel =
    res.modeCode === 'couette'
      ? t('純クエット流れ', 'Pure Couette')
      : res.modeCode === 'poiseuille'
        ? t('平板間ポアズイユ流れ', 'Plane Poiseuille')
        : t('合成クエット・ポアズイユ', 'Combined Couette–Poiseuille');

  // Velocity SVG coordinate mapping
  const svgW = 360;
  const svgH = 220;
  const padT = 26;
  const padB = 34;
  const plotH = svgH - padT - padB;
  const zeroX = 160;
  const maxAbsU = Math.max(
    Math.abs(res.uMax),
    Math.abs(res.uMin),
    Math.abs(inputs.upperVelocity),
    0.05
  );
  const uScale = 135 / maxAbsU;
  const toY = (yNorm: number) => svgH - padB - yNorm * plotH;
  const toUx = (u: number) => zeroX + u * uScale;

  const uPath = res.samples
    .map((s) => `${toUx(s.u).toFixed(1)},${toY(s.yNorm).toFixed(1)}`)
    .join(' ');
  const couettePath = res.samples
    .map((s) => `${toUx(s.uCouette).toFixed(1)},${toY(s.yNorm).toFixed(1)}`)
    .join(' ');

  // Shear stress SVG coordinate mapping
  const maxAbsTau = Math.max(Math.abs(res.tauBottom), Math.abs(res.tauTop), 0.1);
  const tZeroX = 180;
  const tScale = 130 / maxAbsTau;
  const toTx = (tau: number) => tZeroX + tau * tScale;
  const tauPath = res.samples
    .map((s) => `${toTx(s.tau).toFixed(1)},${toY(s.yNorm).toFixed(1)}`)
    .join(' ');

  return (
    <div className="space-y-6">
      <section data-unit-tab-section="notes" className="app-surface rounded-xl p-4 sm:p-5 space-y-3">
        <h2 className="text-base sm:text-lg font-bold">
          {t('平行平板間の層流（クエット・ポアズイユ流れ）', 'Laminar Flow Between Parallel Plates (Couette–Poiseuille)')}
        </h2>
        <p className="text-xs sm:text-sm app-text-muted leading-relaxed">
          <MathText
            text={t(
              '隙間高さ $h$ の平行平板間で定常・一様な非圧縮性層流を考えると、ナビエ・ストークス方程式は上板のせん断駆動（クエット項）と圧力勾配駆動（ポアズイユ項）の線形和として厳密に解けます。粘着条件により上下の壁面（$y = 0, h$）で相対速度は 0 になります。',
              'For steady, fully developed incompressible laminar flow between parallel plates separated by gap $h$, the Navier–Stokes equation yields an exact linear superposition of wall-shear-driven Couette flow and pressure-gradient-driven Poiseuille flow, satisfying no-slip conditions at $y = 0$ and $y = h$.'
            )}
          />
        </p>
        <div className="app-surface-subtle rounded-lg px-3 py-2 overflow-x-auto">
          <MathFormula
            wrap
            math="u(y) = U\frac{y}{h} - \frac{1}{2\mu}\frac{dp}{dx} y(h - y), \qquad q = \frac{Uh}{2} - \frac{h^3}{12\mu}\frac{dp}{dx}"
          />
        </div>
      </section>
      <div className="simulator-grid grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
        <aside className="simulator-controls lg:col-span-4 app-surface rounded-xl p-4 space-y-4">
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2">
            <h2 className="text-sm font-bold">
              {t('平行平板条件（層流）', 'Parallel-Plate Parameters')}
            </h2>
            <button
              type="button"
              onClick={() => setInputs(DEFAULT_PLATE)}
              className="interactive-btn app-surface-subtle inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-medium cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              {t('初期値', 'Reset')}
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {PRESETS.map((preset) => (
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

          <SliderInput
            label={t('上板移動速度', 'Upper Plate Speed')}
            symbol="U"
            symbolTex="U"
            unit="m/s"
            value={inputs.upperVelocity}
            min={-0.3}
            max={0.5}
            step={0.01}
            onChange={(v) => setInputs((p) => ({ ...p, upperVelocity: v }))}
          />
          <SliderInput
            label={t('圧力勾配 (負=順)', 'Pressure Grad. (−=fwd)')}
            symbol="dp/dx"
            symbolTex="dp/dx"
            unit="Pa/m"
            value={inputs.pressureGradient}
            min={-200}
            max={1500}
            step={10}
            onChange={(v) => setInputs((p) => ({ ...p, pressureGradient: v }))}
          />
          <SliderInput
            label={t('平板間隔', 'Plate Spacing')}
            symbol="h"
            symbolTex="h"
            unit="m"
            value={inputs.gapHeight}
            min={0.005}
            max={0.05}
            step={0.001}
            onChange={(v) => setInputs((p) => ({ ...p, gapHeight: v }))}
          />
          <SliderInput
            label={t('動粘性係数', 'Kin. Viscosity')}
            symbol="ν"
            symbolTex="\nu"
            unit="mm²/s"
            value={roundTo(inputs.kinematicViscosity * 1e6, 1)}
            min={1}
            max={200}
            step={1}
            onChange={(v) => setInputs((p) => ({ ...p, kinematicViscosity: v * 1e-6 }))}
          />

          <div className="app-surface-subtle rounded-lg p-3 text-xs space-y-1 font-num">
            <div className="flex justify-between">
              <span className="app-text-muted">{t('流れのモード:', 'Flow Mode:')}</span>
              <span className="font-bold">{modeLabel}</span>
            </div>
            <div className="flex justify-between">
              <span className="app-text-muted"><MathText text={t('単位幅流量 $q$:', 'Flow rate $q$:')} /></span>
              <span className="font-bold">{roundTo(res.flowRatePerWidth * 1000, 3)} L/(s·m)</span>
            </div>
            <div className="flex justify-between">
              <span className="app-text-muted"><MathText text={t('平均流速 $v_{\\text{avg}}$:', 'Mean vel. $v_{\\text{avg}}$:')} /></span>
              <span className="font-bold">{roundTo(res.meanVelocity, 3)} m/s</span>
            </div>
            <div className="flex justify-between">
              <span className="app-text-muted"><MathText text="$Re_h$:" /></span>
              <span className="font-bold">
                {Math.round(res.reynoldsNumber)} {res.isLaminarValid ? '' : t('(層流外注意)', '(>1500)')}
              </span>
            </div>
          </div>

          {res.hasBackflow && (
            <p className="rounded-lg bg-amber-500/15 border border-amber-500/40 px-3 py-2 text-xs font-semibold text-amber-900 dark:text-amber-200">
              {t(
                '逆圧力勾配により、下板付近で逆流（u(y) < 0）が発生しています。',
                'Adverse pressure gradient induces reverse flow (u(y) < 0) near the fixed lower plate.'
              )}
            </p>
          )}
        </aside>

        <div className="lg:col-span-8 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* SVG 1: u(y) velocity profile */}
            <section className="app-surface rounded-xl overflow-hidden">
              <div className="app-surface-subtle border-x-0 border-t-0 px-3.5 py-2 flex items-center justify-between">
                <h2 className="text-xs sm:text-sm font-semibold">
                  {t('速度分布 u(y)', 'Velocity Profile u(y)')}
                </h2>
                <span className="text-xs font-num app-text-muted">
                  <MathText text={`$u_{\\max} = ${roundTo(res.uMax, 3)}$ m/s`} />
                </span>
              </div>
              <div className="p-2.5">
                <svg
                  viewBox={`0 0 ${svgW} ${svgH}`}
                  className="w-full h-auto block select-none"
                  role="img"
                  aria-label={t(
                    `平行平板間の速度分布。上板速度U=${inputs.upperVelocity} m/s、圧力勾配dp/dx=${inputs.pressureGradient} Pa/m、最大流速${roundTo(res.uMax, 3)} m/s、単位幅流量${roundTo(res.flowRatePerWidth * 1000, 3)} L/(s·m)。`,
                    `Parallel-plate velocity profile for U=${inputs.upperVelocity} m/s, dp/dx=${inputs.pressureGradient} Pa/m, max velocity ${roundTo(res.uMax, 3)} m/s, unit discharge ${roundTo(res.flowRatePerWidth * 1000, 3)} L/(s·m).`
                  )}
                >
                  {/* Plates */}
                  <line x1="20" y1={toY(1)} x2={svgW - 20} y2={toY(1)} stroke="currentColor" strokeWidth="3" />
                  <line x1="20" y1={toY(0)} x2={svgW - 20} y2={toY(0)} stroke="currentColor" strokeWidth="3" />
                  {/* Zero velocity axis */}
                  <line x1={zeroX} y1={padT} x2={zeroX} y2={svgH - padB} stroke="var(--diagram-muted)" strokeWidth="1.2" strokeDasharray="3 3" />
                  {/* Velocity vectors */}
                  {res.samples.filter((_, i) => i % 5 === 0).map((s) => (
                    <line
                      key={s.yNorm}
                      x1={zeroX}
                      y1={toY(s.yNorm)}
                      x2={toUx(s.u)}
                      y2={toY(s.yNorm)}
                      stroke={s.u < -1e-6 ? 'var(--diagram-red)' : 'var(--diagram-blue)'}
                      strokeOpacity="0.45"
                      strokeWidth="1.8"
                    />
                  ))}
                  {/* Couette component */}
                  {res.modeCode === 'combined' && (
                    <polyline points={couettePath} fill="none" stroke="var(--diagram-muted)" strokeWidth="1.5" strokeDasharray="4 3" />
                  )}
                  {/* Total u(y) curve */}
                  <polyline points={uPath} fill="none" stroke="var(--diagram-blue)" strokeWidth="2.8" />
                  <text x={zeroX} y={16} textAnchor="middle" className="text-[11px] font-semibold fill-current">
                    {t('移動上板 y = h (U)', 'Moving Plate y = h (U)')}
                  </text>
                  <text x={zeroX} y={svgH - 12} textAnchor="middle" className="text-[11px] font-semibold fill-[var(--diagram-muted)]">
                    {t('固定下板 y = 0 (u = 0)', 'Fixed Plate y = 0 (u = 0)')}
                  </text>
                </svg>
              </div>
            </section>

            {/* SVG 2: tau(y) shear stress profile */}
            <section className="app-surface rounded-xl overflow-hidden">
              <div className="app-surface-subtle border-x-0 border-t-0 px-3.5 py-2 flex items-center justify-between">
                <h2 className="text-xs sm:text-sm font-semibold">
                  {t('せん断応力分布 τ(y)', 'Shear Stress τ(y)')}
                </h2>
                <span className="text-xs font-num app-text-muted">
                  <MathText text={`$\\tau_0 = ${roundTo(res.tauBottom, 2)}$ Pa`} />
                </span>
              </div>
              <div className="p-2.5">
                <svg
                  viewBox={`0 0 ${svgW} ${svgH}`}
                  className="w-full h-auto block select-none"
                  role="img"
                  aria-label={t(
                    `平行平板間のせん断応力分布。下板τ(0)=${roundTo(res.tauBottom, 2)} Pa、上板τ(h)=${roundTo(res.tauTop, 2)} Pa。`,
                    `Parallel-plate shear stress profile. Lower wall τ(0)=${roundTo(res.tauBottom, 2)} Pa, upper wall τ(h)=${roundTo(res.tauTop, 2)} Pa.`
                  )}
                >
                  <line x1="20" y1={toY(1)} x2={svgW - 20} y2={toY(1)} stroke="currentColor" strokeWidth="3" />
                  <line x1="20" y1={toY(0)} x2={svgW - 20} y2={toY(0)} stroke="currentColor" strokeWidth="3" />
                  <line x1={tZeroX} y1={padT} x2={tZeroX} y2={svgH - padB} stroke="var(--diagram-muted)" strokeWidth="1.2" strokeDasharray="3 3" />
                  <polygon
                    points={`${tZeroX},${toY(0)} ${tauPath} ${tZeroX},${toY(1)}`}
                    fill="var(--diagram-teal)"
                    fillOpacity="0.16"
                  />
                  <polyline points={tauPath} fill="none" stroke="var(--diagram-teal)" strokeWidth="2.8" />
                  {res.yZeroShear !== null && (
                    <circle
                      cx={tZeroX}
                      cy={toY(res.yZeroShear / inputs.gapHeight)}
                      r="4.5"
                      fill="var(--diagram-amber)"
                    />
                  )}
                  <text x={tZeroX} y={16} textAnchor="middle" className="text-[11px] font-num font-semibold fill-[var(--diagram-teal)]">
                    τ(h) = {roundTo(res.tauTop, 2)} Pa
                  </text>
                  <text x={tZeroX} y={svgH - 12} textAnchor="middle" className="text-[11px] font-num font-semibold fill-[var(--diagram-teal)]">
                    τ(0) = {roundTo(res.tauBottom, 2)} Pa
                  </text>
                </svg>
              </div>
            </section>
          </div>

          <section className="app-surface rounded-xl p-4 space-y-2.5">
            <h2 className="text-sm font-semibold">
              {t('途中式（速度分布・せん断応力・単位幅流量）', 'Step-by-Step Closed-Form Solution')}
            </h2>
            <div className="@container">
              <div className="grid grid-cols-1 @2xl:grid-cols-2 gap-3 text-sm">
                <div className="app-surface-subtle rounded-lg p-3 min-w-0">
                  <MathFormula
                    wrap
                    math="u(y) = U\frac{y}{h} + \frac{h^2}{2\mu}\left(-\frac{dp}{dx}\right)\frac{y}{h}\left(1 - \frac{y}{h}\right)"
                  />
                  <MathFormula
                    wrap
                    math={`\\mu = \\rho\\nu = ${res.dynamicViscosity.toExponential(2)}\\text{ Pa}\\cdot\\text{s}`}
                  />
                </div>
                <div className="app-surface-subtle rounded-lg p-3 min-w-0">
                  <MathFormula
                    wrap
                    math={`q = \\frac{Uh}{2} - \\frac{h^3}{12\\mu}\\frac{dp}{dx} = ${(res.flowRatePerWidth * 1000).toFixed(3)}\\text{ L/(s}\\cdot\\text{m)}`}
                  />
                  <MathFormula
                    wrap
                    math={`\\tau(0) = ${roundTo(res.tauBottom, 3)}\\text{ Pa},\\quad \\tau(h) = ${roundTo(res.tauTop, 3)}\\text{ Pa}`}
                  />
                </div>
              </div>
            </div>
            <details className="border-t border-[var(--border-subtle)] pt-2 text-xs group">
              <summary className="diagram-summary flex items-center justify-between cursor-pointer font-semibold app-text-muted py-1 list-none">
                <span>
                  {t('数値一覧', 'Numerical summary')}
                </span>
                <ChevronDown className="h-3.5 w-3.5 transition-transform duration-150 group-open:rotate-180" aria-hidden="true" />
              </summary>
              <dl className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 font-num">
                <div><dt className="app-text-muted"><MathText text="$u_{\max}$" /></dt><dd className="font-bold">{roundTo(res.uMax, 3)} m/s</dd></div>
                <div><dt className="app-text-muted"><MathText text="$u_{\min}$" /></dt><dd className="font-bold">{roundTo(res.uMin, 3)} m/s</dd></div>
                <div><dt className="app-text-muted"><MathText text="$y_{\tau=0}$" /></dt><dd className="font-bold">{res.yZeroShear !== null ? `${roundTo(res.yZeroShear * 1000, 2)} mm` : '—'}</dd></div>
                <div><dt className="app-text-muted"><MathText text="$P^*$" /></dt><dd className="font-bold">{res.poiseuilleRatio !== null ? roundTo(res.poiseuilleRatio, 2) : '—'}</dd></div>
              </dl>
            </details>
          </section>
        </div>
      </div>

      <ChapterExercisePanel
        chapterTitle={t('Ch.2 平行平板間の層流', 'Ch.2 Laminar Flow Between Parallel Plates')}
        heading={t(
          `第2章 演習問題（全${exercises.length}問）`,
          `Ch.2 Practice Problems (${exercises.length} Questions)`
        )}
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

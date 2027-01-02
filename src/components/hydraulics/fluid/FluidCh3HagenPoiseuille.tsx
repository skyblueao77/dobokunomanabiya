import React, { useCallback, useMemo, useState } from 'react';
import { ChevronDown, RotateCcw } from 'lucide-react';
import {
  calculateHagenPoiseuillePipe,
  type HagenPoiseuilleInputs,
} from '../../../utils/hydraulicsFluidPhysics';
import { useI18n } from '../../../utils/i18n';
import { scrollToTopSafe } from '../../../utils/mediaQuery';
import { roundTo } from '../../../utils/parametricEngine';
import { SliderInput } from '../../SliderInput';
import { MathFormula } from '../../MathFormula';
import { MathText } from '../../MathText';
import { SvgMathText } from '../../svg/SvgMathText';
import { ChapterExercisePanel } from '../../continuum/ChapterExercisePanel';
import {
  buildFluidCh3Exercises,
  buildFluidCh3ParametricTemplates,
} from './fluidCh3Exercises';
import type { StandardChapterProps } from '../../CourseModuleShell';

const DEFAULT_PIPE: HagenPoiseuilleInputs = {
  diameter: 0.02,
  length: 10,
  pressureDrop: 500,
  kinematicViscosity: 1.0e-5,
  density: 1000,
};

const PRESETS: { label: string; labelEn: string; inputs: HagenPoiseuilleInputs }[] = [
  { label: '標準層流（Re=125）', labelEn: 'Standard Laminar (Re=125)', inputs: DEFAULT_PIPE },
  {
    label: '細管・高粘性（Re<50）',
    labelEn: 'Capillary / Viscous Oil',
    inputs: { diameter: 0.01, length: 5, pressureDrop: 1200, kinematicViscosity: 5.0e-5, density: 900 },
  },
  {
    label: '層流限界付近（比較用）',
    labelEn: 'Near Laminar Limit',
    inputs: { diameter: 0.03, length: 10, pressureDrop: 600, kinematicViscosity: 1.0e-5, density: 1000 },
  },
];

export const FluidCh3HagenPoiseuille: React.FC<StandardChapterProps> = ({
  completedIds,
  onToggleDone,
  onMarkDone,
}) => {
  const { t, isEn } = useI18n();
  const [inputs, setInputs] = useState<HagenPoiseuilleInputs>(DEFAULT_PIPE);

  const res = useMemo(() => calculateHagenPoiseuillePipe(inputs), [inputs]);

  const applyPreset = useCallback((next: HagenPoiseuilleInputs) => {
    setInputs(next);
    scrollToTopSafe();
  }, []);

  const exercises = useMemo(
    () => buildFluidCh3Exercises(applyPreset, t),
    [applyPreset, t]
  );
  const parametricTemplates = useMemo(
    () => buildFluidCh3ParametricTemplates(applyPreset, t),
    [applyPreset, t]
  );

  // SVG pipe cross-section parabolic velocity & linear shear stress
  const svgW = 460;
  const svgH = 230;
  const cy = 115;
  const pipeHalfH = 74;
  const startX = 115;
  const maxVecPx = 225;
  const maxAbsU = Math.max(Math.abs(res.maxVelocity), 0.01);
  const uScale = maxVecPx / maxAbsU;
  const toPy = (rNorm: number) => cy - rNorm * pipeHalfH;
  const toPx = (u: number) => startX + u * uScale;

  const parabolaPts = res.samples
    .map((s) => `${toPx(s.u).toFixed(1)},${toPy(s.rNorm).toFixed(1)}`)
    .join(' ');
  const avgLineX = toPx(res.meanVelocity);

  return (
    <div className="space-y-6">
      <section data-unit-tab-section="notes" className="app-surface rounded-xl p-4 sm:p-5 space-y-3">
        <h2 className="text-base sm:text-lg font-bold">
          {t('円管内層流（ハーゲン・ポアズイユの法則）', 'Laminar Circular Pipe Flow (Hagen–Poiseuille Law)')}
        </h2>
        <p className="text-xs sm:text-sm app-text-muted leading-relaxed">
          <MathText
            text={t(
              '半径 $R$（管径 $D = 2R$）の円管内の定常層流では、流速分布は放物線となり管中心の最大流速は断面平均流速のちょうど 2 倍（$u_{\\max} = 2V$）です。流量は管径の 4 乗に比例し、摩擦損失係数は $f = 64/Re$ となります（重力加速度 $g = 9.80665\\text{ m/s}^2$）。',
              'In steady laminar flow inside a circular pipe of radius $R$ ($D = 2R$), the velocity profile is parabolic with centerline peak $u_{\\max} = 2V$. Discharge scales with $D^4$, and the Darcy friction factor simplifies to $f = 64/Re$ (using $g = 9.80665\\text{ m/s}^2$).'
            )}
          />
        </p>
        <div className="app-surface-subtle rounded-lg px-3 py-2 overflow-x-auto">
          <MathFormula
            wrap
            math="u(r) = u_{\max}\left(1 - \frac{r^2}{R^2}\right), \qquad Q = \frac{\pi D^4 \Delta p}{128\mu L}, \qquad f = \frac{64}{Re}"
          />
        </div>
      </section>
      <div className="simulator-grid grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
        <aside className="simulator-controls lg:col-span-4 app-surface rounded-xl p-4 space-y-4">
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2">
            <h2 className="text-sm font-bold">
              {t('円管層流パラメータ', 'Circular Pipe Parameters')}
            </h2>
            <button
              type="button"
              onClick={() => setInputs(DEFAULT_PIPE)}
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
            label={t('管内径', 'Pipe Diameter')}
            symbol="D"
            symbolTex="D"
            unit="m"
            value={inputs.diameter}
            min={0.005}
            max={0.05}
            step={0.001}
            onChange={(v) => setInputs((p) => ({ ...p, diameter: v }))}
          />
          <SliderInput
            label={t('管長', 'Pipe Length')}
            symbol="L"
            symbolTex="L"
            unit="m"
            value={inputs.length}
            min={1}
            max={30}
            step={1}
            onChange={(v) => setInputs((p) => ({ ...p, length: v }))}
          />
          <SliderInput
            label={t('圧力差', 'Pressure Drop')}
            symbol="Δp"
            symbolTex="\Delta p"
            unit="Pa"
            value={inputs.pressureDrop}
            min={0}
            max={2000}
            step={25}
            onChange={(v) => setInputs((p) => ({ ...p, pressureDrop: v }))}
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
              <span className="app-text-muted"><MathText text={t('最大流速 $u_{\\max}$:', 'Max vel. $u_{\\max}$:')} /></span>
              <span className="font-bold">{roundTo(res.maxVelocity, 3)} m/s</span>
            </div>
            <div className="flex justify-between">
              <span className="app-text-muted"><MathText text={t('平均流速 $v_{\\text{avg}}$:', 'Mean vel. $v_{\\text{avg}}$:')} /></span>
              <span className="font-bold">{roundTo(res.meanVelocity, 3)} m/s</span>
            </div>
            <div className="flex justify-between">
              <span className="app-text-muted"><MathText text={t('比 $u_{\\max}/v_{\\text{avg}}$:', 'Ratio $u_{\\max}/v_{\\text{avg}}$:')} /></span>
              <span className="font-bold">2.00</span>
            </div>
            <div className="flex justify-between">
              <span className="app-text-muted"><MathText text={t('流量 $Q$:', 'Discharge $Q$:')} /></span>
              <span className="font-bold">{roundTo(res.discharge * 1e6, 2)} mL/s</span>
            </div>
            <div className="flex justify-between">
              <span className="app-text-muted"><MathText text={t('壁面せん断 $\\tau_0$:', 'Wall shear $\\tau_0$:')} /></span>
              <span className="font-bold">{roundTo(res.wallShearStress, 3)} Pa</span>
            </div>
            <div className="flex justify-between">
              <span className="app-text-muted"><MathText text={t('摩擦損失係数 $f$:', 'Friction factor $f$:')} /></span>
              <span className="font-bold">
                {res.frictionFactor !== null ? roundTo(res.frictionFactor, 4) : '—'}
              </span>
            </div>
          </div>

          {!res.isLaminarValid && (
            <p className="rounded-lg bg-amber-500/15 border border-amber-500/40 px-3 py-2 text-xs font-semibold text-amber-900 dark:text-amber-200">
              {t(
                `Re = ${Math.round(res.reynoldsNumber)} > 2100 のため、層流近似の適用範囲外です（次単元の乱流・コールブルック式を参照）。`,
                `Re = ${Math.round(res.reynoldsNumber)} > 2100 exceeds the laminar range (use turbulent friction models for real pipes).`
              )}
            </p>
          )}
        </aside>

        <div className="lg:col-span-8 space-y-5">
          <div className="app-surface rounded-xl overflow-hidden">
            <div className="app-surface-subtle border-x-0 border-t-0 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold">
                {t('ハーゲン・ポアズイユ放物線速度分布 u(r)', 'Hagen–Poiseuille Parabolic Velocity Profile u(r)')}
              </h2>
              <span className="text-xs font-num font-bold">
                Re = {Math.round(res.reynoldsNumber)} ({res.isLaminarValid ? t('層流', 'Laminar') : t('遷移/乱流', 'Non-laminar')})
              </span>
            </div>
            <div className="p-3">
              <svg
                viewBox={`0 0 ${svgW} ${svgH}`}
                className="w-full h-auto block select-none"
                role="img"
                aria-label={t(
                  `内径${inputs.diameter}mの円管内放物線速度分布。最大流速${roundTo(res.maxVelocity, 3)}m/s、平均流速${roundTo(res.meanVelocity, 3)}m/s、壁面せん断応力${roundTo(res.wallShearStress, 3)}Pa、Re=${Math.round(res.reynoldsNumber)}。`,
                  `Parabolic velocity profile in a D=${inputs.diameter} m circular pipe. Max velocity ${roundTo(res.maxVelocity, 3)} m/s, mean velocity ${roundTo(res.meanVelocity, 3)} m/s, wall shear ${roundTo(res.wallShearStress, 3)} Pa, Re=${Math.round(res.reynoldsNumber)}.`
                )}
              >
                {/* Pipe walls */}
                <rect x="24" y={cy - pipeHalfH - 10} width={svgW - 48} height="10" fill="currentColor" fillOpacity="0.18" />
                <rect x="24" y={cy + pipeHalfH} width={svgW - 48} height="10" fill="currentColor" fillOpacity="0.18" />
                <line x1="24" y1={cy - pipeHalfH} x2={svgW - 24} y2={cy - pipeHalfH} stroke="currentColor" strokeWidth="2.5" />
                <line x1="24" y1={cy + pipeHalfH} x2={svgW - 24} y2={cy + pipeHalfH} stroke="currentColor" strokeWidth="2.5" />
                {/* Centerline */}
                <line x1="24" y1={cy} x2={svgW - 24} y2={cy} stroke="var(--diagram-muted)" strokeWidth="1" strokeDasharray="5 3" />
                {/* Base x = 0 line */}
                <line x1={startX} y1={cy - pipeHalfH} x2={startX} y2={cy + pipeHalfH} stroke="var(--diagram-muted)" strokeWidth="1.2" />
                {/* Mean velocity line */}
                <line x1={avgLineX} y1={cy - pipeHalfH} x2={avgLineX} y2={cy + pipeHalfH} stroke="var(--diagram-amber)" strokeWidth="2" strokeDasharray="4 3" />
                {/* Parabolic envelope */}
                <polygon
                  points={`${startX},${cy + pipeHalfH} ${parabolaPts} ${startX},${cy - pipeHalfH}`}
                  fill="var(--diagram-blue-fill)"
                />
                <polyline points={parabolaPts} fill="none" stroke="var(--diagram-blue)" strokeWidth="2.8" />
                {/* Velocity arrows */}
                {res.samples.filter((_, i) => i % 4 === 0 && i > 0 && i < 40).map((s) => (
                  <line
                    key={s.rNorm}
                    x1={startX}
                    y1={toPy(s.rNorm)}
                    x2={toPx(s.u)}
                    y2={toPy(s.rNorm)}
                    stroke="var(--diagram-blue)"
                    strokeOpacity="0.55"
                    strokeWidth="1.8"
                  />
                ))}
                <SvgMathText
                  x={avgLineX}
                  y={cy - pipeHalfH - 16}
                  textAnchor="middle"
                  className="text-[11px] font-num font-bold fill-[var(--diagram-amber)]"
                  text={`v_{avg} = ${roundTo(res.meanVelocity, 3)} m/s`}
                />
                <SvgMathText
                  x={Math.min(svgW - 30, toPx(res.maxVelocity) + 6)}
                  y={cy + 4}
                  textAnchor={toPx(res.maxVelocity) > svgW - 115 ? 'end' : 'start'}
                  paintOrder="stroke"
                  stroke="var(--diagram-halo)"
                  strokeWidth={3.5}
                  className="text-[11px] font-num font-bold fill-[var(--diagram-blue)]"
                  text={`u_{max} = ${roundTo(res.maxVelocity, 3)}`}
                />
                <text x="64" y={cy - 6} textAnchor="middle" className="text-[11px] fill-[var(--diagram-muted)]">
                  {t('中心軸 r=0', 'Center r=0')}
                </text>
                <text x="64" y={cy + pipeHalfH - 6} textAnchor="middle" className="text-[11px] fill-[var(--diagram-muted)]">
                  {t('管壁 r=R', 'Wall r=R')}
                </text>
              </svg>
            </div>

            <details className="border-t border-[var(--border-subtle)] px-4 py-2 text-xs group">
              <summary className="diagram-summary flex items-center justify-between cursor-pointer font-semibold app-text-muted py-1 list-none">
                <span>
                  {t('数値一覧', 'Numerical summary')}
                </span>
                <ChevronDown className="h-3.5 w-3.5 transition-transform duration-150 group-open:rotate-180" aria-hidden="true" />
              </summary>
              <dl className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-2 pb-1 font-num">
                <div><dt className="app-text-muted"><MathText text={t('損失水頭 $h_f$', 'Head loss $h_f$')} /></dt><dd className="font-bold">{roundTo(res.headLoss, 4)} m</dd></div>
                <div><dt className="app-text-muted"><MathText text={t('DW検算 $h_f$', 'DW check $h_f$')} /></dt><dd className="font-bold">{roundTo(res.darcyCheckHeadLoss, 4)} m</dd></div>
                <div><dt className="app-text-muted"><MathText text={t('圧力勾配 $\\Delta p/L$', 'Pressure grad. $\\Delta p/L$')} /></dt><dd className="font-bold">{roundTo(res.pressureGradient, 2)} Pa/m</dd></div>
              </dl>
            </details>
          </div>

          <section className="app-surface rounded-xl p-4 space-y-2.5">
            <h2 className="text-sm font-semibold">
              {t('途中式（ハーゲン・ポアズイユの法則と f = 64/Re）', 'Step-by-Step Hagen–Poiseuille Equations')}
            </h2>
            <div className="@container">
              <div className="grid grid-cols-1 @2xl:grid-cols-2 gap-3 text-sm">
                <div className="app-surface-subtle rounded-lg p-3 min-w-0">
                  <MathFormula wrap math="u(r) = \frac{\Delta p}{4\mu L}(R^2 - r^2) = u_{\max}\left(1 - \frac{r^2}{R^2}\right)" />
                  <MathFormula wrap math={`Q = \\frac{\\pi D^4 \\Delta p}{128\\mu L} = ${roundTo(res.discharge * 1e6, 2)}\\text{ mL/s}`} />
                </div>
                <div className="app-surface-subtle rounded-lg p-3 min-w-0">
                  <MathFormula wrap math={`h_f = \\frac{\\Delta p}{\\rho g} = ${roundTo(res.headLoss, 4)}\\text{ m}\\ (g=9.80665)`} />
                  <MathFormula
                    wrap
                    math={
                      res.frictionFactor !== null
                        ? `f = \\frac{64}{Re} = \\frac{64}{${Math.round(res.reynoldsNumber)}} = ${roundTo(res.frictionFactor, 4)}`
                        : 'f = \\frac{64}{Re}\\ (Re > 0)'
                    }
                  />
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>

      <ChapterExercisePanel
        chapterTitle={t('Ch.3 円管内の層流（ハーゲン・ポアズイユ流れ）', 'Ch.3 Laminar Pipe Flow (Hagen–Poiseuille)')}
        heading={t(
          `第3章 演習問題（全${exercises.length}問）`,
          `Ch.3 Practice Problems (${exercises.length} Questions)`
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

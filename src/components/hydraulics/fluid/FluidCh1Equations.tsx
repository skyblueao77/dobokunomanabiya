import React, { useCallback, useMemo, useState } from 'react';
import { ChevronDown, RotateCcw } from 'lucide-react';
import {
  calculateContinuity1D,
  calculateNavierStokesScales,
  DEFAULT_WATER_NU_20C,
  STANDARD_WATER_DENSITY,
} from '../../../utils/hydraulicsFluidPhysics';
import { useI18n } from '../../../utils/i18n';
import { roundTo } from '../../../utils/parametricEngine';
import { SliderInput } from '../../SliderInput';
import { MathFormula } from '../../MathFormula';
import { MathText } from '../../MathText';
import { SvgMathText } from '../../svg/SvgMathText';
import { ChapterExercisePanel } from '../../continuum/ChapterExercisePanel';
import {
  buildFluidCh1Exercises,
  buildFluidCh1ParametricTemplates,
  type FluidCh1Preset,
} from './fluidCh1Exercises';
import type { StandardChapterProps } from '../../CourseModuleShell';

const DEFAULT_STATE = {
  velocity: 0.5,
  length: 0.05,
  nuTimes1e6: 1.0, // x 10^-6 m^2/s
  pressureDiff: 250,
  diameter1: 0.2,
  diameter2: 0.1,
  pipeVel1: 1.0,
};

const PRESETS: { label: string; labelEn: string; state: typeof DEFAULT_STATE }[] = [
  {
    label: '粘性支配（ストークス）',
    labelEn: 'Viscous (Stokes)',
    state: {
      velocity: 0.005,
      length: 0.01,
      nuTimes1e6: 100,
      pressureDiff: 50,
      diameter1: 0.2,
      diameter2: 0.15,
      pipeVel1: 0.2,
    },
  },
  {
    label: '層流境界（Re ≈ 2000）',
    labelEn: 'Laminar Limit (Re ≈ 2000)',
    state: {
      velocity: 0.04,
      length: 0.05,
      nuTimes1e6: 1.0,
      pressureDiff: 10,
      diameter1: 0.2,
      diameter2: 0.1,
      pipeVel1: 1.0,
    },
  },
  {
    label: '水路・管路の乱流',
    labelEn: 'Turbulent Water Flow',
    state: {
      velocity: 1.5,
      length: 0.2,
      nuTimes1e6: 1.0,
      pressureDiff: 2000,
      diameter1: 0.3,
      diameter2: 0.15,
      pipeVel1: 1.0,
    },
  },
];

export const FluidCh1Equations: React.FC<StandardChapterProps> = ({
  completedIds,
  onToggleDone,
  onMarkDone,
}) => {
  const { t, isEn } = useI18n();
  const [state, setState] = useState(DEFAULT_STATE);

  const scales = useMemo(
    () =>
      calculateNavierStokesScales({
        velocity: state.velocity,
        length: state.length,
        kinematicViscosity: state.nuTimes1e6 * 1e-6,
        density: STANDARD_WATER_DENSITY,
        pressureDiff: state.pressureDiff,
      }),
    [state.velocity, state.length, state.nuTimes1e6, state.pressureDiff]
  );

  const continuity = useMemo(
    () =>
      calculateContinuity1D(
        state.diameter1,
        state.diameter2,
        state.pipeVel1,
        STANDARD_WATER_DENSITY
      ),
    [state.diameter1, state.diameter2, state.pipeVel1]
  );

  const applyPreset = useCallback((next: FluidCh1Preset) => {
    setState((prev) => ({
      velocity: next.velocity,
      length: next.length,
      nuTimes1e6: roundTo(next.kinematicViscosity * 1e6, 2) || DEFAULT_WATER_NU_20C * 1e6,
      pressureDiff: next.pressureDiff,
      diameter1: next.diameter1 ?? prev.diameter1,
      diameter2: next.diameter2 ?? prev.diameter2,
      pipeVel1: next.pipeVel1 ?? prev.pipeVel1,
    }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const exercises = useMemo(
    () => buildFluidCh1Exercises(applyPreset, t),
    [applyPreset, t]
  );
  const parametricTemplates = useMemo(
    () => buildFluidCh1ParametricTemplates(applyPreset, t),
    [applyPreset, t]
  );

  const regimeLabel =
    scales.regimeCode === 'stokes'
      ? t('ストークス領域 (Re < 1)', 'Stokes Regime (Re < 1)')
      : scales.regimeCode === 'laminar'
        ? t('層流領域 (Re ≤ 2100)', 'Laminar Regime (Re ≤ 2100)')
        : scales.regimeCode === 'transitional'
          ? t('遷移領域 (2100 < Re < 4000)', 'Transitional (2100 < Re < 4000)')
          : t('乱流領域 (Re ≥ 4000)', 'Turbulent Regime (Re ≥ 4000)');

  const regimeBadgeClass =
    scales.regimeCode === 'turbulent'
      ? 'bg-red-500/15 text-red-800 dark:text-red-300 border-red-500/35'
      : scales.regimeCode === 'transitional'
        ? 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/40'
        : 'bg-blue-500/15 text-blue-800 dark:text-blue-300 border-blue-500/30';

  // Log-scale force-term balance bar chart for SVG
  const terms = [
    {
      key: 'inertia',
      label: t('慣性項 U^2/L', 'Inertia U^2/L'),
      val: scales.convectiveAccel,
      color: 'var(--diagram-blue)',
    },
    {
      key: 'pressure',
      label: t('圧力項 Δp/(ρL)', 'Pressure Δp/(ρL)'),
      val: Math.max(scales.pressureAccel, 1e-6),
      color: 'var(--diagram-teal)',
    },
    {
      key: 'gravity',
      label: t('重力項 g', 'Gravity g'),
      val: scales.gravityAccel,
      color: 'var(--diagram-amber)',
    },
    {
      key: 'viscous',
      label: t('粘性項 νU/L^2', 'Viscous νU/L^2'),
      val: Math.max(scales.viscousAccel, 1e-6),
      color: 'var(--diagram-red)',
    },
  ];
  const minExp = -5;
  const maxExp = 3;
  const toBarW = (val: number) => {
    const exp = Math.max(minExp, Math.min(maxExp, Math.log10(Math.max(val, 1e-6))));
    return Math.max(8, ((exp - minExp) / (maxExp - minExp)) * 220);
  };

  // Contraction pipe schematic (1D continuity + Bernoulli)
  const r1Px = Math.max(16, Math.min(48, (state.diameter1 / 0.4) * 48));
  const r2Px = Math.max(10, Math.min(48, (state.diameter2 / 0.4) * 48));
  const pipeCy = 70;

  return (
    <div className="space-y-6">
      {/* 1. 概念・支配方程式まとめ */}
      <section className="app-surface rounded-xl p-4 sm:p-5 space-y-4">
        <div className="border-b border-[var(--border-subtle)] pb-2.5">
          <h2 className="text-base sm:text-lg font-bold">
            {t(
              '1. 連続の式・オイラー方程式・ナビエ・ストークス方程式',
              '1. Continuity, Euler, and Navier–Stokes Equations'
            )}
          </h2>
          <p className="text-xs sm:text-sm app-text-muted mt-1 leading-relaxed">
            {t(
              '非圧縮性・等温流れ（ρ = 一定）では、質量保存則（連続の式）と運動量保存則（ナビエ・ストークス方程式）が基礎方程式です。粘性を無視した極限（Re → ∞）がオイラー方程式です。',
              'For incompressible isothermal flow (constant ρ), fluid motion is governed by mass conservation (continuity) and momentum conservation (Navier–Stokes). Neglecting viscosity (Re → ∞) yields the Euler equation.'
            )}
          </p>
        </div>

        <div className="@container">
          <div className="grid grid-cols-1 @2xl:grid-cols-2 gap-3 text-sm">
            <div className="app-surface-subtle rounded-lg p-3.5 space-y-1.5 min-w-0">
              <h3 className="text-xs font-bold app-text-muted">
                {t('連続の式（質量保存・非圧縮）', 'Continuity (Mass Conservation)')}
              </h3>
              <MathFormula wrap math="\nabla \cdot \mathbf{u} = 0 \quad \Longleftrightarrow \quad A_1 v_1 = A_2 v_2\ \text{(1D steady)}" />
            </div>
            <div className="app-surface-subtle rounded-lg p-3.5 space-y-1.5 min-w-0">
              <h3 className="text-xs font-bold app-text-muted">
                {t('オイラー方程式（完全流体・非粘性）', 'Euler Equation (Inviscid)')}
              </h3>
              <MathFormula wrap math="\frac{\partial \mathbf{u}}{\partial t} + (\mathbf{u}\cdot\nabla)\mathbf{u} = -\frac{1}{\rho}\nabla p + \mathbf{g}" />
            </div>
            <div className="app-surface-subtle rounded-lg p-3.5 space-y-1.5 min-w-0 @2xl:col-span-2">
              <h3 className="text-xs font-bold app-text-muted">
                {t('ナビエ・ストークス方程式と無次元化', 'Navier–Stokes Equation & Nondimensionalization')}
              </h3>
              <MathFormula
                wrap
                math="\underbrace{\frac{\partial \mathbf{u}^*}{\partial t^*}}_{\text{Unsteady}} + \underbrace{(\mathbf{u}^*\cdot\nabla^*)\mathbf{u}^*}_{\text{Inertia}} = -\underbrace{Eu\,\nabla^* p^*}_{\text{Pressure}} + \underbrace{\frac{1}{Fr^2}\,\hat{\mathbf{g}}}_{\text{Gravity}} + \underbrace{\frac{1}{Re}\,\nabla^{*2}\mathbf{u}^*}_{\text{Viscous}}"
              />
              <p className="text-xs app-text-muted pt-1">
                <MathText
                  text={t(
                    '無次元数: $Re = UL/\\nu$（慣性/粘性）、$Fr = U/\\sqrt{gL}$（慣性/重力）、$Eu = \\Delta p / (\\rho U^2)$（圧力/慣性）、$g = 9.80665$ m/s²。',
                    'Dimensionless groups: $Re = UL/\\nu$ (inertia/viscous), $Fr = U/\\sqrt{gL}$ (inertia/gravity), $Eu = \\Delta p / (\\rho U^2)$ (pressure/inertia), $g = 9.80665$ m/s².'
                  )}
                />
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 2. インタラクティブ・シミュレーター */}
      <div className="simulator-grid grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
        <aside className="simulator-controls lg:col-span-4 app-surface rounded-xl p-4 space-y-4">
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2">
            <h2 className="text-sm font-bold">
              {t('代表スケール・縮径管条件', 'Characteristic Scales & Pipe')}
            </h2>
            <button
              type="button"
              onClick={() => setState(DEFAULT_STATE)}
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
                onClick={() => setState(preset.state)}
                className="interactive-btn app-surface-subtle rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer"
              >
                {isEn ? preset.labelEn : preset.label}
              </button>
            ))}
          </div>

          <SliderInput
            label={t('代表流速', 'Char. Velocity')}
            symbol="U"
            symbolTex="U"
            unit="m/s"
            value={state.velocity}
            min={0.005}
            max={3.0}
            step={0.005}
            onChange={(v) => setState((p) => ({ ...p, velocity: v }))}
          />
          <SliderInput
            label={t('代表長さ', 'Char. Length')}
            symbol="L"
            symbolTex="L"
            unit="m"
            value={state.length}
            min={0.005}
            max={1.0}
            step={0.005}
            onChange={(v) => setState((p) => ({ ...p, length: v }))}
          />
          <SliderInput
            label={t('動粘性係数', 'Kin. Viscosity')}
            symbol="ν"
            symbolTex="\nu"
            unit="mm²/s"
            value={state.nuTimes1e6}
            min={0.5}
            max={150}
            step={0.5}
            onChange={(v) => setState((p) => ({ ...p, nuTimes1e6: v }))}
          />
          <SliderInput
            label={t('代表圧力差', 'Pressure Diff.')}
            symbol="Δp"
            symbolTex="\Delta p"
            unit="Pa"
            value={state.pressureDiff}
            min={0}
            max={5000}
            step={10}
            onChange={(v) => setState((p) => ({ ...p, pressureDiff: v }))}
          />

          <div className="border-t border-[var(--border-subtle)] pt-3 space-y-3">
            <p className="text-xs font-bold app-text-muted">
              {t('1次元連続の式・ベルヌーイ検算', '1D Continuity & Bernoulli Check')}
            </p>
            <SliderInput
              label={t('上流管径', 'Upstream Dia.')}
              symbol="D1"
              symbolTex="D_1"
              unit="m"
              value={state.diameter1}
              min={0.08}
              max={0.4}
              step={0.02}
              onChange={(v) => setState((p) => ({ ...p, diameter1: v }))}
            />
            <SliderInput
              label={t('下流管径', 'Downstream Dia.')}
              symbol="D2"
              symbolTex="D_2"
              unit="m"
              value={state.diameter2}
              min={0.05}
              max={0.4}
              step={0.01}
              onChange={(v) => setState((p) => ({ ...p, diameter2: v }))}
            />
            <SliderInput
              label={t('上流流速', 'Upstream Vel.')}
              symbol="v1"
              symbolTex="v_1"
              unit="m/s"
              value={state.pipeVel1}
              min={0.2}
              max={3.0}
              step={0.1}
              onChange={(v) => setState((p) => ({ ...p, pipeVel1: v }))}
            />
          </div>
        </aside>

        <div className="lg:col-span-8 space-y-5">
          {/* SVG 1: N-S term magnitude comparison (log scale) */}
          <div className="app-surface rounded-xl overflow-hidden">
            <div className="app-surface-subtle border-x-0 border-t-0 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold">
                {t('各項のオーダー比較（対数スケール, m/s²）', 'Force-Term Order Comparison (Log Scale, m/s²)')}
              </h2>
              <span className={`inline-flex items-center text-xs font-bold px-2.5 py-0.5 rounded-full border ${regimeBadgeClass}`}>
                {regimeLabel}
              </span>
            </div>
            <div className="p-3">
              <svg
                viewBox="0 0 460 190"
                className="w-full h-auto block select-none"
                role="img"
                aria-label={t(
                  `ナビエ・ストークス方程式の各項加速度スケール比較。Re=${Math.round(scales.reynoldsNumber)}、Fr=${roundTo(scales.froudeNumber, 2)}、Eu=${roundTo(scales.eulerNumber, 2)}。`,
                  `Log-scale comparison of Navier-Stokes acceleration terms. Re=${Math.round(scales.reynoldsNumber)}, Fr=${roundTo(scales.froudeNumber, 2)}, Eu=${roundTo(scales.eulerNumber, 2)}.`
                )}
              >
                {terms.map((item, idx) => {
                  const y = 26 + idx * 36;
                  const barW = toBarW(item.val);
                  return (
                    <g key={item.key}>
                      <SvgMathText
                        x="130"
                        y={y + 16}
                        textAnchor="end"
                        className="text-xs font-semibold fill-current"
                        text={item.label}
                      />
                      <rect
                        x="140"
                        y={y}
                        width="220"
                        height="22"
                        rx="4"
                        fill="currentColor"
                        fillOpacity="0.08"
                      />
                      <rect
                        x="140"
                        y={y}
                        width={barW}
                        height="22"
                        rx="4"
                        fill={item.color}
                      />
                      <text
                        x="370"
                        y={y + 16}
                        className="text-xs font-mono-num font-bold fill-current"
                      >
                        {item.val >= 0.01 && item.val < 1000
                          ? item.val.toFixed(2)
                          : item.val.toExponential(1)}
                      </text>
                    </g>
                  );
                })}
                <line x1="140" y1="164" x2="360" y2="164" stroke="var(--diagram-muted)" strokeWidth="1" />
                {[-5, -3, -1, 1, 3].map((exp) => {
                  const gx = 140 + ((exp - minExp) / (maxExp - minExp)) * 220;
                  return (
                    <g key={exp}>
                      <line x1={gx} y1="164" x2={gx} y2="169" stroke="var(--diagram-muted)" strokeWidth="1" />
                      <SvgMathText
                        x={gx}
                        y="182"
                        textAnchor="middle"
                        className="text-[11px] font-mono-num fill-[var(--diagram-muted)]"
                        text={`10^{${exp}}`}
                      />
                    </g>
                  );
                })}
              </svg>
            </div>

            <details className="border-t border-[var(--border-subtle)] px-4 py-2 text-xs group">
              <summary className="diagram-summary flex items-center justify-between cursor-pointer font-semibold app-text-muted py-1 list-none">
                <span>
                  {t('無次元数の数値サマリー（支援技術・検算用）', 'Dimensionless Summary (Screen Reader & Verification)')}
                </span>
                <ChevronDown className="h-3.5 w-3.5 transition-transform duration-150 group-open:rotate-180" aria-hidden="true" />
              </summary>
              <dl className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-2 pb-1 font-mono-num">
                <div><dt className="app-text-muted"><MathText text="$Re = UL/\nu$" /></dt><dd className="font-bold">{Math.round(scales.reynoldsNumber).toLocaleString()}</dd></div>
                <div><dt className="app-text-muted"><MathText text="$Fr = U/\sqrt{gL}$" /></dt><dd className="font-bold">{roundTo(scales.froudeNumber, 3)}</dd></div>
                <div><dt className="app-text-muted"><MathText text="$Eu = \Delta p/(\rho U^2)$" /></dt><dd className="font-bold">{roundTo(scales.eulerNumber, 3)}</dd></div>
                <div><dt className="app-text-muted"><MathText text="$1/Re$" /></dt><dd className="font-bold">{scales.invRe.toExponential(2)}</dd></div>
                <div><dt className="app-text-muted"><MathText text="$1/Fr^2$" /></dt><dd className="font-bold">{roundTo(scales.invFrSq, 2)}</dd></div>
                <div><dt className="app-text-muted"><MathText text="$\mu = \rho\nu$" /></dt><dd className="font-bold">{scales.dynamicViscosity.toExponential(2)} Pa·s</dd></div>
              </dl>
            </details>
          </div>

          {/* SVG 2: 1D Continuity & Bernoulli pipe */}
          <div className="app-surface rounded-xl overflow-hidden">
            <div className="app-surface-subtle border-x-0 border-t-0 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold">
                {t('連続の式・水平オイラー流れ（縮径／拡径管）', '1D Continuity & Horizontal Euler Flow')}
              </h2>
              <span className="text-xs font-mono-num app-text-muted">
                Q = {(continuity.discharge * 1000).toFixed(2)} L/s
              </span>
            </div>
            <div className="p-3">
              <svg
                viewBox="0 0 460 140"
                className="w-full h-auto block select-none"
                role="img"
                aria-label={t(
                  `上流管径${state.diameter1}m・流速${state.pipeVel1}m/sから下流管径${state.diameter2}mへ変化し、下流流速${roundTo(continuity.velocity2, 2)}m/s、圧力降下${roundTo(continuity.dynamicPressureDelta / 1000, 2)}kPa。`,
                  `Pipe changes from D1=${state.diameter1} m (v1=${state.pipeVel1} m/s) to D2=${state.diameter2} m, giving v2=${roundTo(continuity.velocity2, 2)} m/s and pressure drop ${roundTo(continuity.dynamicPressureDelta / 1000, 2)} kPa.`
                )}
              >
                <polygon
                  points={`30,${pipeCy - r1Px} 180,${pipeCy - r1Px} 280,${pipeCy - r2Px} 430,${pipeCy - r2Px} 430,${pipeCy + r2Px} 280,${pipeCy + r2Px} 180,${pipeCy + r1Px} 30,${pipeCy + r1Px}`}
                  fill="var(--diagram-blue-fill)"
                  stroke="currentColor"
                  strokeWidth="2.5"
                />
                {/* Velocity arrows */}
                <line x1="70" y1={pipeCy} x2="128" y2={pipeCy} stroke="var(--diagram-blue)" strokeWidth="3" />
                <polygon points={`135,${pipeCy} 125,${pipeCy - 5} 125,${pipeCy + 5}`} fill="var(--diagram-blue)" />
                <line
                  x1="315"
                  y1={pipeCy}
                  x2={Math.min(410, 315 + Math.max(25, Math.min(95, continuity.velocityRatio * 24)))}
                  y2={pipeCy}
                  stroke="var(--diagram-red)"
                  strokeWidth="3"
                />
                <polygon
                  points={`${Math.min(416, 321 + Math.max(25, Math.min(95, continuity.velocityRatio * 24)))},${pipeCy} ${Math.min(406, 311 + Math.max(25, Math.min(95, continuity.velocityRatio * 24)))},${pipeCy - 5} ${Math.min(406, 311 + Math.max(25, Math.min(95, continuity.velocityRatio * 24)))},${pipeCy + 5}`}
                  fill="var(--diagram-red)"
                />
                <SvgMathText
                  x="105"
                  y="18"
                  textAnchor="middle"
                  className="text-xs font-mono-num font-bold fill-current"
                  text={`D_1 = ${state.diameter1} m, v_1 = ${state.pipeVel1} m/s`}
                />
                <SvgMathText
                  x="355"
                  y="18"
                  textAnchor="middle"
                  className="text-xs font-mono-num font-bold fill-[var(--diagram-red)]"
                  text={`D_2 = ${state.diameter2} m, v_2 = ${roundTo(continuity.velocity2, 2)} m/s`}
                />
                <SvgMathText
                  x="230"
                  y="132"
                  textAnchor="middle"
                  className="text-xs font-mono-num font-semibold fill-[var(--diagram-muted)]"
                  text={t(
                    `圧力変化 p_1 − p_2 = ${roundTo(continuity.dynamicPressureDelta / 1000, 2)} kPa（非粘性水平）`,
                    `Pressure drop p_1 − p_2 = ${roundTo(continuity.dynamicPressureDelta / 1000, 2)} kPa (inviscid horizontal)`
                  )}
                />
              </svg>
            </div>
          </div>
        </div>
      </div>

      <ChapterExercisePanel
        chapterTitle={t('Ch.1 流体の運動方程式', 'Ch.1 Fluid Equations of Motion')}
        heading={t(
          `第1章 演習問題（全${exercises.length}問）`,
          `Ch.1 Practice Problems (${exercises.length} Questions)`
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

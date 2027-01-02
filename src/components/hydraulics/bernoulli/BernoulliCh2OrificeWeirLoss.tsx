import React, { useCallback, useId, useMemo, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import {
  solveOrificeJet,
  solveSuddenContraction,
  solveSuddenExpansion,
  solveWeirFlow,
} from '../../../utils/hydraulicsBernoulliPhysics';
import { useI18n } from '../../../utils/i18n';
import { scrollToTopSafe } from '../../../utils/mediaQuery';
import { roundTo } from '../../../utils/parametricEngine';
import { SliderInput } from '../../SliderInput';
import { MathFormula } from '../../MathFormula';
import { MathText } from '../../MathText';
import { SvgMathText } from '../../svg/SvgMathText';
import { DraftingDefs, WaterLevelSymbol } from '../../svg/DraftingDefs';
import { SimulatorStageCard } from '../../SimulatorStageCard';
import { ResultSummaryStrip } from '../../UnitTabs';
import { ChapterExercisePanel } from '../../continuum/ChapterExercisePanel';
import {
  buildBernCh2Exercises,
  buildBernCh2ParametricTemplates,
  type BernCh2Preset,
} from './bernoulliCh2Exercises';
import type { StandardChapterProps } from '../../CourseModuleShell';

const DEFAULT_STATE: BernCh2Preset = {
  mode: 'orifice',
  headM: 4,
  orificeDiameterMm: 100,
  cv: 0.98,
  cc: 0.62,
  dropY0M: 1,
  weirType: 'rectangular',
  widthM: 1.5,
  notchAngleDeg: 90,
  weirCd: 0.62,
  d1Mm: 100,
  d2Mm: 200,
  dischargeM3s: 0.04,
};

export const BernoulliCh2OrificeWeirLoss: React.FC<StandardChapterProps> = ({
  completedIds,
  onToggleDone,
  onMarkDone,
}) => {
  const { t } = useI18n();
  const uid = useId();
  const [state, setState] = useState<BernCh2Preset>(DEFAULT_STATE);

  const orifRes = useMemo(
    () =>
      solveOrificeJet({
        headM: state.headM,
        orificeDiameterMm: state.orificeDiameterMm,
        cv: state.cv,
        cc: state.cc,
        dropY0M: state.dropY0M,
      }),
    [state]
  );

  const weirRes = useMemo(
    () =>
      solveWeirFlow({
        weirType: state.weirType,
        headM: state.mode === 'weir' ? state.headM : 0.3,
        widthM: state.widthM,
        notchAngleDeg: state.notchAngleDeg,
        cd: state.weirCd,
      }),
    [state]
  );

  const expRes = useMemo(
    () =>
      solveSuddenExpansion({
        d1Mm: Math.min(state.d1Mm, state.d2Mm),
        d2Mm: Math.max(state.d1Mm, state.d2Mm),
        dischargeM3s: state.dischargeM3s,
      }),
    [state]
  );

  const contRes = useMemo(
    () =>
      solveSuddenContraction({
        d1Mm: Math.max(state.d1Mm, state.d2Mm),
        d2Mm: Math.min(state.d1Mm, state.d2Mm),
        dischargeM3s: state.dischargeM3s,
      }),
    [state]
  );

  const applyPreset = useCallback((next: BernCh2Preset) => {
    setState(next);
    scrollToTopSafe();
  }, []);

  const exercises = useMemo(() => buildBernCh2Exercises(applyPreset, t), [applyPreset, t]);
  const parametricTemplates = useMemo(
    () => buildBernCh2ParametricTemplates(applyPreset, t),
    [applyPreset, t]
  );

  const summaryItems =
    state.mode === 'orifice'
      ? [
          { label: '$C_d$', value: `${roundTo(orifRes.cd, 3)}` },
          { label: '$v_{\\text{act}}$', value: `${roundTo(orifRes.vActualMs, 2)} m/s` },
          { label: '$Q$', value: `${roundTo(orifRes.qLs, 2)} L/s`, tone: 'accent' as const },
          { label: '$X$', value: `${roundTo(orifRes.jetReachXM, 2)} m`, tone: 'ok' as const },
          { label: '$h_L$', value: `${roundTo(orifRes.headLossM, 3)} m` },
        ]
      : state.mode === 'weir'
        ? [
            { label: t('型式', 'Type'), value: state.weirType === 'rectangular' ? t('長方形', 'Rect.') : t('三角', 'V-notch') },
            { label: '$Q$', value: `${roundTo(weirRes.qM3s, 3)} m³/s`, tone: 'accent' as const },
            { label: '$Q$ (L/s)', value: `${roundTo(weirRes.qLs, 1)} L/s`, tone: 'ok' as const },
            { label: t('べき指数', 'Exponent'), value: `${weirRes.exponent}` },
          ]
        : [
            { label: '$\\zeta_e$', value: `${roundTo(expRes.zetaE, 3)}` },
            { label: '$h_e$', value: `${roundTo(expRes.headLossM, 3)} m`, tone: 'danger' as const },
            { label: '$\\Delta p$', value: `${roundTo(expRes.deltaPKpa, 2)} kPa`, tone: 'ok' as const },
            { label: t('急縮小 $\\zeta_c$', 'Contr. $\\zeta_c$'), value: `${roundTo(contRes.zetaC, 3)}` },
          ];

  // Jet parabola points for orifice mode
  const jetPts = Array.from({ length: 18 }, (_, i) => {
    const f = i / 17;
    const xPx = 152 + f * Math.min(280, orifRes.jetReachXM * 48);
    const yPx = 128 + f * f * Math.min(100, state.dropY0M * 42);
    return `${xPx.toFixed(1)},${yPx.toFixed(1)}`;
  }).join(' L ');

  return (
    <div className="space-y-6">
      <section data-unit-tab-section="notes" className="app-surface rounded-xl p-4 sm:p-5 space-y-3">
        <h2 className="text-base sm:text-lg font-bold">
          {t('オリフィス・堰・ボルダ–カルノー急拡大損失', 'Orifices, Weirs & Borda–Carnot Local Losses')}
        </h2>
        <p className="text-xs sm:text-sm app-text-muted leading-relaxed">
          <MathText
            text={t(
              '重力加速度 $g = 9.80665\\text{ m/s}^2$ を用い、流量測定の基本要素（オリフィス・長方形堰・三角堰）と管径急変に伴う局所損失（ボルダ–カルノー急拡大・縮流に基づく急縮小）を比較します。',
              'Using $g = 9.80665\\text{ m/s}^2$, explore discharge measurement devices (orifices, rectangular & V-notch weirs) and local pipe-transition losses (Borda–Carnot sudden expansion and vena-contracta sudden contraction).'
            )}
          />
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="app-surface-subtle rounded-lg px-3 py-2 overflow-x-auto">
            <MathFormula wrap math="Q = C_d A_0\sqrt{2gH}, \qquad X = 2C_v\sqrt{H y_0}" />
          </div>
          <div className="app-surface-subtle rounded-lg px-3 py-2 overflow-x-auto">
            <MathFormula wrap math="h_e = \frac{(v_1 - v_2)^2}{2g}, \qquad \Delta p = \rho v_2(v_1 - v_2)" />
          </div>
        </div>
      </section>

      <div className="simulator-grid grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
        <aside className="simulator-controls lg:col-span-4 app-surface rounded-xl p-4 space-y-4">
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2">
            <h2 className="text-sm font-bold">{t('装置モード・条件', 'Device & Inputs')}</h2>
            <button
              type="button"
              onClick={() => setState(DEFAULT_STATE)}
              className="interactive-btn app-surface-subtle inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-medium cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              {t('初期値', 'Reset')}
            </button>
          </div>
          <div role="group" aria-label={t('解析モード切替', 'Analysis mode')} className="grid grid-cols-3 gap-1.5 text-xs">
            {(
              [
                { value: 'orifice', label: t('オリフィス', 'Orifice') },
                { value: 'weir', label: t('堰', 'Weir') },
                { value: 'expansion', label: t('急拡大', 'Expansion') },
              ] as const
            ).map((opt) => (
              <button
                key={opt.value}
                type="button"
                aria-pressed={state.mode === opt.value}
                onClick={() =>
                  setState((p) => ({
                    ...p,
                    mode: opt.value,
                    headM: opt.value === 'weir' ? Math.min(1.2, Math.max(0.05, p.headM === 4 ? 0.3 : p.headM)) : opt.value === 'orifice' && p.headM < 0.5 ? 4 : p.headM,
                  }))
                }
                className={`interactive-btn rounded-md px-2 py-1.5 font-semibold cursor-pointer ${
                  state.mode === opt.value ? 'bg-blue-700 text-white border border-blue-700' : 'app-surface-subtle'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {state.mode === 'orifice' && (
            <>
              <SliderInput label={t('作用水頭', 'Head')} symbol="H" symbolTex="H" unit="m" value={state.headM} min={0.5} max={8} step={0.5} onChange={(v) => setState((p) => ({ ...p, headM: v }))} />
              <SliderInput label={t('口径', 'Diameter')} symbol="d" symbolTex="d" unit="mm" value={state.orificeDiameterMm} min={40} max={200} step={10} onChange={(v) => setState((p) => ({ ...p, orificeDiameterMm: v }))} />
              <SliderInput label={t('流速係数', 'Velocity Coeff.')} symbol="Cv" symbolTex="C_v" unit="-" value={state.cv} min={0.8} max={1.0} step={0.01} onChange={(v) => setState((p) => ({ ...p, cv: v }))} />
              <SliderInput label={t('収縮係数', 'Contraction Coeff.')} symbol="Cc" symbolTex="C_c" unit="-" value={state.cc} min={0.55} max={1.0} step={0.01} onChange={(v) => setState((p) => ({ ...p, cc: v }))} />
              <SliderInput label={t('落下高さ', 'Drop Height')} symbol="y0" symbolTex="y_0" unit="m" value={state.dropY0M} min={0.5} max={3} step={0.25} onChange={(v) => setState((p) => ({ ...p, dropY0M: v }))} />
            </>
          )}

          {state.mode === 'weir' && (
            <>
              <div role="group" aria-label={t('堰の形状', 'Weir type')} className="grid grid-cols-2 gap-1.5 text-xs">
                {(
                  [
                    { value: 'rectangular', label: t('長方形堰', 'Rectangular') },
                    { value: 'v-notch', label: t('三角堰 (V)', 'V-Notch') },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={state.weirType === opt.value}
                    onClick={() => setState((p) => ({ ...p, weirType: opt.value }))}
                    className={`interactive-btn rounded-md px-2 py-1 font-semibold cursor-pointer ${
                      state.weirType === opt.value ? 'bg-blue-700 text-white border border-blue-700' : 'app-surface-subtle'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              <SliderInput label={t('越流水頭', 'Weir Head')} symbol="H" symbolTex="H" unit="m" value={state.headM} min={0.05} max={1.2} step={0.05} onChange={(v) => setState((p) => ({ ...p, headM: v }))} />
              {state.weirType === 'rectangular' ? (
                <SliderInput label={t('堰幅', 'Crest Width')} symbol="B" symbolTex="B" unit="m" value={state.widthM} min={0.5} max={4} step={0.1} onChange={(v) => setState((p) => ({ ...p, widthM: v }))} />
              ) : (
                <SliderInput label={t('頂角', 'Notch Angle')} symbol="θ" symbolTex="\theta" unit="°" value={state.notchAngleDeg} min={30} max={120} step={5} onChange={(v) => setState((p) => ({ ...p, notchAngleDeg: v }))} />
              )}
              <SliderInput label={t('流量係数', 'Discharge Coeff.')} symbol="Cd" symbolTex="C_d" unit="-" value={state.weirCd} min={0.55} max={0.7} step={0.01} onChange={(v) => setState((p) => ({ ...p, weirCd: v }))} />
            </>
          )}

          {state.mode === 'expansion' && (
            <>
              <SliderInput label={t('細管径', 'Small Diameter')} symbol="d1" symbolTex="d_1" unit="mm" value={state.d1Mm} min={50} max={180} step={10} onChange={(v) => setState((p) => ({ ...p, d1Mm: v, d2Mm: Math.max(p.d2Mm, v) }))} />
              <SliderInput label={t('太管径', 'Large Diameter')} symbol="d2" symbolTex="d_2" unit="mm" value={state.d2Mm} min={state.d1Mm} max={300} step={10} onChange={(v) => setState((p) => ({ ...p, d2Mm: v }))} />
              <SliderInput label={t('流量', 'Discharge')} symbol="Q" symbolTex="Q" unit="m³/s" value={state.dischargeM3s} min={0.01} max={0.1} step={0.005} onChange={(v) => setState((p) => ({ ...p, dischargeM3s: v }))} />
            </>
          )}
        </aside>

        <div className="lg:col-span-8 space-y-5">
          <SimulatorStageCard
            title={
              <h2 className="text-sm font-semibold">
                {state.mode === 'orifice'
                  ? t('オリフィス水槽と自由噴流軌跡', 'Orifice Tank & Jet Trajectory')
                  : state.mode === 'weir'
                    ? t('越流堰の正面模式図', 'Weir Front Elevation')
                    : t('急拡大管と渦損失（ボルダ–カルノー）', 'Sudden Expansion & Eddy Loss')}
              </h2>
            }
            footer={<ResultSummaryStrip items={summaryItems} />}
          >
            <div className="p-3">
              {state.mode === 'orifice' && (
                <svg viewBox="0 0 540 262" className="w-full h-auto block select-none" role="img" aria-label={t(`オリフィス流量 ${roundTo(orifRes.qLs, 1)} L/s、到達距離 ${roundTo(orifRes.jetReachXM, 2)} m。`, `Orifice discharge ${roundTo(orifRes.qLs, 1)} L/s, horizontal reach ${roundTo(orifRes.jetReachXM, 2)} m.`)}>
                  <defs><DraftingDefs idPrefix={uid} /></defs>
                  {/* Tank */}
                  <rect x="60" y="42" width="90" height="170" fill="var(--diagram-blue-fill)" stroke="currentColor" strokeWidth="2" />
                  <WaterLevelSymbol x={105} y={42} />
                  {/* Orifice opening */}
                  <rect x="147" y="121" width="6" height="14" fill="var(--surface-card)" />
                  {/* Jet trajectory */}
                  <path d={`M ${jetPts}`} fill="none" stroke="var(--diagram-blue)" strokeWidth="4" strokeLinecap="round" />
                  <line x1="152" y1="128" x2="152" y2={128 + Math.min(100, state.dropY0M * 42)} stroke="currentColor" strokeDasharray="3 3" strokeOpacity="0.5" />
                  <line x1="152" y1={128 + Math.min(100, state.dropY0M * 42)} x2={152 + Math.min(280, orifRes.jetReachXM * 48)} y2={128 + Math.min(100, state.dropY0M * 42)} stroke="var(--diagram-emerald)" strokeWidth="1.8" />
                  <SvgMathText x="105" y="88" textAnchor="middle" className="text-[11px] font-num font-bold fill-[var(--diagram-blue)]" text={`H = ${state.headM} m`} />
                  <SvgMathText x={152 + Math.min(280, orifRes.jetReachXM * 48) / 2} y={Math.min(246, 144 + Math.min(100, state.dropY0M * 42))} textAnchor="middle" className="text-[11px] font-num font-bold fill-[var(--diagram-emerald)]" text={`X = ${roundTo(orifRes.jetReachXM, 2)} m`} />
                </svg>
              )}
              {state.mode === 'weir' && (
                <svg viewBox="0 0 540 230" className="w-full h-auto block select-none" role="img" aria-label={t(`越流堰の流量 ${roundTo(weirRes.qM3s, 3)} m³/s。`, `Weir discharge ${roundTo(weirRes.qM3s, 3)} m³/s.`)}>
                  {state.weirType === 'rectangular' ? (
                    <>
                      <rect x="90" y="60" width="360" height="140" fill="none" stroke="currentColor" strokeWidth="2.5" />
                      <rect x="160" y="88" width="220" height="112" fill="var(--diagram-blue-fill)" stroke="var(--diagram-blue)" strokeWidth="2" />
                      <SvgMathText x="270" y="138" textAnchor="middle" className="text-xs font-num font-bold fill-[var(--diagram-blue)]" text={`B = ${state.widthM} m, H = ${roundTo(Math.min(1.2, state.headM), 2)} m`} />
                      <SvgMathText x="270" y="160" textAnchor="middle" className="text-xs font-num font-bold fill-[var(--diagram-emerald)]" text={`Q = ${roundTo(weirRes.qM3s, 3)} m³/s`} />
                    </>
                  ) : (
                    <>
                      <rect x="90" y="55" width="360" height="145" fill="none" stroke="currentColor" strokeWidth="2.5" />
                      <polygon points="180,68 360,68 270,185" fill="var(--diagram-blue-fill)" stroke="var(--diagram-blue)" strokeWidth="2" />
                      <SvgMathText x="270" y="106" textAnchor="middle" className="text-xs font-num font-bold fill-[var(--diagram-blue)]" text={`θ = ${state.notchAngleDeg}°, H = ${roundTo(Math.min(1.2, state.headM), 2)} m`} />
                      <SvgMathText x="270" y="130" textAnchor="middle" className="text-xs font-num font-bold fill-[var(--diagram-emerald)]" text={`Q = ${roundTo(weirRes.qLs, 1)} L/s`} />
                    </>
                  )}
                </svg>
              )}
              {state.mode === 'expansion' && (
                <svg viewBox="0 0 540 220" className="w-full h-auto block select-none" role="img" aria-label={t(`急拡大損失 ${roundTo(expRes.headLossM, 3)} m、圧力回復 ${roundTo(expRes.deltaPKpa, 2)} kPa。`, `Sudden expansion loss ${roundTo(expRes.headLossM, 3)} m, pressure rise ${roundTo(expRes.deltaPKpa, 2)} kPa.`)}>
                  <rect x="60" y="95" width="180" height="50" fill="var(--diagram-blue-fill)" stroke="currentColor" strokeWidth="2" />
                  <rect x="240" y="55" width="240" height="130" fill="var(--diagram-blue-fill)" stroke="currentColor" strokeWidth="2" />
                  {/* Eddy arcs */}
                  <circle cx="268" cy="75" r="10" fill="none" stroke="var(--diagram-amber)" strokeWidth="1.6" strokeDasharray="3 2" />
                  <circle cx="268" cy="165" r="10" fill="none" stroke="var(--diagram-amber)" strokeWidth="1.6" strokeDasharray="3 2" />
                  <SvgMathText x="150" y="124" textAnchor="middle" className="text-xs font-num font-bold fill-[var(--diagram-blue)]" text={`v_1 = ${roundTo(expRes.v1Ms, 2)} m/s`} />
                  <SvgMathText x="360" y="124" textAnchor="middle" className="text-xs font-num font-bold fill-[var(--diagram-blue)]" text={`v_2 = ${roundTo(expRes.v2Ms, 2)} m/s`} />
                  <SvgMathText x="360" y="42" textAnchor="middle" className="text-xs font-num font-bold fill-[var(--diagram-red)]" text={`h_e = ${roundTo(expRes.headLossM, 3)} m (Δp = +${roundTo(expRes.deltaPKpa, 2)} kPa)`} />
                </svg>
              )}
            </div>
          </SimulatorStageCard>

          <div className="app-surface rounded-xl p-4 text-xs space-y-1.5">
            <MathFormula
              wrap
              math={
                state.mode === 'weir' && state.weirType === 'v-notch'
                  ? 'Q = \\frac{8}{15} C_d \\tan\\!\\left(\\frac{\\theta}{2}\\right)\\sqrt{2g}\\,H^{5/2}'
                  : state.mode === 'weir'
                    ? 'Q = \\frac{2}{3} C_d B \\sqrt{2g}\\,H^{3/2}'
                    : state.mode === 'expansion'
                      ? `h_e = \\frac{(v_1-v_2)^2}{2g} = ${roundTo(expRes.headLossM, 3)}\\text{ m},\\quad h_c = \\zeta_c \\frac{v_2^2}{2g} = ${roundTo(contRes.headLossM, 3)}\\text{ m}`
                      : `C_d = C_v C_c = ${roundTo(orifRes.cd, 3)},\\quad Q = ${roundTo(orifRes.qLs, 2)}\\text{ L/s}`
              }
            />
            {state.mode === 'expansion' && (
              <p className="app-text-muted">
                <MathText
                  text={t(
                    `急縮小は縮流係数 $C_c = 0.62 + 0.38(A_2/A_1)^3 = ${roundTo(contRes.cc, 3)}$ に基づくボルダ–カルノー近似 $\\zeta_c = (1/C_c - 1)^2 = ${roundTo(contRes.zetaC, 3)}$ で評価しています。`,
                    `Sudden contraction uses the vena-contracta relation $C_c = 0.62 + 0.38(A_2/A_1)^3 = ${roundTo(contRes.cc, 3)}$ and $\\zeta_c = (1/C_c - 1)^2 = ${roundTo(contRes.zetaC, 3)}$.`
                  )}
                />
              </p>
            )}
          </div>
        </div>
      </div>

      <ChapterExercisePanel
        chapterTitle={t('Ch.2 オリフィス・堰・局所損失', 'Ch.2 Orifice, Weir & Losses')}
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

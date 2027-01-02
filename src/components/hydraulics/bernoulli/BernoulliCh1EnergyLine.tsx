import React, { useCallback, useId, useMemo, useState } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { solveVenturiBernoulli } from '../../../utils/hydraulicsBernoulliPhysics';
import { useI18n } from '../../../utils/i18n';
import { scrollToTopSafe } from '../../../utils/mediaQuery';
import { roundTo } from '../../../utils/parametricEngine';
import { SliderInput } from '../../SliderInput';
import { MathFormula } from '../../MathFormula';
import { MathText } from '../../MathText';
import { SvgMathText } from '../../svg/SvgMathText';
import { DraftingDefs } from '../../svg/DraftingDefs';
import { SimulatorStageCard } from '../../SimulatorStageCard';
import { ResultSummaryStrip } from '../../UnitTabs';
import { ChapterExercisePanel } from '../../continuum/ChapterExercisePanel';
import {
  buildBernCh1Exercises,
  buildBernCh1ParametricTemplates,
  type BernCh1Preset,
} from './bernoulliCh1Exercises';
import type { StandardChapterProps } from '../../CourseModuleShell';

const DEFAULT_STATE: BernCh1Preset = {
  d1Mm: 200,
  d2Mm: 100,
  dischargeM3s: 0.04,
  z1M: 2,
  z2M: 2,
  p1Kpa: 150,
  headLossM: 0.2,
  manometerSG: 13.6,
};

const PRESETS: { label: string; labelEn: string; state: BernCh1Preset }[] = [
  { label: '水平ベンチュリ（標準）', labelEn: 'Horizontal Venturi', state: DEFAULT_STATE },
  { label: '無損失（理論比較）', labelEn: 'Frictionless (hL=0)', state: { ...DEFAULT_STATE, headLossM: 0 } },
  { label: '高流速（負圧・キャビテーション）', labelEn: 'Cavitation Risk', state: { ...DEFAULT_STATE, d2Mm: 80, dischargeM3s: 0.09, p1Kpa: 50, headLossM: 0 } },
  { label: '上り勾配配管', labelEn: 'Ascending Pipe', state: { ...DEFAULT_STATE, z1M: 1, z2M: 5, p1Kpa: 160 } },
];

export const BernoulliCh1EnergyLine: React.FC<StandardChapterProps> = ({
  completedIds,
  onToggleDone,
  onMarkDone,
}) => {
  const { t, isEn } = useI18n();
  const uid = useId();
  const [state, setState] = useState<BernCh1Preset>(DEFAULT_STATE);

  const res = useMemo(() => solveVenturiBernoulli(state), [state]);

  const applyPreset = useCallback((next: BernCh1Preset) => {
    setState(next);
    scrollToTopSafe();
  }, []);

  const exercises = useMemo(() => buildBernCh1Exercises(applyPreset, t), [applyPreset, t]);
  const parametricTemplates = useMemo(
    () => buildBernCh1ParametricTemplates(applyPreset, t),
    [applyPreset, t]
  );

  const svgW = 560;
  const svgH = 290;
  const padL = 56;
  const padR = 46;
  const drawW = svgW - padL - padR;
  const plotTop = 36;
  const plotBot = 248;
  const plotH = plotBot - plotTop;

  const minHead = Math.min(0, state.z1M, state.z2M, res.hgl1M, res.hgl2M, ...res.profile.map((p) => p.hglM)) - 0.8;
  const maxHead = Math.max(4, res.egl1M, res.egl2M, ...res.profile.map((p) => p.eglM)) + 1.2;
  const spanHead = Math.max(2, maxHead - minHead);

  const xOf = (s: number) => padL + s * drawW;
  const yOf = (h: number) => plotBot - ((h - minHead) / spanHead) * plotH;

  const eglPath = res.profile.map((p) => `${xOf(p.s).toFixed(1)},${yOf(p.eglM).toFixed(1)}`).join(' L ');
  const hglPath = res.profile.map((p) => `${xOf(p.s).toFixed(1)},${yOf(p.hglM).toFixed(1)}`).join(' L ');

  const pipeTopPts = res.profile.map((p) => {
    const rPx = Math.max(7, (p.dM / 0.3) * 20);
    return `${xOf(p.s).toFixed(1)},${(yOf(p.zM) - rPx).toFixed(1)}`;
  });
  const pipeBotPts = [...res.profile].reverse().map((p) => {
    const rPx = Math.max(7, (p.dM / 0.3) * 20);
    return `${xOf(p.s).toFixed(1)},${(yOf(p.zM) + rPx).toFixed(1)}`;
  });
  const pipePolygon = `${pipeTopPts.join(' ')} ${pipeBotPts.join(' ')}`;

  const summaryItems = [
    { label: '$v_1 / v_2$', value: `${roundTo(res.v1Ms, 2)} / ${roundTo(res.v2Ms, 2)} m/s` },
    {
      label: '$p_2$',
      value: `${roundTo(res.p2Kpa, 1)} kPa`,
      tone: res.isCavitationRisk ? ('danger' as const) : ('accent' as const),
    },
    { label: '$\\Delta H_p$', value: `${roundTo(res.deltaPiezometricM, 2)} m` },
    { label: t('水銀 $\\Delta h$', 'Hg $\\Delta h$'), value: `${roundTo(res.manometerDeltaHM * 100, 1)} cm` },
    { label: t('ピトー水頭', 'Pitot $h_v$'), value: `${roundTo(res.pitotStagnationRiseM, 3)} m`, tone: 'ok' as const },
  ];

  return (
    <div className="space-y-6">
      <section data-unit-tab-section="notes" className="app-surface rounded-xl p-4 sm:p-5 space-y-3">
        <h2 className="text-base sm:text-lg font-bold">
          {t('ベルヌーイの定理・エネルギー線（EGL）・動水勾配線（HGL）', 'Bernoulli Equation, EGL & HGL')}
        </h2>
        <p className="text-xs sm:text-sm app-text-muted leading-relaxed">
          <MathText
            text={t(
              '重力加速度 $g = 9.80665\\text{ m/s}^2$、水の密度 $\\rho = 1000\\text{ kg/m}^3$ として、位置水頭 $z$・圧力水頭 $p/(\\rho g)$・速度水頭 $v^2/(2g)$ の和（全水頭＝EGL）と損失水頭 $h_L$ の関係を可視化します。差圧マノメータでは測定液の比重 $s_m$（水銀なら $13.6$）と液柱差 $\\Delta h$ から圧力水頭差 $\\Delta H_p$ を換算します。絞り部静圧 $p_2$ がゲージ圧で $-75$ kPa を下回るとキャビテーション警告を表示します（なお $-101.3$ kPa 未満は絶対真空を下回るため単相液体では実現しません）。',
              'Using $g = 9.80665\\text{ m/s}^2$ and $\\rho = 1000\\text{ kg/m}^3$, compare elevation head $z$, pressure head $p/(\\rho g)$, velocity head $v^2/(2g)$, EGL, HGL, and head loss $h_L$. For a differential manometer, liquid specific gravity $s_m$ (e.g., $13.6$ for mercury) and deflection $\\Delta h$ convert to pressure head difference $\\Delta H_p$. A cavitation warning triggers if throat gauge pressure $p_2 < -75$ kPa (values below $-101.3$ kPa are below absolute vacuum and unphysical in single-phase liquid).'
            )}
          />
        </p>
        <div className="app-surface-subtle rounded-lg px-3 py-2 overflow-x-auto">
          <MathFormula
            wrap
            math="z_1 + \frac{p_1}{\rho g} + \frac{v_1^2}{2g} = z_2 + \frac{p_2}{\rho g} + \frac{v_2^2}{2g} + h_L, \qquad \Delta H_p = (s_m - 1)\Delta h"
          />
        </div>
      </section>

      <div className="simulator-grid grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
        <aside className="simulator-controls lg:col-span-4 app-surface rounded-xl p-4 space-y-4">
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2">
            <h2 className="text-sm font-bold">{t('ベンチュリ管の条件', 'Venturi & Energy Inputs')}</h2>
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
            {PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => setState(p.state)}
                className="interactive-btn app-surface-subtle rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer"
              >
                {isEn ? p.labelEn : p.label}
              </button>
            ))}
          </div>

          <SliderInput label={t('流量', 'Discharge')} symbol="Q" symbolTex="Q" unit="m³/s" value={state.dischargeM3s} min={0.01} max={0.12} step={0.005} onChange={(v) => setState((p) => ({ ...p, dischargeM3s: v }))} />
          <SliderInput label={t('上流管径', 'Inlet Diameter')} symbol="d1" symbolTex="d_1" unit="mm" value={state.d1Mm} min={120} max={300} step={10} onChange={(v) => setState((p) => ({ ...p, d1Mm: v, d2Mm: Math.min(p.d2Mm, v) }))} />
          <SliderInput label={t('絞り部管径', 'Throat Diameter')} symbol="d2" symbolTex="d_2" unit="mm" value={state.d2Mm} min={60} max={state.d1Mm} step={10} onChange={(v) => setState((p) => ({ ...p, d2Mm: v }))} />
          <SliderInput label={t('上流静圧（ゲージ）', 'Inlet Pressure')} symbol="p1" symbolTex="p_1" unit="kPa" value={state.p1Kpa} min={20} max={250} step={5} onChange={(v) => setState((p) => ({ ...p, p1Kpa: v }))} />
          <SliderInput label={t('損失水頭', 'Head Loss')} symbol="hL" symbolTex="h_L" unit="m" value={state.headLossM} min={0} max={3} step={0.1} onChange={(v) => setState((p) => ({ ...p, headLossM: v }))} />
          <SliderInput label={t('断面2標高', 'Outlet Elevation')} symbol="z2" symbolTex="z_2" unit="m" value={state.z2M} min={0} max={8} step={0.5} onChange={(v) => setState((p) => ({ ...p, z2M: v }))} />
        </aside>

        <div className="lg:col-span-8 space-y-5">
          {res.isCavitationRisk && (
            <div
              role="alert"
              className="rounded-xl border border-red-600/60 bg-red-500/10 text-red-800 dark:text-red-300 px-4 py-3 flex items-start gap-2.5 text-xs sm:text-sm"
            >
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
              <p>
                <MathText
                  text={t(
                    `キャビテーション注意：絞り部ゲージ圧 $p_2 = ${roundTo(res.p2Kpa, 1)}$ kPa が $-75$ kPa を下回っています。${res.p2Kpa < -101.325 ? '$-101.3$ kPa 未満は絶対真空を下回り、単相液体では実現しません。' : '実際の設計では蒸気圧（20℃で約 $-99$ kPa ゲージ）に近づく前に管径・圧力を改善します。'}`,
                    `Cavitation warning: throat gauge pressure $p_2 = ${roundTo(res.p2Kpa, 1)}$ kPa is below $-75$ kPa.${res.p2Kpa < -101.325 ? ' Values below $-101.3$ kPa are below absolute vacuum and unphysical in single-phase liquid.' : ' Adjust diameter or inlet pressure to stay well above vapor pressure.'}`
                  )}
                />
              </p>
            </div>
          )}

          <SimulatorStageCard
            title={<h2 className="text-sm font-semibold">{t('EGL・HGL 縦断図とベンチュリ管', 'EGL / HGL Profile & Venturi Tube')}</h2>}
            footer={<ResultSummaryStrip items={summaryItems} />}
          >
            <div className="p-3">
              <svg
                viewBox={`0 0 ${svgW} ${svgH}`}
                className="w-full h-auto block select-none"
                role="img"
                aria-label={t(
                  `ベンチュリ管縦断図。上流流速 ${roundTo(res.v1Ms, 2)}m/s、絞り部流速 ${roundTo(res.v2Ms, 2)}m/s、絞り部静圧 ${roundTo(res.p2Kpa, 1)}kPa。`,
                  `Venturi longitudinal profile. v1=${roundTo(res.v1Ms, 2)} m/s, v2=${roundTo(res.v2Ms, 2)} m/s, p2=${roundTo(res.p2Kpa, 1)} kPa.`
                )}
              >
                <defs>
                  <DraftingDefs idPrefix={uid} />
                </defs>
                {/* Datum line */}
                <line x1={padL} y1={yOf(0)} x2={padL + drawW} y2={yOf(0)} stroke="currentColor" strokeOpacity="0.25" strokeDasharray="2 3" />
                <text x={padL - 8} y={yOf(0) + 4} textAnchor="end" className="text-[10px] fill-current opacity-65">z=0</text>

                {/* Venturi pipe */}
                <polygon points={pipePolygon} fill="var(--diagram-blue-fill)" stroke="currentColor" strokeWidth="1.8" />
                <line x1={xOf(0.1)} y1={yOf(state.z1M)} x2={xOf(0.1)} y2={yOf(res.hgl1M)} stroke="var(--diagram-blue)" strokeWidth="1" strokeDasharray="3 2" />
                <line x1={xOf(0.85)} y1={yOf(state.z2M)} x2={xOf(0.85)} y2={yOf(res.hgl2M)} stroke="var(--diagram-blue)" strokeWidth="1" strokeDasharray="3 2" />

                {/* EGL and HGL lines */}
                <path d={`M ${eglPath}`} fill="none" stroke="var(--diagram-emerald)" strokeWidth="2.2" strokeDasharray="6 3" />
                <path d={`M ${hglPath}`} fill="none" stroke="var(--diagram-blue)" strokeWidth="2.4" />

                <SvgMathText x={xOf(0.08)} y={Math.max(16, yOf(res.egl1M) - 8)} className="text-[10.5px] font-num font-bold fill-[var(--diagram-emerald)]" text={`EGL1: ${roundTo(res.egl1M, 2)} m`} />
                <SvgMathText x={xOf(0.92)} y={Math.max(16, yOf(res.egl2M) - 8)} textAnchor="end" className="text-[10.5px] font-num font-bold fill-[var(--diagram-emerald)]" text={`EGL2: ${roundTo(res.egl2M, 2)} m`} />
                <SvgMathText x={xOf(0.08)} y={Math.min(plotBot - 6, yOf(res.hgl1M) + 14)} className="text-[10.5px] font-num font-bold fill-[var(--diagram-blue)]" text={`HGL1: ${roundTo(res.hgl1M, 2)} m`} />
                <SvgMathText x={xOf(0.92)} y={Math.min(plotBot - 6, yOf(res.hgl2M) + 14)} textAnchor="end" className="text-[10.5px] font-num font-bold fill-[var(--diagram-blue)]" text={`HGL2: ${roundTo(res.hgl2M, 2)} m`} />

                {/* Section markers */}
                <text x={xOf(0.1)} y={svgH - 12} textAnchor="middle" className="text-[10.5px] font-semibold fill-current">
                  {t('断面1', 'Sec 1')} (d={state.d1Mm}mm)
                </text>
                <text x={xOf(0.85)} y={svgH - 12} textAnchor="middle" className="text-[10.5px] font-semibold fill-current">
                  {t('断面2', 'Sec 2')} (d={state.d2Mm}mm)
                </text>
              </svg>
            </div>
          </SimulatorStageCard>

          <div className="app-surface rounded-xl p-4 space-y-2 text-xs">
            <MathFormula
              wrap
              math={`\\text{${t('保存残差', 'Residual')}} = ${res.conservationResidualM.toExponential(1)}\\text{ m},\\qquad p_{\\text{Pitot}} = ${roundTo(res.pitotTotalKpa, 2)}\\text{ kPa},\\qquad \\Delta p = ${roundTo(res.deltaPKpa, 2)}\\text{ kPa}`}
            />
            <p className="app-text-muted">
              <MathText
                text={t(
                  `水銀差圧計（比重 $s_m = 13.6$）の液面差は $\\Delta h = \\Delta H_p / 12.6 = ${roundTo(res.manometerDeltaHM, 3)}$ m（${roundTo(res.manometerDeltaHM * 100, 1)} cm）です。`,
                  `Mercury differential manometer ($s_m = 13.6$) deflection is $\\Delta h = \\Delta H_p / 12.6 = ${roundTo(res.manometerDeltaHM, 3)}$ m (${roundTo(res.manometerDeltaHM * 100, 1)} cm).`
                )}
              />
            </p>
          </div>
        </div>
      </div>

      <ChapterExercisePanel
        chapterTitle={t('Ch.1 ベルヌーイとEGL/HGL', 'Ch.1 Bernoulli & EGL/HGL')}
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

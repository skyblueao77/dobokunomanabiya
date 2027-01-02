import React, { useMemo, useState } from 'react';
import { ChevronDown, Info, RotateCcw } from 'lucide-react';
import {
  computeApproxDegreeOfConsolidation,
  computeAverageDegreeOfConsolidation,
  computeMilestoneTimes,
  computeSettlementAtTime,
  computeTimeFactor,
  computeUltimateSettlementCc,
  computeUltimateSettlementMv,
  getDrainagePathLength,
  sampleUCurve,
  type DrainageCondition,
  type SettlementMethod,
} from '../../../utils/soilConsolidationPhysics';
import { useI18n } from '../../../utils/i18n';
import { SliderInput } from '../../SliderInput';
import { MathFormula } from '../../MathFormula';
import { MathText } from '../../MathText';
import { ChapterExercisePanel } from '../../continuum/ChapterExercisePanel';
import type { StandardChapterProps } from '../../CourseModuleShell';
import { ConsolidationCurveSvg } from './ConsolidationCurveSvg';
import {
  buildConsolidationCh2Exercises,
  buildConsolidationCh2ParametricTemplates,
} from './consolidationCh2Exercises';

interface Ch2State {
  layerThicknessM: number;
  drainage: DrainageCondition;
  cvM2PerDay: number;
  timeDays: number;
  method: SettlementMethod;
  mvM2PerKn: number;
  initialVoidRatio: number;
  compressionIndex: number;
  sigmaV0PrimeKpa: number;
  deltaSigmaKpa: number;
}

const DEFAULT_CH2_STATE: Ch2State = {
  layerThicknessM: 6,
  drainage: 'double',
  cvM2PerDay: 0.05,
  timeDays: 36,
  method: 'mv',
  mvM2PerKn: 0.0008,
  initialVoidRatio: 1.2,
  compressionIndex: 0.45,
  sigmaV0PrimeKpa: 60,
  deltaSigmaKpa: 100,
};

function formatDaysAndYears(days: number, t: (ja: string, en: string) => string): string {
  const years = days / 365;
  return t(`${days.toFixed(1)} 日 (${years.toFixed(2)} 年)`, `${days.toFixed(1)} d (${years.toFixed(2)} yr)`);
}

export const ConsolidationCh2Settlement: React.FC<StandardChapterProps> = ({
  completedIds,
  onToggleDone,
  onMarkDone,
}) => {
  const { t } = useI18n();
  const [state, setState] = useState<Ch2State>(DEFAULT_CH2_STATE);
  const [curveMode, setCurveMode] = useState<'log' | 'sqrt'>('log');

  const uCurvePoints = useMemo(() => sampleUCurve(120), []);

  const hdM = useMemo(
    () => getDrainagePathLength(state.layerThicknessM, state.drainage),
    [state.layerThicknessM, state.drainage]
  );

  const tv = useMemo(
    () => computeTimeFactor(state.cvM2PerDay, state.timeDays, state.layerThicknessM, state.drainage),
    [state.cvM2PerDay, state.timeDays, state.layerThicknessM, state.drainage]
  );

  const uExact = useMemo(() => computeAverageDegreeOfConsolidation(tv), [tv]);
  const uApprox = useMemo(() => computeApproxDegreeOfConsolidation(tv), [tv]);

  const milestones = useMemo(
    () => computeMilestoneTimes(state.cvM2PerDay, state.layerThicknessM, state.drainage),
    [state.cvM2PerDay, state.layerThicknessM, state.drainage]
  );
  const milestonesDouble = useMemo(
    () => computeMilestoneTimes(state.cvM2PerDay, state.layerThicknessM, 'double'),
    [state.cvM2PerDay, state.layerThicknessM]
  );
  const milestonesSingle = useMemo(
    () => computeMilestoneTimes(state.cvM2PerDay, state.layerThicknessM, 'single'),
    [state.cvM2PerDay, state.layerThicknessM]
  );

  const ultimateSettlementM = useMemo(() => {
    if (state.method === 'mv') {
      return computeUltimateSettlementMv({
        layerThicknessM: state.layerThicknessM,
        mvM2PerKn: state.mvM2PerKn,
        deltaSigmaKpa: state.deltaSigmaKpa,
      });
    }
    return computeUltimateSettlementCc({
      layerThicknessM: state.layerThicknessM,
      initialVoidRatio: state.initialVoidRatio,
      compressionIndex: state.compressionIndex,
      sigmaV0PrimeKpa: state.sigmaV0PrimeKpa,
      deltaSigmaKpa: state.deltaSigmaKpa,
    });
  }, [state]);

  const settlementAtTM = useMemo(
    () => computeSettlementAtTime(ultimateSettlementM, tv),
    [ultimateSettlementM, tv]
  );
  const residualM = Math.max(0, ultimateSettlementM - settlementAtTM);
  const maxSliderDays = Math.max(200, Math.ceil(milestones.t95Days * 1.5));

  const exercises = useMemo(
    () =>
      buildConsolidationCh2Exercises(t, (patch) => {
        setState((prev) => ({ ...prev, ...patch }));
      }),
    [t]
  );
  const parametricTemplates = useMemo(
    () =>
      buildConsolidationCh2ParametricTemplates(t, (patch) => {
        setState((prev) => ({ ...prev, ...patch }));
      }),
    [t]
  );

  return (
    <div className="space-y-6">
      {/* Intro */}
      <section data-unit-tab-section="notes" className="app-surface rounded-xl p-4 sm:p-5 space-y-2.5">
        <h2 className="text-base sm:text-lg font-bold">
          {t('時間係数・圧密度と沈下予測', 'Time Factor, Degree of Consolidation & Settlement Prediction')}
        </h2>
        <p className="text-xs sm:text-sm app-text-muted leading-relaxed">
          <MathText
            text={t(
              '室内圧密試験で得られる $c_v$ と圧縮定数（$m_v$ または $C_c, e_0$）を無次元時間係数 $T_v = c_v t / H_d^2$ と結びつけることで、原位置の最終圧密沈下量 $S_\\infty$ と任意経過時間 $t$ における沈下量 $S(t) = U(T_v)\\,S_\\infty$ を予測できます。',
              'Combining laboratory parameters ($c_v$ with $m_v$ or $C_c, e_0$) and the dimensionless time factor $T_v = c_v t / H_d^2$ allows you to predict both ultimate consolidation settlement $S_\\infty$ and settlement at any elapsed time $S(t) = U(T_v)\\,S_\\infty$.'
            )}
          />
        </p>
      </section>

      <div className="simulator-grid grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
        {/* Controls */}
        <aside className="simulator-controls lg:col-span-4 app-surface rounded-xl p-4 space-y-4">
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2">
            <h2 className="text-sm font-bold">{t('沈下計算パラメータ', 'Settlement Parameters')}</h2>
            <button
              type="button"
              onClick={() => setState(DEFAULT_CH2_STATE)}
              className="interactive-btn app-surface-subtle inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-medium cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              {t('初期値', 'Reset')}
            </button>
          </div>

          {/* Drainage toggle */}
          <div className="space-y-1.5">
            <span className="text-xs font-semibold block">{t('排水条件', 'Drainage Condition')}</span>
            <div role="group" aria-label={t('排水条件の切替', 'Drainage toggle')} className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                aria-pressed={state.drainage === 'double'}
                onClick={() => setState((p) => ({ ...p, drainage: 'double' }))}
                className={`interactive-btn rounded-lg border px-2.5 py-2 text-xs font-semibold cursor-pointer ${
                  state.drainage === 'double'
                    ? 'bg-blue-700 text-white border-blue-700'
                    : 'app-surface'
                }`}
              >
                {t('両面 (H/2)', 'Double (H/2)')}
              </button>
              <button
                type="button"
                aria-pressed={state.drainage === 'single'}
                onClick={() => setState((p) => ({ ...p, drainage: 'single' }))}
                className={`interactive-btn rounded-lg border px-2.5 py-2 text-xs font-semibold cursor-pointer ${
                  state.drainage === 'single'
                    ? 'bg-blue-700 text-white border-blue-700'
                    : 'app-surface'
                }`}
              >
                {t('片面 (H)', 'Single (H)')}
              </button>
            </div>
          </div>

          {/* Time milestone buttons */}
          <div className="space-y-1.5">
            <span className="text-xs font-semibold block">
              {t('代表時間へジャンプ', 'Jump to Milestone Time')}
            </span>
            <div className="grid grid-cols-3 gap-1.5">
              {[
                { key: 't50', sub: '50', val: milestones.t50Days },
                { key: 't90', sub: '90', val: milestones.t90Days },
                { key: 't95', sub: '95', val: milestones.t95Days },
              ].map((m) => (
                <button
                  key={m.key}
                  type="button"
                  onClick={() =>
                    setState((p) => ({ ...p, timeDays: Number(m.val.toFixed(1)) }))
                  }
                  className="interactive-btn app-surface-subtle rounded-lg border px-2 py-1.5 text-xs font-semibold font-num cursor-pointer"
                >
                  <div>
                    <MathText text={`$t_{${m.sub}}$`} />
                  </div>
                  <div className="text-[10px] app-text-muted">{`${m.val.toFixed(0)} ${t('日', 'd')}`}</div>
                </button>
              ))}
            </div>
          </div>

          <SliderInput
            label={t('経過時間', 'Elapsed Time')}
            symbol="t"
            symbolTex="t"
            unit={t('日', 'd')}
            value={Number(Math.min(maxSliderDays, state.timeDays).toFixed(1))}
            min={0}
            max={maxSliderDays}
            step={1}
            onChange={(v) => setState((p) => ({ ...p, timeDays: v }))}
          />
          <SliderInput
            label={t('粘土層厚', 'Layer Thickness')}
            symbol="H"
            symbolTex="H"
            unit="m"
            value={state.layerThicknessM}
            min={1}
            max={20}
            step={0.5}
            onChange={(v) => setState((p) => ({ ...p, layerThicknessM: v }))}
          />
          <SliderInput
            label={t('圧密係数', 'Coeff. of Consolidation')}
            symbol="cv"
            symbolTex="c_v"
            unit="m²/d"
            value={state.cvM2PerDay}
            min={0.001}
            max={0.5}
            step={0.001}
            onChange={(v) => setState((p) => ({ ...p, cvM2PerDay: v }))}
          />
          <p className="text-[11px] app-text-muted -mt-1">
            {(() => {
              const cm2 = Math.round(state.cvM2PerDay * 10000);
              const soilNote =
                state.cvM2PerDay <= 0.005
                  ? t('軟弱沖積粘土の代表域', 'soft alluvial clay range')
                  : state.cvM2PerDay <= 0.05
                    ? t('中硬質粘土〜シルト質粘土', 'medium clay to silty clay')
                    : t('砂質シルト・高透水粘土', 'sandy silt / fast-draining clay');
              return t(`= ${cm2.toLocaleString()} cm²/d（目安：${soilNote}）`, `= ${cm2.toLocaleString()} cm²/d (${soilNote})`);
            })()}
          </p>

          {/* Settlement calculation method toggle */}
          <div className="pt-2 border-t border-[var(--border-subtle)] space-y-2">
            <span className="text-xs font-semibold block">
              {t('最終沈下量の算定法', 'Ultimate Settlement Method')}
            </span>
            <div role="group" aria-label={t('沈下量算定法の切替', 'Settlement method toggle')} className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                aria-pressed={state.method === 'mv'}
                onClick={() => setState((p) => ({ ...p, method: 'mv' }))}
                className={`interactive-btn rounded-lg border px-2 py-1.5 text-xs font-semibold cursor-pointer ${
                  state.method === 'mv'
                    ? 'bg-blue-700 text-white border-blue-700'
                    : 'app-surface'
                }`}
              >
                <span>m<sub>v</sub></span>{t(' 法', ' method')}
              </button>
              <button
                type="button"
                aria-pressed={state.method === 'cc'}
                onClick={() => setState((p) => ({ ...p, method: 'cc' }))}
                className={`interactive-btn rounded-lg border px-2 py-1.5 text-xs font-semibold cursor-pointer ${
                  state.method === 'cc'
                    ? 'bg-blue-700 text-white border-blue-700'
                    : 'app-surface'
                }`}
              >
                <span>C<sub>c</sub>–e<sub>0</sub></span>{t(' 法', ' method')}
              </button>
            </div>
          </div>

          {state.method === 'mv' ? (
            <div className="space-y-3">
              <SliderInput
                label={t('体積圧縮係数', 'Vol. Compressibility')}
                symbol="mv"
                symbolTex="m_v"
                unit="m²/kN"
                value={state.mvM2PerKn}
                min={0.0001}
                max={0.005}
                step={0.0001}
                onChange={(v) => setState((p) => ({ ...p, mvM2PerKn: v }))}
              />
              <SliderInput
                label={t('増加有効応力', 'Stress Increment')}
                symbol="Δσ′"
                symbolTex="\Delta\sigma′"
                unit="kPa"
                value={state.deltaSigmaKpa}
                min={10}
                max={300}
                step={5}
                onChange={(v) => setState((p) => ({ ...p, deltaSigmaKpa: v }))}
              />
            </div>
          ) : (
            <div className="space-y-3">
              <SliderInput
                label={t('圧縮指数', 'Compression Index')}
                symbol="Cc"
                symbolTex="C_c"
                unit="-"
                value={state.compressionIndex}
                min={0.1}
                max={1.5}
                step={0.05}
                onChange={(v) => setState((p) => ({ ...p, compressionIndex: v }))}
              />
              <SliderInput
                label={t('初期間隙比', 'Initial Void Ratio')}
                symbol="e0"
                symbolTex="e_0"
                unit="-"
                value={state.initialVoidRatio}
                min={0.4}
                max={2.5}
                step={0.05}
                onChange={(v) => setState((p) => ({ ...p, initialVoidRatio: v }))}
              />
              <SliderInput
                label={t('初期有効鉛直応力', 'Initial Stress')}
                symbol="σ′v0"
                symbolTex="\sigma′_{v0}"
                unit="kPa"
                value={state.sigmaV0PrimeKpa}
                min={20}
                max={300}
                step={5}
                onChange={(v) => setState((p) => ({ ...p, sigmaV0PrimeKpa: v }))}
              />
              <SliderInput
                label={t('増加有効応力', 'Stress Increment')}
                symbol="Δσ′"
                symbolTex="\Delta\sigma′"
                unit="kPa"
                value={state.deltaSigmaKpa}
                min={10}
                max={300}
                step={5}
                onChange={(v) => setState((p) => ({ ...p, deltaSigmaKpa: v }))}
              />
            </div>
          )}
        </aside>

        {/* Main visual panel */}
        <div className="lg:col-span-8 space-y-4">
          {/* KPI Readout grid */}
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            <div className="app-surface rounded-xl p-3">
              <div className="text-[11px] app-text-muted">
                <MathText text={t('時間係数 $T_v$', 'Time factor $T_v$')} />
              </div>
              <div className="text-lg font-bold font-num mt-0.5">{tv.toFixed(3)}</div>
              <div className="text-[11px] app-text-muted font-num">
                <MathText text={`$H_d = ${hdM.toFixed(2)}$ m`} />
              </div>
            </div>
            <div className="app-surface rounded-xl p-3">
              <div className="text-[11px] app-text-muted">
                <MathText text={t('$U(T_v)$ 厳密 / 近似', '$U(T_v)$ Exact / Approx.')} />
              </div>
              <div className="text-lg font-bold font-num mt-0.5" style={{ color: 'var(--diagram-blue)' }}>
                {(uExact * 100).toFixed(1)}%
              </div>
              <div className="text-[11px] app-text-muted font-num">
                {t('近似: ', 'Approx: ')}{(uApprox * 100).toFixed(1)}%
              </div>
            </div>
            <div className="app-surface rounded-xl p-3">
              <div className="text-[11px] app-text-muted">
                <MathText text={t('最終沈下量 $S_\\infty$', 'Ultimate $S_\\infty$')} />
              </div>
              <div className="text-lg font-bold font-num mt-0.5">
                {(ultimateSettlementM * 100).toFixed(1)} cm
              </div>
              <div className="text-[11px] app-text-muted font-num">
                {ultimateSettlementM.toFixed(3)} m
              </div>
            </div>
            <div className="app-surface rounded-xl p-3">
              <div className="text-[11px] app-text-muted">
                <MathText text={t('現在沈下量 $S(t)$', 'Settled $S(t)$')} />
              </div>
              <div className="text-lg font-bold font-num mt-0.5" style={{ color: 'var(--diagram-teal)' }}>
                {(settlementAtTM * 100).toFixed(1)} cm
              </div>
              <div className="text-[11px] app-text-muted font-num">
                {settlementAtTM.toFixed(3)} m
              </div>
            </div>
            <div className="app-surface rounded-xl p-3">
              <div className="text-[11px] app-text-muted">
                <MathText text={t('残留沈下量 $S_\\infty - S(t)$', 'Residual $S_\\infty - S(t)$')} />
              </div>
              <div className="text-lg font-bold font-num mt-0.5" style={{ color: 'var(--diagram-amber)' }}>
                {(residualM * 100).toFixed(1)} cm
              </div>
              <div className="text-[11px] app-text-muted font-num">
                {((1 - uExact) * 100).toFixed(1)}% {t('残り', 'remaining')}
              </div>
            </div>
            <div className="app-surface rounded-xl p-3">
              <div className="text-[11px] app-text-muted">
                <MathText text={t('代表時間 $t_{50} / t_{90}$', 'Milestones $t_{50} / t_{90}$')} />
              </div>
              <div className="text-xs font-bold font-num mt-1 space-y-0.5">
                <div>
                  <MathText text="$t_{50}$" />: {formatDaysAndYears(milestones.t50Days, t)}
                </div>
                <div>
                  <MathText text="$t_{90}$" />: {formatDaysAndYears(milestones.t90Days, t)}
                </div>
              </div>
            </div>
          </div>

          {/* Settlement Progress Bar */}
          <div className="app-surface rounded-xl p-4 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
              <span>{t('圧密沈下の進行度', 'Consolidation Settlement Progress')}</span>
              <span className="font-num app-text-muted">
                {(settlementAtTM * 100).toFixed(1)} / {(ultimateSettlementM * 100).toFixed(1)} cm ({(uExact * 100).toFixed(1)}%)
              </span>
            </div>
            <progress
              value={uExact * 100}
              max={100}
              aria-label={t('最終沈下量に対する現在の圧密沈下進捗', 'Current settlement progress relative to ultimate settlement')}
              className="w-full h-3 rounded-sm"
            />
            <div className="flex flex-wrap justify-between text-[11px] app-text-muted font-num">
              <span>{t(`経過時間: ${state.timeDays.toFixed(1)} 日`, `Elapsed: ${state.timeDays.toFixed(1)} days`)}</span>
              <span>
                {t('95%完了目安 ', '95% mark ')}
                <MathText text="$t_{95}$" />: {milestones.t95Days.toFixed(1)} {t('日', 'days')}
              </span>
            </div>
          </div>

          {/* Interactive U-Tv curve card */}
          <div className="app-surface rounded-xl overflow-hidden">
            <div className="app-surface-subtle border-x-0 border-t-0 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold">
                {t('圧密度曲線（厳密解 vs Casagrande 近似式）', 'Degree of Consolidation Curve (Exact vs. Casagrande)')}
              </h2>
              <span className="text-xs font-num app-text-muted">
                <MathText text={`$T_v = ${tv.toFixed(3)} / U = ${(uExact * 100).toFixed(1)}\\%$`} />
              </span>
            </div>
            <div className="p-3 sm:p-4">
              <ConsolidationCurveSvg
                points={uCurvePoints}
                currentTv={tv}
                currentU={uExact}
                mode={curveMode}
                onModeChange={setCurveMode}
              />
            </div>

            <details className="border-t border-[var(--border-subtle)] px-4 py-2 text-xs group">
              <summary className="diagram-summary flex items-center justify-between cursor-pointer font-semibold app-text-muted py-1 list-none">
                <span>
                  {t('両面排水 vs 片面排水の所要時間比較（4倍則）', 'Double vs. Single Drainage Time Comparison (4× Rule)')}
                </span>
                <ChevronDown className="h-3.5 w-3.5 transition-transform duration-150 group-open:rotate-180" aria-hidden="true" />
              </summary>
              <div tabIndex={0} role="region" aria-label={t('両面・片面排水の所要時間比較表', 'Double vs. single drainage time table')} className="overflow-x-auto pb-2 pt-1">
                <table className="w-full text-left font-num border-collapse">
                  <caption className="visually-hidden">
                    {t('排水条件ごとの代表圧密時間', 'Milestone consolidation times by drainage condition')}
                  </caption>
                  <thead>
                    <tr className="border-b border-[var(--border-subtle)] app-text-muted">
                      <th scope="col" className="py-1.5 pr-3">{t('達成度', 'Target U')}</th>
                      <th scope="col" className="py-1.5 pr-3"><MathText text="$T_v$" /></th>
                      <th scope="col" className="py-1.5 pr-3">{t('両面 (H/2)', 'Double (H/2)')}</th>
                      <th scope="col" className="py-1.5 pr-3">{t('片面 (H)', 'Single (H)')}</th>
                      <th scope="col" className="py-1.5">{t('時間比', 'Ratio')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-b border-[var(--border-subtle)]">
                      <td className="py-1 pr-3">U = 50%</td>
                      <td className="py-1 pr-3">0.197</td>
                      <td className="py-1 pr-3">{milestonesDouble.t50Days.toFixed(1)} {t('日', 'd')}</td>
                      <td className="py-1 pr-3">{milestonesSingle.t50Days.toFixed(1)} {t('日', 'd')}</td>
                      <td className="py-1 font-bold">4.0×</td>
                    </tr>
                    <tr className="border-b border-[var(--border-subtle)]">
                      <td className="py-1 pr-3">U = 90%</td>
                      <td className="py-1 pr-3">0.848</td>
                      <td className="py-1 pr-3">{milestonesDouble.t90Days.toFixed(1)} {t('日', 'd')}</td>
                      <td className="py-1 pr-3">{milestonesSingle.t90Days.toFixed(1)} {t('日', 'd')}</td>
                      <td className="py-1 font-bold">4.0×</td>
                    </tr>
                    <tr>
                      <td className="py-1 pr-3">U = 95%</td>
                      <td className="py-1 pr-3">1.129</td>
                      <td className="py-1 pr-3">{milestonesDouble.t95Days.toFixed(1)} {t('日', 'd')}</td>
                      <td className="py-1 pr-3">{milestonesSingle.t95Days.toFixed(1)} {t('日', 'd')}</td>
                      <td className="py-1 font-bold">4.0×</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </details>
          </div>

          {/* 4x Rule Callout */}
          <div
            className="rounded-lg border border-[var(--notice-border)] px-3.5 py-2.5 text-xs flex items-start gap-2.5"
            style={{ backgroundColor: 'var(--notice-bg)', color: 'var(--notice-text)' }}
          >
            <Info className="h-4 w-4 shrink-0 mt-0.5" style={{ color: 'var(--notice-accent)' }} aria-hidden="true" />
            <div className="leading-relaxed">
              <strong className="font-semibold">
                {t('片面排水が両面排水の4倍かかる理由：', 'Why single drainage takes 4× longer: ')}
              </strong>
              <MathText
                text={t(
                  '同じ圧密度 $U$ では時間係数 $T_v = c_v t / H_d^2$ が同じになるため、所要時間 $t$ は排水距離 $H_d$ の2乗に比例します。片面排水（$H_d = H$）は両面排水（$H_d = H/2$）の2倍の距離を水が移動するため、$2^2 = 4$ 倍の時間が必要です。',
                  'For the same target degree $U$, $T_v = c_v t / H_d^2$ is identical, so elapsed time $t$ scales with $H_d^2$. Single drainage ($H_d = H$) doubles the drainage path relative to double drainage ($H_d = H/2$), requiring $2^2 = 4$ times longer.'
                )}
              />
            </div>
          </div>

          {/* Governing equations */}
          <section className="app-surface rounded-xl p-4 sm:p-5 space-y-3">
            <h2 className="text-sm font-bold">
              {t('沈下量と圧密度の計算公式', 'Key Settlement & Consolidation Formulas')}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="app-surface-subtle rounded-lg p-3 overflow-x-auto space-y-1">
                <div className="text-[11px] font-semibold app-text-muted">
                  <MathText
                    text={t('最終沈下量（$m_v$ 法 / $C_c\\text{–}e_0$ 法）', 'Ultimate Settlement ($m_v$ / $C_c\\text{–}e_0$)')}
                  />
                </div>
                <MathFormula
                  wrap
                  math="S_\infty = m_v H \Delta\sigma′ \quad\text{or}\quad S_\infty = H\frac{C_c}{1+e_0}\log_{10}\!\left(\frac{\sigma′_{v0}+\Delta\sigma′}{\sigma′_{v0}}\right)"
                />
              </div>
              <div className="app-surface-subtle rounded-lg p-3 overflow-x-auto space-y-1">
                <div className="text-[11px] font-semibold app-text-muted">
                  {t('Casagrande 近似式と途中沈下量', 'Casagrande Approx. & Partial Settlement')}
                </div>
                <MathFormula
                  wrap
                  math="U \approx \begin{cases} \sqrt{4T_v/\pi} & (T_v \le 0.283) \\ 1 - 10^{-(T_v+0.085)/0.933} & (T_v > 0.283) \end{cases}, \quad S(t)=U S_\infty"
                />
              </div>
            </div>
          </section>
        </div>
      </div>

      {/* Chapter 2 Exercises */}
      <ChapterExercisePanel
        chapterTitle={t('第2章：時間係数・圧密度と沈下予測', 'Ch. 2: Time Factor & Settlement')}
        exercises={exercises}
        parametricTemplates={parametricTemplates}
        completedIds={completedIds}
        onToggleDone={onToggleDone}
        onMarkDone={onMarkDone}
      />
    </div>
  );
};

import React, { useCallback, useId, useMemo, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import {
  solveMomentDistribution,
  type DistributionSpanInput,
} from '../../../utils/indeterminateStructuresPhysics';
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
  buildIndetCh3Exercises,
  buildIndetCh3ParametricTemplates,
  type IndetCh3Preset,
} from './indeterminateCh3Exercises';
import type { StandardChapterProps } from '../../CourseModuleShell';

const DEFAULT_STATE: IndetCh3Preset = {
  spans: [
    { length: 6, eiKnm2: 12000, udl: 14, pointLoad: 0, loadPos: 3 },
    { length: 6, eiKnm2: 12000, udl: 14, pointLoad: 0, loadPos: 3 },
    { length: 6, eiKnm2: 12000, udl: 14, pointLoad: 0, loadPos: 3 },
  ],
  endLeft: 'pinned',
  endRight: 'pinned',
  cycles: 2,
};

const PRESETS: { label: string; labelEn: string; state: IndetCh3Preset }[] = [
  { label: '3スパン両外端ピン (w=14)', labelEn: '3-Span Pinned (w=14)', state: DEFAULT_STATE },
  {
    label: '3スパン収束 (8回)',
    labelEn: '3-Span Converged (8)',
    state: {
      spans: [
        { length: 6, eiKnm2: 12000, udl: 10, pointLoad: 0, loadPos: 3 },
        { length: 6, eiKnm2: 12000, udl: 10, pointLoad: 0, loadPos: 3 },
        { length: 6, eiKnm2: 12000, udl: 10, pointLoad: 0, loadPos: 3 },
      ],
      endLeft: 'pinned',
      endRight: 'pinned',
      cycles: 8,
    },
  },
  {
    label: '2スパン固定-ピン',
    labelEn: '2-Span Fixed-Pinned',
    state: {
      spans: [
        { length: 6, eiKnm2: 12000, udl: 12, pointLoad: 0, loadPos: 3 },
        { length: 6, eiKnm2: 12000, udl: 12, pointLoad: 0, loadPos: 3 },
      ],
      endLeft: 'fixed',
      endRight: 'pinned',
      cycles: 1,
    },
  },
  {
    label: '2スパン両端固定',
    labelEn: '2-Span Fixed-Fixed',
    state: {
      spans: [
        { length: 6, eiKnm2: 12000, udl: 12, pointLoad: 0, loadPos: 3 },
        { length: 6, eiKnm2: 12000, udl: 0, pointLoad: 64, loadPos: 3 },
      ],
      endLeft: 'fixed',
      endRight: 'fixed',
      cycles: 1,
    },
  },
];

export const IndeterminateCh3MomentDistribution: React.FC<StandardChapterProps> = ({
  completedIds,
  onToggleDone,
  onMarkDone,
}) => {
  const { t, isEn } = useI18n();
  const uid = useId();
  const [state, setState] = useState<IndetCh3Preset>(DEFAULT_STATE);

  const res = useMemo(() => solveMomentDistribution(state), [state]);

  const applyPreset = useCallback((next: IndetCh3Preset) => {
    setState(next);
    scrollToTopSafe();
  }, []);

  const exercises = useMemo(() => buildIndetCh3Exercises(applyPreset, t), [applyPreset, t]);
  const parametricTemplates = useMemo(
    () => buildIndetCh3ParametricTemplates(applyPreset, t),
    [applyPreset, t]
  );

  const setSpanCount = (count: 2 | 3) => {
    setState((prev) => {
      if (prev.spans.length === count) return prev;
      const nextSpans: DistributionSpanInput[] =
        count === 2
          ? prev.spans.slice(0, 2)
          : [...prev.spans, { length: 6, eiKnm2: 12000, udl: 12, pointLoad: 0, loadPos: 3 }];
      return { ...prev, spans: nextSpans };
    });
  };

  const updateSpanUdl = (idx: number, udl: number) => {
    setState((prev) => ({
      ...prev,
      spans: prev.spans.map((sp, i) => (i === idx ? { ...sp, udl } : sp)),
    }));
  };

  const totalL = state.spans.reduce((acc, s) => acc + s.length, 0);
  const svgW = 560;
  const svgH = 220;
  const padL = 48;
  const padR = 40;
  const drawW = svgW - padL - padR;
  const xOf = (x: number) => padL + (x / totalL) * drawW;

  const currentPts = res.spanProfiles.flat();
  const exactPts = res.exactSpanProfiles.flat();
  const maxAbsM = Math.max(10, ...exactPts.map((p) => Math.abs(p.m)), ...currentPts.map((p) => Math.abs(p.m)));
  const bmdBaseY = 112;
  const bmdAmp = 64;
  const yBmd = (m: number) => bmdBaseY + (m / maxAbsM) * bmdAmp;

  const currentLine = currentPts.map((p) => `${xOf(p.x).toFixed(1)},${yBmd(p.m).toFixed(1)}`).join(' L ');
  const exactLine = exactPts.map((p) => `${xOf(p.x).toFixed(1)},${yBmd(p.m).toFixed(1)}`).join(' L ');

  const jointXs = state.spans.reduce<number[]>(
    (acc, sp) => [...acc, acc[acc.length - 1] + sp.length],
    [0]
  );

  const rowLabel = (kind: 'fem' | 'pin-release' | 'balance' | 'carryover', cycle: number) => {
    switch (kind) {
      case 'fem':
        return t('FEM（初期固定端）', 'FEM');
      case 'pin-release':
        return t('外端ピン開放', 'Pin release');
      case 'balance':
        return t(`第${cycle}回 分配`, `C${cycle} balance`);
      case 'carryover':
        return t(`第${cycle}回 伝達`, `C${cycle} carryover`);
    }
  };

  const summaryItems = [
    { label: t('サイクル', 'Cycles'), value: `${res.cyclesApplied}` },
    { label: '$M_{BA}$', value: `${roundTo(res.finalMomentsCW[1], 2)} kN·m`, tone: 'accent' as const },
    { label: t('厳密解 $M_{BA}$', 'Exact $M_{BA}$'), value: `${roundTo(res.exactMomentsCW[1], 2)} kN·m` },
    {
      label: t('最大誤差', 'Max Error'),
      value: `${roundTo(res.maxErrorVsExact, 3)} kN·m`,
      tone: res.maxErrorVsExact < 0.05 ? ('ok' as const) : ('danger' as const),
    },
    { label: t('残差', 'Residual'), value: `${roundTo(res.maxJointResidual, 3)} kN·m` },
  ];

  return (
    <div className="space-y-6">
      <section data-unit-tab-section="notes" className="app-surface rounded-xl p-4 sm:p-5 space-y-3">
        <h2 className="text-base sm:text-lg font-bold">
          {t('固定モーメント法（ハーディ・クロス法）', 'Hardy Cross Moment Distribution Method')}
        </h2>
        <p className="text-xs sm:text-sm app-text-muted leading-relaxed">
          <MathText
            text={t(
              '連立方程式を解かずに節点の固定解除（分配）→遠端への伝達（$COF = +1/2$）を繰り返す反復解法です。外端がピン支持のスパンでは、あらかじめピン端を1度開放して以降の再伝達を止め、修正剛比 $K\' = \\frac{3}{4}K$ を適用します。',
              'An iterative relaxation method alternating joint balance (distribution) and carryover ($COF = +1/2$) without assembling simultaneous equations. For spans terminating at an exterior pin, release the pin once initially and use the modified stiffness $K\' = \\frac{3}{4}K$.'
            )}
          />
        </p>
        <div className="app-surface-subtle rounded-lg px-3 py-2 overflow-x-auto">
          <MathFormula
            wrap
            math="DF_{ji} = \frac{K_{ji}}{\sum K}, \qquad \Delta M_{ji} = -DF_{ji} \sum M_{\text{unbal}}, \qquad CO_{ij} = +\frac{1}{2}\Delta M_{ji}"
          />
        </div>
      </section>

      <div className="simulator-grid grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
        <aside className="simulator-controls lg:col-span-4 app-surface rounded-xl p-4 space-y-4">
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2">
            <h2 className="text-sm font-bold">{t('反復計算の設定', 'Distribution Inputs')}</h2>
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

          <div role="group" aria-label={t('スパン数切替', 'Number of spans')} className="grid grid-cols-2 gap-1.5 text-xs">
            {([2, 3] as const).map((cnt) => (
              <button
                key={cnt}
                type="button"
                aria-pressed={state.spans.length === cnt}
                onClick={() => setSpanCount(cnt)}
                className={`interactive-btn rounded-md px-2 py-1.5 font-semibold cursor-pointer ${
                  state.spans.length === cnt ? 'bg-blue-700 text-white border border-blue-700' : 'app-surface-subtle'
                }`}
              >
                {t(`${cnt}スパン`, `${cnt} Spans`)}
              </button>
            ))}
          </div>

          <SliderInput
            label={t('反復サイクル数', 'Iteration Cycles')}
            symbol="n"
            symbolTex="n"
            unit={t('回', '')}
            value={state.cycles}
            min={0}
            max={8}
            step={1}
            onChange={(v) => setState((p) => ({ ...p, cycles: Math.round(v) }))}
          />

          <div className="grid grid-cols-2 gap-2 text-xs">
            <div>
              <span id={`${uid}-leftEnd`} className="block mb-1 font-medium app-text-muted">{t('左外端', 'Left End')}</span>
              <div role="group" aria-labelledby={`${uid}-leftEnd`} className="grid grid-cols-2 gap-1">
                {(['fixed', 'pinned'] as const).map((k) => (
                  <button
                    key={k}
                    type="button"
                    aria-pressed={state.endLeft === k}
                    onClick={() => setState((p) => ({ ...p, endLeft: k }))}
                    className={`interactive-btn rounded px-2 py-1 font-semibold cursor-pointer ${state.endLeft === k ? 'bg-blue-700 text-white border border-blue-700' : 'app-surface-subtle'}`}
                  >
                    {k === 'fixed' ? t('固定', 'Fixed') : t('ピン', 'Pin')}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <span id={`${uid}-rightEnd`} className="block mb-1 font-medium app-text-muted">{t('右外端', 'Right End')}</span>
              <div role="group" aria-labelledby={`${uid}-rightEnd`} className="grid grid-cols-2 gap-1">
                {(['fixed', 'pinned'] as const).map((k) => (
                  <button
                    key={k}
                    type="button"
                    aria-pressed={state.endRight === k}
                    onClick={() => setState((p) => ({ ...p, endRight: k }))}
                    className={`interactive-btn rounded px-2 py-1 font-semibold cursor-pointer ${state.endRight === k ? 'bg-blue-700 text-white border border-blue-700' : 'app-surface-subtle'}`}
                  >
                    {k === 'fixed' ? t('固定', 'Fixed') : t('ピン', 'Pin')}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {state.spans.map((sp, idx) => (
            <SliderInput
              key={idx}
              label={t(`スパン ${idx + 1} 等分布荷重`, `Span ${idx + 1} UDL`)}
              symbol={`w${idx + 1}`}
              symbolTex={`w_${idx + 1}`}
              unit="kN/m"
              value={sp.udl}
              min={0}
              max={24}
              step={1}
              onChange={(v) => updateSpanUdl(idx, v)}
            />
          ))}
        </aside>

        <div className="lg:col-span-8 space-y-5">
          <SimulatorStageCard
            title={<h2 className="text-sm font-semibold">{t('収束過程の BMD（破線＝厳密解・実線＝現在）', 'BMD Convergence (Dashed = Exact, Solid = Current)')}</h2>}
            footer={<ResultSummaryStrip items={summaryItems} />}
          >
            <div className="p-3">
              <svg
                viewBox={`0 0 ${svgW} ${svgH}`}
                className="w-full h-auto block select-none"
                role="img"
                aria-label={t(
                  `固定モーメント法 ${res.cyclesApplied}サイクル後のBMD。最大誤差 ${roundTo(res.maxErrorVsExact, 3)} kN·m。`,
                  `BMD after ${res.cyclesApplied} Hardy Cross cycles. Max error ${roundTo(res.maxErrorVsExact, 3)} kN·m.`
                )}
              >
                <defs>
                  <DraftingDefs idPrefix={uid} />
                </defs>
                <line x1={padL} y1={bmdBaseY} x2={padL + drawW} y2={bmdBaseY} stroke="currentColor" strokeOpacity="0.45" />
                {jointXs.map((jx, idx) => (
                  <g key={idx}>
                    <line x1={xOf(jx)} y1={28} x2={xOf(jx)} y2={svgH - 28} stroke="currentColor" strokeOpacity="0.18" strokeDasharray="3 3" />
                    <text x={xOf(jx)} y={svgH - 12} textAnchor="middle" className="text-[11px] font-bold fill-current">
                      {res.jointNames[idx]}
                    </text>
                  </g>
                ))}
                {/* Exact solution dashed curve */}
                <path d={`M ${exactLine}`} fill="none" stroke="var(--diagram-emerald)" strokeWidth="2" strokeDasharray="5 4" />
                {/* Current cycle solid curve */}
                <path d={`M ${currentLine}`} fill="none" stroke="var(--diagram-blue)" strokeWidth="2.4" />
                <text x="12" y={bmdBaseY - 40} className="text-[10.5px] font-semibold fill-current opacity-85">BMD</text>
                <text x="12" y={bmdBaseY - 26} className="text-[9.5px] fill-current opacity-65">{t('下引張+', '+ down')}</text>
                <SvgMathText
                  x={padL + drawW}
                  y={20}
                  textAnchor="end"
                  className="text-[10.5px] font-num font-bold fill-[var(--diagram-emerald)]"
                  text={t(`厳密解破線 / 現在誤差 ${roundTo(res.maxErrorVsExact, 3)} kN·m`, `Exact dashed / err ${roundTo(res.maxErrorVsExact, 3)} kN·m`)}
                />
              </svg>
            </div>
          </SimulatorStageCard>

          <div className="app-surface rounded-xl overflow-hidden">
            <div className="app-surface-subtle border-x-0 border-t-0 px-4 py-2.5 flex items-center justify-between">
              <h3 className="text-sm font-semibold">{t('固定モーメント分配表（CW正, kN·m）', 'Moment Distribution Table (CW+, kN·m)')}</h3>
              <span className="text-xs app-text-muted">{t('伝達率 COF = +0.5', 'COF = +0.5')}</span>
            </div>
            <div
              tabIndex={0}
              role="region"
              aria-label={t('固定モーメント分配表', 'Moment Distribution Table')}
              className="overflow-x-auto"
            >
              <table className="w-full text-xs border-collapse font-num">
                <caption className="sr-only">
                  {t('固定モーメント法による材端モーメント分配と伝達テーブル（時計回り正、kN·m）', 'Hardy Cross moment distribution and carry-over table (clockwise positive, kN·m)')}
                </caption>
                <thead>
                  <tr className="border-b border-[var(--border-subtle)] bg-[var(--surface-page)]">
                    <th scope="col" className="px-3 py-2 text-left font-sans font-semibold whitespace-nowrap">{t('ステップ', 'Step')}</th>
                    {res.memberLabels.map((lbl) => (
                      <th scope="col" key={lbl} className="px-2.5 py-2 text-right font-semibold whitespace-nowrap">
                        <MathText text={`$M_{${lbl}}$`} />
                      </th>
                    ))}
                  </tr>
                  <tr className="border-b border-[var(--border-subtle)] app-text-muted">
                    <th scope="row" className="px-3 py-1.5 text-left font-sans font-medium">{t('分配率 DF', 'DF')}</th>
                    {res.distributionFactors.map((df, i) => (
                      <td key={i} className="px-2.5 py-1.5 text-right">{roundTo(df, 3)}</td>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {res.rows.map((row, rIdx) => (
                    <tr
                      key={rIdx}
                      className={`border-b border-[var(--border-subtle)] ${
                        row.kind === 'balance' ? 'bg-blue-500/10' : ''
                      }`}
                    >
                      <th scope="row" className="px-3 py-1.5 text-left font-sans font-normal whitespace-nowrap">{rowLabel(row.kind, row.cycle)}</th>
                      {row.values.map((val, cIdx) => (
                        <td key={cIdx} className="px-2.5 py-1.5 text-right">
                          {Math.abs(val) < 1e-6 ? '—' : roundTo(val, 2)}
                        </td>
                      ))}
                    </tr>
                  ))}
                  <tr className="border-b border-[var(--border-subtle)] font-bold bg-[var(--surface-page)]">
                    <td className="px-3 py-2 font-sans whitespace-nowrap">{t('合計（現在）', 'Sum (current)')}</td>
                    {res.finalMomentsCW.map((val, i) => (
                      <td key={i} className="px-2.5 py-2 text-right text-[var(--accent-color)]">
                        {roundTo(val, 2)}
                      </td>
                    ))}
                  </tr>
                  <tr className="app-text-muted">
                    <td className="px-3 py-1.5 font-sans whitespace-nowrap">{t('厳密解（参照）', 'Exact (ref.)')}</td>
                    {res.exactMomentsCW.map((val, i) => (
                      <td key={i} className="px-2.5 py-1.5 text-right">{roundTo(val, 2)}</td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      <ChapterExercisePanel
        chapterTitle={t('Ch.3 固定モーメント法', 'Ch.3 Moment Distribution')}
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

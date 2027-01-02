import React, { useCallback, useId, useMemo, useState } from 'react';
import { ChevronDown, RotateCcw } from 'lucide-react';
import {
  computeIndeterminacyDegree,
  solveFixedFixedBeamForceMethod,
  solveProppedCantileverForceMethod,
  type BeamSamplePoint,
  type IndeterminateLoadType,
} from '../../../utils/indeterminateStructuresPhysics';
import { useI18n } from '../../../utils/i18n';
import { scrollToTopSafe } from '../../../utils/mediaQuery';
import { roundTo } from '../../../utils/parametricEngine';
import { SliderInput } from '../../SliderInput';
import { MathFormula } from '../../MathFormula';
import { MathText } from '../../MathText';
import { SvgMathText } from '../../svg/SvgMathText';
import { DraftingDefs } from '../../svg/DraftingDefs';
import { getDraftingIds } from '../../svg/draftingIds';
import { SimulatorStageCard } from '../../SimulatorStageCard';
import { ResultSummaryStrip } from '../../UnitTabs';
import { ChapterExercisePanel } from '../../continuum/ChapterExercisePanel';
import {
  buildIndetCh1Exercises,
  buildIndetCh1ParametricTemplates,
  type IndetCh1Preset,
} from './indeterminateCh1Exercises';
import type { StandardChapterProps } from '../../CourseModuleShell';

const DEFAULT_STATE: IndetCh1Preset = {
  beamType: 'propped',
  span: 6,
  loadType: 'udl',
  pointLoad: 36,
  loadPosA: 3,
  udl: 12,
  eiKnm2: 12000,
  settlementBMm: 0,
};

const PRESETS: { label: string; labelEn: string; state: IndetCh1Preset }[] = [
  {
    label: '一端固定・他端支持（UDL）',
    labelEn: 'Propped (UDL)',
    state: DEFAULT_STATE,
  },
  {
    label: '一端固定・他端支持（中央集中）',
    labelEn: 'Propped (Midspan P)',
    state: { ...DEFAULT_STATE, loadType: 'point', pointLoad: 48, loadPosA: 3, udl: 0 },
  },
  {
    label: '一端固定・他端支持（沈下10mm）',
    labelEn: 'Propped (10mm Settle)',
    state: { ...DEFAULT_STATE, settlementBMm: 10 },
  },
  {
    label: '両端固定（UDL）',
    labelEn: 'Fixed-Fixed (UDL)',
    state: { ...DEFAULT_STATE, beamType: 'fixed-fixed', span: 8, loadType: 'udl', udl: 15, eiKnm2: 20000 },
  },
];

function buildAreaPath(
  points: BeamSamplePoint[],
  xOf: (x: number) => number,
  yOf: (v: number) => number,
  baseY: number
): string {
  if (points.length === 0) return '';
  const line = points.map((p) => `${xOf(p.x).toFixed(1)},${yOf(p.m).toFixed(1)}`).join(' L ');
  const firstX = xOf(points[0].x).toFixed(1);
  const lastX = xOf(points[points.length - 1].x).toFixed(1);
  return `M ${firstX},${baseY.toFixed(1)} L ${line} L ${lastX},${baseY.toFixed(1)} Z`;
}

export const IndeterminateCh1ForceMethod: React.FC<StandardChapterProps> = ({
  completedIds,
  onToggleDone,
  onMarkDone,
}) => {
  const { t, isEn } = useI18n();
  const uid = useId();
  const draftIds = getDraftingIds(uid);
  const [state, setState] = useState<IndetCh1Preset>(DEFAULT_STATE);
  const [degInputs, setDegInputs] = useState({ m: 1, r: 4, j: 2, h: 0 });

  const degRes = useMemo(
    () =>
      computeIndeterminacyDegree({
        memberCount: degInputs.m,
        reactionCount: degInputs.r,
        jointCount: degInputs.j,
        hingeCount: degInputs.h,
      }),
    [degInputs]
  );

  const clampedLoadPos = Math.min(Math.max(0.5, state.loadPosA), Math.max(0.5, state.span - 0.5));

  const proppedRes = useMemo(
    () =>
      solveProppedCantileverForceMethod({
        span: state.span,
        loadType: state.loadType,
        pointLoad: state.pointLoad,
        loadPosA: clampedLoadPos,
        udl: state.udl,
        eiKnm2: state.eiKnm2,
        settlementBMm: state.settlementBMm,
      }),
    [state, clampedLoadPos]
  );

  const fixedRes = useMemo(
    () =>
      solveFixedFixedBeamForceMethod({
        span: state.span,
        loadType: state.loadType,
        pointLoad: state.pointLoad,
        loadPosA: clampedLoadPos,
        udl: state.udl,
        eiKnm2: state.eiKnm2,
        settlementBMm: state.settlementBMm,
      }),
    [state, clampedLoadPos]
  );

  const activePoints = state.beamType === 'propped' ? proppedRes.points : fixedRes.points;
  const rA = state.beamType === 'propped' ? proppedRes.rA : fixedRes.rA;
  const rB = state.beamType === 'propped' ? proppedRes.rB : fixedRes.rB;
  const mA = state.beamType === 'propped' ? proppedRes.mA : fixedRes.mBmdA;
  const mB = state.beamType === 'propped' ? 0 : fixedRes.mBmdB;
  const mMaxPos = state.beamType === 'propped' ? proppedRes.mMaxPos : fixedRes.mMaxPos;
  const maxDefl = state.beamType === 'propped' ? proppedRes.maxDeflectionMm : fixedRes.maxDeflectionMm;

  const applyPreset = useCallback((next: IndetCh1Preset) => {
    setState(next);
    scrollToTopSafe();
  }, []);

  const exercises = useMemo(() => buildIndetCh1Exercises(applyPreset, t), [applyPreset, t]);
  const parametricTemplates = useMemo(
    () => buildIndetCh1ParametricTemplates(applyPreset, t),
    [applyPreset, t]
  );

  // SVG geometry
  const svgW = 560;
  const svgH = 356;
  const padL = 62;
  const padR = 52;
  const drawW = svgW - padL - padR;
  const xOf = (x: number) => padL + (x / state.span) * drawW;

  const beamY = 74;
  const bmdBaseY = 196;
  const sfdBaseY = 308;
  const maxAbsM = Math.max(10, ...activePoints.map((p) => Math.abs(p.m)));
  const bmdAmp = 48;
  // Tension-side positive: sagging (+) plotted DOWN, hogging (-) plotted UP
  const yBmd = (m: number) => bmdBaseY + (m / maxAbsM) * bmdAmp;

  const maxAbsV = Math.max(10, ...activePoints.map((p) => Math.abs(p.v)));
  const sfdAmp = 34;
  const ySfd = (v: number) => sfdBaseY - (v / maxAbsV) * sfdAmp;

  const hasUdl = state.loadType !== 'point' && state.udl > 0;
  const hasPt = state.loadType !== 'udl' && state.pointLoad > 0;
  const udlArrows = hasUdl ? [0, 0.2, 0.4, 0.6, 0.8, 1] : [];

  const summaryItems =
    state.beamType === 'propped'
      ? [
          { label: '$R_A$', value: `${roundTo(rA, 2)} kN` },
          { label: '$R_B$', value: `${roundTo(rB, 2)} kN`, tone: 'accent' as const },
          { label: '$M_A$', value: `${roundTo(mA, 2)} kN·m`, tone: mA < 0 ? ('danger' as const) : ('default' as const) },
          { label: '$M_{\\max+}$', value: `${roundTo(mMaxPos, 2)} kN·m`, tone: 'ok' as const },
          { label: '$y_{\\max}$', value: `${roundTo(maxDefl, 2)} mm` },
        ]
      : [
          { label: '$R_A / R_B$', value: `${roundTo(rA, 1)} / ${roundTo(rB, 1)} kN` },
          { label: '$M_A$', value: `${roundTo(mA, 2)} kN·m`, tone: 'danger' as const },
          { label: '$M_B$', value: `${roundTo(mB, 2)} kN·m`, tone: 'danger' as const },
          { label: '$M_{\\text{mid}}$', value: `${roundTo(fixedRes.mMid, 2)} kN·m`, tone: 'ok' as const },
          { label: '$y_{\\max}$', value: `${roundTo(maxDefl, 2)} mm` },
        ];

  const bmdLine = activePoints.map((p) => `${xOf(p.x).toFixed(1)},${yBmd(p.m).toFixed(1)}`).join(' L ');
  const sfdLine = activePoints.map((p) => `${xOf(p.x).toFixed(1)},${ySfd(p.v).toFixed(1)}`).join(' L ');
  const sfdArea = `M ${xOf(0).toFixed(1)},${sfdBaseY} L ${sfdLine} L ${xOf(state.span).toFixed(1)},${sfdBaseY} Z`;

  return (
    <div className="space-y-6">
      <section data-unit-tab-section="notes" className="app-surface rounded-xl p-4 sm:p-5 space-y-3">
        <h2 className="text-base sm:text-lg font-bold">
          {t('不静定次数の判定と応力法（適合条件法）', 'Static Indeterminacy & Force Method (Compatibility)')}
        </h2>
        <p className="text-xs sm:text-sm app-text-muted leading-relaxed">
          <MathText
            text={t(
              'つり合い条件だけでは解けない構造物に対し、余剰な支点反力や材端モーメントを不静定力として切り離し、基本静定系の変位と不静定力による変位の和が元の拘束条件（または指定沈下 $\\delta_B$）を満たす適合条件式を立てます。曲げモーメント図（BMD）は日本の土木工学標準規約である下側引張正（正値を下側、負値の上側引張を上側）で描画しています。',
              'For statically indeterminate structures, release redundant reactions or end moments to form a determinate primary beam, then enforce compatibility so total displacement equals zero (or specified settlement $\\delta_B$). Bending moment diagrams (BMDs) follow the Japanese civil engineering standard: tension-side positive (sagging downward, hogging upward).'
            )}
          />
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="app-surface-subtle rounded-lg px-3 py-2 overflow-x-auto">
            <MathFormula wrap math={`\\delta_{B0} - R_B\\,\\delta_{BB} = \\delta_{sB} \\quad (\\text{${t('片持ち支持梁', 'propped cantilever')}})`} />
          </div>
          <div className="app-surface-subtle rounded-lg px-3 py-2 overflow-x-auto">
            <MathFormula wrap math="n = 3m + r - 3j - h" />
          </div>
        </div>
        <div className="app-surface-subtle rounded-lg p-3 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold">
              {t('不静定次数チェック（平面骨組・梁）', 'Indeterminacy Degree Checker (Planar Beam / Frame)')}
            </span>
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-bold border ${
                degRes.classification === 'unstable'
                  ? 'bg-rose-500/15 text-rose-800 dark:text-rose-200 border-rose-600/40'
                  : degRes.classification === 'determinate'
                    ? 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-200 border-emerald-600/40'
                    : 'bg-cyan-500/15 text-cyan-800 dark:text-cyan-200 border-cyan-600/40'
              }`}
            >
              <MathText
                text={`$${degRes.formulaText}$ (${
                  degRes.classification === 'unstable'
                    ? t('不安定', 'Unstable')
                    : degRes.classification === 'determinate'
                      ? t('静定', 'Determinate')
                      : t(`${degRes.degree}次不静定`, `${degRes.degree}-degree indeterminate`)
                })`}
              />
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            {(
              [
                { key: 'm', label: t('部材数 $m$', 'Members $m$'), min: 1, max: 12 },
                { key: 'r', label: t('反力数 $r$', 'Reactions $r$'), min: 1, max: 18 },
                { key: 'j', label: t('節点数 $j$', 'Joints $j$'), min: 2, max: 12 },
                { key: 'h', label: t('内部ヒンジ $h$', 'Hinges $h$'), min: 0, max: 6 },
              ] as const
            ).map((item) => (
              <label key={item.key} className="flex items-center justify-between gap-1.5 app-surface rounded px-2 py-1">
                <span><MathText text={item.label} /></span>
                <input
                  type="number"
                  min={item.min}
                  max={item.max}
                  value={degInputs[item.key]}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    if (Number.isFinite(v)) {
                      setDegInputs((prev) => ({ ...prev, [item.key]: Math.max(item.min, Math.min(item.max, Math.round(v))) }));
                    }
                  }}
                  className="w-12 rounded border border-[var(--border-subtle)] bg-transparent px-1 py-0.5 text-right font-num text-base sm:text-xs"
                />
              </label>
            ))}
          </div>
        </div>
      </section>

      <div className="simulator-grid grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
        <aside className="simulator-controls lg:col-span-4 app-surface rounded-xl p-4 space-y-4">
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2">
            <h2 className="text-sm font-bold">{t('応力法パラメータ', 'Force Method Inputs')}</h2>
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

          <div role="group" aria-label={t('梁の支持条件', 'Beam support type')} className="grid grid-cols-2 gap-1.5 text-xs">
            {(
              [
                { value: 'propped', label: t('一端固定・他端支持 (1次)', 'Propped (1st-deg.)') },
                { value: 'fixed-fixed', label: t('両端固定梁 (2次曲げ)', 'Fixed-Fixed (2nd-deg.)') },
              ] as const
            ).map((opt) => (
              <button
                key={opt.value}
                type="button"
                aria-pressed={state.beamType === opt.value}
                onClick={() => setState((prev) => ({ ...prev, beamType: opt.value }))}
                className={`interactive-btn rounded-md px-2.5 py-1.5 font-semibold cursor-pointer ${
                  state.beamType === opt.value ? 'bg-blue-700 text-white border border-blue-700' : 'app-surface-subtle'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div role="group" aria-label={t('荷重形式', 'Load type')} className="grid grid-cols-3 gap-1.5 text-xs">
            {(
              [
                { value: 'udl', label: t('等分布', 'UDL') },
                { value: 'point', label: t('集中荷重', 'Point') },
                { value: 'combined', label: t('組合せ', 'Both') },
              ] as const
            ).map((opt) => (
              <button
                key={opt.value}
                type="button"
                aria-pressed={state.loadType === opt.value}
                onClick={() =>
                  setState((prev) => ({ ...prev, loadType: opt.value as IndeterminateLoadType }))
                }
                className={`interactive-btn rounded-md px-2 py-1 font-semibold cursor-pointer ${
                  state.loadType === opt.value ? 'bg-blue-700 text-white border border-blue-700' : 'app-surface-subtle'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <SliderInput
            label={t('スパン長', 'Span')}
            symbol="L"
            symbolTex="L"
            unit="m"
            value={state.span}
            min={3}
            max={12}
            step={0.5}
            onChange={(v) => setState((p) => ({ ...p, span: v }))}
          />
          {state.loadType !== 'point' && (
            <SliderInput
              label={t('等分布荷重', 'UDL')}
              symbol="w"
              symbolTex="w"
              unit="kN/m"
              value={state.udl}
              min={0}
              max={30}
              step={1}
              onChange={(v) => setState((p) => ({ ...p, udl: v }))}
            />
          )}
          {state.loadType !== 'udl' && (
            <>
              <SliderInput
                label={t('集中荷重', 'Point Load')}
                symbol="P"
                symbolTex="P"
                unit="kN"
                value={state.pointLoad}
                min={0}
                max={100}
                step={2}
                onChange={(v) => setState((p) => ({ ...p, pointLoad: v }))}
              />
              <SliderInput
                label={t('載荷位置 (左端から)', 'Load Position')}
                symbol="a"
                symbolTex="a"
                unit="m"
                value={clampedLoadPos}
                min={0.5}
                max={state.span - 0.5}
                step={0.5}
                onChange={(v) => setState((p) => ({ ...p, loadPosA: v }))}
              />
            </>
          )}
          <SliderInput
            label={t('曲げ剛性', 'Flexural Rigidity')}
            symbol="EI"
            symbolTex="EI"
            unit="kN·m²"
            value={state.eiKnm2}
            min={4000}
            max={40000}
            step={1000}
            onChange={(v) => setState((p) => ({ ...p, eiKnm2: v }))}
          />
          <SliderInput
            label={t('支点Bの沈下（下向き＋）', 'Support B Settlement')}
            symbol="δB"
            symbolTex="\delta_B"
            unit="mm"
            value={state.settlementBMm}
            min={-15}
            max={25}
            step={1}
            onChange={(v) => setState((p) => ({ ...p, settlementBMm: v }))}
          />
        </aside>

        <div className="lg:col-span-8 space-y-5">
          <SimulatorStageCard
            title={
              <h2 className="text-sm font-semibold">
                {t('構造図・BMD（下側引張正）・SFD', 'Beam, BMD (Tension-Side +) & SFD')}
              </h2>
            }
            statusBadge={
              <span className="text-xs font-num font-semibold app-text-muted">
                {state.beamType === 'propped'
                  ? t('1次不静定', '1st-deg. Indeterminate')
                  : t('2次曲げ不静定', '2nd-deg. Flexural Indet.')}
              </span>
            }
            footer={<ResultSummaryStrip items={summaryItems} />}
          >
            <div className="p-3">
              <svg
                viewBox={`0 0 ${svgW} ${svgH}`}
                className="w-full h-auto block select-none"
                role="img"
                aria-label={t(
                  `スパン ${state.span}m の不静定梁。反力 RA=${roundTo(rA, 1)}kN、RB=${roundTo(rB, 1)}kN、固定端曲げ MA=${roundTo(mA, 1)}kN·m。`,
                  `Indeterminate beam of span ${state.span} m. RA=${roundTo(rA, 1)} kN, RB=${roundTo(rB, 1)} kN, MA=${roundTo(mA, 1)} kN·m.`
                )}
              >
                <defs>
                  <DraftingDefs idPrefix={uid} />
                </defs>

                {/* Beam structural sketch */}
                <text x="14" y={beamY - 26} className="text-[11px] font-semibold fill-current opacity-80">
                  {t('構造図', 'Beam')}
                </text>
                {/* Fixed wall at A */}
                <rect x={padL - 12} y={beamY - 24} width="12" height="48" fill={`url(#${draftIds.hatchGround})`} stroke="currentColor" strokeWidth="1" />
                <line x1={padL} y1={beamY - 26} x2={padL} y2={beamY + 26} stroke="currentColor" strokeWidth="2.5" />

                {/* Right support B (roller or fixed wall) */}
                {state.beamType === 'propped' ? (
                  <g transform={`translate(${xOf(state.span)}, ${beamY + 2})`}>
                    <polygon points="0,0 -9,14 9,14" fill="none" stroke="currentColor" strokeWidth="2" />
                    <circle cx="-4.5" cy="18" r="3" fill="none" stroke="currentColor" strokeWidth="1.5" />
                    <circle cx="4.5" cy="18" r="3" fill="none" stroke="currentColor" strokeWidth="1.5" />
                    <line x1="-14" y1="22" x2="14" y2="22" stroke="currentColor" strokeWidth="1.5" />
                  </g>
                ) : (
                  <>
                    <rect x={xOf(state.span)} y={beamY - 24} width="12" height="48" fill={`url(#${draftIds.hatchGround})`} stroke="currentColor" strokeWidth="1" />
                    <line x1={xOf(state.span)} y1={beamY - 26} x2={xOf(state.span)} y2={beamY + 26} stroke="currentColor" strokeWidth="2.5" />
                  </>
                )}

                {/* Beam bar */}
                <line x1={padL} y1={beamY} x2={xOf(state.span)} y2={beamY} stroke="currentColor" strokeWidth="4" strokeLinecap="round" />

                {/* UDL arrows */}
                {hasUdl && (
                  <g stroke="var(--diagram-blue)" strokeWidth="1.5" fill="none">
                    <line x1={padL} y1={beamY - 28} x2={xOf(state.span)} y2={beamY - 28} />
                    {udlArrows.map((ratio) => {
                      const ax = padL + ratio * drawW;
                      return (
                        <g key={ratio}>
                          <line x1={ax} y1={beamY - 28} x2={ax} y2={beamY - 6} />
                          <polyline points={`${ax - 3.5},${beamY - 11} ${ax},${beamY - 5} ${ax + 3.5},${beamY - 11}`} />
                        </g>
                      );
                    })}
                    <SvgMathText
                      x={padL + drawW / 2}
                      y={beamY - 34}
                      textAnchor="middle"
                      stroke="none"
                      className="text-[11px] font-num font-bold fill-[var(--diagram-blue)]"
                      text={`w = ${state.udl} kN/m`}
                    />
                  </g>
                )}

                {/* Point load arrow */}
                {hasPt && (
                  <g stroke="var(--diagram-red)" strokeWidth="2.2" fill="none">
                    <line x1={xOf(clampedLoadPos)} y1={beamY - 46} x2={xOf(clampedLoadPos)} y2={beamY - 7} />
                    <polyline
                      points={`${xOf(clampedLoadPos) - 5},${beamY - 14} ${xOf(clampedLoadPos)},${beamY - 6} ${xOf(clampedLoadPos) + 5},${beamY - 14}`}
                    />
                    <SvgMathText
                      x={xOf(clampedLoadPos)}
                      y={beamY - 51}
                      textAnchor="middle"
                      stroke="none"
                      className="text-[11px] font-num font-bold fill-[var(--diagram-red)]"
                      text={`P = ${state.pointLoad} kN`}
                    />
                  </g>
                )}

                {/* Support labels */}
                <text x={padL + 4} y={beamY + 38} className="text-[11px] font-bold fill-current">
                  A
                </text>
                <SvgMathText
                  x={xOf(state.span) - 4}
                  y={beamY + 38}
                  textAnchor="end"
                  className="text-[11px] font-bold fill-current"
                  text={
                    state.settlementBMm !== 0
                      ? `B (δ_B = ${state.settlementBMm > 0 ? '+' : ''}${state.settlementBMm} mm)`
                      : 'B'
                  }
                />

                {/* BMD section */}
                <text x="14" y={bmdBaseY - 38} className="text-[11px] font-semibold fill-current opacity-85">
                  BMD
                </text>
                <text x="14" y={bmdBaseY - 24} className="text-[9.5px] fill-current opacity-65">
                  {t('下引張+', '+ down')}
                </text>
                <line x1={padL} y1={bmdBaseY} x2={xOf(state.span)} y2={bmdBaseY} stroke="currentColor" strokeOpacity="0.45" strokeDasharray="4 3" />
                <path
                  d={buildAreaPath(activePoints, xOf, yBmd, bmdBaseY)}
                  fill="var(--diagram-blue-fill)"
                  stroke="none"
                />
                <path
                  d={`M ${bmdLine}`}
                  fill="none"
                  stroke="var(--diagram-blue)"
                  strokeWidth="2.2"
                />
                <SvgMathText
                  x={padL + 4}
                  y={mA < 0 ? yBmd(mA) - 6 : yBmd(mA) + 14}
                  className="text-[10.5px] font-num font-bold fill-[var(--diagram-red)]"
                  text={`${roundTo(mA, 1)}`}
                />
                {state.beamType === 'fixed-fixed' && (
                  <SvgMathText
                    x={xOf(state.span) - 4}
                    y={mB < 0 ? yBmd(mB) - 6 : yBmd(mB) + 14}
                    textAnchor="end"
                    className="text-[10.5px] font-num font-bold fill-[var(--diagram-red)]"
                    text={`${roundTo(mB, 1)}`}
                  />
                )}
                {(() => {
                  const xMax = state.beamType === 'propped' ? proppedRes.xMaxPos : fixedRes.xMaxPos;
                  if (mMaxPos <= 0.5 || xMax <= 0.12 * state.span || xMax >= 0.88 * state.span) {
                    return null;
                  }
                  const labelX = Math.max(padL + 42, Math.min(padL + drawW - 42, xOf(xMax)));
                  const labelY = Math.min(sfdBaseY - sfdAmp - 16, yBmd(mMaxPos) + 14);
                  return (
                    <SvgMathText
                      x={labelX}
                      y={labelY}
                      textAnchor="middle"
                      className="text-[10.5px] font-num font-bold fill-[var(--diagram-emerald)]"
                      text={`+${roundTo(mMaxPos, 1)} kN·m`}
                    />
                  );
                })()}

                {/* SFD section */}
                <text x="14" y={sfdBaseY - 22} className="text-[11px] font-semibold fill-current opacity-85">
                  SFD
                </text>
                <text x="14" y={sfdBaseY - 8} className="text-[9.5px] fill-current opacity-65">
                  kN
                </text>
                <line x1={padL} y1={sfdBaseY} x2={xOf(state.span)} y2={sfdBaseY} stroke="currentColor" strokeOpacity="0.45" strokeDasharray="4 3" />
                <path d={sfdArea} fill="var(--diagram-teal-fill, rgba(20,184,166,0.16))" stroke="none" />
                <path d={`M ${sfdLine}`} fill="none" stroke="var(--diagram-teal)" strokeWidth="2" />
                <SvgMathText
                  x={padL + 4}
                  y={ySfd(activePoints[0]?.v ?? 0) - 5}
                  className="text-[10px] font-num font-bold fill-[var(--diagram-teal)]"
                  text={`${roundTo(activePoints[0]?.v ?? 0, 1)}`}
                />
                <SvgMathText
                  x={xOf(state.span) - 4}
                  y={ySfd(activePoints[activePoints.length - 1]?.v ?? 0) + 13}
                  textAnchor="end"
                  className="text-[10px] font-num font-bold fill-[var(--diagram-teal)]"
                  text={`${roundTo(activePoints[activePoints.length - 1]?.v ?? 0, 1)}`}
                />
              </svg>
            </div>
          </SimulatorStageCard>

          <details className="app-surface rounded-xl overflow-hidden group" open>
            <summary className="px-4 py-3 flex items-center justify-between cursor-pointer text-sm font-semibold list-none">
              <span>{t('適合条件式の数値確認', 'Compatibility Equation Values')}</span>
              <ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180" aria-hidden="true" />
            </summary>
            <div className="px-4 pb-4 space-y-2 text-xs">
              {state.beamType === 'propped' ? (
                <>
                  <MathFormula
                    wrap
                    math={`R_B = \\frac{\\delta_{B0} - \\delta_{sB}}{\\delta_{BB}} = \\frac{${roundTo(proppedRes.deltaB0Mm, 2)} - ${state.settlementBMm < 0 ? `(${state.settlementBMm})` : state.settlementBMm}}{${roundTo(proppedRes.deltaBBMmPerKn, 3)}} = ${roundTo(proppedRes.rB, 2)}\\text{ kN}`}
                  />
                  <p className="app-text-muted">
                    <MathText
                      text={t(
                        `つり合い誤差: $\\Delta V = ${proppedRes.equilibriumForceResidual.toExponential(1)}$ kN、適合残差: $\\Delta y_B = ${proppedRes.compatibilityResidualMm.toExponential(1)}$ mm。`,
                        `Equilibrium residual: $\\Delta V = ${proppedRes.equilibriumForceResidual.toExponential(1)}$ kN; compatibility residual: $\\Delta y_B = ${proppedRes.compatibilityResidualMm.toExponential(1)}$ mm.`
                      )}
                    />
                  </p>
                </>
              ) : (
                <>
                  <MathFormula
                    wrap
                    math={`\\begin{bmatrix} ${roundTo(fixedRes.f11 * 1000, 3)} & ${roundTo(fixedRes.f12 * 1000, 3)} \\\\ ${roundTo(fixedRes.f12 * 1000, 3)} & ${roundTo(fixedRes.f11 * 1000, 3)} \\end{bmatrix}\\!\\begin{bmatrix} X_1 \\\\ X_2 \\end{bmatrix} = \\begin{bmatrix} ${roundTo((fixedRes.thetaA0Rad + fixedRes.psiRad) * 1000, 3)} \\\\ ${roundTo((fixedRes.thetaB0Rad - fixedRes.psiRad) * 1000, 3)} \\end{bmatrix} \\;(\\times 10^{-3})`}
                  />
                  <p className="app-text-muted">
                    <MathText
                      text={t(
                        `不静定曲げモーメント（上側引張正）: $X_1 = ${roundTo(fixedRes.x1HogA, 2)}$ kN·m, $X_2 = ${roundTo(fixedRes.x2HogB, 2)}$ kN·m → BMD値: $M_A = ${roundTo(fixedRes.mBmdA, 2)}$ kN·m, $M_B = ${roundTo(fixedRes.mBmdB, 2)}$ kN·m。`,
                        `Redundant hogging moments: $X_1 = ${roundTo(fixedRes.x1HogA, 2)}$ kN·m, $X_2 = ${roundTo(fixedRes.x2HogB, 2)}$ kN·m → BMD values: $M_A = ${roundTo(fixedRes.mBmdA, 2)}$ kN·m, $M_B = ${roundTo(fixedRes.mBmdB, 2)}$ kN·m.`
                      )}
                    />
                  </p>
                </>
              )}
            </div>
          </details>
        </div>
      </div>

      <ChapterExercisePanel
        chapterTitle={t('Ch.1 応力法（適合条件）', 'Ch.1 Force Method')}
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

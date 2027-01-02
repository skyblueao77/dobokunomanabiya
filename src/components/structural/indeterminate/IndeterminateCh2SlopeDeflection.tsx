import React, { useCallback, useId, useMemo, useState } from 'react';
import { ChevronDown, RotateCcw } from 'lucide-react';
import {
  solveTwoSpanSlopeDeflection,
  type BeamSamplePoint,
  type SupportEndType,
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
  buildIndetCh2Exercises,
  buildIndetCh2ParametricTemplates,
  type IndetCh2Preset,
} from './indeterminateCh2Exercises';
import type { StandardChapterProps } from '../../CourseModuleShell';

const DEFAULT_STATE: IndetCh2Preset = {
  span1: 6,
  span2: 6,
  ei1Knm2: 12000,
  ei2Knm2: 12000,
  endA: 'fixed',
  endC: 'pinned',
  udl1: 14,
  pointLoad1: 0,
  loadPos1: 3,
  udl2: 14,
  pointLoad2: 0,
  loadPos2: 3,
  settlementBMm: 0,
};

const PRESETS: { label: string; labelEn: string; state: IndetCh2Preset }[] = [
  { label: '固定-ピン（w=14）', labelEn: 'Fixed-Pinned (w=14)', state: DEFAULT_STATE },
  { label: '対称両端固定', labelEn: 'Symmetric Fixed-Fixed', state: { ...DEFAULT_STATE, endA: 'fixed', endC: 'fixed', udl1: 12, udl2: 12 } },
  { label: '中間支点沈下のみ', labelEn: 'Pure Settlement (B)', state: { ...DEFAULT_STATE, span1: 5, span2: 5, ei1Knm2: 10000, ei2Knm2: 10000, endC: 'fixed', udl1: 0, udl2: 0, settlementBMm: 10 } },
  { label: '不等スパン＋集中荷重', labelEn: 'Unequal + Point Load', state: { ...DEFAULT_STATE, span1: 8, span2: 5, udl1: 10, udl2: 0, pointLoad2: 40, loadPos2: 2.5 } },
];

export const IndeterminateCh2SlopeDeflection: React.FC<StandardChapterProps> = ({
  completedIds,
  onToggleDone,
  onMarkDone,
}) => {
  const { t, isEn } = useI18n();
  const uid = useId();
  const draftIds = getDraftingIds(uid);
  const [state, setState] = useState<IndetCh2Preset>(DEFAULT_STATE);

  const res = useMemo(() => solveTwoSpanSlopeDeflection(state), [state]);
  const allPts: BeamSamplePoint[] = useMemo(
    () => [...res.span1Points, ...res.span2Points],
    [res.span1Points, res.span2Points]
  );

  const applyPreset = useCallback((next: IndetCh2Preset) => {
    setState(next);
    scrollToTopSafe();
  }, []);

  const exercises = useMemo(() => buildIndetCh2Exercises(applyPreset, t), [applyPreset, t]);
  const parametricTemplates = useMemo(
    () => buildIndetCh2ParametricTemplates(applyPreset, t),
    [applyPreset, t]
  );

  const totalL = state.span1 + state.span2;
  const svgW = 560;
  const svgH = 316;
  const padL = 56;
  const padR = 46;
  const drawW = svgW - padL - padR;
  const xOf = (x: number) => padL + (x / totalL) * drawW;

  const beamY = 76;
  const bmdBaseY = 224;
  const maxAbsM = Math.max(10, ...allPts.map((p) => Math.abs(p.m)));
  const bmdAmp = 54;
  const yBmd = (m: number) => bmdBaseY + (m / maxAbsM) * bmdAmp;

  const bmdLine = allPts.map((p) => `${xOf(p.x).toFixed(1)},${yBmd(p.m).toFixed(1)}`).join(' L ');
  const bmdArea = `M ${xOf(0).toFixed(1)},${bmdBaseY} L ${bmdLine} L ${xOf(totalL).toFixed(1)},${bmdBaseY} Z`;

  const xA = xOf(0);
  const xB = xOf(state.span1);
  const xC = xOf(totalL);
  const settlePx = Math.max(-12, Math.min(14, state.settlementBMm * 0.56));

  const renderSupport = (x: number, y: number, kind: SupportEndType | 'roller', side: 'left' | 'right') => {
    if (kind === 'fixed') {
      const rx = side === 'left' ? x - 11 : x;
      return (
        <g>
          <rect x={rx} y={y - 22} width="11" height="44" fill={`url(#${draftIds.hatchGround})`} stroke="currentColor" strokeWidth="1" />
          <line x1={x} y1={y - 24} x2={x} y2={y + 24} stroke="currentColor" strokeWidth="2.5" />
        </g>
      );
    }
    return (
      <g transform={`translate(${x}, ${y + 2})`}>
        <polygon points="0,0 -8,13 8,13" fill="none" stroke="currentColor" strokeWidth="1.8" />
        {kind === 'roller' && (
          <>
            <circle cx="-4" cy="16.5" r="2.5" fill="none" stroke="currentColor" strokeWidth="1.4" />
            <circle cx="4" cy="16.5" r="2.5" fill="none" stroke="currentColor" strokeWidth="1.4" />
          </>
        )}
        <line x1="-12" y1={kind === 'roller' ? 20 : 14} x2="12" y2={kind === 'roller' ? 20 : 14} stroke="currentColor" strokeWidth="1.5" />
      </g>
    );
  };

  const summaryItems = [
    { label: '$M_{AB}$', value: `${roundTo(res.mAB, 2)} kN·m` },
    { label: '$M_{BA}$', value: `${roundTo(res.mBA, 2)} kN·m`, tone: 'accent' as const },
    { label: '$M_{BC}$', value: `${roundTo(res.mBC, 2)} kN·m`, tone: 'accent' as const },
    { label: '$M_{CB}$', value: `${roundTo(res.mCB, 2)} kN·m` },
    { label: '$\\theta_B$', value: `${roundTo(res.thetaB * 1000, 3)} mrad`, tone: 'ok' as const },
  ];

  return (
    <div className="space-y-6">
      <section data-unit-tab-section="notes" className="app-surface rounded-xl p-4 sm:p-5 space-y-3">
        <h2 className="text-base sm:text-lg font-bold">
          {t('たわみ角法の基本式と符号規約', 'Slope-Deflection Equation & Sign Conventions')}
        </h2>
        <p className="text-xs sm:text-sm app-text-muted leading-relaxed">
          <MathText
            text={t(
              '材端モーメント $M_{ij}$・節点回転角 $\\theta_i$・部材角 $R_{ij} = \\delta_{\\text{down}}/L$ をすべて時計回り正（CW＋）で統一します。一方、BMD を描く際は日本の土木工学標準（下側引張正）に変換するため、各スパン左端 $M_{\\text{BMD}}(0^+) = +M_{ij}$、右端 $M_{\\text{BMD}}(L^-) = -M_{ji}$ となる点に注意してください。',
              'Member-end moments $M_{ij}$, joint rotations $\\theta_i$, and chord rotations $R_{ij} = \\delta_{\\text{down}}/L$ are all taken clockwise positive (CW+). When plotting the BMD in the tension-bottom-positive convention, map $M_{\\text{BMD}}(0^+) = +M_{ij}$ and $M_{\\text{BMD}}(L^-) = -M_{ji}$.'
            )}
          />
        </p>
        <div className="app-surface-subtle rounded-lg px-3 py-2 overflow-x-auto">
          <MathFormula
            wrap
            math="M_{ij} = 2EK_{ij}(2\theta_i + \theta_j - 3R_{ij}) + C_{ij}, \qquad K_{ij} = \frac{I_{ij}}{L_{ij}}, \qquad M_{BA} + M_{BC} = 0"
          />
        </div>
      </section>

      <div className="simulator-grid grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
        <aside className="simulator-controls lg:col-span-4 app-surface rounded-xl p-4 space-y-4">
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2">
            <h2 className="text-sm font-bold">{t('2スパン連続梁の条件', '2-Span Beam Inputs')}</h2>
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

          <div className="grid grid-cols-2 gap-2 text-xs">
            <div>
              <span id={`${uid}-endA`} className="block mb-1 font-medium app-text-muted">{t('左端 A', 'End A')}</span>
              <div role="group" aria-labelledby={`${uid}-endA`} className="grid grid-cols-2 gap-1">
                {(['fixed', 'pinned'] as const).map((k) => (
                  <button
                    key={k}
                    type="button"
                    aria-pressed={state.endA === k}
                    onClick={() => setState((p) => ({ ...p, endA: k }))}
                    className={`interactive-btn rounded px-2 py-1 font-semibold cursor-pointer ${state.endA === k ? 'bg-blue-700 text-white border border-blue-700' : 'app-surface-subtle'}`}
                  >
                    {k === 'fixed' ? t('固定', 'Fixed') : t('ピン', 'Pin')}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <span id={`${uid}-endC`} className="block mb-1 font-medium app-text-muted">{t('右端 C', 'End C')}</span>
              <div role="group" aria-labelledby={`${uid}-endC`} className="grid grid-cols-2 gap-1">
                {(['fixed', 'pinned'] as const).map((k) => (
                  <button
                    key={k}
                    type="button"
                    aria-pressed={state.endC === k}
                    onClick={() => setState((p) => ({ ...p, endC: k }))}
                    className={`interactive-btn rounded px-2 py-1 font-semibold cursor-pointer ${state.endC === k ? 'bg-blue-700 text-white border border-blue-700' : 'app-surface-subtle'}`}
                  >
                    {k === 'fixed' ? t('固定', 'Fixed') : t('ピン', 'Pin')}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <SliderInput label={t('スパン AB', 'Span AB')} symbol="L1" symbolTex="L_1" unit="m" value={state.span1} min={3} max={10} step={0.5} onChange={(v) => setState((p) => ({ ...p, span1: v, loadPos1: Math.min(p.loadPos1, v - 0.5) }))} />
          <SliderInput label={t('スパン BC', 'Span BC')} symbol="L2" symbolTex="L_2" unit="m" value={state.span2} min={3} max={10} step={0.5} onChange={(v) => setState((p) => ({ ...p, span2: v, loadPos2: Math.min(p.loadPos2, v - 0.5) }))} />
          <SliderInput label={t('等分布荷重 w1', 'UDL w1')} symbol="w1" symbolTex="w_1" unit="kN/m" value={state.udl1} min={0} max={28} step={1} onChange={(v) => setState((p) => ({ ...p, udl1: v }))} />
          <SliderInput label={t('等分布荷重 w2', 'UDL w2')} symbol="w2" symbolTex="w_2" unit="kN/m" value={state.udl2} min={0} max={28} step={1} onChange={(v) => setState((p) => ({ ...p, udl2: v }))} />
          <SliderInput label={t('中央集中荷重 P2 (BC)', 'Midspan P2 (BC)')} symbol="P2" symbolTex="P_2" unit="kN" value={state.pointLoad2} min={0} max={80} step={4} onChange={(v) => setState((p) => ({ ...p, pointLoad2: v, loadPos2: p.span2 / 2 }))} />
          <SliderInput label={t('支点Bの沈下（下向き＋）', 'Support B Settlement')} symbol="δB" symbolTex="\delta_B" unit="mm" value={state.settlementBMm} min={-15} max={25} step={1} onChange={(v) => setState((p) => ({ ...p, settlementBMm: v }))} />
        </aside>

        <div className="lg:col-span-8 space-y-5">
          <SimulatorStageCard
            title={<h2 className="text-sm font-semibold">{t('2スパン連続梁と BMD（下側引張正）', '2-Span Beam & BMD (Tension-Side +)')}</h2>}
            statusBadge={
              <span className="text-xs font-num font-semibold app-text-muted">
                <MathText text={`$M_{\\text{BMD},B} = ${roundTo(res.bmdB, 1)}$ kN·m`} />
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
                  `2スパン連続梁。材端モーメント MAB=${roundTo(res.mAB, 1)}, MBA=${roundTo(res.mBA, 1)}, MBC=${roundTo(res.mBC, 1)}, MCB=${roundTo(res.mCB, 1)} kN·m。`,
                  `2-span beam. Member-end moments MAB=${roundTo(res.mAB, 1)}, MBA=${roundTo(res.mBA, 1)}, MBC=${roundTo(res.mBC, 1)}, MCB=${roundTo(res.mCB, 1)} kN·m.`
                )}
              >
                <defs>
                  <DraftingDefs idPrefix={uid} />
                </defs>

                {/* Chord reference when settled */}
                {state.settlementBMm !== 0 && (
                  <line x1={xA} y1={beamY} x2={xC} y2={beamY} stroke="currentColor" strokeOpacity="0.25" strokeDasharray="4 3" />
                )}

                {renderSupport(xA, beamY, state.endA, 'left')}
                {renderSupport(xB, beamY + settlePx, 'roller', 'left')}
                {renderSupport(xC, beamY, state.endC, 'right')}

                {/* Beams (showing chord settlement angle visually) */}
                <line x1={xA} y1={beamY} x2={xB} y2={beamY + settlePx} stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
                <line x1={xB} y1={beamY + settlePx} x2={xC} y2={beamY} stroke="currentColor" strokeWidth="4" strokeLinecap="round" />

                {/* Loads */}
                {state.udl1 > 0 && (
                  <g>
                    <line x1={xA + 4} y1={beamY - 20} x2={xB - 4} y2={beamY - 20} stroke="var(--diagram-blue)" strokeWidth="1.4" />
                    <SvgMathText x={(xA + xB) / 2} y={beamY - 26} textAnchor="middle" className="text-[10.5px] font-num font-bold fill-[var(--diagram-blue)]" text={`w_1 = ${state.udl1}`} />
                  </g>
                )}
                {state.udl2 > 0 && (
                  <g>
                    <line x1={xB + 4} y1={beamY - 20} x2={xC - 4} y2={beamY - 20} stroke="var(--diagram-blue)" strokeWidth="1.4" />
                    <SvgMathText x={(xB + xC) / 2} y={beamY - 26} textAnchor="middle" className="text-[10.5px] font-num font-bold fill-[var(--diagram-blue)]" text={`w_2 = ${state.udl2}`} />
                  </g>
                )}
                {state.pointLoad2 > 0 && (
                  <g>
                    <line x1={xOf(state.span1 + state.loadPos2)} y1={beamY - 46} x2={xOf(state.span1 + state.loadPos2)} y2={beamY - 6} stroke="var(--diagram-red)" strokeWidth="2" />
                    <SvgMathText x={xOf(state.span1 + state.loadPos2)} y={beamY - 52} textAnchor="middle" className="text-[10.5px] font-num font-bold fill-[var(--diagram-red)]" text={`P_2 = ${state.pointLoad2}`} />
                  </g>
                )}

                <text x={xA + 4} y={beamY + 34} className="text-[11px] font-bold fill-current">A</text>
                <text x={xB} y={beamY + settlePx + 36} textAnchor="middle" className="text-[11px] font-bold fill-current">
                  B {state.settlementBMm !== 0 ? `(${state.settlementBMm > 0 ? '+' : ''}${state.settlementBMm}mm)` : ''}
                </text>
                <text x={xC - 4} y={beamY + 34} textAnchor="end" className="text-[11px] font-bold fill-current">C</text>

                {/* BMD */}
                <text x="12" y={bmdBaseY - 36} className="text-[11px] font-semibold fill-current opacity-85">BMD</text>
                <text x="12" y={bmdBaseY - 22} className="text-[9.5px] fill-current opacity-65">{t('下引張+', '+ down')}</text>
                <line x1={xA} y1={bmdBaseY} x2={xC} y2={bmdBaseY} stroke="currentColor" strokeOpacity="0.4" strokeDasharray="4 3" />
                <line x1={xB} y1={bmdBaseY - bmdAmp - 8} x2={xB} y2={bmdBaseY + bmdAmp + 8} stroke="currentColor" strokeOpacity="0.2" />
                <path d={bmdArea} fill="var(--diagram-blue-fill)" stroke="none" />
                <path d={`M ${bmdLine}`} fill="none" stroke="var(--diagram-blue)" strokeWidth="2.2" />

                <SvgMathText
                  x={xA + 4}
                  y={res.bmdA < 0 ? yBmd(res.bmdA) - 6 : yBmd(res.bmdA) + 14}
                  className="text-[10px] font-num font-bold fill-[var(--diagram-red)]"
                  text={`${roundTo(res.bmdA, 1)}`}
                />
                <SvgMathText
                  x={xB}
                  y={res.bmdB < 0 ? yBmd(res.bmdB) - 7 : yBmd(res.bmdB) + 14}
                  textAnchor="middle"
                  className="text-[10.5px] font-num font-bold fill-[var(--diagram-red)]"
                  text={`${roundTo(res.bmdB, 1)}`}
                />
                <SvgMathText
                  x={xC - 4}
                  y={res.bmdC < 0 ? yBmd(res.bmdC) - 6 : yBmd(res.bmdC) + 14}
                  textAnchor="end"
                  className="text-[10px] font-num font-bold fill-[var(--diagram-red)]"
                  text={`${roundTo(res.bmdC, 1)}`}
                />
              </svg>
            </div>
          </SimulatorStageCard>

          <details className="app-surface rounded-xl overflow-hidden group" open>
            <summary className="px-4 py-3 flex items-center justify-between cursor-pointer text-sm font-semibold list-none">
              <span>{t('固定端モーメント・剛比・つり合い確認', 'FEM, Stiffness & Joint Equilibrium Check')}</span>
              <ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180" aria-hidden="true" />
            </summary>
            <div className="px-4 pb-4 space-y-2 text-xs">
              <MathFormula
                wrap
                math={`C_{AB} = ${roundTo(res.cAB, 2)},\\; C_{BA} = ${roundTo(res.cBA, 2)},\\; C_{BC} = ${roundTo(res.cBC, 2)},\\; C_{CB} = ${roundTo(res.cCB, 2)}\\text{ kN}\\cdot\\text{m}`}
              />
              <MathFormula
                wrap
                math={`R_{AB} = ${res.rAB.toFixed(4)}\\text{ rad},\\; R_{BC} = ${res.rBC.toFixed(4)}\\text{ rad},\\; M_{BA}+M_{BC} = ${res.equilibriumResidualB.toExponential(1)}`}
              />
              <p className="app-text-muted">
                <MathText
                  text={t(
                    `支点反力: $R_A = ${roundTo(res.rA, 2)}$ kN, $R_B = ${roundTo(res.rB, 2)}$ kN, $R_C = ${roundTo(res.rC, 2)}$ kN（鉛直つり合い残差 ${res.equilibriumForceResidual.toExponential(1)} kN）。`,
                    `Support reactions: $R_A = ${roundTo(res.rA, 2)}$ kN, $R_B = ${roundTo(res.rB, 2)}$ kN, $R_C = ${roundTo(res.rC, 2)}$ kN (vertical residual ${res.equilibriumForceResidual.toExponential(1)} kN).`
                  )}
                />
              </p>
            </div>
          </details>
        </div>
      </div>

      <ChapterExercisePanel
        chapterTitle={t('Ch.2 たわみ角法', 'Ch.2 Slope-Deflection')}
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

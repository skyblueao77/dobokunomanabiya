import React, { useCallback, useId, useMemo, useState } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import {
  solveJetVaneForce,
  solvePipeBendForce,
} from '../../../utils/hydraulicsBernoulliPhysics';
import { degToRad } from '../../../utils/mathUtils';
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
  buildBernCh3Exercises,
  buildBernCh3ParametricTemplates,
  type BernCh3Preset,
} from './bernoulliCh3Exercises';
import type { StandardChapterProps } from '../../CourseModuleShell';

const DEFAULT_STATE: BernCh3Preset = {
  mode: 'bend',
  d1Mm: 200,
  d2Mm: 200,
  dischargeM3s: 0.1,
  p1Kpa: 120,
  bendAngleDeg: 90,
  headLossM: 0,
  jetDischargeM3s: 0.05,
  jetVelocityMs: 10,
  vaneAngleDeg: 90,
};

const PRESETS: { label: string; labelEn: string; state: BernCh3Preset }[] = [
  { label: '90°ベンド管', labelEn: '90° Pipe Bend', state: DEFAULT_STATE },
  { label: '180°Uベンド', labelEn: '180° U-Bend', state: { ...DEFAULT_STATE, p1Kpa: 100, bendAngleDeg: 180 } },
  { label: '90°湾曲羽根噴流', labelEn: '90° Free Jet', state: { ...DEFAULT_STATE, mode: 'jet', vaneAngleDeg: 90 } },
  { label: '180°半円羽根', labelEn: '180° Jet Bucket', state: { ...DEFAULT_STATE, mode: 'jet', jetDischargeM3s: 0.04, jetVelocityMs: 15, vaneAngleDeg: 180 } },
];

export const BernoulliCh3MomentumForce: React.FC<StandardChapterProps> = ({
  completedIds,
  onToggleDone,
  onMarkDone,
}) => {
  const { t, isEn } = useI18n();
  const uid = useId();
  const [state, setState] = useState<BernCh3Preset>(DEFAULT_STATE);

  const bendRes = useMemo(
    () =>
      solvePipeBendForce({
        d1Mm: state.d1Mm,
        d2Mm: state.d2Mm,
        dischargeM3s: state.dischargeM3s,
        p1Kpa: state.p1Kpa,
        bendAngleDeg: state.bendAngleDeg,
        headLossM: state.headLossM,
      }),
    [state]
  );

  const jetRes = useMemo(
    () =>
      solveJetVaneForce({
        dischargeM3s: state.jetDischargeM3s,
        velocityMs: state.jetVelocityMs,
        vaneAngleDeg: state.vaneAngleDeg,
      }),
    [state]
  );

  const applyPreset = useCallback((next: BernCh3Preset) => {
    setState(next);
    scrollToTopSafe();
  }, []);

  const exercises = useMemo(() => buildBernCh3Exercises(applyPreset, t), [applyPreset, t]);
  const parametricTemplates = useMemo(
    () => buildBernCh3ParametricTemplates(applyPreset, t),
    [applyPreset, t]
  );

  const activeFx = state.mode === 'bend' ? bendRes.fxOnBendKn : jetRes.fxOnVaneKn;
  const activeFy = state.mode === 'bend' ? bendRes.fyOnBendKn : jetRes.fyOnVaneKn;
  const activeMag = state.mode === 'bend' ? bendRes.fMagKn : jetRes.fMagKn;
  const activeAngle = state.mode === 'bend' ? state.bendAngleDeg : state.vaneAngleDeg;

  const cx = 250;
  const cy = 148;
  const thetaRad = degToRad(activeAngle);
  const outX = cx + 100 * Math.cos(thetaRad);
  const outY = cy - 100 * Math.sin(thetaRad);

  const fScale = activeMag > 1e-6 ? 78 / Math.max(activeMag, 0.5) : 0;
  const fEndX = cx + activeFx * fScale;
  const fEndY = cy - activeFy * fScale;

  const summaryItems =
    state.mode === 'bend'
      ? [
          { label: '$p_2$', value: `${roundTo(bendRes.p2Kpa, 1)} kPa` },
          { label: '$F_x$', value: `${roundTo(bendRes.fxOnBendKn, 2)} kN` },
          { label: '$F_y$', value: `${roundTo(bendRes.fyOnBendKn, 2)} kN` },
          { label: '$|F|$', value: `${roundTo(bendRes.fMagKn, 2)} kN`, tone: 'danger' as const },
          { label: t('作用角', 'Angle'), value: `${roundTo(bendRes.fAngleDeg, 1)}°` },
        ]
      : [
          { label: '$F_x$', value: `${roundTo(jetRes.fxOnVaneKn, 3)} kN` },
          { label: '$F_y$', value: `${roundTo(jetRes.fyOnVaneKn, 3)} kN` },
          { label: '$|F|$', value: `${roundTo(jetRes.fMagKn, 3)} kN`, tone: 'danger' as const },
          { label: '$2\\rho Qv\\sin(\\theta/2)$', value: `${roundTo(jetRes.fMagFormulaCheckKn, 3)} kN`, tone: 'ok' as const },
        ];

  return (
    <div className="space-y-6">
      <section data-unit-tab-section="notes" className="app-surface rounded-xl p-4 sm:p-5 space-y-3">
        <h2 className="text-base sm:text-lg font-bold">
          {t('検査体積の運動量方程式（ベンド管スラスト力・自由噴流）', 'Momentum Theorem (Pipe-Bend Thrust & Free Jets)')}
        </h2>
        <p className="text-xs sm:text-sm app-text-muted leading-relaxed">
          <MathText
            text={t(
              '流体が方向や速さを変えると運動量流束 $\\rho Q \\mathbf{v}$ が変化します。検査体積の境界に作用する圧力力と反力 $\\mathbf{R}$ の和が運動量変化率に等しいため、流体がベンド管（スラストブロック）や羽根に及ぼす力 $\\mathbf{F} = -\\mathbf{R}$ を設計外力として求めます。',
              'Changing flow direction or speed alters momentum flux $\\rho Q \\mathbf{v}$. Equating pressure forces plus anchor reaction $\\mathbf{R}$ to net momentum flux yields the thrust force $\\mathbf{F} = -\\mathbf{R}$ acting on the pipe bend or vane.'
            )}
          />
        </p>
        <div className="app-surface-subtle rounded-lg px-3 py-2 overflow-x-auto">
          <MathFormula
            wrap
            math="F_x = p_1 A_1 + \rho Q v_1 - (p_2 A_2 + \rho Q v_2)\cos\theta, \qquad F_y = -(p_2 A_2 + \rho Q v_2)\sin\theta"
          />
        </div>
      </section>

      <div className="simulator-grid grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
        <aside className="simulator-controls lg:col-span-4 app-surface rounded-xl p-4 space-y-4">
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2">
            <h2 className="text-sm font-bold">{t('運動量条件', 'Momentum Inputs')}</h2>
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

          <div role="group" aria-label={t('解析対象切替', 'Control volume mode')} className="grid grid-cols-2 gap-1.5 text-xs">
            {(
              [
                { value: 'bend', label: t('ベンド管', 'Pipe Bend') },
                { value: 'jet', label: t('自由噴流', 'Free Jet') },
              ] as const
            ).map((opt) => (
              <button
                key={opt.value}
                type="button"
                aria-pressed={state.mode === opt.value}
                onClick={() => setState((p) => ({ ...p, mode: opt.value }))}
                className={`interactive-btn rounded-md px-2 py-1.5 font-semibold cursor-pointer ${
                  state.mode === opt.value ? 'bg-blue-700 text-white border border-blue-700' : 'app-surface-subtle'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {state.mode === 'bend' ? (
            <>
              <SliderInput label={t('屈曲角', 'Bend Angle')} symbol="θ" symbolTex="\theta" unit="°" value={state.bendAngleDeg} min={0} max={180} step={5} onChange={(v) => setState((p) => ({ ...p, bendAngleDeg: v }))} />
              <SliderInput label={t('流量', 'Discharge')} symbol="Q" symbolTex="Q" unit="m³/s" value={state.dischargeM3s} min={0.02} max={0.25} step={0.01} onChange={(v) => setState((p) => ({ ...p, dischargeM3s: v }))} />
              <SliderInput label={t('流入静圧', 'Inlet Pressure')} symbol="p1" symbolTex="p_1" unit="kPa" value={state.p1Kpa} min={20} max={250} step={10} onChange={(v) => setState((p) => ({ ...p, p1Kpa: v }))} />
              <SliderInput label={t('入口管径', 'Inlet Diameter')} symbol="d1" symbolTex="d_1" unit="mm" value={state.d1Mm} min={100} max={300} step={20} onChange={(v) => setState((p) => ({ ...p, d1Mm: v }))} />
              <SliderInput label={t('出口管径', 'Outlet Diameter')} symbol="d2" symbolTex="d_2" unit="mm" value={state.d2Mm} min={100} max={300} step={20} onChange={(v) => setState((p) => ({ ...p, d2Mm: v }))} />
              <SliderInput label={t('局所損失', 'Head Loss')} symbol="hL" symbolTex="h_L" unit="m" value={state.headLossM} min={0} max={2} step={0.1} onChange={(v) => setState((p) => ({ ...p, headLossM: v }))} />
            </>
          ) : (
            <>
              <SliderInput label={t('偏向角', 'Deflection Angle')} symbol="θ" symbolTex="\theta" unit="°" value={state.vaneAngleDeg} min={0} max={180} step={5} onChange={(v) => setState((p) => ({ ...p, vaneAngleDeg: v }))} />
              <SliderInput label={t('噴流流量', 'Jet Discharge')} symbol="Q" symbolTex="Q" unit="m³/s" value={state.jetDischargeM3s} min={0.01} max={0.12} step={0.01} onChange={(v) => setState((p) => ({ ...p, jetDischargeM3s: v }))} />
              <SliderInput label={t('噴流流速', 'Jet Velocity')} symbol="v" symbolTex="v" unit="m/s" value={state.jetVelocityMs} min={2} max={25} step={1} onChange={(v) => setState((p) => ({ ...p, jetVelocityMs: v }))} />
            </>
          )}
        </aside>

        <div className="lg:col-span-8 space-y-5">
          {state.mode === 'bend' && bendRes.p2Kpa < -75 && (
            <div
              role="alert"
              className="rounded-xl border border-red-600/60 bg-red-500/10 text-red-800 dark:text-red-300 px-4 py-3 flex items-start gap-2.5 text-xs sm:text-sm"
            >
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
              <p>
                <MathText
                  text={t(
                    `負圧・キャビテーション注意：出口静圧 $p_2 = ${roundTo(bendRes.p2Kpa, 1)}$ kPa（ゲージ圧）が $-75$ kPa を下回っています。${bendRes.p2Kpa < -101.325 ? '$-101.3$ kPa 未満は絶対真空を下回り、単相液体では実現しません。' : ''}流量または管径を見直してください。`,
                    `Cavitation warning: outlet gauge pressure $p_2 = ${roundTo(bendRes.p2Kpa, 1)}$ kPa is below $-75$ kPa.${bendRes.p2Kpa < -101.325 ? ' Values below $-101.3$ kPa are below absolute vacuum and unphysical in single-phase liquid.' : ''} Adjust discharge or diameters.`
                  )}
                />
              </p>
            </div>
          )}
          <SimulatorStageCard
            title={
              <h2 className="text-sm font-semibold">
                {state.mode === 'bend'
                  ? t('ベンド管の検査体積とスラスト合力', 'Pipe-Bend Control Volume & Thrust Force')
                  : t('湾曲羽根と自由噴流の合力ベクトル', 'Curved Vane & Free-Jet Force Vector')}
              </h2>
            }
            footer={<ResultSummaryStrip items={summaryItems} />}
          >
            <div className="p-3">
              <svg
                viewBox="0 0 540 270"
                className="w-full h-auto block select-none"
                role="img"
                aria-label={t(
                  `偏向角 ${activeAngle}°。合力 |F| = ${roundTo(activeMag, 2)} kN。`,
                  `Deflection angle ${activeAngle}°. Resultant force |F| = ${roundTo(activeMag, 2)} kN.`
                )}
              >
                <defs><DraftingDefs idPrefix={uid} /></defs>
                {/* Inlet line */}
                <line x1="120" y1={cy} x2={cx} y2={cy} stroke="var(--diagram-blue)" strokeWidth="18" strokeLinecap="round" strokeOpacity="0.35" />
                <line x1="120" y1={cy} x2={cx} y2={cy} stroke="var(--diagram-blue)" strokeWidth="3" />
                {/* Outlet line (offset U-return only near 180°, otherwise true angle θ) */}
                {activeAngle >= 175 ? (
                  <>
                    <path d={`M ${cx},${cy} C ${cx + 28},${cy} ${cx + 28},${cy - 34} ${cx},${cy - 34} L ${Math.max(150, outX)},${cy - 34}`} fill="none" stroke="var(--diagram-blue)" strokeWidth="18" strokeLinecap="round" strokeOpacity="0.35" />
                    <path d={`M ${cx},${cy} C ${cx + 28},${cy} ${cx + 28},${cy - 34} ${cx},${cy - 34} L ${Math.max(150, outX)},${cy - 34}`} fill="none" stroke="var(--diagram-blue)" strokeWidth="3" />
                  </>
                ) : (
                  <>
                    <line x1={cx} y1={cy} x2={outX} y2={outY} stroke="var(--diagram-blue)" strokeWidth="18" strokeLinecap="round" strokeOpacity="0.35" />
                    <line x1={cx} y1={cy} x2={outX} y2={outY} stroke="var(--diagram-blue)" strokeWidth="3" />
                  </>
                )}
                <circle cx={cx} cy={cy} r="9" fill="var(--surface-card)" stroke="currentColor" strokeWidth="2" />

                {/* Thrust force vector (fluid -> bend/vane) */}
                {activeMag > 1e-4 && (
                  <g>
                    <line x1={cx} y1={cy} x2={fEndX} y2={fEndY} stroke="var(--diagram-red)" strokeWidth="3.2" />
                    <circle cx={fEndX} cy={fEndY} r="4" fill="var(--diagram-red)" />
                    <SvgMathText
                      x={Math.max(60, Math.min(480, fEndX + (activeFx >= 0 ? 10 : -10)))}
                      y={Math.max(22, Math.min(254, fEndY + (activeFy >= 0 ? -8 : 16)))}
                      textAnchor={activeFx >= 0 ? 'start' : 'end'}
                      className="text-xs font-num font-bold fill-[var(--diagram-red)]"
                      text={`|F| = ${roundTo(activeMag, 2)} kN`}
                    />
                  </g>
                )}

                <SvgMathText x="115" y={cy + 24} textAnchor="end" className="text-[11px] font-num font-bold fill-[var(--diagram-blue)]" text={t('流入 +x', 'Inlet +x')} />
                <SvgMathText
                  x={Math.max(165, Math.min(485, outX))}
                  y={Math.max(20, (activeAngle >= 175 ? cy - 34 : outY) - 20)}
                  textAnchor="middle"
                  className="text-[11px] font-num font-bold fill-[var(--diagram-blue)]"
                  text={`θ = ${activeAngle}°`}
                />
              </svg>
            </div>
          </SimulatorStageCard>

          <div className="app-surface rounded-xl p-4 text-xs">
            <MathFormula
              wrap
              math={
                state.mode === 'bend'
                  ? `p_1 A_1 = ${roundTo(bendRes.pressureForce1Kn, 2)},\\; \\rho Q v_1 = ${roundTo(bendRes.momentumFlux1Kn, 2)},\\; p_2 A_2 = ${roundTo(bendRes.pressureForce2Kn, 2)},\\; \\rho Q v_2 = ${roundTo(bendRes.momentumFlux2Kn, 2)}\\text{ kN}`
                  : `|F| = 2\\rho Q v\\sin\\!\\left(\\frac{${state.vaneAngleDeg}^\\circ}{2}\\right) = ${roundTo(jetRes.fMagFormulaCheckKn, 3)}\\text{ kN}`
              }
            />
          </div>
        </div>
      </div>

      <ChapterExercisePanel
        chapterTitle={t('Ch.3 運動量方程式とスラスト力', 'Ch.3 Momentum & Thrust')}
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

import React, { useCallback, useMemo, useState } from 'react';
import { ChevronDown, RotateCcw } from 'lucide-react';
import {
  calculateReynoldsStress,
  generateReynoldsTimeSeries,
  type ReynoldsStressInputs,
} from '../../../utils/hydraulicsPipePhysics';
import { useI18n } from '../../../utils/i18n';
import { roundTo } from '../../../utils/parametricEngine';
import { SliderInput } from '../../SliderInput';
import { MathFormula } from '../../MathFormula';
import { MathText } from '../../MathText';
import { SvgMathText } from '../../svg/SvgMathText';
import { ChapterExercisePanel } from '../../continuum/ChapterExercisePanel';
import {
  buildPipeCh1Exercises,
  buildPipeCh1ParametricTemplates,
} from './pipeCh1Exercises';

interface Props {
  completedIds: string[];
  onToggleDone: (id: string) => void;
  onMarkDone: (id: string) => void;
}

const DEFAULT_REYNOLDS: ReynoldsStressInputs = {
  density: 1000,
  meanVelocity: 1.0,
  uPrimeRms: 0.1,
  vPrimeRms: 0.05,
  correlationCoeff: -0.4,
  kinematicViscosity: 1.0e-6,
  meanShearRate: 20,
};

const PRESETS: { label: string; labelEn: string; inputs: ReynoldsStressInputs }[] = [
  { label: '管路中心付近（低せん断）', labelEn: 'Pipe Core (Low Shear)', inputs: { ...DEFAULT_REYNOLDS, uPrimeRms: 0.05, vPrimeRms: 0.03, meanShearRate: 5 } },
  { label: '標準乱流せん断層', labelEn: 'Turbulent Shear Layer', inputs: DEFAULT_REYNOLDS },
  { label: '粘性底層付近（粘性卓越）', labelEn: 'Viscous Sublayer', inputs: { ...DEFAULT_REYNOLDS, uPrimeRms: 0.005, vPrimeRms: 0.002, meanShearRate: 500 } },
];

export const PipeCh1Reynolds: React.FC<Props> = ({
  completedIds,
  onToggleDone,
  onMarkDone,
}) => {
  const { t, isEn } = useI18n();
  const [inputs, setInputs] = useState<ReynoldsStressInputs>(DEFAULT_REYNOLDS);

  const res = useMemo(() => calculateReynoldsStress(inputs), [inputs]);
  const series = useMemo(
    () => generateReynoldsTimeSeries(inputs.meanVelocity, inputs.uPrimeRms, 60),
    [inputs.meanVelocity, inputs.uPrimeRms]
  );

  const applyPreset = useCallback((next: ReynoldsStressInputs) => {
    setInputs(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const exercises = useMemo(() => buildPipeCh1Exercises(applyPreset, t), [applyPreset, t]);
  const parametricTemplates = useMemo(
    () => buildPipeCh1ParametricTemplates(applyPreset, t),
    [applyPreset, t]
  );

  // SVG Reynolds decomposition time series
  const svgW = 460;
  const svgH = 200;
  const padL = 48;
  const padR = 20;
  const padT = 24;
  const padB = 34;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;
  const maxSpan = Math.max(inputs.uPrimeRms * 3.0, 0.08);
  const uMinPlot = inputs.meanVelocity - maxSpan;
  const uMaxPlot = inputs.meanVelocity + maxSpan;
  const toX = (tNorm: number) => padL + tNorm * plotW;
  const toY = (u: number) =>
    padT + plotH - ((Math.max(uMinPlot, Math.min(uMaxPlot, u)) - uMinPlot) / (uMaxPlot - uMinPlot)) * plotH;

  const linePts = series.map((s) => `${toX(s.t).toFixed(1)},${toY(s.u).toFixed(1)}`).join(' ');
  const meanY = toY(inputs.meanVelocity);

  return (
    <div className="space-y-6">
      <section className="app-surface rounded-xl p-4 sm:p-5 space-y-3">
        <h2 className="text-base sm:text-lg font-bold">
          {t('1. レイノルズ分解とレイノルズ方程式', '1. Reynolds Decomposition & Reynolds Equations')}
        </h2>
        <p className="text-xs sm:text-sm app-text-muted leading-relaxed">
          <MathText
            text={t(
              '乱流の瞬時流速を時間平均 $\\bar{u}$ と変動成分 $u\'$ に分解（$u = \\bar{u} + u\'$）して時間平均を取ると、非線形移流項から見かけのせん断応力（レイノルズ応力）$\\tau_t = -\\rho \\overline{u\'v\'}$ が現れます。',
              "Splitting instantaneous velocity into mean and fluctuation ($u = \\bar{u} + u'$) and time-averaging the Navier–Stokes equation introduces an apparent turbulent shear stress (Reynolds stress) $\\tau_t = -\\rho \\overline{u'v'}$."
            )}
          />
        </p>
        <div className="app-surface-subtle rounded-lg p-3 overflow-x-auto">
          <MathFormula
            wrap
            math="(\bar{\mathbf{u}}\cdot\nabla)\bar{\mathbf{u}} = -\frac{1}{\rho}\nabla \bar{p} + \mathbf{g} + \frac{1}{\rho}\frac{\partial}{\partial y}\Big(\underbrace{\mu\frac{\partial \bar{u}}{\partial y}}_{\tau_v} \underbrace{- \rho\overline{u'v'}}_{\tau_t}\Big)"
          />
        </div>
      </section>

      <div className="simulator-grid grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
        <aside className="simulator-controls lg:col-span-4 app-surface rounded-xl p-4 space-y-4">
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2">
            <h2 className="text-sm font-bold">{t('乱流変動パラメータ', 'Turbulence Parameters')}</h2>
            <button
              type="button"
              onClick={() => setInputs(DEFAULT_REYNOLDS)}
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
                onClick={() => setInputs(p.inputs)}
                className="interactive-btn app-surface-subtle rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer"
              >
                {isEn ? p.labelEn : p.label}
              </button>
            ))}
          </div>
          <SliderInput
            label={t('時間平均流速', 'Mean Velocity')}
            symbol="ū"
            symbolTex="\bar{u}"
            unit="m/s"
            value={inputs.meanVelocity}
            min={0.2}
            max={4.0}
            step={0.1}
            onChange={(v) => setInputs((p) => ({ ...p, meanVelocity: v }))}
          />
          <SliderInput
            label={t('主流変動 RMS', 'Streamwise RMS')}
            symbol="u'rms"
            symbolTex="u'_{\text{rms}}"
            unit="m/s"
            value={inputs.uPrimeRms}
            min={0}
            max={0.4}
            step={0.01}
            onChange={(v) => setInputs((p) => ({ ...p, uPrimeRms: v }))}
          />
          <SliderInput
            label={t('鉛直変動 RMS', 'Wall-Normal RMS')}
            symbol="v'rms"
            symbolTex="v'_{\text{rms}}"
            unit="m/s"
            value={inputs.vPrimeRms}
            min={0}
            max={0.3}
            step={0.01}
            onChange={(v) => setInputs((p) => ({ ...p, vPrimeRms: v }))}
          />
          <SliderInput
            label={t('相関係数', 'Correlation')}
            symbol="ruv"
            symbolTex="r_{uv}"
            unit="-"
            value={inputs.correlationCoeff}
            min={-0.8}
            max={0.2}
            step={0.05}
            onChange={(v) => setInputs((p) => ({ ...p, correlationCoeff: v }))}
          />
          <SliderInput
            label={t('平均速度勾配', 'Mean Shear Rate')}
            symbol="du/dy"
            symbolTex="d\bar{u}/dy"
            unit="1/s"
            value={inputs.meanShearRate}
            min={0}
            max={600}
            step={5}
            onChange={(v) => setInputs((p) => ({ ...p, meanShearRate: v }))}
          />
        </aside>

        <div className="lg:col-span-8 space-y-5">
          <div className="app-surface rounded-xl overflow-hidden">
            <div className="app-surface-subtle border-x-0 border-t-0 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold">
                {t('レイノルズ分解の時系列イメージ u(t)', 'Reynolds Decomposition Time Series u(t)')}
              </h2>
              <span className="text-xs font-mono-num app-text-muted">
                <MathText text={`$I = ${roundTo(res.turbulenceIntensity * 100, 1)}\\%$`} />
              </span>
            </div>
            <div className="p-3">
              <svg
                viewBox={`0 0 ${svgW} ${svgH}`}
                className="w-full h-auto block select-none"
                role="img"
                aria-label={t(
                  `時間平均流速${inputs.meanVelocity}m/sまわりの乱流変動。レイノルズ応力${roundTo(res.reynoldsStress, 2)}Pa、粘性応力${roundTo(res.viscousStress, 3)}Pa。`,
                  `Turbulent velocity fluctuations around mean ${inputs.meanVelocity} m/s. Reynolds stress ${roundTo(res.reynoldsStress, 2)} Pa, viscous stress ${roundTo(res.viscousStress, 3)} Pa.`
                )}
              >
                <line x1={padL} y1={padT} x2={padL} y2={svgH - padB} stroke="currentColor" strokeWidth="1.4" />
                <line x1={padL} y1={svgH - padB} x2={svgW - padR} y2={svgH - padB} stroke="currentColor" strokeWidth="1.4" />
                <line x1={padL} y1={meanY} x2={svgW - padR} y2={meanY} stroke="var(--diagram-amber)" strokeWidth="2" strokeDasharray="5 3" />
                <polyline points={linePts} fill="none" stroke="var(--diagram-blue)" strokeWidth="2" />
                <SvgMathText
                  x={svgW - padR - 4}
                  y={meanY - 6}
                  textAnchor="end"
                  paintOrder="stroke"
                  stroke="var(--diagram-halo)"
                  strokeWidth={3.5}
                  className="text-[11px] font-mono-num font-bold fill-[var(--diagram-amber)]"
                  text={`u_{mean} = ${inputs.meanVelocity} m/s`}
                />
                <text x={padL + plotW / 2} y={svgH - 10} textAnchor="middle" className="text-xs font-semibold fill-current">
                  {t('時間 t（無次元）', 'Normalized Time t')}
                </text>
                <text x={14} y={padT + plotH / 2} textAnchor="middle" transform={`rotate(-90 14 ${padT + plotH / 2})`} className="text-xs font-semibold fill-current">
                  u(t) (m/s)
                </text>
              </svg>
            </div>
            <details className="border-t border-[var(--border-subtle)] px-4 py-2 text-xs group">
              <summary className="diagram-summary flex items-center justify-between cursor-pointer font-semibold app-text-muted py-1 list-none">
                <span>{t('せん断応力の比較サマリー（支援技術・検算用）', 'Shear Stress Summary (Screen Reader & Verification)')}</span>
                <ChevronDown className="h-3.5 w-3.5 transition-transform duration-150 group-open:rotate-180" aria-hidden="true" />
              </summary>
              <dl className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 pb-1 font-mono-num">
                <div><dt className="app-text-muted"><MathText text={t('粘性応力 $\\tau_v$', 'Viscous $\\tau_v$')} /></dt><dd className="font-bold">{roundTo(res.viscousStress, 3)} Pa</dd></div>
                <div><dt className="app-text-muted"><MathText text={t('レイノルズ応力 $\\tau_t$', 'Reynolds $\\tau_t$')} /></dt><dd className="font-bold">{roundTo(res.reynoldsStress, 3)} Pa</dd></div>
                <div><dt className="app-text-muted"><MathText text={t('全せん断 $\\tau$', 'Total $\\tau$')} /></dt><dd className="font-bold">{roundTo(res.totalStress, 3)} Pa</dd></div>
                <div><dt className="app-text-muted">{t('乱流寄与率', 'Turb. Share')}</dt><dd className="font-bold">{roundTo(res.turbulentSharePercent, 1)}%</dd></div>
              </dl>
            </details>
          </div>
          <section className="app-surface rounded-xl p-4 space-y-2">
            <h2 className="text-sm font-semibold">
              {t('粘性応力とレイノルズ応力の比較', 'Viscous vs. Reynolds Shear Stress')}
            </h2>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between font-mono-num">
                <span><MathText text={t('レイノルズ応力 $\\tau_t$ 比率', 'Reynolds Stress $\\tau_t$ Share')} /></span>
                <span className="font-bold">{roundTo(res.turbulentSharePercent, 1)}%</span>
              </div>
              <progress value={res.turbulentSharePercent} max={100} aria-label={t('全せん断応力に対するレイノルズ応力の寄与率', 'Reynolds stress share of total shear')} className="w-full h-2.5 rounded-full overflow-hidden" />
              <p className="app-text-muted">
                <MathText
                  text={t(
                    '主流域では乱流渦による運動量輸送（$\\tau_t$）が粘性応力（$\\tau_v$）を圧倒します。一方、壁面ごく近傍の粘性底層では変動が抑制され $\\tau_v$ が支配的になります。',
                    'In the bulk turbulent region, eddy momentum transport ($\\tau_t$) vastly exceeds viscous shear ($\\tau_v$). Inside the thin viscous sublayer right at the wall, fluctuations vanish and $\\tau_v$ dominates.'
                  )}
                />
              </p>
            </div>
          </section>
        </div>
      </div>

      <ChapterExercisePanel
        chapterTitle={t('Ch.1 乱流とレイノルズ方程式', 'Ch.1 Turbulence & Reynolds Equations')}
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

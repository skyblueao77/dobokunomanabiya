import React, { useMemo, useState } from 'react';
import { ChevronDown, RotateCcw } from 'lucide-react';
import {
  calculateChannelTransition,
  calculateMomentumFunction,
  type SpecificEnergyResult,
} from '../../utils/civilPhysics';
import { useI18n } from '../../utils/i18n';
import { roundTo } from '../../utils/parametricEngine';
import { SliderInput } from '../SliderInput';
import { MathFormula } from '../MathFormula';
import { MathText } from '../MathText';
import { SvgMathText } from '../svg/SvgMathText';

interface Props {
  discharge: number;
  width: number;
  depth1: number;
  energyResult: SpecificEnergyResult;
}

export const SpecificEnergyTransitionCard: React.FC<Props> = ({
  discharge,
  width,
  depth1,
  energyResult,
}) => {
  const { t } = useI18n();
  const [chartTab, setChartTab] = useState<'mh' | 'transition'>('mh');
  const [bedStepDz, setBedStepDz] = useState(0.2);
  const [width2, setWidth2] = useState(() => Math.max(1.0, roundTo(width * 0.85, 1)));

  const transition = useMemo(
    () =>
      calculateChannelTransition({
        discharge,
        width1: width,
        depth1,
        bedStepDz,
        width2,
      }),
    [discharge, width, depth1, bedStepDz, width2]
  );

  // Momentum function M-h curve
  const q = energyResult.unitDischarge;
  const hc = energyResult.criticalDepth;
  const m1 = calculateMomentumFunction(q, depth1);
  const m2 =
    energyResult.canJump && energyResult.sequentDepth !== null
      ? calculateMomentumFunction(q, energyResult.sequentDepth)
      : null;

  const hMinPlot = Math.max(0.12, Math.min(hc * 0.35, depth1 * 0.7));
  const hMaxPlot = Math.max(hc * 3.0, depth1 * 1.4, (energyResult.sequentDepth ?? hc) * 1.35, 2.0);
  const mPoints: { h: number; m: number }[] = [];
  for (let i = 0; i <= 56; i++) {
    const h = hMinPlot * Math.pow(hMaxPlot / hMinPlot, i / 56);
    mPoints.push({ h, m: calculateMomentumFunction(q, h) });
  }
  const mCrit = calculateMomentumFunction(q, hc);
  const maxAxisM = Math.max(m1 * 1.25, mCrit * 2.8, 2.0);

  const svgW = 460;
  const svgH = 228;
  const padL = 52;
  const padR = 24;
  const padT = 26;
  const padB = 38;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;
  const mx = (m: number) => padL + (Math.min(m, maxAxisM) / maxAxisM) * plotW;
  const my = (h: number) => svgH - padB - (Math.min(h, hMaxPlot) / hMaxPlot) * plotH;

  const mPolyline = mPoints
    .filter((p) => p.m <= maxAxisM * 1.02)
    .map((p) => `${mx(p.m).toFixed(1)},${my(p.h).toFixed(1)}`)
    .join(' ');

  // Bed step & contraction longitudinal schematic
  const trBedBase = 186;
  const trMaxH = Math.max(
    depth1,
    (transition.depth2 ?? transition.criticalDepth2) + Math.max(0, bedStepDz),
    transition.specificEnergy1,
    1.8
  ) * 1.25;
  const ty = (z: number) => trBedBase - (z / trMaxH) * 138;
  const stepY = ty(Math.max(-0.4, Math.min(bedStepDz, trMaxH * 0.65)));

  return (
    <section
      aria-label={t('発展解析：比力曲線（M–h 図）と段上がり・縮窄', 'Advanced: Momentum Curve (M–h) and Bed Step / Contraction')}
      className="app-surface rounded-xl shadow-sm overflow-hidden"
    >
      <div className="app-surface-subtle border-x-0 border-t-0 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold">
          {t('発展解析：比力曲線（M–h）と段上がり・幅縮窄', 'Advanced: Specific Force (M–h) & Channel Transitions')}
        </h2>
        <div role="tablist" aria-label={t('発展解析ビュー切替', 'Advanced analysis view')} className="inline-flex rounded-lg app-surface p-0.5 border border-[var(--border-subtle)]">
          <button
            type="button"
            role="tab"
            aria-selected={chartTab === 'mh'}
            onClick={() => setChartTab('mh')}
            className={`px-3 py-1 rounded-md text-xs font-semibold cursor-pointer ${
              chartTab === 'mh' ? 'bg-blue-700 text-white' : 'app-text-muted'
            }`}
          >
            <MathText text={t('比力曲線 (M–h)', 'Momentum (M–h)')} />
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={chartTab === 'transition'}
            onClick={() => setChartTab('transition')}
            className={`px-3 py-1 rounded-md text-xs font-semibold cursor-pointer ${
              chartTab === 'transition' ? 'bg-blue-700 text-white' : 'app-text-muted'
            }`}
          >
            {t('段上がり・縮窄', 'Step & Contraction')}
          </button>
        </div>
      </div>

      {chartTab === 'mh' ? (
        <div className="p-4 grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
          <div className="lg:col-span-7">
            <svg
              viewBox={`0 0 ${svgW} ${svgH}`}
              className="w-full h-auto block select-none"
              role="img"
              aria-label={t(
                `比力曲線 M–h。上流 M(h1)=${roundTo(m1, 2)} m²${m2 !== null ? `、跳水後 M(h2)=${roundTo(m2, 2)} m²（運動量保存で一致）` : ''}。`,
                `Specific force M–h curve. Upstream M(h1)=${roundTo(m1, 2)} m²${m2 !== null ? `, post-jump M(h2)=${roundTo(m2, 2)} m² (equal by momentum conservation)` : ''}.`
              )}
            >
              <line x1={padL} y1={padT} x2={padL} y2={svgH - padB} stroke="currentColor" strokeWidth="1.5" />
              <line x1={padL} y1={svgH - padB} x2={svgW - padR} y2={svgH - padB} stroke="currentColor" strokeWidth="1.5" />
              <line x1={padL} y1={my(hc)} x2={svgW - padR} y2={my(hc)} stroke="var(--diagram-amber)" strokeWidth="1.2" strokeDasharray="4 3" />
              <polyline points={mPolyline} fill="none" stroke="var(--diagram-teal)" strokeWidth="2.6" />
              <circle cx={mx(mCrit)} cy={my(hc)} r="4" fill="var(--diagram-amber)" />
              <circle cx={mx(m1)} cy={my(depth1)} r="5" fill="var(--diagram-red)" />
              <SvgMathText
                x={Math.min(svgW - padR - 4, mx(m1) + 8)}
                y={Math.min(svgH - padB - 6, my(depth1) + 4)}
                className="text-[11px] font-mono-num font-bold fill-[var(--diagram-red)]"
                text={`h_1 = ${depth1}`}
              />
              {energyResult.canJump && energyResult.sequentDepth !== null && m2 !== null && (
                <>
                  <line
                    x1={mx(m1)}
                    y1={my(depth1)}
                    x2={mx(m2)}
                    y2={my(energyResult.sequentDepth)}
                    stroke="var(--diagram-red)"
                    strokeWidth="1.6"
                    strokeDasharray="4 3"
                  />
                  <circle cx={mx(m2)} cy={my(energyResult.sequentDepth)} r="5" fill="var(--diagram-blue)" />
                  <SvgMathText
                    x={Math.min(svgW - padR - 4, mx(m2) + 8)}
                    y={Math.max(padT + 12, my(energyResult.sequentDepth) - 4)}
                    className="text-[11px] font-mono-num font-bold fill-[var(--diagram-blue)]"
                    text={`h_2 = ${energyResult.sequentDepth}`}
                  />
                </>
              )}
              <text x={padL + plotW / 2} y={svgH - 10} textAnchor="middle" className="text-xs font-semibold fill-current">
                {t('比力（運動量関数） M (m²)', 'Specific Force M (m²)')}
              </text>
              <text x={15} y={padT + plotH / 2} textAnchor="middle" transform={`rotate(-90 15 ${padT + plotH / 2})`} className="text-xs font-semibold fill-current">
                {t('水深 h (m)', 'Depth h (m)')}
              </text>
            </svg>
          </div>
          <div className="lg:col-span-5 space-y-3 text-xs">
            <MathFormula wrap math={`M(h) = \\frac{q^2}{gh} + \\frac{h^2}{2}`} />
            <div className="app-surface-subtle rounded-lg p-3 space-y-1.5 font-mono-num">
              <div className="flex justify-between gap-2">
                <span className="app-text-muted"><MathText text="$M(h_1)$:" /></span>
                <span className="font-bold">{roundTo(m1, 3)} m²</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="app-text-muted"><MathText text="$M_{\\min}(h_c)$:" /></span>
                <span className="font-bold text-amber-800 dark:text-amber-300">{roundTo(mCrit, 3)} m²</span>
              </div>
              {m2 !== null && (
                <div className="flex justify-between gap-2 border-t border-[var(--border-subtle)] pt-1.5">
                  <span className="app-text-muted"><MathText text="$M(h_2)$:" /></span>
                  <span className="font-bold text-teal-800 dark:text-teal-300">{roundTo(m2, 3)} m²</span>
                </div>
              )}
            </div>
            <p className="app-text-muted leading-relaxed">
              <MathText
                text={t(
                  '跳水前後の共役水深 $h_1, h_2$ はエネルギー損失 $\\Delta E > 0$ を伴うため $E$–$h$ 図上では左へ移動しますが、比力（運動量保存）$M$–$h$ 図上では同一の鉛直線 $M(h_1) = M(h_2)$ で結ばれます。',
                  'Because hydraulic jumps dissipate energy ($\\Delta E > 0$), states shift left on the $E$–$h$ curve; on the momentum $M$–$h$ curve, conjugate depths $h_1$ and $h_2$ align vertically at equal $M(h_1) = M(h_2)$.'
                )}
              />
            </p>
          </div>
        </div>
      ) : (
        <div className="p-4 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold">{t('段上がり・水路幅縮窄', 'Bed Step & Contraction')}</h3>
              <button
                type="button"
                onClick={() => {
                  setBedStepDz(0.2);
                  setWidth2(Math.max(1.0, roundTo(width * 0.85, 1)));
                }}
                className="interactive-btn app-surface-subtle inline-flex items-center gap-1 rounded px-2 py-1 text-xs cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                {t('初期値', 'Reset')}
              </button>
            </div>
            <SliderInput label={t('河床の段上がり', 'Bed Step Height')} symbol="Δz" symbolTex="\\Delta z" unit="m" value={bedStepDz} min={-0.3} max={1.5} step={0.05} onChange={setBedStepDz} />
            <SliderInput label={t('下流水路幅', 'Downstream Width')} symbol="B2" symbolTex="B_2" unit="m" value={width2} min={1.0} max={10.0} step={0.2} onChange={setWidth2} />
            <div
              className={`rounded-lg border px-3 py-2 text-xs font-bold ${
                transition.isChoked
                  ? 'border-red-500/40 bg-red-500/10 text-red-900 dark:text-red-200'
                  : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-900 dark:text-emerald-200'
              }`}
            >
              {transition.isChoked
                ? t('チョーキング発生（上流のせき上げ・水位再形成が必要）', 'Choking detected (upstream energy must rise)')
                : t('通常通過（上流流況を維持して通過可能）', 'Passes without choking')}
            </div>
            <dl className="app-surface-subtle rounded-lg p-3 text-xs space-y-1 font-mono-num">
              <div className="flex justify-between gap-2">
                <dt className="app-text-muted"><MathText text={t('許容最大段差 $\\Delta z_{\\max}$:', 'Max step $\\Delta z_{\\max}$:')} /></dt>
                <dd className="font-bold">{transition.maxBedStep} m</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="app-text-muted"><MathText text={t('許容最小幅 $B_{2,\\min}$:', 'Min width $B_{2,\\min}$:')} /></dt>
                <dd className="font-bold">{transition.minWidth} m</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="app-text-muted"><MathText text={t('下流水深 $h_2$:', 'Downstream $h_2$:')} /></dt>
                <dd className="font-bold">
                  {transition.depth2 !== null ? `${transition.depth2} m (Fr=${transition.froude2})` : t('通過不可', 'Choked')}
                </dd>
              </div>
            </dl>
          </div>
          <div className="lg:col-span-8 space-y-2">
            <svg
              viewBox={`0 0 ${svgW} ${svgH}`}
              className="w-full h-auto block select-none"
              role="img"
              aria-label={t(
                `段上がり Δz=${bedStepDz}m・下流幅 B2=${width2}m の縦断模式図。状態：${transition.isChoked ? 'チョーキング発生' : `通過可能、下流水深 h2=${transition.depth2}m`}。`,
                `Bed step Δz=${bedStepDz} m and downstream width B2=${width2} m schematic. Status: ${transition.isChoked ? 'choked' : `passes with h2=${transition.depth2} m`}.`
              )}
            >
              {/* EGL */}
              <line x1="28" y1={ty(transition.specificEnergy1)} x2={svgW - 28} y2={ty(transition.specificEnergy1)} stroke="var(--diagram-red)" strokeWidth="1.6" strokeDasharray="5 3" />
              <SvgMathText x="32" y={Math.max(16, ty(transition.specificEnergy1) - 6)} className="text-[11px] font-mono-num font-bold fill-[var(--diagram-red)]" text={`EGL = ${transition.specificEnergy1} m`} />
              {/* Upstream water */}
              <rect x="28" y={ty(depth1)} width="176" height={Math.max(0, trBedBase - ty(depth1))} fill="var(--diagram-blue-fill)" />
              <line x1="28" y1={ty(depth1)} x2="204" y2={ty(depth1)} stroke="var(--diagram-blue)" strokeWidth="2.4" />
              {/* Downstream water */}
              {!transition.isChoked && transition.depth2 !== null ? (
                <>
                  <rect x="228" y={ty(transition.depth2 + bedStepDz)} width="204" height={Math.max(0, stepY - ty(transition.depth2 + bedStepDz))} fill="var(--diagram-teal)" fillOpacity="0.22" />
                  <line x1="204" y1={ty(depth1)} x2="228" y2={ty(transition.depth2 + bedStepDz)} stroke="var(--diagram-blue)" strokeWidth="2" strokeDasharray="3 2" />
                  <line x1="228" y1={ty(transition.depth2 + bedStepDz)} x2="432" y2={ty(transition.depth2 + bedStepDz)} stroke="var(--diagram-teal)" strokeWidth="2.4" />
                  <SvgMathText x="330" y={Math.max(20, ty(transition.depth2 + bedStepDz) - 6)} textAnchor="middle" className="text-[11px] font-mono-num font-bold fill-[var(--diagram-teal)]" text={`h_2 = ${transition.depth2} m`} />
                </>
              ) : (
                <text x="330" y="102" textAnchor="middle" className="text-xs font-bold fill-[var(--diagram-red)]">
                  {t('E1 − Δz < Emin,2（チョーキング）', 'E1 − Δz < Emin,2 (Choked)')}
                </text>
              )}
              {/* Channel bed with step */}
              <polyline points={`28,${trBedBase} 204,${trBedBase} 228,${stepY} 432,${stepY}`} fill="none" stroke="currentColor" strokeWidth="2.8" />
              <SvgMathText x="116" y={trBedBase + 20} textAnchor="middle" className="text-xs font-mono-num fill-current" text={`h_1 = ${depth1} m, B_1 = ${width} m`} />
              <SvgMathText x="330" y={Math.min(svgH - 8, stepY + 20)} textAnchor="middle" className="text-xs font-mono-num fill-current" text={`Δz = ${bedStepDz} m, B_2 = ${width2} m`} />
            </svg>
            <details className="app-surface-subtle rounded-lg px-3 py-2 text-xs group">
              <summary className="diagram-summary flex items-center justify-between cursor-pointer font-semibold app-text-muted list-none">
                <span>{t('チョーキング判定の詳細（検算用）', 'Choking Check Details')}</span>
                <ChevronDown className="h-3.5 w-3.5 transition-transform duration-150 group-open:rotate-180" aria-hidden="true" />
              </summary>
              <div className="pt-2 font-mono-num space-y-1">
                <div><MathText text={`$E_1 - \\Delta z = ${transition.availableEnergy2}$ m vs $E_{\\min,2} = ${transition.minEnergy2}$ m`} /></div>
                <div><MathText text={`$h_{c1} = ${transition.criticalDepth1}$ m, $h_{c2} = ${transition.criticalDepth2}$ m`} /></div>
              </div>
            </details>
          </div>
        </div>
      )}
    </section>
  );
};

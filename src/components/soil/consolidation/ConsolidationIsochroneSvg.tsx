import React, { useId, useMemo } from 'react';
import {
  computePorePressureRatio,
  type ConsolidationInput,
  type IsochronePoint,
} from '../../../utils/soilConsolidationPhysics';
import { useI18n } from '../../../utils/i18n';
import { SvgMathText } from '../../svg/SvgMathText';

export interface ConsolidationIsochroneSvgProps {
  input: ConsolidationInput;
  isochrone: IsochronePoint[];
  avgU: number;
  tv: number;
  hdM: number;
}

const REFERENCE_TVS = [0.05, 0.1, 0.2, 0.5, 1.0] as const;

export const ConsolidationIsochroneSvg: React.FC<ConsolidationIsochroneSvgProps> = ({
  input,
  isochrone,
  avgU,
  tv,
  hdM,
}) => {
  const { t } = useI18n();
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const sandPatternId = `sand-hatch-${uid}`;
  const rockPatternId = `rock-hatch-${uid}`;
  const arrowId = `drain-arrow-${uid}`;
  const hdArrowId = `hd-arrow-${uid}`;

  const svgW = 560;
  const svgH = 344;
  const padL = 62;
  const padR = 96;
  const plotT = 76;
  const plotH = 212;
  const plotW = svgW - padL - padR; // 402
  const plotB = plotT + plotH; // 288
  const sandH = 22;

  const isDouble = input.drainage === 'double';
  const H = Math.max(0.1, input.layerThicknessM);
  const u0 = Math.max(0, input.initialExcessPorePressureKpa);

  const toX = (ratio: number) =>
    padL + Math.max(0, Math.min(1, ratio)) * plotW;
  const toY = (zNorm: number) =>
    plotT + Math.max(0, Math.min(1, zNorm)) * plotH;

  // Build reference isochrone polylines for subtle visual progression
  const referenceCurves = useMemo(() => {
    const segs = 40;
    return REFERENCE_TVS.map((refTv) => {
      const pts: string[] = [];
      let labelX = padL;
      let labelY = plotT + plotH * 0.5;
      for (let i = 0; i <= segs; i++) {
        const zNorm = i / segs;
        const r = computePorePressureRatio(zNorm, refTv, input.drainage);
        const px = padL + Math.max(0, Math.min(1, r)) * plotW;
        const py = plotT + Math.max(0, Math.min(1, zNorm)) * plotH;
        pts.push(`${px.toFixed(1)},${py.toFixed(1)}`);
        if ((isDouble && i === 20) || (!isDouble && i === segs)) {
          labelX = px;
          labelY = isDouble ? py : py - 8;
        }
      }
      return { refTv, points: pts.join(' '), labelX, labelY };
    });
  }, [input.drainage, isDouble, padL, plotH, plotT, plotW]);

  // Current isochrone curve and filled regions
  const currentCoords = useMemo(
    () =>
      isochrone.map((pt) => ({
        x: padL + Math.max(0, Math.min(1, pt.porePressureRatio)) * plotW,
        y: plotT + Math.max(0, Math.min(1, pt.zNorm)) * plotH,
        ratio: pt.porePressureRatio,
        zNorm: pt.zNorm,
      })),
    [isochrone, padL, plotH, plotT, plotW]
  );

  const curvePath = useMemo(() => {
    if (currentCoords.length === 0) return '';
    return currentCoords
      .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x.toFixed(1)},${c.y.toFixed(1)}`)
      .join(' ');
  }, [currentCoords]);

  const poreFillPath = useMemo(() => {
    if (currentCoords.length === 0) return '';
    const pts = currentCoords.map((c) => `L ${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');
    return `M ${padL},${plotT} ${pts} L ${padL},${plotB} Z`;
  }, [currentCoords, padL, plotT, plotB]);

  const effFillPath = useMemo(() => {
    if (currentCoords.length === 0) return '';
    const pts = currentCoords.map((c) => `L ${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');
    return `M ${padL + plotW},${plotT} ${pts} L ${padL + plotW},${plotB} Z`;
  }, [currentCoords, padL, plotW, plotT, plotB]);

  const maxRatio = useMemo(() => {
    if (isochrone.length === 0) return 0;
    return isochrone.reduce((acc, p) => Math.max(acc, p.porePressureRatio), 0);
  }, [isochrone]);

  // Smart positions for in-diagram region labels
  const labelZNorm = isDouble ? 0.5 : 0.72;
  const ratioAtLabelZ = computePorePressureRatio(labelZNorm, tv, input.drainage);
  const labelRowY = toY(labelZNorm);
  const showPoreLabel = ratioAtLabelZ > 0.24;
  const showEffLabel = 1 - ratioAtLabelZ > 0.24;

  // Drainage path arrow coordinates
  const hdArrowX = padL + plotW + 20;
  const hdArrowTop = plotT;
  const hdArrowBottom = isDouble ? plotT + plotH / 2 : plotB;

  const ariaLabel = t(
    `一次元圧密の過剰間隙水圧等時曲線。層厚 ${H.toFixed(1)} m、${isDouble ? '両面排水' : '片面排水'}（排水距離 Hd = ${hdM.toFixed(1)} m）、時間係数 Tv = ${tv.toFixed(3)}、平均圧密度 U = ${(avgU * 100).toFixed(1)}%、最大過剰間隙水圧比 u/u0 = ${maxRatio.toFixed(3)}。`,
    `Terzaghi 1D consolidation excess pore pressure isochrone. Layer thickness ${H.toFixed(1)} m, ${isDouble ? 'double drainage' : 'single drainage'} (drainage path Hd = ${hdM.toFixed(1)} m), time factor Tv = ${tv.toFixed(3)}, average degree of consolidation U = ${(avgU * 100).toFixed(1)}%, max ratio u/u0 = ${maxRatio.toFixed(3)}.`
  );

  return (
    <div className="space-y-3">
      <svg
        viewBox={`0 0 ${svgW} ${svgH}`}
        className="w-full h-auto max-w-full block select-none"
        role="img"
        aria-label={ariaLabel}
      >
        <defs>
          <pattern
            id={sandPatternId}
            width="12"
            height="12"
            patternUnits="userSpaceOnUse"
          >
            <rect width="12" height="12" fill="var(--diagram-amber)" fillOpacity="0.16" />
            <circle cx="3" cy="3" r="0.9" fill="var(--diagram-amber)" fillOpacity="0.65" />
            <circle cx="9" cy="8" r="0.9" fill="var(--diagram-amber)" fillOpacity="0.65" />
            <circle cx="6" cy="11" r="0.7" fill="var(--diagram-amber)" fillOpacity="0.45" />
          </pattern>
          <pattern
            id={rockPatternId}
            width="10"
            height="10"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(45)"
          >
            <rect width="10" height="10" fill="var(--text-muted)" fillOpacity="0.18" />
            <line x1="0" y1="0" x2="0" y2="10" stroke="var(--text-muted)" strokeWidth="2" strokeOpacity="0.45" />
          </pattern>
          <marker
            id={arrowId}
            viewBox="0 0 10 10"
            refX="5"
            refY="5"
            markerWidth="5.5"
            markerHeight="5.5"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--diagram-blue)" />
          </marker>
          <marker
            id={hdArrowId}
            viewBox="0 0 10 10"
            refX="5"
            refY="5"
            markerWidth="5.5"
            markerHeight="5.5"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--diagram-indigo)" />
          </marker>
        </defs>

        {/* Top horizontal stress axis title */}
        <SvgMathText
          x={padL + plotW / 2}
          y={16}
          textAnchor="middle"
          className="text-[11px] sm:text-xs font-semibold fill-current"
          text={t(
            '過剰間隙水圧比 u(z, T_v) / u_0（および応力分布）',
            'Excess Pore Pressure Ratio u(z, T_v) / u_0'
          )}
        />

        {/* Top axis ticks */}
        {[0, 0.25, 0.5, 0.75, 1.0].map((tick) => {
          const tx = toX(tick);
          return (
            <g key={tick}>
              <line
                x1={tx}
                y1={plotT - sandH - 4}
                x2={tx}
                y2={plotT - sandH}
                stroke="currentColor"
                strokeWidth="1.2"
              />
              <text
                x={tx}
                y={plotT - sandH - 8}
                textAnchor="middle"
                className="text-[10px] font-mono-num fill-[var(--text-muted)]"
              >
                {tick.toFixed(2).replace(/\.00$/, '').replace(/(\.\d)0$/, '$1')}
              </text>
              {u0 > 0 && (tick === 0 || tick === 0.5 || tick === 1.0) && (
                <text
                  x={tx}
                  y={plotT - sandH - 20}
                  textAnchor="middle"
                  className="text-[9px] font-mono-num fill-[var(--diagram-blue)]"
                >
                  {`${Math.round(tick * u0)} kPa`}
                </text>
              )}
            </g>
          );
        })}

        {/* Top permeable sand drainage layer */}
        <rect
          x={padL}
          y={plotT - sandH}
          width={plotW}
          height={sandH}
          fill={`url(#${sandPatternId})`}
          stroke="var(--diagram-amber)"
          strokeWidth="1.1"
        />
        <text
          x={padL + plotW / 2}
          y={plotT - sandH / 2 + 4}
          textAnchor="middle"
          className="text-[10px] font-semibold fill-[var(--text-primary)]"
          paintOrder="stroke"
          stroke="var(--diagram-halo)"
          strokeWidth="2.5"
        >
          {t('透水層（排水境界 z = 0）', 'Permeable Sand Layer (Drainage Boundary z = 0)')}
        </text>
        {/* Small upward drainage flow arrows at top boundary */}
        {[0.2, 0.5, 0.8].map((f) => (
          <line
            key={`top-drain-${f}`}
            x1={padL + plotW * f}
            y1={plotT + 10}
            x2={padL + plotW * f}
            y2={plotT - 6}
            stroke="var(--diagram-blue)"
            strokeWidth="1.4"
            strokeOpacity="0.65"
            markerEnd={`url(#${arrowId})`}
          />
        ))}

        {/* Clay layer background regions: left = u, right = Δσ′ */}
        <path d={poreFillPath} fill="var(--diagram-blue-fill)" />
        <path d={effFillPath} fill="var(--diagram-teal-fill)" />

        {/* Faint horizontal grid lines */}
        {[0.25, 0.5, 0.75].map((zf) => (
          <line
            key={`grid-z-${zf}`}
            x1={padL}
            y1={toY(zf)}
            x2={padL + plotW}
            y2={toY(zf)}
            stroke="currentColor"
            strokeOpacity={zf === 0.5 && isDouble ? 0.28 : 0.1}
            strokeDasharray={zf === 0.5 && isDouble ? '4 3' : '2 3'}
          />
        ))}
        {/* Faint vertical grid lines */}
        {[0.25, 0.5, 0.75].map((rf) => (
          <line
            key={`grid-r-${rf}`}
            x1={toX(rf)}
            y1={plotT}
            x2={toX(rf)}
            y2={plotB}
            stroke="currentColor"
            strokeOpacity="0.1"
          />
        ))}

        {/* Initial excess pore pressure line u0 (Tv = 0+) */}
        <line
          x1={padL + plotW}
          y1={plotT}
          x2={padL + plotW}
          y2={plotB}
          stroke="var(--diagram-muted)"
          strokeWidth="1.4"
          strokeDasharray="5 3"
        />

        {/* Reference isochrones */}
        {referenceCurves.map((rc) => (
          <g key={rc.refTv}>
            <polyline
              points={rc.points}
              fill="none"
              stroke="var(--diagram-muted)"
              strokeOpacity="0.42"
              strokeWidth="1.25"
              strokeDasharray="3 2"
            />
            {Math.abs(rc.refTv - tv) > 0.035 &&
              rc.labelX > padL + 18 &&
              rc.labelX < padL + plotW - 18 && (
                <text
                  x={rc.labelX}
                  y={rc.labelY + (isDouble ? 3 : 0)}
                  textAnchor="middle"
                  paintOrder="stroke"
                  stroke="var(--diagram-halo)"
                  strokeWidth="2.8"
                  className="text-[8.5px] font-mono-num fill-[var(--text-muted)]"
                >
                  {rc.refTv}
                </text>
              )}
          </g>
        ))}

        {/* Current bold isochrone curve */}
        <path
          d={curvePath}
          fill="none"
          stroke="var(--diagram-blue)"
          strokeWidth="3"
          strokeLinejoin="round"
        />

        {/* Highlight peak excess pore pressure point */}
        {(() => {
          const peakZ = isDouble ? 0.5 : 1.0;
          const peakRatio = computePorePressureRatio(peakZ, tv, input.drainage);
          const px = toX(peakRatio);
          const py = toY(peakZ);
          return (
            <circle
              cx={px}
              cy={py}
              r="4.5"
              fill="var(--diagram-red)"
              stroke="var(--diagram-halo)"
              strokeWidth="1.6"
            />
          );
        })()}

        {/* In-diagram region labels (positioned inside wide enough half with halo) */}
        {showPoreLabel && (
          <SvgMathText
            x={padL + (toX(ratioAtLabelZ) - padL) / 2}
            y={isDouble ? plotT + plotH * 0.24 : plotT + plotH * 0.72}
            textAnchor="middle"
            paintOrder="stroke"
            stroke="var(--diagram-halo)"
            strokeWidth="3.5"
            className="text-[11px] font-bold fill-[var(--diagram-blue)]"
            text="u(z, T_v)"
          />
        )}
        {showEffLabel && (
          <SvgMathText
            x={toX(ratioAtLabelZ) + (padL + plotW - toX(ratioAtLabelZ)) / 2}
            y={isDouble ? plotT + plotH * 0.24 : plotT + plotH * 0.34}
            textAnchor="middle"
            paintOrder="stroke"
            stroke="var(--diagram-halo)"
            strokeWidth="3.5"
            className="text-[11px] font-bold fill-[var(--diagram-teal)]"
            text="Δσ′(z, T_v)"
          />
        )}

        {/* Horizontal split indicator at labelZNorm */}
        {ratioAtLabelZ > 0.04 && ratioAtLabelZ < 0.96 && (
          <line
            x1={padL}
            y1={labelRowY}
            x2={padL + plotW}
            y2={labelRowY}
            stroke="var(--diagram-red)"
            strokeWidth="1"
            strokeOpacity="0.45"
            strokeDasharray="2 2"
          />
        )}

        {/* Clay layer border frame */}
        <rect
          x={padL}
          y={plotT}
          width={plotW}
          height={plotH}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
        />

        {/* Bottom boundary stratum: permeable sand (double) or impermeable rock (single) */}
        <rect
          x={padL}
          y={plotB}
          width={plotW}
          height={sandH}
          fill={`url(#${isDouble ? sandPatternId : rockPatternId})`}
          stroke={isDouble ? 'var(--diagram-amber)' : 'var(--text-muted)'}
          strokeWidth="1.2"
        />
        <text
          x={padL + plotW / 2}
          y={plotB + sandH / 2 + 4}
          textAnchor="middle"
          className="text-[10px] font-semibold fill-[var(--text-primary)]"
          paintOrder="stroke"
          stroke="var(--diagram-halo)"
          strokeWidth="2.5"
        >
          {isDouble
            ? t('透水層（排水境界 z = H）', 'Permeable Sand Layer (Drainage Boundary z = H)')
            : t('不透水層（非排水境界 ∂u/∂z = 0）', 'Impermeable Base (Zero-Flux Boundary ∂u/∂z = 0)')}
        </text>
        {isDouble &&
          [0.2, 0.5, 0.8].map((f) => (
            <line
              key={`bot-drain-${f}`}
              x1={padL + plotW * f}
              y1={plotB - 10}
              x2={padL + plotW * f}
              y2={plotB + 6}
              stroke="var(--diagram-blue)"
              strokeWidth="1.4"
              strokeOpacity="0.65"
              markerEnd={`url(#${arrowId})`}
            />
          ))}

        {/* Left depth axis ticks and title */}
        {[0, 0.25, 0.5, 0.75, 1.0].map((zf) => {
          const y = toY(zf);
          const zVal = zf * H;
          return (
            <g key={`tick-z-${zf}`}>
              <line x1={padL - 5} y1={y} x2={padL} y2={y} stroke="currentColor" strokeWidth="1.2" />
              <text
                x={padL - 8}
                y={y + 3.5}
                textAnchor="end"
                className="text-[10px] font-mono-num fill-[var(--text-muted)]"
              >
                {zVal.toFixed(1).replace(/\.0$/, '')}
              </text>
            </g>
          );
        })}
        <text
          x={16}
          y={plotT + plotH / 2}
          textAnchor="middle"
          transform={`rotate(-90 16 ${plotT + plotH / 2})`}
          className="text-[11px] font-semibold fill-current"
        >
          {t('深さ z (m)', 'Depth z (m)')}
        </text>

        {/* Right drainage path length Hd arrow */}
        <line
          x1={padL + plotW + 6}
          y1={hdArrowTop}
          x2={hdArrowX + 6}
          y2={hdArrowTop}
          stroke="var(--diagram-indigo)"
          strokeWidth="1"
          strokeOpacity="0.6"
        />
        <line
          x1={padL + plotW + 6}
          y1={hdArrowBottom}
          x2={hdArrowX + 6}
          y2={hdArrowBottom}
          stroke="var(--diagram-indigo)"
          strokeWidth="1"
          strokeOpacity="0.6"
        />
        <line
          x1={hdArrowX}
          y1={hdArrowTop + 4}
          x2={hdArrowX}
          y2={hdArrowBottom - 4}
          stroke="var(--diagram-indigo)"
          strokeWidth="1.8"
          markerStart={`url(#${hdArrowId})`}
          markerEnd={`url(#${hdArrowId})`}
        />
        <SvgMathText
          x={hdArrowX + 10}
          y={(hdArrowTop + hdArrowBottom) / 2 - 4}
          textAnchor="start"
          className="text-[10px] font-bold font-mono-num fill-[var(--diagram-indigo)]"
          text={isDouble ? 'H_d = H/2' : 'H_d = H'}
        />
        <text
          x={hdArrowX + 10}
          y={(hdArrowTop + hdArrowBottom) / 2 + 10}
          textAnchor="start"
          className="text-[10px] font-mono-num fill-[var(--diagram-indigo)]"
        >
          {`${hdM.toFixed(1)} m`}
        </text>

        {/* Footer note inside SVG viewBox for reference curves */}
        <SvgMathText
          x={padL + plotW / 2}
          y={svgH - 8}
          textAnchor="middle"
          className="text-[10px] fill-[var(--text-muted)]"
          text={t(
            '破線：参考等時曲線（T_v = 0.05, 0.1, 0.2, 0.5, 1.0）　赤丸：最大過剰間隙水圧点',
            'Dashed: reference isochrones (T_v = 0.05, 0.1, 0.2, 0.5, 1.0) · Red dot: peak u(z)'
          )}
        />
      </svg>

      {/* Accessible HTML Legend bar (wraps cleanly on 375px) */}
      <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-xs app-text-muted px-2">
        <span className="inline-flex items-center gap-1.5">
          <span
            className="inline-block w-3.5 h-3 rounded-sm border border-[var(--diagram-blue)]"
            style={{ backgroundColor: 'var(--diagram-blue-fill)' }}
            aria-hidden="true"
          />
          <span>
            {t('過剰間隙水圧 ', 'Excess pore pressure ')}
            <em>u</em>(<em>z</em>, <em>T</em><sub>v</sub>)
          </span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            className="inline-block w-3.5 h-3 rounded-sm border border-[var(--diagram-teal)]"
            style={{ backgroundColor: 'var(--diagram-teal-fill)' }}
            aria-hidden="true"
          />
          <span>
            {t('移行した有効応力 ', 'Transferred effective stress ')}
            Δ<em>σ</em>′ = <em>u</em><sub>0</sub> − <em>u</em>
          </span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            className="inline-block w-4 h-0.5 bg-[var(--diagram-blue)]"
            aria-hidden="true"
          />
          <span className="font-mono-num">
            {t('現在 ', 'Current ')}
            <em>T</em><sub>v</sub> = {tv.toFixed(3)}
          </span>
        </span>
      </div>
    </div>
  );
};

import React, { useMemo } from 'react';
import {
  TV_50,
  TV_90,
  type UCurvePoint,
} from '../../../utils/soilConsolidationPhysics';
import { useI18n } from '../../../utils/i18n';
import { SvgMathText } from '../../svg/SvgMathText';

export interface ConsolidationCurveSvgProps {
  points: UCurvePoint[];
  currentTv: number;
  currentU: number;
  mode: 'log' | 'sqrt';
  onModeChange?: (mode: 'log' | 'sqrt') => void;
}

const LOG_MIN = -3; // 10^-3
const LOG_MAX = Math.log10(3); // ~0.477
const SQRT_MIN = 0;
const SQRT_MAX = 1.8; // sqrt(3.24)

const LOG_MAJOR_TICKS = [0.001, 0.01, 0.1, 1, 3] as const;
const LOG_MINOR_TICKS = [0.002, 0.005, 0.02, 0.05, 0.2, 0.5, 2] as const;
const SQRT_TICKS = [0, 0.3, 0.6, 0.9, 1.2, 1.5, 1.8] as const;

export const ConsolidationCurveSvg: React.FC<ConsolidationCurveSvgProps> = ({
  points,
  currentTv,
  currentU,
  mode,
  onModeChange,
}) => {
  const { t } = useI18n();

  const svgW = 560;
  const svgH = 312;
  const padL = 56;
  const padR = 26;
  const padT = 32;
  const padB = 52;
  const plotW = svgW - padL - padR; // 478
  const plotH = svgH - padT - padB; // 228

  const toX = (tvVal: number) => {
    if (mode === 'log') {
      const clampedTv = Math.max(1e-3, Math.min(3, tvVal));
      const lv = Math.log10(clampedTv);
      return padL + ((lv - LOG_MIN) / (LOG_MAX - LOG_MIN)) * plotW;
    }
    const sv = Math.max(SQRT_MIN, Math.min(SQRT_MAX, Math.sqrt(Math.max(0, tvVal))));
    return padL + ((sv - SQRT_MIN) / (SQRT_MAX - SQRT_MIN)) * plotW;
  };

  // Standard geotechnical convention: U = 0% at TOP, U = 100% at BOTTOM
  const toY = (uFrac: number) =>
    padT + Math.max(0, Math.min(1, uFrac)) * plotH;

  const exactPath = useMemo(() => {
    const startPt =
      mode === 'sqrt'
        ? `M ${padL.toFixed(1)},${padT.toFixed(1)} `
        : '';
    const body = points
      .map((pt, idx) => {
        const x =
          mode === 'log'
            ? padL + ((Math.log10(Math.max(1e-3, Math.min(3, pt.tv))) - LOG_MIN) / (LOG_MAX - LOG_MIN)) * plotW
            : padL + ((Math.max(SQRT_MIN, Math.min(SQRT_MAX, Math.sqrt(Math.max(0, pt.tv)))) - SQRT_MIN) / (SQRT_MAX - SQRT_MIN)) * plotW;
        const y = padT + Math.max(0, Math.min(1, pt.uExact)) * plotH;
        const cmd = idx === 0 && mode === 'log' ? 'M' : 'L';
        return `${cmd} ${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
    return startPt + body;
  }, [points, mode, padL, padT, plotH, plotW]);

  const approxPath = useMemo(() => {
    const startPt =
      mode === 'sqrt'
        ? `M ${padL.toFixed(1)},${padT.toFixed(1)} `
        : '';
    const body = points
      .map((pt, idx) => {
        const x =
          mode === 'log'
            ? padL + ((Math.log10(Math.max(1e-3, Math.min(3, pt.tv))) - LOG_MIN) / (LOG_MAX - LOG_MIN)) * plotW
            : padL + ((Math.max(SQRT_MIN, Math.min(SQRT_MAX, Math.sqrt(Math.max(0, pt.tv)))) - SQRT_MIN) / (SQRT_MAX - SQRT_MIN)) * plotW;
        const y = padT + Math.max(0, Math.min(1, pt.uApprox)) * plotH;
        const cmd = idx === 0 && mode === 'log' ? 'M' : 'L';
        return `${cmd} ${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
    return startPt + body;
  }, [points, mode, padL, padT, plotH, plotW]);

  // Initial linear tangent line in sqrt mode: U = sqrt(4/pi) * sqrt(Tv) up to U=0.6
  const sqrtLinearEndTv = 0.6 * 0.6 * (Math.PI / 4); // ~0.2827

  const tv50X = toX(TV_50);
  const u50Y = toY(0.5);
  const tv90X = toX(TV_90);
  const u90Y = toY(0.9);

  const curX = toX(currentTv);
  const curY = toY(currentU);
  const isOutRight = currentTv > 3;
  const isOutLeft = mode === 'log' && currentTv < 1e-3 && currentTv > 0;

  // Smart badge placement so it stays strictly inside plot/viewBox
  const badgeW = 122;
  const badgeH = 34;
  const placeLeft = curX > padL + plotW - badgeW - 18;
  const badgeX = placeLeft ? curX - badgeW - 10 : curX + 10;
  const badgeY =
    curY > padT + plotH - badgeH - 12
      ? curY - badgeH - 8
      : curY < padT + 14
        ? curY + 10
        : curY - badgeH / 2;

  const ariaLabel = t(
    `圧密度曲線（${mode === 'log' ? 'U–log Tv' : 'U–√Tv'} 表示）。現在 Tv = ${currentTv.toFixed(3)}、平均圧密度 U = ${(currentU * 100).toFixed(1)}%。U = 50% は Tv = 0.197、U = 90% は Tv = 0.848。`,
    `Degree of consolidation curve (${mode === 'log' ? 'U vs log Tv' : 'U vs √Tv'}). Current point Tv = ${currentTv.toFixed(3)}, average U = ${(currentU * 100).toFixed(1)}%. Reference: U = 50% at Tv = 0.197, U = 90% at Tv = 0.848.`
  );

  return (
    <div className="space-y-3">
      {onModeChange && (
        <div
          role="group"
          aria-label={t('圧密度曲線の横軸スケール', 'Consolidation curve horizontal axis scale')}
          className="inline-flex flex-wrap rounded-lg border border-[var(--border-control)] p-0.5 app-surface-subtle gap-0.5"
        >
          <button
            type="button"
            aria-pressed={mode === 'log'}
            onClick={() => onModeChange('log')}
            className={`interactive-btn rounded-md px-3 py-1.5 text-xs font-semibold cursor-pointer min-h-8 transition-colors ${
              mode === 'log'
                ? 'bg-blue-700 text-white'
                : 'text-[var(--text-primary)] hover:bg-[var(--surface-card)]'
            }`}
          >
            <em>U</em>–log <em>T</em><sub>v</sub>
            {t('（対数表示）', ' (Log scale)')}
          </button>
          <button
            type="button"
            aria-pressed={mode === 'sqrt'}
            onClick={() => onModeChange('sqrt')}
            className={`interactive-btn rounded-md px-3 py-1.5 text-xs font-semibold cursor-pointer min-h-8 transition-colors ${
              mode === 'sqrt'
                ? 'bg-blue-700 text-white'
                : 'text-[var(--text-primary)] hover:bg-[var(--surface-card)]'
            }`}
          >
            <em>U</em>–√<em>T</em><sub>v</sub>
            {t('（平方根表示）', ' (Square-root scale)')}
          </button>
        </div>
      )}

      <svg
        viewBox={`0 0 ${svgW} ${svgH}`}
        className="w-full h-auto max-w-full block select-none"
        role="img"
        aria-label={ariaLabel}
      >
        {/* Plot frame background */}
        <rect
          x={padL}
          y={padT}
          width={plotW}
          height={plotH}
          fill="var(--surface-subtle)"
          fillOpacity="0.35"
          stroke="var(--border-subtle)"
          strokeWidth="1"
        />

        {/* Horizontal U (%) grid lines */}
        {[0, 0.2, 0.4, 0.5, 0.6, 0.8, 0.9, 1.0].map((u) => {
          const y = toY(u);
          const isMajor = u === 0 || u === 0.2 || u === 0.4 || u === 0.6 || u === 0.8 || u === 1.0;
          return (
            <g key={`u-grid-${u}`}>
              <line
                x1={padL}
                y1={y}
                x2={padL + plotW}
                y2={y}
                stroke="currentColor"
                strokeOpacity={isMajor ? 0.14 : 0.08}
              />
              {isMajor && (
                <text
                  x={padL - 8}
                  y={y + 3.5}
                  textAnchor="end"
                  className="text-[10px] font-mono-num fill-[var(--text-muted)]"
                >
                  {`${Math.round(u * 100)}%`}
                </text>
              )}
            </g>
          );
        })}

        {/* Vertical axis ticks & grid */}
        {mode === 'log' ? (
          <>
            {LOG_MINOR_TICKS.map((tvTick) => (
              <line
                key={`minor-${tvTick}`}
                x1={toX(tvTick)}
                y1={padT}
                x2={toX(tvTick)}
                y2={padT + plotH}
                stroke="currentColor"
                strokeOpacity="0.08"
              />
            ))}
            {LOG_MAJOR_TICKS.map((tvTick) => {
              const x = toX(tvTick);
              const label =
                tvTick === 0.001
                  ? '10^{-3}'
                  : tvTick === 0.01
                    ? '10^{-2}'
                    : tvTick === 0.1
                      ? '10^{-1}'
                      : String(tvTick);
              return (
                <g key={`major-${tvTick}`}>
                  <line
                    x1={x}
                    y1={padT}
                    x2={x}
                    y2={padT + plotH}
                    stroke="currentColor"
                    strokeOpacity="0.18"
                  />
                  <SvgMathText
                    x={x}
                    y={padT + plotH + 16}
                    textAnchor="middle"
                    className="text-[10px] font-mono-num fill-[var(--text-muted)]"
                    text={label}
                  />
                </g>
              );
            })}
          </>
        ) : (
          SQRT_TICKS.map((sv) => {
            const x = padL + ((sv - SQRT_MIN) / (SQRT_MAX - SQRT_MIN)) * plotW;
            return (
              <g key={`sqrt-${sv}`}>
                <line
                  x1={x}
                  y1={padT}
                  x2={x}
                  y2={padT + plotH}
                  stroke="currentColor"
                  strokeOpacity="0.14"
                />
                <text
                  x={x}
                  y={padT + plotH + 16}
                  textAnchor="middle"
                  className="text-[10px] font-mono-num fill-[var(--text-muted)]"
                >
                  {sv.toFixed(1)}
                </text>
              </g>
            );
          })
        )}

        {/* Guide line for initial linear slope in sqrt mode */}
        {mode === 'sqrt' && (
          <line
            x1={padL}
            y1={padT}
            x2={toX(sqrtLinearEndTv)}
            y2={toY(0.6)}
            stroke="var(--diagram-muted)"
            strokeWidth="1.2"
            strokeOpacity="0.55"
            strokeDasharray="3 3"
          />
        )}

        {/* Milestone guide lines: U=50% and U=90% */}
        <g>
          <line
            x1={padL}
            y1={u50Y}
            x2={tv50X}
            y2={u50Y}
            stroke="var(--diagram-teal)"
            strokeWidth="1.3"
            strokeDasharray="4 3"
          />
          <line
            x1={tv50X}
            y1={u50Y}
            x2={tv50X}
            y2={padT + plotH}
            stroke="var(--diagram-teal)"
            strokeWidth="1.3"
            strokeDasharray="4 3"
          />
          <circle cx={tv50X} cy={u50Y} r="3.5" fill="var(--diagram-teal)" />
          <SvgMathText
            x={mode === 'log' ? tv50X - 8 : padL + 8}
            y={u50Y + 14}
            textAnchor={mode === 'log' ? 'end' : 'start'}
            paintOrder="stroke"
            stroke="var(--diagram-halo)"
            strokeWidth="3"
            className="text-[9.5px] font-mono-num font-semibold fill-[var(--diagram-teal)]"
            text={mode === 'log' ? 'U=50% (T_v=0.197)' : 'U=50% (√T_v=0.444)'}
          />
        </g>

        <g>
          <line
            x1={padL}
            y1={u90Y}
            x2={tv90X}
            y2={u90Y}
            stroke="var(--diagram-indigo)"
            strokeWidth="1.3"
            strokeDasharray="4 3"
          />
          <line
            x1={tv90X}
            y1={u90Y}
            x2={tv90X}
            y2={padT + plotH}
            stroke="var(--diagram-indigo)"
            strokeWidth="1.3"
            strokeDasharray="4 3"
          />
          <circle cx={tv90X} cy={u90Y} r="3.5" fill="var(--diagram-indigo)" />
          <SvgMathText
            x={mode === 'log' ? tv90X - 8 : tv90X + 8}
            y={u90Y + 13}
            textAnchor={mode === 'log' ? 'end' : 'start'}
            paintOrder="stroke"
            stroke="var(--diagram-halo)"
            strokeWidth="3"
            className="text-[9.5px] font-mono-num font-semibold fill-[var(--diagram-indigo)]"
            text={mode === 'log' ? 'U=90% (T_v=0.848)' : 'U=90% (√T_v=0.921)'}
          />
        </g>

        {/* Casagrande approximation curve (dashed) */}
        <path
          d={approxPath}
          fill="none"
          stroke="var(--diagram-amber)"
          strokeWidth="2.1"
          strokeDasharray="6 4"
        />

        {/* Exact Fourier series curve (solid) */}
        <path
          d={exactPath}
          fill="none"
          stroke="var(--diagram-blue)"
          strokeWidth="2.7"
          strokeLinejoin="round"
        />

        {/* Main Axes */}
        <line x1={padL} y1={padT} x2={padL} y2={padT + plotH} stroke="currentColor" strokeWidth="1.5" />
        <line x1={padL} y1={padT} x2={padL + plotW} y2={padT} stroke="currentColor" strokeWidth="1.5" />

        {/* Current point drop lines and marker */}
        <line
          x1={padL}
          y1={curY}
          x2={curX}
          y2={curY}
          stroke="var(--diagram-red)"
          strokeWidth="1.5"
          strokeDasharray="3 2"
        />
        <line
          x1={curX}
          y1={padT}
          x2={curX}
          y2={curY}
          stroke="var(--diagram-red)"
          strokeWidth="1.5"
          strokeDasharray="3 2"
        />
        <circle
          cx={curX}
          cy={curY}
          r="5.5"
          fill="var(--diagram-red)"
          stroke="var(--diagram-halo)"
          strokeWidth="2"
        />

        {/* Floating value badge inside plot */}
        <g>
          <rect
            x={badgeX}
            y={badgeY}
            width={badgeW}
            height={badgeH}
            rx="6"
            fill="var(--surface-card)"
            stroke="var(--diagram-red)"
            strokeWidth="1.3"
          />
          <SvgMathText
            x={badgeX + 8}
            y={badgeY + 13}
            className="text-[10px] font-mono-num font-bold fill-[var(--diagram-red)]"
            text={
              isOutRight
                ? `T_v = ${currentTv.toFixed(2)} (>3)`
                : isOutLeft
                  ? `T_v = ${currentTv.toExponential(1)}`
                  : `T_v = ${currentTv < 0.01 ? currentTv.toFixed(4) : currentTv.toFixed(3)}`
            }
          />
          <text
            x={badgeX + 8}
            y={badgeY + 27}
            className="text-[10px] font-mono-num font-semibold fill-[var(--text-primary)]"
          >
            {`U = ${(currentU * 100).toFixed(1)}%`}
          </text>
        </g>

        {/* Top axis heading note */}
        <SvgMathText
          x={padL + plotW / 2}
          y={16}
          textAnchor="middle"
          className="text-[11px] font-semibold fill-[var(--text-muted)]"
          text={t(
            '標準慣例：上端 U = 0% → 下端 U = 100%（沈下進行方向）',
            'Standard convention: U = 0% top → U = 100% bottom (settlement direction)'
          )}
        />

        {/* Bottom X axis title */}
        <SvgMathText
          x={padL + plotW / 2}
          y={svgH - 12}
          textAnchor="middle"
          className="text-[11.5px] font-semibold fill-current"
          text={
            mode === 'log'
              ? t('時間係数 T_v（対数スケール）', 'Time Factor T_v (Logarithmic Scale)')
              : t('時間係数の平方根 √T_v', 'Square Root of Time Factor √T_v')
          }
        />

        {/* Left Y axis title */}
        <text
          x={16}
          y={padT + plotH / 2}
          textAnchor="middle"
          transform={`rotate(-90 16 ${padT + plotH / 2})`}
          className="text-[11.5px] font-semibold fill-current"
        >
          {t('平均圧密度 U (%) ↓', 'Avg. Consolidation U (%) ↓')}
        </text>
      </svg>

      {/* Accessible HTML Legend bar */}
      <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-xs app-text-muted px-2">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block w-5 h-0.5 bg-[var(--diagram-blue)]" aria-hidden="true" />
          {t('厳密解（Fourier 級数）', 'Exact (Fourier series)')}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            className="inline-block w-5 h-0 border-t-2 border-dashed border-[var(--diagram-amber)]"
            aria-hidden="true"
          />
          {t('近似式（Casagrande）', 'Approx. (Casagrande)')}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block w-2.5 h-2.5 rounded-full bg-[var(--diagram-red)]" aria-hidden="true" />
          {t('現在の状態点', 'Current state')}
        </span>
      </div>
    </div>
  );
};

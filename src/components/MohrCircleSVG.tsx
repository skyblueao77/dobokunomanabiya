import React, { useId } from 'react';
import { degToRad, type MohrInputs, type MohrResult } from '../utils/mohrPhysics';
import { useI18n } from '../utils/i18n';
import { SvgMathText } from './svg/SvgMathText';
import { MathText } from './MathText';
import { DraftingDefs } from './svg/DraftingDefs';
import { getDraftingIds } from './svg/draftingIds';

interface MohrCircleSVGProps {
  inputs: MohrInputs;
  result: MohrResult;
}

export const MohrCircleSVG: React.FC<MohrCircleSVGProps> = ({ inputs, result }) => {
  const { t } = useI18n();
  const uid = useId();
  const draftIds = getDraftingIds(uid);
  const clipId = `${uid}-mohr-plot-area`;
  const width = 640;
  const height = 440;
  const padLeft = 56;
  const padRight = 28;
  const padTop = 28;
  const padBottom = 48;

  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const clampedTotalSigma3 = result.centerTotal - result.radius;
  const maxSigma = Math.max(inputs.sigma1, result.activeSigma1, 200) * 1.15;
  const minSigma = Math.min(0, clampedTotalSigma3, result.sigma3Eff, result.activeSigma3) - 20;
  const sigmaSpan = Math.max(maxSigma - minSigma, 100);

  const maxTauNeeded = Math.max(
    result.radius * 1.35,
    inputs.c + maxSigma * Math.tan(degToRad(inputs.phi)) * 0.5,
    80
  );
  const tauSpan = maxTauNeeded * 2;

  const scale = Math.min(plotW / sigmaSpan, plotH / tauSpan);

  const originX = padLeft - minSigma * scale;
  const originY = padTop + plotH / 2;

  const toX = (sigma: number) => originX + sigma * scale;
  const toY = (tau: number) => originY - tau * scale;

  const rawStep = sigmaSpan / 6;
  const niceStep =
    rawStep <= 20 ? 20 : rawStep <= 50 ? 50 : rawStep <= 100 ? 100 : 200;

  const minGridSigma = Math.floor(minSigma / niceStep) * niceStep;
  const maxGridSigma = Math.ceil((minSigma + plotW / scale) / niceStep) * niceStep;
  const sigmaTicks: number[] = [];
  for (let s = minGridSigma; s <= maxGridSigma; s += niceStep) {
    if (toX(s) >= padLeft - 5 && toX(s) <= width - padRight + 5) {
      sigmaTicks.push(s);
    }
  }

  const maxGridTau = Math.ceil((plotH / 2 / scale) / niceStep) * niceStep;
  const tauTicks: number[] = [];
  for (let t = -maxGridTau; t <= maxGridTau; t += niceStep) {
    if (toY(t) >= padTop - 5 && toY(t) <= height - padBottom + 5) {
      tauTicks.push(t);
    }
  }

  const phiRad = degToRad(inputs.phi);
  const envStartSigma = Math.max(minSigma, -inputs.c / Math.max(Math.tan(phiRad), 0.001));
  const envEndSigma = minSigma + plotW / scale;
  const envY1 = toY(inputs.c + envStartSigma * Math.tan(phiRad));
  const envY2 = toY(inputs.c + envEndSigma * Math.tan(phiRad));
  const envNegY1 = toY(-(inputs.c + envStartSigma * Math.tan(phiRad)));
  const envNegY2 = toY(-(inputs.c + envEndSigma * Math.tan(phiRad)));

  const activeCx = toX(result.activeCenter);
  const totalCx = toX(result.centerTotal);
  const rPx = result.radius * scale;

  const ptX = toX(result.activeSigmaTheta);
  const ptY = toY(result.tauTheta);

  const arcRadius = Math.min(34, Math.max(16, rPx * 0.35));
  const twoThetaRad = degToRad(2 * inputs.theta);
  const arcEndX = activeCx + arcRadius * Math.cos(twoThetaRad);
  const arcEndY = originY - arcRadius * Math.sin(twoThetaRad);
  const largeArcFlag = 2 * inputs.theta > 180 ? 1 : 0;

  const circleColor = result.isFailure ? 'var(--diagram-red)' : 'var(--diagram-blue)';
  const circleFill = result.isFailure ? 'var(--diagram-red-fill)' : 'var(--diagram-blue-fill)';

  return (
    <div className="relative w-full overflow-hidden">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto block select-none"
        role="img"
        aria-label={t(
          'モールの応力円とモール・クーロンの破壊包絡線',
          "Mohr's circle and Mohr–Coulomb failure envelope"
        )}
      >
        <defs>
          <DraftingDefs idPrefix={uid} />
          <clipPath id={clipId}>
            <rect x={padLeft} y={padTop} width={plotW} height={plotH} />
          </clipPath>
        </defs>

        {/* 背景グリッド */}
        <g stroke="currentColor" strokeOpacity="0.14" strokeWidth="1">
          {sigmaTicks.map((s) => (
            <line key={`gx-${s}`} x1={toX(s)} y1={padTop} x2={toX(s)} y2={height - padBottom} />
          ))}
          {tauTicks.map((t) => (
            <line key={`gy-${t}`} x1={padLeft} y1={toY(t)} x2={width - padRight} y2={toY(t)} />
          ))}
        </g>

        {/* 座標軸＋矢じり・短目盛り */}
        <line
          x1={padLeft}
          y1={originY}
          x2={width - padRight}
          y2={originY}
          stroke="currentColor"
          strokeOpacity="0.78"
          strokeWidth="1.5"
          markerEnd={`url(#${draftIds.axisArrow})`}
        />
        {originX >= padLeft && originX <= width - padRight && (
          <line
            x1={originX}
            y1={height - padBottom}
            x2={originX}
            y2={padTop}
            stroke="currentColor"
            strokeOpacity="0.78"
            strokeWidth="1.5"
            markerEnd={`url(#${draftIds.axisArrow})`}
          />
        )}
        <g stroke="currentColor" strokeOpacity="0.7" strokeWidth="1.2">
          {sigmaTicks.map((s) => (
            <line key={`tkx-${s}`} x1={toX(s)} y1={originY - 3.5} x2={toX(s)} y2={originY + 3.5} />
          ))}
          {originX >= padLeft &&
            originX <= width - padRight &&
            tauTicks
              .filter((tv) => tv !== 0)
              .map((tv) => (
                <line key={`tky-${tv}`} x1={originX - 3.5} y1={toY(tv)} x2={originX + 3.5} y2={toY(tv)} />
              ))}
        </g>

        {/* 軸タイトル（量 / 単位 表記） */}
        <text
          x={width - padRight}
          y={originY + 34}
          textAnchor="end"
          className="text-xs font-semibold fill-current"
          stroke="var(--diagram-halo)"
          strokeWidth="3.5"
          strokeLinejoin="round"
          paintOrder="stroke"
        >
          {inputs.useEffectiveStress
            ? t('σ′ / kPa [圧縮正]', 'σ′ / kPa [+Comp.]')
            : t('σ / kPa [圧縮正]', 'σ / kPa [+Comp.]')}
        </text>
        <text
          x={Math.max(padLeft + 6, originX + 8)}
          y={padTop + 14}
          textAnchor="start"
          className="text-xs font-semibold fill-current"
          stroke="var(--diagram-halo)"
          strokeWidth="3.5"
          strokeLinejoin="round"
          paintOrder="stroke"
        >
          τ / kPa
        </text>

        <g clipPath={`url(#${clipId})`}>
          {/* 破壊包絡線 */}
          <line
            x1={toX(envStartSigma)}
            y1={envY1}
            x2={toX(envEndSigma)}
            y2={envY2}
            stroke="var(--diagram-amber)"
            strokeWidth="2.4"
          />
          <line
            x1={toX(envStartSigma)}
            y1={envNegY1}
            x2={toX(envEndSigma)}
            y2={envNegY2}
            stroke="var(--diagram-amber)"
            strokeWidth="2"
            strokeDasharray="6 4"
            opacity="0.82"
          />

          {/* c 切片および φ 角度弧 */}
          {inputs.c > 0 && originX >= padLeft && originX <= width - padRight && (
            <>
              <circle cx={originX} cy={toY(inputs.c)} r="3.5" fill="var(--diagram-amber)" />
              <text
                x={originX - 7}
                y={toY(inputs.c) - 6}
                textAnchor="end"
                className="text-[11px] font-bold fill-[var(--diagram-amber)] font-num"
                stroke="var(--diagram-halo)"
                strokeWidth="3.5"
                strokeLinejoin="round"
                paintOrder="stroke"
              >
                {inputs.useEffectiveStress ? 'c′' : 'c'}={inputs.c}
              </text>
            </>
          )}
          {inputs.phi > 0 && originX >= padLeft && originX <= width - padRight && (
            <g>
              <line
                x1={originX}
                y1={toY(inputs.c)}
                x2={originX + 54}
                y2={toY(inputs.c)}
                stroke="var(--diagram-amber)"
                strokeOpacity="0.5"
                strokeWidth="1"
                strokeDasharray="3 3"
              />
              <path
                d={`M ${originX + 36} ${toY(inputs.c)} A 36 36 0 0 0 ${originX + 36 * Math.cos(phiRad)} ${toY(inputs.c) - 36 * Math.sin(phiRad)}`}
                fill="none"
                stroke="var(--diagram-amber)"
                strokeWidth="1.4"
              />
              <text
                x={originX + 42}
                y={toY(inputs.c) - Math.max(8, 36 * Math.sin(phiRad / 2) - 3)}
                className="text-[11px] font-semibold fill-[var(--diagram-amber)] font-num"
                stroke="var(--diagram-halo)"
                strokeWidth="3.5"
                strokeLinejoin="round"
                paintOrder="stroke"
              >
                {inputs.useEffectiveStress ? 'φ′' : 'φ'}={inputs.phi}°
              </text>
            </g>
          )}

          {/* 全応力円（有効応力モード時は破線比較） */}
          {inputs.useEffectiveStress && (
            <circle
              cx={totalCx}
              cy={originY}
              r={rPx}
              fill="none"
              stroke="var(--diagram-muted)"
              strokeWidth="2.2"
              strokeDasharray="6 4"
            />
          )}

          {/* アクティブなモール円 */}
          <circle
            cx={activeCx}
            cy={originY}
            r={rPx}
            fill={circleFill}
            stroke={circleColor}
            strokeWidth="2.8"
          />

          {/* 2θ 角度弧 */}
          {inputs.theta > 0 && rPx > 10 && (
            <path
              d={`M ${activeCx + arcRadius} ${originY} A ${arcRadius} ${arcRadius} 0 ${largeArcFlag} 0 ${arcEndX} ${arcEndY}`}
              fill="none"
              stroke="var(--diagram-teal)"
              strokeWidth="2.2"
            />
          )}

          <line
            x1={activeCx}
            y1={originY}
            x2={ptX}
            y2={ptY}
            stroke="var(--diagram-teal)"
            strokeWidth="2.2"
          />

          <line
            x1={ptX}
            y1={ptY}
            x2={ptX}
            y2={originY}
            stroke="var(--diagram-teal)"
            strokeWidth="1.6"
            strokeDasharray="3 3"
          />
        </g>

        {/* 目盛りラベル（円弧・縦線と重なっても明瞭に判読できるよう最前面＋背景同色フチ） */}
        <g className="text-xs fill-[var(--text-muted)] font-num">
          {sigmaTicks.map((s) => (
            <text
              key={`tx-${s}`}
              x={toX(s)}
              y={originY + 16}
              textAnchor="middle"
              stroke="var(--diagram-halo)"
              strokeWidth="4"
              strokeLinejoin="round"
              paintOrder="stroke"
            >
              {s}
            </text>
          ))}
          {tauTicks
            .filter((t) => t !== 0)
            .map((t) => (
              <text
                key={`ty-${t}`}
                x={Math.max(padLeft - 8, originX - 8)}
                y={toY(t) + 4}
                textAnchor="end"
                stroke="var(--diagram-halo)"
                strokeWidth="4"
                strokeLinejoin="round"
                paintOrder="stroke"
              >
                {t}
              </text>
            ))}
        </g>

        <g clipPath={`url(#${clipId})`}>
          <circle cx={activeCx} cy={originY} r="4" fill="currentColor" />
          <text
            x={activeCx}
            y={originY + 32}
            textAnchor="middle"
            className="text-xs font-bold fill-current"
            stroke="var(--diagram-halo)"
            strokeWidth="4"
            strokeLinejoin="round"
            paintOrder="stroke"
          >
            {inputs.useEffectiveStress ? 'C′' : 'C'}
          </text>

          {(() => {
            const s3X = toX(result.activeSigma3);
            const s1X = toX(result.activeSigma1);
            const s3PreferRight =
              s3X - padLeft < 28 ||
              (s3X > originX + 2 && s3X - originX < 30 && s1X - s3X > 56);
            const s3LabelX = s3PreferRight ? s3X + 7 : s3X - 7;
            const s3Anchor: 'start' | 'end' = s3PreferRight ? 'start' : 'end';
            const s1PreferLeft = width - padRight - s1X < 28;
            const s1LabelX = s1PreferLeft ? s1X - 7 : s1X + 7;
            const s1Anchor: 'start' | 'end' = s1PreferLeft ? 'end' : 'start';
            return (
              <>
                <circle cx={s3X} cy={originY} r="4" fill={circleColor} />
                <SvgMathText
                  x={s3LabelX}
                  y={originY - 12}
                  textAnchor={s3Anchor}
                  className="text-xs font-semibold fill-current"
                  stroke="var(--diagram-halo)"
                  strokeWidth="4"
                  strokeLinejoin="round"
                  paintOrder="stroke"
                  text={inputs.useEffectiveStress ? 'σ′_3' : 'σ_3'}
                />

                <circle cx={s1X} cy={originY} r="4" fill={circleColor} />
                <SvgMathText
                  x={s1LabelX}
                  y={originY - 12}
                  textAnchor={s1Anchor}
                  className="text-xs font-semibold fill-current"
                  stroke="var(--diagram-halo)"
                  strokeWidth="4"
                  strokeLinejoin="round"
                  paintOrder="stroke"
                  text={inputs.useEffectiveStress ? 'σ′_1' : 'σ_1'}
                />
              </>
            );
          })()}

          <circle cx={ptX} cy={ptY} r="5.5" fill="var(--diagram-teal)" stroke="var(--diagram-halo)" strokeWidth="1.5" />
          {(() => {
            const nearSigma1 =
              Math.abs(ptY - originY) < 18 && Math.abs(ptX - toX(result.activeSigma1)) < 54;
            const nearSigma3 =
              Math.abs(ptY - originY) < 18 && Math.abs(ptX - toX(result.activeSigma3)) < 54;
            const labelAnchorEnd = ptX > width - padRight - 84;
            const labelX = labelAnchorEnd ? ptX - 8 : ptX + 8;
            const labelY =
              nearSigma1 || nearSigma3
                ? originY - 30
                : ptY < padTop + 20
                  ? ptY + 16
                  : ptY - 8;
            return (
              <text
                x={labelX}
                y={labelY}
                textAnchor={labelAnchorEnd ? 'end' : 'start'}
                className="text-xs font-bold fill-[var(--diagram-teal)] font-num"
                stroke="var(--diagram-halo)"
                strokeWidth="3"
                paintOrder="stroke"
              >
                ({result.activeSigmaTheta}, {result.tauTheta})
              </text>
            );
          })()}

          {inputs.theta > 4 && rPx > 20 && (
            <text
              x={activeCx + (arcRadius + 14) * Math.cos(twoThetaRad / 2)}
              y={originY - (arcRadius + 14) * Math.sin(twoThetaRad / 2) + 4}
              textAnchor="middle"
              className="text-xs font-bold fill-[var(--diagram-teal)]"
              stroke="var(--diagram-halo)"
              strokeWidth="3"
              paintOrder="stroke"
            >
              2θ={2 * inputs.theta}°
            </text>
          )}
        </g>
      </svg>

      {/* 凡例 */}
      <div className="app-surface-subtle border-x-0 border-b-0 px-3 sm:px-4 py-1.5 sm:py-2 flex flex-wrap items-center gap-x-3 sm:gap-x-5 gap-y-1 text-[11px] sm:text-xs app-text-muted">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-0.5 w-4 bg-[var(--diagram-amber)] inline-block" aria-hidden="true" />
          <MathText
            text={
              inputs.useEffectiveStress
                ? t(
                    "破壊包絡線 ($\\tau_f = c' + \\sigma'\\tan\\phi'$)",
                    "Failure Envelope ($\\tau_f = c' + \\sigma'\\tan\\phi'$)"
                  )
                : t(
                    '破壊包絡線 ($\\tau_f = c + \\sigma\\tan\\phi$)',
                    'Failure Envelope ($\\tau_f = c + \\sigma\\tan\\phi$)'
                  )
            }
          />
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            className={`h-2.5 w-2.5 rounded-full border-2 inline-block ${
              result.isFailure
                ? 'border-[var(--diagram-red)] bg-[var(--diagram-red-fill)]'
                : 'border-[var(--diagram-blue)] bg-[var(--diagram-blue-fill)]'
            }`}
            aria-hidden="true"
          />
          {inputs.useEffectiveStress
            ? t('有効応力円 (実線)', 'Effective Stress Circle (Solid)')
            : t('全応力円 (実線)', 'Total Stress Circle (Solid)')}
        </span>
        {inputs.useEffectiveStress && (
          <span className="inline-flex items-center gap-1.5">
            <span className="h-0.5 w-4 border-t-2 border-dashed border-[var(--diagram-muted)] inline-block" aria-hidden="true" />
            {t('全応力円 (破線)', 'Total Stress Circle (Dashed)')}
          </span>
        )}
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[var(--diagram-teal)] inline-block" aria-hidden="true" />
          <MathText
            text={t(
              '任意角の応力点 ($2\\theta$ 回転)',
              'Stress Point ($2\\theta$ Rotation)'
            )}
          />
        </span>
      </div>
    </div>
  );
};

import React, { useId } from 'react';
import { type MohrInputs, type MohrResult } from '../utils/mohrPhysics';
import { useI18n } from '../utils/i18n';
import { MathText } from './MathText';
import { SvgMathText } from './svg/SvgMathText';
import { DraftingDefs } from './svg/DraftingDefs';
import { getDraftingIds } from './svg/draftingIds';

interface SoilElementSVGProps {
  inputs: MohrInputs;
  result: MohrResult;
}

export const SoilElementSVG: React.FC<SoilElementSVGProps> = ({ inputs, result }) => {
  const { t } = useI18n();
  const uid = useId();
  const draftIds = getDraftingIds(uid);
  const arrowBlueId = `${uid}-arrow-blue`;
  const arrowTealId = `${uid}-arrow-teal`;
  const s1Label = inputs.useEffectiveStress
    ? `σ′_1=${result.activeSigma1}`
    : `σ_1=${result.activeSigma1}`;
  const s3Label = inputs.useEffectiveStress
    ? `σ′_3=${result.activeSigma3}`
    : `σ_3=${result.activeSigma3}`;

  const thetaRad = (inputs.theta * Math.PI) / 180;
  const bisectorRad = thetaRad / 2;
  const labelDist = inputs.theta < 12 ? 48 : 42;
  const thetaLabelX = 130 + labelDist * Math.cos(bisectorRad);
  const thetaLabelY = 110 - labelDist * Math.sin(bisectorRad);

  return (
    <div className="app-surface rounded-sm overflow-hidden">
      <div className="app-surface-subtle border-x-0 border-t-0 px-4 py-2.5 flex items-center justify-between gap-2 flex-wrap">
        <span className="text-sm font-semibold">
          <MathText
            text={t(
              '実空間の微小土要素（傾き $\\theta$）',
              'Physical Soil Element (Plane Angle $\\theta$)'
            )}
          />
        </span>
        <span className="text-xs font-medium text-teal-800 dark:text-teal-300 bg-teal-500/15 px-2 py-0.5 rounded border border-teal-500/30 font-num">
          <MathText
            text={t(
              `$\\theta = ${inputs.theta}^\\circ$ ⇔ 円上 $2\\theta = ${2 * inputs.theta}^\\circ$`,
              `$\\theta = ${inputs.theta}^\\circ$ ⇔ Circle $2\\theta = ${2 * inputs.theta}^\\circ$`
            )}
          />
        </span>
      </div>

      <div className="p-3 flex flex-col items-center">
        <svg
          viewBox="-16 0 292 220"
          className="w-full max-w-[292px] h-auto select-none"
          role="img"
          aria-label={t(
            '微小土要素とせん断面の角度θの対応図',
            'Infinitesimal soil element showing plane inclination angle theta'
          )}
        >
          <defs>
            <DraftingDefs idPrefix={uid} />
            <marker
              id={arrowBlueId}
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--diagram-blue)" />
            </marker>
            <marker
              id={arrowTealId}
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--diagram-teal)" />
            </marker>
          </defs>

          <rect
            x="80"
            y="60"
            width="100"
            height="100"
            fill={`url(#${draftIds.soilDots})`}
            stroke="currentColor"
            strokeOpacity="0.82"
            strokeWidth="2"
          />

          <line
            x1="130"
            y1="24"
            x2="130"
            y2="54"
            stroke="var(--diagram-blue)"
            strokeWidth="2.5"
            markerEnd={`url(#${arrowBlueId})`}
          />
          <line
            x1="130"
            y1="196"
            x2="130"
            y2="166"
            stroke="var(--diagram-blue)"
            strokeWidth="2.5"
            markerEnd={`url(#${arrowBlueId})`}
          />
          <SvgMathText
            x="130"
            y="16"
            textAnchor="middle"
            className="text-xs font-bold fill-[var(--diagram-blue)] font-num"
            text={`${s1Label} kPa`}
          />

          <line
            x1="36"
            y1="110"
            x2="74"
            y2="110"
            stroke="var(--diagram-blue)"
            strokeWidth="2.5"
            markerEnd={`url(#${arrowBlueId})`}
          />
          <line
            x1="224"
            y1="110"
            x2="186"
            y2="110"
            stroke="var(--diagram-blue)"
            strokeWidth="2.5"
            markerEnd={`url(#${arrowBlueId})`}
          />
          <SvgMathText
            x="34"
            y="94"
            textAnchor="middle"
            paintOrder="stroke"
            stroke="var(--diagram-halo)"
            strokeWidth="3.5"
            className="text-[11px] font-bold fill-[var(--diagram-blue)] font-num"
            text={`${s3Label} kPa`}
          />

          <line
            x1="80"
            y1="110"
            x2="180"
            y2="110"
            stroke="currentColor"
            strokeOpacity="0.45"
            strokeWidth="1"
            strokeDasharray="3 3"
          />

          <g transform={`rotate(${-inputs.theta} 130 110)`}>
            <line x1="82" y1="110" x2="178" y2="110" stroke="var(--diagram-teal)" strokeWidth="2.5" />
            {/* Shear stress τ using JIS harpoon half-arrow */}
            <line
              x1="108"
              y1="103"
              x2="152"
              y2="103"
              stroke="var(--diagram-teal)"
              strokeWidth="2"
              markerEnd={`url(#${draftIds.harpoonTeal})`}
            />
            <line
              x1="130"
              y1="76"
              x2="130"
              y2="106"
              stroke="var(--diagram-teal)"
              strokeWidth="2"
              markerEnd={`url(#${arrowTealId})`}
            />
          </g>

          {inputs.theta > 0 && (
            <path
              d={`M 162 110 A 32 32 0 0 0 ${130 + 32 * Math.cos(thetaRad)} ${110 - 32 * Math.sin(thetaRad)}`}
              fill="none"
              stroke="var(--diagram-teal)"
              strokeWidth="1.5"
            />
          )}
          <text
            x={thetaLabelX}
            y={thetaLabelY + 4}
            textAnchor="start"
            className="text-xs font-bold fill-[var(--diagram-teal)] font-num"
            stroke="var(--diagram-halo)"
            strokeWidth="3.5"
            strokeLinejoin="round"
            paintOrder="stroke"
          >
            θ={inputs.theta}°
          </text>
        </svg>

        <div className="app-surface-subtle mt-1 grid grid-cols-2 gap-2 w-full text-xs rounded-lg p-2.5">
          <div>
            <span className="app-text-muted">{t('垂直応力:', 'Normal Stress:')}</span>{' '}
            <span className="font-bold text-teal-700 dark:text-teal-300 font-num">
              {result.activeSigmaTheta} kPa
            </span>
          </div>
          <div>
            <span className="app-text-muted">{t('せん断応力:', 'Shear Stress:')}</span>{' '}
            <span className="font-bold text-teal-700 dark:text-teal-300 font-num">
              {result.tauTheta} kPa
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

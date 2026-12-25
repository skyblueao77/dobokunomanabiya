import React from 'react';
import { round2, round3, type SpringSystemResult, type SpringTopology } from '../../../utils/matrixFemPhysics';
import { useI18n } from '../../../utils/i18n';
import { SvgMathText } from '../../svg/SvgMathText';

interface SpringModelViewProps {
  springTopology: SpringTopology;
  springRes: SpringSystemResult;
}

export const SpringModelView: React.FC<SpringModelViewProps> = ({
  springTopology,
  springRes,
}) => {
  const { t } = useI18n();

  return (
    <svg
      viewBox="0 0 640 245"
      className="w-full h-auto"
      role="img"
      aria-label={t('1次元ばね系モデルと節点変位・反力の図解', '1D spring stiffness assembly and nodal displacements diagram')}
    >
      <SvgMathText
        x={320}
        y={24}
        textAnchor="middle"
        fontSize="12"
        fontWeight="700"
        fill="var(--text-primary)"
        text={t('1次元ばね系モデル (u_1 = 0 固定, u_2, u_3 自由)', '1D Spring System (Node 1 Fixed u_1 = 0)')}
      />
      {/* Fixed wall at x=92 */}
      <line x1="92" y1="68" x2="92" y2="164" stroke="var(--text-primary)" strokeWidth="5" />
      {/* Spring 1 (92 -> 282) */}
      <polyline
        points="92,116 120,116 132,102 152,130 172,102 192,130 212,102 232,130 244,116 282,116"
        fill="none"
        stroke="var(--diagram-blue)"
        strokeWidth="2.8"
      />
      {/* Spring 2 (282 -> 472) */}
      <polyline
        points="282,116 310,116 322,102 342,130 362,102 382,130 402,102 422,130 434,116 472,116"
        fill="none"
        stroke="var(--diagram-emerald)"
        strokeWidth="2.8"
      />
      {/* Optional Spring 3 (parallel 1-3 along bottom) */}
      {springTopology === 'parallel-series-3' && (
        <>
          <path
            d="M 92,150 H 210 L 222,138 L 242,162 L 262,138 L 282,162 L 302,138 L 322,162 L 334,150 H 472 V 116"
            fill="none"
            stroke="var(--diagram-amber)"
            strokeWidth="2.4"
          />
          <SvgMathText
            x={282}
            y={180}
            textAnchor="middle"
            fontSize="11"
            fontWeight="700"
            fill="var(--diagram-amber)"
            text={`k_3 = ${springRes.k3} kN/m (N_3=${round2(springRes.elementForces[2]?.force ?? 0)} kN)`}
          />
        </>
      )}
      {/* Nodes */}
      <circle cx="92" cy="116" r="6" fill="var(--surface-card)" stroke="var(--text-primary)" strokeWidth="2.4" />
      <circle cx="282" cy="116" r="6" fill="var(--surface-card)" stroke="var(--diagram-blue)" strokeWidth="2.4" />
      <circle cx="472" cy="116" r="6" fill="var(--surface-card)" stroke="var(--diagram-emerald)" strokeWidth="2.4" />

      <SvgMathText x={187} y={88} textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--diagram-blue)" text={`k_1 = ${springRes.k1} kN/m`} />
      <SvgMathText x={377} y={88} textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--diagram-emerald)" text={`k_2 = ${springRes.k2} kN/m`} />

      <SvgMathText x={92} y={56} textAnchor="middle" fontSize="10.5" fontWeight="700" fill="var(--text-muted)" text={`R_1=${round2(springRes.reactionR1)} kN`} />
      <SvgMathText x={282} y={56} textAnchor="middle" fontSize="10.5" fontWeight="700" fill="var(--diagram-blue)" text={`F_2=${springRes.f2} kN, u_2=${round3(springRes.displacements[1])} m`} />
      <SvgMathText x={472} y={56} textAnchor="middle" fontSize="10.5" fontWeight="700" fill="var(--diagram-emerald)" text={`F_3=${springRes.f3} kN, u_3=${round3(springRes.displacements[2])} m`} />

      <rect x="44" y="202" width="552" height="28" rx="6" fill="var(--surface-card)" stroke="var(--border-subtle)" />
      <SvgMathText
        x={320}
        y={220}
        textAnchor="middle"
        fontSize="11"
        fontWeight="700"
        fill="var(--text-primary)"
        text={`N_1 = ${round2(springRes.elementForces[0].force)} kN  |  N_2 = ${round2(springRes.elementForces[1].force)} kN  |  ΣF = ${round2(springRes.equilibriumResidual)} kN`}
      />
    </svg>
  );
};

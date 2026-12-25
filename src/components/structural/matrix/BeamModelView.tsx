import React from 'react';
import {
  clampNum,
  round2,
  type Beam2ElResult,
  type Beam2ElSupport,
} from '../../../utils/matrixFemPhysics';
import { useI18n } from '../../../utils/i18n';
import { SvgMathText } from '../../svg/SvgMathText';

interface BeamModelViewProps {
  beamSupport: Beam2ElSupport;
  beamRes: Beam2ElResult;
  arrowRedId: string;
}

export const BeamModelView: React.FC<BeamModelViewProps> = ({
  beamSupport,
  beamRes,
  arrowRedId,
}) => {
  const { t } = useI18n();

  // Beam 2-element SVG mapping (viewBox 0 0 640 270)
  const bxL = 74;
  const bxR = 566;
  const bwPx = bxR - bxL;
  const byBeam = 112;
  const bxOf = (xm: number) => bxL + (xm / beamRes.span) * bwPx;
  const maxBeamV = Math.max(0.5, ...beamRes.samples.map((s) => Math.abs(s.vMm)));
  const bScalePx = 56 / maxBeamV;
  const beamDefPath = beamRes.samples
    .map((s, idx) => `${idx === 0 ? 'M' : 'L'} ${bxOf(s.x).toFixed(1)} ${(byBeam + s.vMm * bScalePx).toFixed(1)}`)
    .join(' ');

  return (
    <svg
      viewBox="0 0 640 270"
      className="w-full h-auto"
      role="img"
      aria-label={t('2要素オイラー・ベルヌーイ梁のHermiteたわみ曲線と厳密解との比較図', '2-element Euler-Bernoulli beam Hermite deflection vs analytical check')}
    >
      <defs>
        <marker id={arrowRedId} markerWidth="7" markerHeight="7" refX="3.5" refY="3.5" orient="auto">
          <path d="M 0 1 L 7 3.5 L 0 6 z" fill="var(--diagram-red)" />
        </marker>
      </defs>

      <SvgMathText
        x={320}
        y={22}
        textAnchor="middle"
        fontSize="12"
        fontWeight="700"
        fill="var(--text-primary)"
        text={t('2要素 Hermite 梁要素のたわみ曲線 (要素数2で集中荷重解に厳密一致)', '2-Element Hermite Beam Deflection (Exact Agreement for Point Load)')}
      />

      {/* Baseline */}
      <line x1={bxL} y1={byBeam} x2={bxR} y2={byBeam} stroke="var(--diagram-muted)" strokeWidth="2" strokeDasharray="5 4" />

      {/* Supports */}
      {beamSupport === 'propped-cantilever' ? (
        <line x1={bxL} y1={byBeam - 22} x2={bxL} y2={byBeam + 22} stroke="var(--text-primary)" strokeWidth="4" />
      ) : (
        <polygon points={`${bxL},${byBeam + 2} ${bxL - 9},${byBeam + 16} ${bxL + 9},${byBeam + 16}`} fill="none" stroke="var(--text-primary)" strokeWidth="1.8" />
      )}
      <polygon points={`${bxR},${byBeam + 2} ${bxR - 9},${byBeam + 16} ${bxR + 9},${byBeam + 16}`} fill="none" stroke="var(--text-primary)" strokeWidth="1.8" />

      {/* Deflection curve */}
      <path d={beamDefPath} fill="none" stroke="var(--diagram-blue)" strokeWidth="3.2" />

      {/* Midspan load P */}
      <line
        x1={320}
        y1={byBeam - 40}
        x2={320}
        y2={byBeam - 5}
        stroke="var(--diagram-red)"
        strokeWidth="2.5"
        markerEnd={`url(#${arrowRedId})`}
      />
      <SvgMathText x={320} y={56} textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--diagram-red)" text={`P = ${beamRes.pointLoad} kN (Node 2)`} />

      <circle cx={320} cy={byBeam + beamRes.midspanDeflectionMm * bScalePx} r="5" fill="var(--diagram-emerald)" />
      <SvgMathText
        x={320}
        y={clampNum(byBeam + beamRes.midspanDeflectionMm * bScalePx + 22, 136, 214)}
        textAnchor="middle"
        fontSize="11"
        fontWeight="700"
        fill="var(--diagram-emerald)"
        text={`v_2(FEM) = ${round2(beamRes.midspanDeflectionMm)} mm  vs  Exact = ${round2(beamRes.analyticalDeflectionMm)} mm`}
      />

      <SvgMathText x={bxL} y={byBeam + 38} textAnchor="middle" fontSize="10" fill="var(--text-muted)" text={`R_A=${round2(beamRes.reactionA_kN)} kN`} />
      <SvgMathText x={bxR} y={byBeam + 38} textAnchor="middle" fontSize="10" fill="var(--text-muted)" text={`R_B=${round2(beamRes.reactionB_kN)} kN`} />

      <rect x="44" y="232" width="552" height="26" rx="5" fill="var(--surface-card)" stroke="var(--border-subtle)" />
      <SvgMathText
        x={320}
        y={249}
        textAnchor="middle"
        fontSize="10.5"
        fontWeight="700"
        fill="var(--text-primary)"
        text={`L_e = ${round2(beamRes.elementLength)} m | θ_1=${round2(beamRes.displacementsMmMrad[1])} mrad, θ_3=${round2(beamRes.displacementsMmMrad[5])} mrad, M_A=${round2(beamRes.momentA_kNm)} kN·m`}
      />
    </svg>
  );
};

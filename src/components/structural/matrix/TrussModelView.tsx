import React from 'react';
import { clampNum, round2, round3, type Truss2DResult } from '../../../utils/matrixFemPhysics';
import { useI18n } from '../../../utils/i18n';
import { SvgMathText } from '../../svg/SvgMathText';

interface TrussModelViewProps {
  trussRes: Truss2DResult;
}

export const TrussModelView: React.FC<TrussModelViewProps> = ({ trussRes }) => {
  const { t } = useI18n();

  // Truss SVG mapping (viewBox 0 0 640 280)
  const txSpan = 448;
  const tyBot = 210;
  const tScale = Math.min(txSpan / trussRes.spanX, 130 / trussRes.heightY);
  const tx1 = 320 - (trussRes.spanX * tScale) / 2;
  const tx2 = 320 + (trussRes.spanX * tScale) / 2;
  const tx3 = tx1 + trussRes.node3X * tScale;
  const ty3 = tyBot - trussRes.heightY * tScale;
  // Exaggerated deformed apex (clamped for visual clarity)
  const tDispScale = 1.6;
  const tx3Def = clampNum(tx3 + trussRes.u3Mm * tDispScale, 80, 560);
  const ty3Def = clampNum(ty3 - trussRes.v3Mm * tDispScale, 36, 224);

  return (
    <svg
      viewBox="0 0 640 280"
      className="w-full h-auto"
      role="img"
      aria-label={t('2次元2部材トラスの変形と部材軸力（引張正・圧縮負）の図解', '2D 2-bar truss deformation and axial forces diagram')}
    >
      <SvgMathText
        x={320}
        y={22}
        textAnchor="middle"
        fontSize="12"
        fontWeight="700"
        fill="var(--text-primary)"
        text={t('2次元トラス直接剛性法：実線=変形後 (拡大) / 破線=初期形状', '2D Truss Direct Stiffness: Solid = Deformed (Scaled) / Dashed = Undeformed')}
      />

      {/* Undeformed dashed truss */}
      <line x1={tx1} y1={tyBot} x2={tx3} y2={ty3} stroke="var(--diagram-muted)" strokeWidth="2" strokeDasharray="5 4" />
      <line x1={tx2} y1={tyBot} x2={tx3} y2={ty3} stroke="var(--diagram-muted)" strokeWidth="2" strokeDasharray="5 4" />

      {/* Deformed truss colored by tension (blue) vs compression (red) */}
      <line
        x1={tx1}
        y1={tyBot}
        x2={tx3Def}
        y2={ty3Def}
        stroke={trussRes.members[0].axialForce >= 0 ? 'var(--diagram-blue)' : 'var(--diagram-red)'}
        strokeWidth="4"
      />
      <line
        x1={tx2}
        y1={tyBot}
        x2={tx3Def}
        y2={ty3Def}
        stroke={trussRes.members[1].axialForce >= 0 ? 'var(--diagram-blue)' : 'var(--diagram-red)'}
        strokeWidth="4"
      />

      {/* Supports */}
      <polygon points={`${tx1},${tyBot + 2} ${tx1 - 10},${tyBot + 16} ${tx1 + 10},${tyBot + 16}`} fill="none" stroke="var(--text-primary)" strokeWidth="1.8" />
      <polygon points={`${tx2},${tyBot + 2} ${tx2 - 10},${tyBot + 16} ${tx2 + 10},${tyBot + 16}`} fill="none" stroke="var(--text-primary)" strokeWidth="1.8" />
      <circle cx={tx3Def} cy={ty3Def} r="5.5" fill="var(--surface-card)" stroke="var(--text-primary)" strokeWidth="2.2" />

      <SvgMathText
        x={clampNum((tx1 + tx3) / 2 - 42, 74, 240)}
        y={clampNum((tyBot + ty3) / 2, 70, 185)}
        textAnchor="end"
        fontSize="11"
        fontWeight="700"
        fill={trussRes.members[0].axialForce >= 0 ? 'var(--diagram-blue)' : 'var(--diagram-red)'}
        text={`N_1=${round2(trussRes.members[0].axialForce)} kN`}
      />
      <SvgMathText
        x={clampNum((tx2 + tx3) / 2 + 42, 400, 566)}
        y={clampNum((tyBot + ty3) / 2, 70, 185)}
        fontSize="11"
        fontWeight="700"
        fill={trussRes.members[1].axialForce >= 0 ? 'var(--diagram-blue)' : 'var(--diagram-red)'}
        text={`N_2=${round2(trussRes.members[1].axialForce)} kN`}
      />

      <SvgMathText
        x={clampNum(tx3Def, 140, 500)}
        y={clampNum(ty3Def - 16, 40, 120)}
        textAnchor="middle"
        fontSize="10.5"
        fontWeight="700"
        fill="var(--text-primary)"
        text={`(u_3, v_3) = (${round3(trussRes.u3Mm)}, ${round3(trussRes.v3Mm)}) mm`}
      />

      <SvgMathText x={tx1} y={tyBot + 32} textAnchor="middle" fontSize="10" fill="var(--text-muted)" text={`R_1=(${round2(trussRes.reactions.r1x)}, ${round2(trussRes.reactions.r1y)})`} />
      <SvgMathText x={tx2} y={tyBot + 32} textAnchor="middle" fontSize="10" fill="var(--text-muted)" text={`R_2=(${round2(trussRes.reactions.r2x)}, ${round2(trussRes.reactions.r2y)})`} />

      <rect x="44" y="246" width="552" height="24" rx="5" fill="var(--surface-card)" stroke="var(--border-subtle)" />
      <SvgMathText
        x={320}
        y={262}
        textAnchor="middle"
        fontSize="10.5"
        fontWeight="700"
        fill="var(--diagram-emerald)"
        text={`θ_1=${round2(trussRes.members[0].angleDeg)}°, θ_2=${round2(trussRes.members[1].angleDeg)}° | ΣFx=${round2(trussRes.residualFx)}, ΣFy=${round2(trussRes.residualFy)} kN`}
      />
    </svg>
  );
};

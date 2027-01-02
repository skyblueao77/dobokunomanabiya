import React from 'react';
import type { SubjectThemeKey } from '../data/subjectCatalog';

interface UnitPreviewGraphicProps {
  previewKind: string;
  themeKey: SubjectThemeKey;
}

/**
 * カード上部に表示する超軽量・アクセシブルな力学/数理概念ミニ図解（CSS変数でテーマ追従）。
 */
export const UnitPreviewGraphic: React.FC<UnitPreviewGraphicProps> = ({
  previewKind,
  themeKey,
}) => {
  const renderArtwork = () => {
    switch (previewKind) {
      case 'beam-sfd-bmd':
        return (
          <>
            <line x1="22" y1="16" x2="178" y2="16" stroke="currentColor" strokeWidth="2.8" />
            <polygon points="22,18 16,26 28,26" fill="none" stroke="currentColor" strokeWidth="1.9" />
            <circle cx="178" cy="22" r="4.2" fill="none" stroke="currentColor" strokeWidth="1.9" />
            <line x1="100" y1="4" x2="100" y2="14" stroke="var(--diagram-red)" strokeWidth="2.4" />
            <polygon points="100,15 96.5,9.5 103.5,9.5" fill="var(--diagram-red)" />
            <path d="M 22,34 Q 100,56 178,34 Z" fill="var(--subj-accent)" fillOpacity="0.28" stroke="var(--subj-accent)" strokeWidth="2.2" />
          </>
        );
      case 'cantilever-beam':
        return (
          <>
            <line x1="26" y1="8" x2="26" y2="48" stroke="currentColor" strokeWidth="3.4" />
            <line x1="26" y1="22" x2="174" y2="22" stroke="currentColor" strokeWidth="1.8" strokeDasharray="3 3" opacity="0.72" />
            <path d="M 26,22 Q 100,23 174,42" fill="none" stroke="var(--subj-accent)" strokeWidth="2.8" />
            <line x1="174" y1="6" x2="174" y2="20" stroke="var(--diagram-red)" strokeWidth="2.4" />
            <polygon points="174,21 170.5,15.5 177.5,15.5" fill="var(--diagram-red)" />
            <path d="M 26,10 L 174,22 L 26,22 Z" fill="var(--subj-accent)" fillOpacity="0.26" stroke="var(--subj-accent)" strokeWidth="1.5" />
          </>
        );
      case 'structural-energy-influence':
        return (
          <>
            <line x1="20" y1="36" x2="180" y2="36" stroke="currentColor" strokeWidth="1.8" opacity="0.8" />
            <polygon points="20,36 78,12 180,36" fill="var(--subj-accent)" fillOpacity="0.28" stroke="var(--subj-accent)" strokeWidth="2.4" />
            <line x1="78" y1="6" x2="78" y2="36" stroke="var(--diagram-red)" strokeWidth="2" strokeDasharray="3 2" />
            <circle cx="78" cy="12" r="3.6" fill="var(--subj-text)" />
          </>
        );
      case 'matrix-structural-analysis':
        return (
          <>
            <polygon points="36,42 100,14 164,42" fill="none" stroke="currentColor" strokeWidth="2.2" opacity="0.75" />
            <polygon points="36,42 114,20 164,42" fill="none" stroke="var(--subj-accent)" strokeWidth="2.6" strokeDasharray="4 2" />
            <circle cx="36" cy="42" r="3.5" fill="currentColor" />
            <circle cx="164" cy="42" r="3.5" fill="currentColor" />
            <circle cx="100" cy="14" r="3.2" fill="var(--subj-text)" />
            <circle cx="114" cy="20" r="3.8" fill="var(--diagram-red)" />
          </>
        );
      case 'finite-element-method':
        return (
          <>
            <polygon points="28,12 100,12 28,44" fill="var(--diagram-red)" fillOpacity="0.34" stroke="currentColor" strokeWidth="1.8" />
            <polygon points="100,12 100,44 28,44" fill="var(--subj-accent)" fillOpacity="0.3" stroke="currentColor" strokeWidth="1.8" />
            <polygon points="100,12 172,12 100,44" fill="var(--subj-accent)" fillOpacity="0.24" stroke="currentColor" strokeWidth="1.8" />
            <polygon points="172,12 172,44 100,44" fill="var(--diagram-blue)" fillOpacity="0.24" stroke="currentColor" strokeWidth="1.8" />
          </>
        );
      case 'indeterminate-structures':
        return (
          <>
            <line x1="22" y1="6" x2="22" y2="32" stroke="currentColor" strokeWidth="3.2" />
            <line x1="22" y1="18" x2="178" y2="18" stroke="currentColor" strokeWidth="2.4" />
            <polygon points="100,19 94,28 106,28" fill="none" stroke="currentColor" strokeWidth="1.7" />
            <polygon points="176,19 170,28 182,28" fill="none" stroke="currentColor" strokeWidth="1.7" />
            <path d="M 22,28 Q 62,54 100,26 Q 140,52 178,38" fill="none" stroke="var(--subj-accent)" strokeWidth="2.4" />
            <line x1="22" y1="38" x2="178" y2="38" stroke="currentColor" strokeWidth="1" strokeDasharray="3 2" opacity="0.55" />
          </>
        );
      case 'bernoulli-momentum':
        return (
          <>
            <line x1="20" y1="10" x2="180" y2="16" stroke="var(--diagram-emerald)" strokeWidth="1.8" strokeDasharray="4 2" />
            <path d="M 20,18 L 68,18 Q 92,28 112,28 L 180,22" fill="none" stroke="var(--diagram-blue)" strokeWidth="2" />
            <polygon points="20,30 70,30 92,36 112,36 134,30 180,30 180,46 134,46 112,42 92,42 70,46 20,46" fill="var(--subj-accent)" fillOpacity="0.26" stroke="currentColor" strokeWidth="1.8" />
          </>
        );
      case 'fluid-equations-laminar':
        return (
          <>
            <line x1="22" y1="12" x2="178" y2="12" stroke="currentColor" strokeWidth="2.6" />
            <line x1="22" y1="44" x2="178" y2="44" stroke="currentColor" strokeWidth="2.6" />
            <line x1="56" y1="12" x2="56" y2="44" stroke="var(--diagram-muted)" strokeWidth="1.6" strokeDasharray="3 2" />
            <path d="M 56,12 Q 168,28 56,44 Z" fill="var(--subj-accent)" fillOpacity="0.28" stroke="var(--subj-accent)" strokeWidth="2.4" />
            <line x1="56" y1="28" x2="110" y2="28" stroke="var(--subj-text)" strokeWidth="2" />
          </>
        );
      case 'turbulence-pipe-loss':
        return (
          <>
            <line x1="24" y1="44" x2="178" y2="44" stroke="currentColor" strokeWidth="1.9" opacity="0.82" />
            <line x1="28" y1="8" x2="28" y2="46" stroke="currentColor" strokeWidth="1.9" opacity="0.82" />
            <line x1="34" y1="12" x2="58" y2="40" stroke="var(--diagram-teal)" strokeWidth="2.4" />
            <path d="M 68,26 Q 112,34 176,36" fill="none" stroke="var(--subj-accent)" strokeWidth="2.6" />
            <path d="M 68,14 Q 112,20 176,22" fill="none" stroke="var(--subj-accent)" strokeWidth="1.9" opacity="0.75" />
            <circle cx="118" cy="31" r="3.8" fill="var(--diagram-red)" />
          </>
        );
      case 'open-channel-flow':
        return (
          <>
            <polyline points="28,12 52,44 148,44 172,12" fill="none" stroke="currentColor" strokeWidth="2.6" />
            <polygon points="39,26 161,26 148,44 52,44" fill="var(--subj-accent)" fillOpacity="0.3" />
            <line x1="39" y1="26" x2="161" y2="26" stroke="var(--subj-accent)" strokeWidth="2.5" />
            <path d="M 80,35 H 118 M 114,32 L 120,35 L 114,38" fill="none" stroke="var(--subj-text)" strokeWidth="2" />
          </>
        );
      case 'compound-channel-roughness':
        return (
          <>
            <polyline points="20,16 20,28 68,28 68,46 132,46 132,28 180,28 180,16" fill="none" stroke="currentColor" strokeWidth="2.6" />
            <rect x="21" y="18" width="46" height="10" fill="var(--diagram-teal)" fillOpacity="0.3" />
            <rect x="133" y="18" width="46" height="10" fill="var(--diagram-teal)" fillOpacity="0.3" />
            <rect x="69" y="18" width="62" height="28" fill="var(--subj-accent)" fillOpacity="0.32" />
            <line x1="68" y1="18" x2="68" y2="28" stroke="var(--diagram-amber)" strokeWidth="1.9" strokeDasharray="2 2" />
            <line x1="132" y1="18" x2="132" y2="28" stroke="var(--diagram-amber)" strokeWidth="1.9" strokeDasharray="2 2" />
          </>
        );
      case 'specific-energy-jump':
        return (
          <>
            <polyline points="18,46 182,46" stroke="currentColor" strokeWidth="2.4" />
            <path d="M 20,36 L 78,36 Q 92,36 102,22 L 180,22 L 180,46 L 20,46 Z" fill="var(--subj-accent)" fillOpacity="0.28" />
            <path d="M 20,36 L 78,36 Q 92,36 102,22 L 180,22" fill="none" stroke="var(--subj-accent)" strokeWidth="2.5" />
            <circle cx="92" cy="28" r="5.2" fill="none" stroke="var(--subj-text)" strokeWidth="1.8" strokeDasharray="4 2" />
          </>
        );
      case 'gradually-varied-flow':
        return (
          <>
            <line x1="20" y1="38" x2="180" y2="48" stroke="currentColor" strokeWidth="2.5" />
            <line x1="20" y1="22" x2="180" y2="32" stroke="var(--diagram-teal)" strokeWidth="1.7" strokeDasharray="4 3" />
            <line x1="20" y1="30" x2="180" y2="40" stroke="var(--diagram-red)" strokeWidth="1.7" strokeDasharray="2 2" />
            <path d="M 20,21 Q 112,24 180,14 L 180,48 L 20,38 Z" fill="var(--subj-accent)" fillOpacity="0.28" />
            <path d="M 20,21 Q 112,24 180,14" fill="none" stroke="var(--subj-accent)" strokeWidth="2.6" />
          </>
        );
      case 'mohr-circle':
        return (
          <>
            <line x1="20" y1="36" x2="184" y2="36" stroke="currentColor" strokeWidth="1.8" opacity="0.82" />
            <line x1="42" y1="8" x2="42" y2="50" stroke="currentColor" strokeWidth="1.8" opacity="0.82" />
            <circle cx="112" cy="36" r="18" fill="var(--subj-accent)" fillOpacity="0.24" stroke="var(--subj-accent)" strokeWidth="2.5" />
            <line x1="34" y1="31" x2="170" y2="10" stroke="var(--diagram-red)" strokeWidth="2.3" />
            <circle cx="122" cy="21" r="3.4" fill="var(--subj-text)" />
          </>
        );
      case 'rankine-earth-pressure':
        return (
          <>
            <polygon points="44,10 60,10 64,48 44,48" fill="currentColor" fillOpacity="0.28" stroke="currentColor" strokeWidth="2.2" />
            <line x1="60" y1="16" x2="180" y2="16" stroke="currentColor" strokeWidth="1.9" />
            <polygon points="62,16 122,48 64,48" fill="var(--subj-accent)" fillOpacity="0.3" stroke="var(--subj-accent)" strokeWidth="2.3" />
            <line x1="88" y1="36" x2="66" y2="36" stroke="var(--subj-text)" strokeWidth="2.2" />
            <polygon points="64,36 70,32.5 70,39.5" fill="var(--subj-text)" />
          </>
        );
      case 'geomechanics-continuum':
        return (
          <>
            <rect x="34" y="14" width="28" height="28" rx="2" fill="var(--subj-accent)" fillOpacity="0.26" stroke="var(--subj-accent)" strokeWidth="2.2" />
            <line x1="48" y1="4" x2="48" y2="13" stroke="var(--subj-text)" strokeWidth="2" />
            <line x1="128" y1="12" x2="128" y2="20" stroke="var(--diagram-red)" strokeWidth="2.4" />
            <path d="M 102,22 C 102,48 154,48 154,22" fill="var(--subj-accent)" fillOpacity="0.24" stroke="var(--subj-accent)" strokeWidth="2.2" />
            <path d="M 114,22 C 114,38 142,38 142,22" fill="none" stroke="var(--subj-text)" strokeWidth="1.8" strokeDasharray="3 2" />
          </>
        );
      case 'soil-strain-shear':
        return (
          <>
            <polygon points="36,16 66,16 74,42 44,42" fill="var(--subj-accent)" fillOpacity="0.26" stroke="var(--subj-accent)" strokeWidth="2.3" />
            <polyline points="104,44 180,44" stroke="currentColor" strokeWidth="1.8" opacity="0.82" />
            <polyline points="104,10 104,44" stroke="currentColor" strokeWidth="1.8" opacity="0.82" />
            <path d="M 104,44 Q 124,14 148,22 T 178,24" fill="none" stroke="var(--subj-accent)" strokeWidth="2.6" />
          </>
        );
      case 'soil-consolidation':
        return (
          <>
            <rect x="20" y="10" width="66" height="36" fill="var(--diagram-blue-fill)" stroke="currentColor" strokeWidth="1.8" />
            <line x1="20" y1="10" x2="86" y2="10" stroke="var(--diagram-amber)" strokeWidth="2.6" />
            <line x1="20" y1="46" x2="86" y2="46" stroke="var(--diagram-amber)" strokeWidth="2.6" />
            <path d="M 20,10 Q 74,28 20,46" fill="none" stroke="var(--diagram-muted)" strokeWidth="1.4" strokeDasharray="3 2" opacity="0.7" />
            <path d="M 20,10 Q 54,28 20,46" fill="var(--subj-accent)" fillOpacity="0.22" stroke="var(--subj-accent)" strokeWidth="2.3" />
            <polyline points="106,12 106,46 180,46" fill="none" stroke="currentColor" strokeWidth="1.8" opacity="0.82" />
            <path d="M 106,12 Q 134,14 150,31 T 180,43" fill="none" stroke="var(--diagram-blue)" strokeWidth="2.4" />
            <circle cx="144" cy="26" r="3.2" fill="var(--diagram-red)" />
          </>
        );
      case 'lp-optimization':
        return (
          <>
            <line x1="30" y1="46" x2="176" y2="46" stroke="currentColor" strokeWidth="1.8" opacity="0.82" />
            <line x1="44" y1="8" x2="44" y2="50" stroke="currentColor" strokeWidth="1.8" opacity="0.82" />
            <polygon points="44,46 44,18 96,14 134,32 122,46" fill="var(--subj-accent)" fillOpacity="0.28" stroke="var(--subj-accent)" strokeWidth="2.3" />
            <line x1="76" y1="8" x2="152" y2="42" stroke="var(--diagram-red)" strokeWidth="2" strokeDasharray="4 3" />
            <circle cx="96" cy="14" r="3.6" fill="var(--subj-text)" />
          </>
        );
      case 'nlp-optimization':
        return (
          <>
            <ellipse cx="110" cy="28" rx="56" ry="20" fill="none" stroke="var(--subj-accent)" strokeWidth="1.9" opacity="0.68" />
            <ellipse cx="110" cy="28" rx="34" ry="12" fill="var(--subj-accent)" fillOpacity="0.22" stroke="var(--subj-accent)" strokeWidth="2.1" />
            <polyline points="56,36 86,20 108,28" fill="none" stroke="var(--diagram-red)" strokeWidth="2.2" />
            <circle cx="108" cy="28" r="3.5" fill="var(--subj-text)" />
          </>
        );
      default:
        return (
          <>
            <line x1="24" y1="42" x2="176" y2="42" stroke="currentColor" strokeWidth="1.9" opacity="0.78" />
            <path d="M 28,38 Q 74,10 116,28 T 172,16" fill="none" stroke="var(--subj-accent)" strokeWidth="2.8" />
            <circle cx="116" cy="28" r="3.6" fill="var(--subj-text)" />
          </>
        );
    }
  };

  return (
    <div
      data-subject-theme={themeKey}
      className="w-full h-full flex items-center justify-center overflow-hidden"
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 200 56"
        className="w-full h-8 text-[var(--text-primary)]"
        preserveAspectRatio="xMidYMid meet"
      >
        {renderArtwork()}
      </svg>
    </div>
  );
};

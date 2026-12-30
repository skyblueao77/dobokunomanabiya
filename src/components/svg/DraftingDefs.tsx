import React from 'react';

interface DraftingDefsProps {
  idPrefix: string;
}

export function getDraftingIds(idPrefix: string) {
  return {
    hatchGround: `${idPrefix}-hatch-ground`,
    hatchConcrete: `${idPrefix}-hatch-concrete`,
    soilDots: `${idPrefix}-soil-dots`,
    axisArrow: `${idPrefix}-axis-arrow`,
    harpoonTeal: `${idPrefix}-harpoon-teal`,
  };
}

/**
 * Shared JIS-style engineering drafting `<defs>` patterns and markers.
 * Uses theme-aware CSS variables (`currentColor`, `var(--diagram-*)`) so
 * light, dark, and forced-colors modes all remain legible with zero images.
 */
export const DraftingDefs: React.FC<DraftingDefsProps> = ({ idPrefix }) => {
  const ids = getDraftingIds(idPrefix);
  return (
    <>
      <pattern
        id={ids.hatchGround}
        width="8"
        height="8"
        patternUnits="userSpaceOnUse"
        patternTransform="rotate(45)"
      >
        <line
          x1="0"
          y1="0"
          x2="0"
          y2="8"
          stroke="currentColor"
          strokeOpacity="0.28"
          strokeWidth="1.2"
        />
      </pattern>

      <pattern
        id={ids.hatchConcrete}
        width="6"
        height="6"
        patternUnits="userSpaceOnUse"
        patternTransform="rotate(-45)"
      >
        <line
          x1="0"
          y1="0"
          x2="0"
          y2="6"
          stroke="currentColor"
          strokeOpacity="0.34"
          strokeWidth="1.2"
        />
      </pattern>

      <pattern
        id={ids.soilDots}
        width="10"
        height="10"
        patternUnits="userSpaceOnUse"
      >
        <circle cx="2" cy="3" r="0.8" fill="currentColor" fillOpacity="0.22" />
        <circle cx="7" cy="7.5" r="0.7" fill="currentColor" fillOpacity="0.18" />
        <circle cx="8" cy="2" r="0.55" fill="currentColor" fillOpacity="0.14" />
      </pattern>

      <marker
        id={ids.axisArrow}
        viewBox="0 0 10 10"
        refX="8"
        refY="5"
        markerWidth="5.5"
        markerHeight="5.5"
        orient="auto"
      >
        <path d="M 1 2 L 9 5 L 1 8" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
      </marker>

      {/* Half-arrow (harpoon) marker commonly used for shear stress τ */}
      <marker
        id={ids.harpoonTeal}
        viewBox="0 0 10 10"
        refX="8.5"
        refY="6"
        markerWidth="7"
        markerHeight="7"
        orient="auto"
      >
        <path d="M 1 2 L 9 6 L 1 6 z" fill="var(--diagram-teal)" />
      </marker>
    </>
  );
};

interface WaterLevelSymbolProps {
  x: number;
  y: number;
  size?: number;
}

/**
 * Classic civil hydraulics water-surface triangle (∇) with two ripple strokes.
 */
export const WaterLevelSymbol: React.FC<WaterLevelSymbolProps> = ({ x, y, size = 7 }) => {
  const h = size * 0.85;
  return (
    <g stroke="var(--diagram-blue)" strokeWidth="1.2" fill="none" aria-hidden="true">
      <polygon
        points={`${x},${y} ${x - size / 2},${y - h} ${x + size / 2},${y - h}`}
        fill="var(--diagram-blue)"
        fillOpacity="0.2"
      />
      <line x1={x - size * 0.7} y1={y + 2.5} x2={x + size * 0.7} y2={y + 2.5} strokeOpacity="0.7" />
      <line x1={x - size * 0.4} y1={y + 5} x2={x + size * 0.4} y2={y + 5} strokeOpacity="0.5" />
    </g>
  );
};

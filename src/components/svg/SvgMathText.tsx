import React from 'react';
import { parseSvgMath } from '../../utils/svgMath';

export interface SvgMathTextProps extends Omit<React.SVGProps<SVGTextElement>, 'children'> {
  text: string;
}

const TARGET_BASELINE_OFFSET = {
  base: 0,
  sub: 0.324,
  sup: -0.432,
} as const;

const SCALE_BY_KIND = {
  base: 1,
  sub: 0.72,
  sup: 0.72,
} as const;

export const SvgMathText: React.FC<SvgMathTextProps> = ({ text, ...rest }) => {
  const runs = parseSvgMath(text);
  if (runs.length === 0) {
    return <text {...rest} />;
  }

  // If there are no scripts at all, render plain text inside <text>
  if (runs.length === 1 && runs[0].kind === 'base') {
    return <text {...rest}>{runs[0].text}</text>;
  }

  return (
    <text {...rest}>
      {runs.map((run, idx) => {
        const prevOffset = idx === 0 ? 0 : TARGET_BASELINE_OFFSET[runs[idx - 1].kind];
        const targetOffset = TARGET_BASELINE_OFFSET[run.kind];
        const scale = SCALE_BY_KIND[run.kind];
        const deltaEm = (targetOffset - prevOffset) / scale;

        const dyStr =
          Math.abs(deltaEm) < 1e-6
            ? undefined
            : `${Number(deltaEm.toFixed(3))}em`;

        return (
          <tspan
            key={idx}
            fontSize={run.kind === 'base' ? undefined : '0.72em'}
            dy={dyStr}
          >
            {run.text}
          </tspan>
        );
      })}
    </text>
  );
};

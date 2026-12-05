import React from 'react';
import { splitMathMarkup } from '../utils/mathMarkup';
import { MathFormula } from './MathFormula';

interface MathTextProps {
  text: string;
  className?: string;
}

export const MathText: React.FC<MathTextProps> = ({ text, className }) => {
  const segments = splitMathMarkup(text);
  const content = segments.map((seg, idx) =>
    seg.type === 'math' ? (
      <MathFormula key={idx} math={seg.value} />
    ) : (
      <React.Fragment key={idx}>{seg.value}</React.Fragment>
    )
  );

  if (className) {
    return <span className={className}>{content}</span>;
  }
  return <>{content}</>;
};

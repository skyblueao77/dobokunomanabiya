import React, { useEffect, useLayoutEffect, useRef } from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

interface MathFormulaProps {
  math: string;
  block?: boolean;
  wrap?: boolean;
  className?: string;
}

export const MathFormula: React.FC<MathFormulaProps> = ({
  math,
  block = false,
  wrap = false,
  className = '',
}) => {
  const containerRef = useRef<HTMLSpanElement | null>(null);
  const isBlockLayout = block || wrap;
  const hasMultiLineEnv = math.includes('\\begin{') || math.includes('\\\\');
  const useInlineWrap = wrap && !hasMultiLineEnv;
  const effectiveDisplayMode = useInlineWrap ? false : isBlockLayout;
  const effectiveMath = useInlineWrap ? `\\displaystyle ${math}` : math;

  useIsomorphicLayoutEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    try {
      katex.render(effectiveMath, el, {
        displayMode: effectiveDisplayMode,
        throwOnError: false,
        strict: false,
      });
    } catch {
      el.textContent = math;
    }
  }, [effectiveMath, effectiveDisplayMode, math]);

  return (
    <span
      ref={containerRef}
      tabIndex={isBlockLayout ? 0 : undefined}
      className={`${
        useInlineWrap
          ? 'block my-2 min-h-[1.75rem] max-w-full overflow-x-auto overflow-y-hidden pb-1 overscroll-x-contain rounded leading-loose text-[clamp(0.8rem,0.75rem+0.25vw,0.95rem)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-color)]'
          : isBlockLayout
            ? 'block my-2 min-h-[1.75rem] max-w-full overflow-x-auto overflow-y-hidden pb-1 overscroll-x-contain rounded text-[clamp(0.8rem,0.75rem+0.25vw,0.95rem)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-color)]'
            : 'inline align-baseline'
      } ${className}`}
    />
  );
};

export default MathFormula;

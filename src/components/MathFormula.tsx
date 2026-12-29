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

const BLOCK_FORMULA_CLASSES =
  'math-scroll-region block my-2 py-[3px] min-h-[1.75rem] max-w-full overflow-x-auto overflow-y-hidden rounded-sm text-[clamp(0.8rem,0.75rem+0.25vw,0.95rem)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-color)]';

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
          ? `${BLOCK_FORMULA_CLASSES} leading-loose`
          : isBlockLayout
            ? BLOCK_FORMULA_CLASSES
            : 'inline align-baseline'
      } ${className}`}
    />
  );
};

export default MathFormula;

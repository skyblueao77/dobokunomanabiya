export interface SvgMathRun {
  text: string;
  kind: 'base' | 'sub' | 'sup';
}

/**
 * Parses inline subscript (`_x`, `_{abc}`) and superscript (`^x`, `^{abc}`) notation
 * for SVG `<text>` rendering with `<tspan>` runs.
 */
export function parseSvgMath(src: string): SvgMathRun[] {
  if (!src) return [];

  const runs: SvgMathRun[] = [];
  let buf = '';
  let i = 0;

  const flushBase = () => {
    if (buf.length > 0) {
      runs.push({ text: buf, kind: 'base' });
      buf = '';
    }
  };

  while (i < src.length) {
    const ch = src[i];
    if (ch === '_' || ch === '^') {
      const kind: 'sub' | 'sup' = ch === '_' ? 'sub' : 'sup';
      flushBase();
      i += 1;
      if (src[i] === '{') {
        const closeIdx = src.indexOf('}', i + 1);
        if (closeIdx !== -1) {
          const content = src.slice(i + 1, closeIdx);
          if (content.length > 0) {
            runs.push({ text: content, kind });
          }
          i = closeIdx + 1;
          continue;
        }
      }
      const single = src[i];
      if (single !== undefined) {
        runs.push({ text: single, kind });
        i += 1;
      }
      continue;
    }

    buf += ch;
    i += 1;
  }

  flushBase();
  return runs;
}

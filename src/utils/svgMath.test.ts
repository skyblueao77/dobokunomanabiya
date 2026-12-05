import { describe, expect, it } from 'vitest';
import { parseSvgMath } from './svgMath';

describe('parseSvgMath', () => {
  it('parses single-character and braced subscripts and superscripts', () => {
    expect(parseSvgMath('M_{max} = 48 kN·m')).toEqual([
      { text: 'M', kind: 'base' },
      { text: 'max', kind: 'sub' },
      { text: ' = 48 kN·m', kind: 'base' },
    ]);
    expect(parseSvgMath('σ_y = 80, x^2 + y^{10}')).toEqual([
      { text: 'σ', kind: 'base' },
      { text: 'y', kind: 'sub' },
      { text: ' = 80, x', kind: 'base' },
      { text: '2', kind: 'sup' },
      { text: ' + y', kind: 'base' },
      { text: '10', kind: 'sup' },
    ]);
  });

  it('handles plain strings without scripts', () => {
    expect(parseSvgMath('plain text')).toEqual([{ text: 'plain text', kind: 'base' }]);
    expect(parseSvgMath('')).toEqual([]);
  });
});

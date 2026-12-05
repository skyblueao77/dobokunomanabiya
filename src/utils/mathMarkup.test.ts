import { describe, expect, it } from 'vitest';
import { mathMarkupToPlain, splitMathMarkup } from './mathMarkup';

describe('splitMathMarkup', () => {
  it('splits mixed plain text and inline $...$ formulas', () => {
    expect(splitMathMarkup('最大モーメント $M_{\\max} = 60$ kN·m です')).toEqual([
      { type: 'text', value: '最大モーメント ' },
      { type: 'math', value: 'M_{\\max} = 60' },
      { type: 'text', value: ' kN·m です' },
    ]);
  });

  it('treats escaped \\$ as literal dollar sign', () => {
    expect(splitMathMarkup('価格 \\$100 と式 $x_1 = 5$')).toEqual([
      { type: 'text', value: '価格 $100 と式 ' },
      { type: 'math', value: 'x_1 = 5' },
    ]);
  });

  it('keeps unclosed $ as plain text', () => {
    expect(splitMathMarkup('未閉じ $x_1 のテキスト')).toEqual([
      { type: 'text', value: '未閉じ $x_1 のテキスト' },
    ]);
  });
});

describe('mathMarkupToPlain', () => {
  it('converts Greek letters, operators, fractions, roots, and scripts without leaving _ or ^', () => {
    const plain = mathMarkupToPlain(
      '$\\sigma_1 = 220$ kPa, $v = \\frac{1}{n} R^{2/3}$, $Fr = \\frac{v}{\\sqrt{g h_m}}$'
    );
    expect(plain).not.toContain('_');
    expect(plain).not.toContain('^');
    expect(plain).toContain('σ₁ = 220');
    expect(plain).toContain('(1)/(n)');
    expect(plain).toContain('√(g hₘ)');
  });

  it('uses space fallback when subscript/superscript cannot be mapped completely to Unicode', () => {
    expect(mathMarkupToPlain('$M_{\\max} = 48$ kN·m')).toBe('Mₘₐₓ = 48 kN·m');
    expect(mathMarkupToPlain('$R_{allow} = 10$')).toBe('R allow = 10');
    expect(mathMarkupToPlain('$x^{(k+1)} = x^{(k)} - H(x^{(k)})^{-1}\\nabla f$')).toBe(
      'x (k+1) = x (k) - H(x (k))⁻¹∇f'
    );
    expect(mathMarkupToPlain('$R \\ge R_f$')).toBe('R ≥ R f');
  });
});

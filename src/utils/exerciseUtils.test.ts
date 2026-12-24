import { describe, expect, it } from 'vitest';
import {
  MAX_EXERCISE_SEED,
  buildExerciseDeepLink,
  buildParametricDeepLink,
  buildUrlWithPreservedParams,
  formatExerciseDifficulty,
  formatExerciseIntentTag,
  normalizeNumericInput,
  parseNormalizedNumber,
  parseSafeExerciseIdParam,
  parseSafeGenIdParam,
  parseSafeSeedParam,
} from './exerciseUtils';

describe('exerciseUtils', () => {
  it('normalizes full-width digits, full-width/unicode minus signs, dots, commas, and whitespace', () => {
    expect(normalizeNumericInput('　６０　')).toBe('60');
    expect(normalizeNumericInput('−１９．６４')).toBe('-19.64');
    expect(normalizeNumericInput('ー0.75')).toBe('-0.75');
    expect(normalizeNumericInput('－ 12.5')).toBe('-12.5');
    expect(normalizeNumericInput('＋１，２５０．５')).toBe('+1250.5');
    expect(normalizeNumericInput('1,234,567')).toBe('1234567');
    expect(normalizeNumericInput('12,345,678,901.25')).toBe('12345678901.25');
    expect(normalizeNumericInput('12,34')).toBe('12,34');
    expect(normalizeNumericInput('1.5ｅ-3')).toBe('1.5e-3');

    expect(parseNormalizedNumber('　−１９．６４　')).toBeCloseTo(-19.64, 8);
    expect(parseNormalizedNumber('ー３０')).toBe(-30);
    expect(parseNormalizedNumber('１，２００．５')).toBe(1200.5);
    expect(parseNormalizedNumber('1.5e2')).toBe(150);
    expect(parseNormalizedNumber('')).toBeNull();
    expect(parseNormalizedNumber('   ')).toBeNull();
    expect(parseNormalizedNumber('abc')).toBeNull();
    expect(parseNormalizedNumber('12,34')).toBeNull();
    expect(parseNormalizedNumber('Infinity')).toBeNull();
    expect(parseNormalizedNumber('NaN')).toBeNull();
  });

  it('validates and clamps ex, gen, and seed query parameters safely', () => {
    expect(parseSafeExerciseIdParam('beam-q1')).toBe('beam-q1');
    expect(parseSafeExerciseIdParam('  energy-ch4-q5  ')).toBe('energy-ch4-q5');
    expect(parseSafeExerciseIdParam('<script>')).toBeNull();
    expect(parseSafeExerciseIdParam('a'.repeat(49))).toBeNull();
    expect(parseSafeExerciseIdParam(null)).toBeNull();

    expect(parseSafeGenIdParam('beam-max-moment')).toBe('beam-max-moment');
    expect(parseSafeGenIdParam('invalid_id!')).toBeNull();
    expect(parseSafeGenIdParam('a'.repeat(41))).toBeNull();

    expect(parseSafeSeedParam('42')).toBe(42);
    expect(parseSafeSeedParam('0')).toBe(1);
    expect(parseSafeSeedParam('-999')).toBe(1);
    expect(parseSafeSeedParam('9999999999999')).toBe(MAX_EXERCISE_SEED);
    expect(parseSafeSeedParam('12.34')).toBeNull();
    expect(parseSafeSeedParam('abc')).toBeNull();
  });

  it('preserves validated exercise params without altering default or custom simulator URLs', () => {
    expect(buildUrlWithPreservedParams('/unit/beam-sfd-bmd', null, '')).toBe('/unit/beam-sfd-bmd');
    expect(
      buildUrlWithPreservedParams(
        '/unit/beam-sfd-bmd',
        null,
        '?ex=beam-q2&bad=<xss>&seed=999999999999'
      )
    ).toBe(`/unit/beam-sfd-bmd?ex=beam-q2&seed=${MAX_EXERCISE_SEED}`);

    const own = new URLSearchParams({ L: '8', P: '30' });
    expect(
      buildUrlWithPreservedParams('/unit/beam-sfd-bmd', own, '?L=6&ex=beam-q3&gen=beam-ra&seed=17')
    ).toBe('/unit/beam-sfd-bmd?L=8&P=30&ex=beam-q3&gen=beam-ra&seed=17');
  });

  it('builds fixed exercise and parametric deep links cleanly', () => {
    expect(
      buildExerciseDeepLink(
        'ch3-q2',
        { ch: '3' },
        'https://example.com/en/unit/geomechanics-continuum?ch=1&gen=mohr&seed=12'
      )
    ).toBe('https://example.com/en/unit/geomechanics-continuum?ch=3&ex=ch3-q2');

    expect(
      buildParametricDeepLink(
        'mohr-inclined',
        12345,
        'https://example.com/unit/mohr-circle?s1=220&ex=mohr-q1'
      )
    ).toBe('https://example.com/unit/mohr-circle?s1=220&gen=mohr-inclined&seed=12345');
  });

  it('formats difficulty and intent tags without Japanese characters in English', () => {
    const jaHasJp = /[\u3040-\u30FF\u4E00-\u9FFF]/;
    for (const d of ['basic', 'standard', 'exam'] as const) {
      expect(formatExerciseDifficulty(d, 'ja')).toMatch(jaHasJp);
      expect(formatExerciseDifficulty(d, 'en')).not.toMatch(jaHasJp);
    }
    for (const tag of [
      'definition',
      'calculation',
      'inverse-design',
      'sign-boundary',
      'concept',
      'combined-application',
    ] as const) {
      expect(formatExerciseIntentTag(tag, 'ja')).toMatch(jaHasJp);
      expect(formatExerciseIntentTag(tag, 'en')).not.toMatch(jaHasJp);
    }
  });
});

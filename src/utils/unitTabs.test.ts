import { describe, expect, it } from 'vitest';
import { buildUrlWithPreservedParams, parseSafeTabParam } from './exerciseUtils';
import { resolveInitialUnitTab } from './unitTabs';

describe('unitTabs & tab URL param parsing', () => {
  it('validates tab query parameter safely', () => {
    expect(parseSafeTabParam('sim')).toBe('sim');
    expect(parseSafeTabParam('  NOTES  ')).toBe('notes');
    expect(parseSafeTabParam('exercise')).toBe('exercise');
    expect(parseSafeTabParam('invalid')).toBeNull();
    expect(parseSafeTabParam('<script>')).toBeNull();
    expect(parseSafeTabParam(null)).toBeNull();
  });

  it('resolves initial tab from explicit tab param, exercise deep links, or default sim', () => {
    expect(resolveInitialUnitTab('')).toBe('sim');
    expect(resolveInitialUnitTab('?L=8&P=30&a=2&w=5')).toBe('sim');
    expect(resolveInitialUnitTab('?tab=notes')).toBe('notes');
    expect(resolveInitialUnitTab('?tab=exercise')).toBe('exercise');
    expect(resolveInitialUnitTab('?tab=sim&ex=beam-q1')).toBe('sim');
    expect(resolveInitialUnitTab('?ex=beam-q3')).toBe('exercise');
    expect(resolveInitialUnitTab('?gen=beam-var-mmax&seed=101')).toBe('exercise');
    expect(resolveInitialUnitTab('?seed=42')).toBe('exercise');
    expect(resolveInitialUnitTab('?ex=<bad>&tab=unknown')).toBe('sim');
  });

  it('preserves non-default tab param while omitting default sim in merged URLs', () => {
    expect(buildUrlWithPreservedParams('/unit/beam-sfd-bmd', null, '?tab=exercise')).toBe(
      '/unit/beam-sfd-bmd?tab=exercise'
    );
    expect(buildUrlWithPreservedParams('/unit/beam-sfd-bmd', null, '?tab=notes')).toBe(
      '/unit/beam-sfd-bmd?tab=notes'
    );
    expect(buildUrlWithPreservedParams('/unit/beam-sfd-bmd', null, '?tab=sim')).toBe(
      '/unit/beam-sfd-bmd'
    );
    const own = new URLSearchParams({ L: '10' });
    expect(
      buildUrlWithPreservedParams('/unit/beam-sfd-bmd', own, '?tab=exercise&ex=beam-q1')
    ).toBe('/unit/beam-sfd-bmd?L=10&ex=beam-q1&tab=exercise');
  });
});

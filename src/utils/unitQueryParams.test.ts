import { describe, expect, it } from 'vitest';
import { readClampedSearchParam } from './unitQueryParams';

describe('unitQueryParams', () => {
  it('returns fallback for missing, blank, or non-finite values', () => {
    const params = new URLSearchParams('blank=   &nan=abc&inf=Infinity');
    expect(readClampedSearchParam(params, 'missing', 10, 0, 20)).toBe(10);
    expect(readClampedSearchParam(params, 'blank', 10, 0, 20)).toBe(10);
    expect(readClampedSearchParam(params, 'nan', 10, 0, 20)).toBe(10);
    expect(readClampedSearchParam(params, 'inf', 10, 0, 20)).toBe(10);
  });

  it('clamps numeric parameters within [min, max] and honors emptyAsFallback: false', () => {
    const params = new URLSearchParams('low=-5&high=99&ok=12.5&empty=');
    expect(readClampedSearchParam(params, 'low', 10, 0, 20)).toBe(0);
    expect(readClampedSearchParam(params, 'high', 10, 0, 20)).toBe(20);
    expect(readClampedSearchParam(params, 'ok', 10, 0, 20)).toBe(12.5);
    expect(readClampedSearchParam(params, 'empty', 10, 0, 20, { emptyAsFallback: false })).toBe(0);
  });
});

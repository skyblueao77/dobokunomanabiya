import { describe, expect, it } from 'vitest';
import {
  calculateCompoundChannelFlow,
  calculateEquivalentRoughness,
} from './hydraulicsCompoundPhysics';

describe('hydraulicsCompoundPhysics', () => {
  describe('calculateCompoundChannelFlow', () => {
    it('handles in-bank flow (h <= bankHeight) with zero floodplain contribution', () => {
      const res = calculateCompoundChannelFlow({
        mainWidth: 4,
        bankHeight: 1.5,
        floodWidthLeft: 6,
        floodWidthRight: 6,
        depth: 1.2,
        slope: 0.001,
        mainRoughness: 0.025,
        floodRoughness: 0.04,
      });
      expect(res.isOverbank).toBe(false);
      expect(res.floodDepth).toBe(0);
      expect(res.left.area).toBe(0);
      expect(res.right.area).toBe(0);
      expect(res.main.wettedPerimeter).toBeCloseTo(4 + 2 * 1.2, 8);
      expect(res.alpha).toBeCloseTo(1.0, 8);
      expect(res.floodSharePercent).toBe(0);
    });

    it('excludes vertical dividing interfaces from wetted perimeters during overbank flow', () => {
      const res = calculateCompoundChannelFlow({
        mainWidth: 4,
        bankHeight: 1.5,
        floodWidthLeft: 6,
        floodWidthRight: 6,
        depth: 2.5,
        slope: 0.001,
        mainRoughness: 0.025,
        floodRoughness: 0.04,
      });
      expect(res.isOverbank).toBe(true);
      expect(res.floodDepth).toBeCloseTo(1.0, 8);
      // Main P1 = B1 + 2*hb = 4 + 3 = 7 (NOT 4 + 2*2.5 = 9)
      expect(res.main.wettedPerimeter).toBeCloseTo(7.0, 8);
      expect(res.main.area).toBeCloseTo(4 * 2.5, 8);
      // Left P = BfL + hf = 6 + 1 = 7
      expect(res.left.wettedPerimeter).toBeCloseTo(7.0, 8);
      expect(res.left.area).toBeCloseTo(6.0, 8);
      expect(res.totalDischarge).toBeCloseTo(
        res.main.discharge + res.left.discharge + res.right.discharge,
        8
      );
      expect(res.alpha).toBeGreaterThan(1.0);
    });

    it('preserves full vertical wall height on sides without a floodplain during overbank flow', () => {
      const res = calculateCompoundChannelFlow({
        mainWidth: 4,
        bankHeight: 1.5,
        floodWidthLeft: 0,
        floodWidthRight: 6,
        depth: 2.5,
        slope: 0.001,
        mainRoughness: 0.025,
        floodRoughness: 0.04,
      });
      // Left has no floodplain (wetted wall = h = 2.5), right has floodplain (wetted wall = hb = 1.5)
      expect(res.main.wettedPerimeter).toBeCloseTo(4 + 2.5 + 1.5, 8);
      expect(res.left.wettedPerimeter).toBe(0);
      expect(res.right.wettedPerimeter).toBeCloseTo(6 + 1.0, 8);
    });
  });

  describe('calculateEquivalentRoughness', () => {
    it('reduces exactly to n when all segments have identical roughness', () => {
      const res = calculateEquivalentRoughness({
        segments: [
          { perimeter: 4, roughness: 0.02 },
          { perimeter: 3, roughness: 0.02 },
          { perimeter: 5, roughness: 0.02 },
        ],
        area: 10,
        slope: 0.001,
      });
      expect(res.equivalentRoughness).toBeCloseTo(0.02, 10);
      expect(res.arithmeticRoughness).toBeCloseTo(0.02, 10);
    });

    it('matches analytical Horton-Einstein formula and exceeds arithmetic mean (Jensen inequality)', () => {
      const res = calculateEquivalentRoughness({
        segments: [
          { perimeter: 4, roughness: 0.015 },
          { perimeter: 4, roughness: 0.04 },
        ],
        area: 8,
        slope: 0.001,
      });
      const expected = Math.pow((4 * 0.015 ** 1.5 + 4 * 0.04 ** 1.5) / 8, 2 / 3);
      expect(res.equivalentRoughness).toBeCloseTo(expected, 10);
      // Convex x^(3/2) implies Horton-Einstein >= arithmetic weighted average
      expect(res.equivalentRoughness).toBeGreaterThan(res.arithmeticRoughness);
    });

    it('handles zero total perimeter safely without NaN', () => {
      const res = calculateEquivalentRoughness({
        segments: [{ perimeter: 0, roughness: 0.02 }],
        area: 5,
        slope: 0.001,
      });
      expect(Number.isFinite(res.equivalentRoughness)).toBe(true);
      expect(res.discharge).toBe(0);
    });
  });
});

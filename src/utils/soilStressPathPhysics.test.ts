import { describe, expect, it } from 'vitest';
import {
  calculateStressPathResponse,
  phiCvFromM,
  sawtoothApparentPhiDeg,
} from './soilStressPathPhysics';

describe('soilStressPathPhysics', () => {
  it('inverts M = 6 sinφ\' / (3 - sinφ\') accurately', () => {
    expect(phiCvFromM(1.2)).toBeCloseTo(30, 3);
    expect(phiCvFromM(0)).toBeCloseTo(0, 5);
    expect(sawtoothApparentPhiDeg(30, 8)).toBe(38);
  });

  it('enforces exact CD slope Δq/Δp\' = 3 and TSP - ESP = u0 everywhere', () => {
    const cd = calculateStressPathResponse({
      drainage: 'CD',
      soilState: 'nc-clay',
      p0PrimeKpa: 100,
      backPressureKpa: 40,
      criticalRatioM: 1.2,
      progress: 1.0,
    });

    // At M = 1.2, p'_0 = 100: q_cv = 3*1.2*100/(3-1.2) = 200 kPa
    expect(cd.qfCdKpa).toBeCloseTo(200, 1);
    expect(cd.finalPoint.q).toBeCloseTo(200, 1);
    expect(cd.finalPoint.pPrime).toBeCloseTo(100 + 200 / 3, 1);

    for (const pt of cd.fullPath) {
      expect(pt.deltaU).toBeCloseTo(0, 1);
      expect(pt.pTotal - pt.pPrime).toBeCloseTo(40, 1);
      if (pt.q > 1) {
        expect(pt.q / (pt.pPrime - 100)).toBeCloseTo(3, 1);
      }
      expect(pt.epsVolPct).toBeGreaterThanOrEqual(0); // contraction positive
    }
  });

  it('models CD dense soil peak overshoot and positive dilatancy (negative ε_v)', () => {
    const denseCd = calculateStressPathResponse({
      drainage: 'CD',
      soilState: 'oc-dense',
      p0PrimeKpa: 100,
      backPressureKpa: 0,
      criticalRatioM: 1.2,
      progress: 1.0,
    });

    const peakQ = Math.max(...denseCd.fullPath.map((p) => p.q));
    expect(peakQ).toBeGreaterThan(denseCd.qfCdKpa);
    expect(denseCd.finalPoint.epsVolPct).toBeLessThan(0); // expansion = negative under compression (+)
    expect(denseCd.minEpsVolPct).toBeLessThan(0);
    expect(denseCd.apparentPeakPhiDeg).toBeGreaterThan(denseCd.phiCvDeg);
  });

  it('models undrained CU-bar NC clay & loose sand curving left (Δu > 0) toward CSL', () => {
    const ncCu = calculateStressPathResponse({
      drainage: 'CU-bar',
      soilState: 'nc-clay',
      p0PrimeKpa: 120,
      backPressureKpa: 30,
      criticalRatioM: 1.2,
      progress: 1.0,
    });

    // Exact horizontal distance identity: p - p' = u = u0 + Δu
    for (const pt of ncCu.fullPath) {
      expect(pt.pTotal - pt.pPrime).toBeCloseTo(pt.uTotal, 1);
      expect(pt.uTotal - 30).toBeCloseTo(pt.deltaU, 1);
      expect(pt.epsVolPct).toBe(0);
      expect(pt.deltaU).toBeGreaterThanOrEqual(0);
    }

    // ESP bends left (p'_f < p'_0) and lands on CSL (q_f = M p'_f)
    expect(ncCu.finalPoint.pPrime).toBeLessThan(ncCu.p0PrimeKpa);
    expect(ncCu.finalPoint.q).toBeCloseTo(1.2 * ncCu.finalPoint.pPrime, 0);
    expect(ncCu.isAtCriticalState).toBe(true);

    // Loose sand drops closer to p' = 0 (higher liquefaction proximity index)
    const looseCu = calculateStressPathResponse({
      drainage: 'CU-bar',
      soilState: 'loose-sand',
      p0PrimeKpa: 120,
      backPressureKpa: 30,
      criticalRatioM: 1.2,
      progress: 1.0,
    });
    expect(looseCu.finalPoint.pPrime).toBeLessThan(ncCu.finalPoint.pPrime);
    expect(looseCu.liquefactionIndexPct).toBeGreaterThan(ncCu.liquefactionIndexPct);
  });

  it('models undrained OC/dense soil crossing PTL then turning right with negative Δu', () => {
    const ocCu = calculateStressPathResponse({
      drainage: 'CU-bar',
      soilState: 'oc-dense',
      p0PrimeKpa: 100,
      backPressureKpa: 20,
      criticalRatioM: 1.2,
      progress: 1.0,
    });

    // Initially generates positive Δu (p' drops below p'_0)
    expect(ocCu.maxDeltaUKpa).toBeGreaterThan(0);
    const minP = Math.min(...ocCu.fullPath.map((p) => p.pPrime));
    expect(minP).toBeLessThan(100);

    // After PTL, turns right and finishes with negative Δu and p'_f > p'_0 on CSL
    expect(ocCu.finalPoint.deltaU).toBeLessThan(0);
    expect(ocCu.finalPoint.pPrime).toBeGreaterThan(100);
    expect(ocCu.finalPoint.q).toBeCloseTo(1.2 * ocCu.finalPoint.pPrime, 0);
    expect(ocCu.fullPath.some((p) => p.pastPtl)).toBe(true);

    // Exact horizontal distance identity holds across the sign reversal too
    for (const pt of ocCu.fullPath) {
      expect(pt.pTotal - pt.pPrime).toBeCloseTo(pt.uTotal, 1);
      expect(pt.epsVolPct).toBe(0);
    }
  });
});

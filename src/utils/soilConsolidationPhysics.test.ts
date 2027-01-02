import { describe, expect, it } from 'vitest';
import {
  DEFAULT_CONSOLIDATION_INPUT,
  TV_50,
  TV_90,
  TV_95,
  computeApproxDegreeOfConsolidation,
  computeAverageDegreeOfConsolidation,
  computeMilestoneTimes,
  computePorePressureRatio,
  computeSettlementAtTime,
  computeTimeFactor,
  computeTimeFromTv,
  computeTvForTargetU,
  computeUltimateSettlementCc,
  computeUltimateSettlementMv,
  getDrainagePathLength,
  sampleIsochrone,
  sampleUCurve,
} from './soilConsolidationPhysics';

describe('soilConsolidationPhysics', () => {
  it('computes drainage path lengths and round-trips time factor T_v', () => {
    expect(getDrainagePathLength(6, 'double')).toBe(3);
    expect(getDrainagePathLength(6, 'single')).toBe(6);
    expect(getDrainagePathLength(0, 'double')).toBe(0);
    expect(getDrainagePathLength(-4, 'single')).toBe(0);

    const { layerThicknessM, drainage, cvM2PerDay, timeDays } =
      DEFAULT_CONSOLIDATION_INPUT;
    const tv = computeTimeFactor(cvM2PerDay, timeDays, layerThicknessM, drainage);
    expect(tv).toBeCloseTo(0.2, 12);
    expect(computeTimeFromTv(tv, cvM2PerDay, layerThicknessM, drainage)).toBeCloseTo(
      timeDays,
      12,
    );

    expect(computeTimeFactor(cvM2PerDay, 0, layerThicknessM, drainage)).toBe(0);
    expect(computeTimeFactor(0, 10, layerThicknessM, drainage)).toBe(0);
  });

  it('matches standard Terzaghi milestone values (U ≈ 50% at T_v=0.197, 90% at 0.848, 95% at 1.129)', () => {
    expect(computeAverageDegreeOfConsolidation(0.197)).toBeCloseTo(0.5, 2);
    expect(Math.abs(computeAverageDegreeOfConsolidation(0.197) - 0.5)).toBeLessThan(0.002);

    expect(computeAverageDegreeOfConsolidation(0.848)).toBeCloseTo(0.9, 3);
    expect(Math.abs(computeAverageDegreeOfConsolidation(0.848) - 0.9)).toBeLessThan(0.001);

    expect(computeAverageDegreeOfConsolidation(TV_50)).toBeCloseTo(0.5, 12);
    expect(computeAverageDegreeOfConsolidation(TV_90)).toBeCloseTo(0.9, 12);
    expect(computeAverageDegreeOfConsolidation(TV_95)).toBeCloseTo(0.95, 12);
  });

  it('matches exact inverse bisection solver for target U values', () => {
    expect(computeTvForTargetU(0.5)).toBeCloseTo(0.19673074, 6);
    expect(computeTvForTargetU(0.5)).toBeCloseTo(TV_50, 12);

    expect(computeTvForTargetU(0.9)).toBeCloseTo(0.84808541, 6);
    expect(computeTvForTargetU(0.9)).toBeCloseTo(TV_90, 12);

    expect(computeTvForTargetU(0.95)).toBeCloseTo(1.12900738, 6);
    expect(computeTvForTargetU(0.95)).toBeCloseTo(TV_95, 12);

    for (const target of [0.05, 0.2, 0.35, 0.6, 0.75, 0.99]) {
      const tv = computeTvForTargetU(target);
      expect(computeAverageDegreeOfConsolidation(tv)).toBeCloseTo(target, 10);
    }

    expect(computeTvForTargetU(0)).toBe(0);
    expect(computeTvForTargetU(-0.2)).toBe(0);
    expect(computeTvForTargetU(1)).toBe(Number.POSITIVE_INFINITY);
  });

  it('agrees closely between exact series and Casagrande approximation across full T_v range', () => {
    const tvs = [0.001, 0.005, 0.01, 0.05, 0.1, 0.2, 0.283, 0.3, 0.5, 0.848, 1.0, 1.5, 2.0, 3.0];
    for (const tv of tvs) {
      const exact = computeAverageDegreeOfConsolidation(tv);
      const approx = computeApproxDegreeOfConsolidation(tv);
      expect(approx).toBeGreaterThanOrEqual(0);
      expect(approx).toBeLessThanOrEqual(1);
      expect(Math.abs(exact - approx)).toBeLessThan(0.01);
    }
    expect(computeApproxDegreeOfConsolidation(0)).toBe(0);
    expect(computeApproxDegreeOfConsolidation(-1)).toBe(0);
  });

  it('matches erfc/ierfc small-T_v branch with explicit Fourier series across crossover', () => {
    for (const tv of [0.01, 0.02, 0.049, 0.05, 0.08]) {
      const uAuto = computeAverageDegreeOfConsolidation(tv);
      const uFourier = computeAverageDegreeOfConsolidation(tv, 400);
      expect(Math.abs(uAuto - uFourier)).toBeLessThan(1e-12);

      for (const zNorm of [0.05, 0.25, 0.5, 0.75, 0.95]) {
        const rDoubleAuto = computePorePressureRatio(zNorm, tv, 'double');
        const rDoubleFourier = computePorePressureRatio(zNorm, tv, 'double', 400);
        expect(Math.abs(rDoubleAuto - rDoubleFourier)).toBeLessThan(1e-12);

        const rSingleAuto = computePorePressureRatio(zNorm, tv, 'single');
        const rSingleFourier = computePorePressureRatio(zNorm, tv, 'single', 400);
        expect(Math.abs(rSingleAuto - rSingleFourier)).toBeLessThan(1e-12);
      }
    }
  });

  it('enforces drainage boundary conditions, symmetry, and zero gradient at impermeable base', () => {
    const tv = 0.2;

    // Double drainage: u(0) = u(H) = 0, symmetric about mid-depth z/H = 0.5
    expect(computePorePressureRatio(0, tv, 'double')).toBe(0);
    expect(computePorePressureRatio(1, tv, 'double')).toBe(0);
    for (const zNorm of [0.05, 0.15, 0.25, 0.35, 0.45]) {
      expect(computePorePressureRatio(zNorm, tv, 'double')).toBeCloseTo(
        computePorePressureRatio(1 - zNorm, tv, 'double'),
        12,
      );
    }
    const midRatio = computePorePressureRatio(0.5, tv, 'double');
    expect(midRatio).toBeGreaterThan(computePorePressureRatio(0.4, tv, 'double'));
    expect(midRatio).toBeGreaterThan(computePorePressureRatio(0.6, tv, 'double'));

    // Single drainage: u(0) = 0, maximum & du/dz ≈ 0 at impermeable bottom z/H = 1
    expect(computePorePressureRatio(0, tv, 'single')).toBe(0);
    const rBase = computePorePressureRatio(1, tv, 'single');
    const eps = 1e-4;
    const rNearBase = computePorePressureRatio(1 - eps, tv, 'single');
    const slopeAtBase = (rBase - rNearBase) / eps;
    expect(rBase).toBeGreaterThan(rNearBase);
    expect(Math.abs(slopeAtBase)).toBeLessThan(1e-3);

    // Same relative drainage depth Z gives identical ratio
    expect(computePorePressureRatio(0.5, tv, 'double')).toBeCloseTo(
      computePorePressureRatio(1, tv, 'single'),
      12,
    );
  });

  it('is numerically stable, bounded in [0, 1], and monotonic for T_v = 0 and tiny T_v', () => {
    // At T_v = 0: drained boundaries are strictly 0, interior & impermeable bottom are strictly 1
    expect(computePorePressureRatio(0, 0, 'double')).toBe(0);
    expect(computePorePressureRatio(1, 0, 'double')).toBe(0);
    expect(computePorePressureRatio(0.5, 0, 'double')).toBe(1);
    expect(computePorePressureRatio(0, 0, 'single')).toBe(0);
    expect(computePorePressureRatio(1, 0, 'single')).toBe(1);
    expect(computeAverageDegreeOfConsolidation(0)).toBe(0);

    const tinyTvs = [0, 1e-6, 1e-4, 1e-3, 1e-2, 0.05, 0.2, 0.5];
    let prevU = -1;
    for (const tv of tinyTvs) {
      const u = computeAverageDegreeOfConsolidation(tv);
      expect(Number.isFinite(u)).toBe(true);
      expect(u).toBeGreaterThanOrEqual(0);
      expect(u).toBeLessThanOrEqual(1);
      expect(u).toBeGreaterThanOrEqual(prevU);
      prevU = u;
    }

    for (const drainage of ['double', 'single'] as const) {
      for (const zNorm of [0.01, 0.1, 0.25, 0.5, 0.75, 0.99]) {
        let prevR = 2;
        for (const tv of tinyTvs) {
          const r = computePorePressureRatio(zNorm, tv, drainage);
          expect(Number.isFinite(r)).toBe(true);
          expect(r).toBeGreaterThanOrEqual(0);
          expect(r).toBeLessThanOrEqual(1);
          expect(r).toBeLessThanOrEqual(prevR + 1e-15);
          prevR = r;
        }
      }
    }
  });

  it('converges cleanly at extreme large T_v values', () => {
    for (const tv of [10, 100]) {
      expect(computeAverageDegreeOfConsolidation(tv)).toBeCloseTo(1, 10);
      expect(computePorePressureRatio(0.5, tv, 'double')).toBeCloseTo(0, 10);
      expect(computePorePressureRatio(1, tv, 'single')).toBeCloseTo(0, 10);
    }
    expect(computeAverageDegreeOfConsolidation(Number.POSITIVE_INFINITY)).toBe(1);
    expect(computePorePressureRatio(0.5, Number.POSITIVE_INFINITY, 'double')).toBe(0);
  });

  it('satisfies single-drainage = 4x double-drainage milestone times', () => {
    const dbl = computeMilestoneTimes(0.05, 6, 'double');
    const sgl = computeMilestoneTimes(0.05, 6, 'single');

    expect(sgl.t50Days).toBeCloseTo(4 * dbl.t50Days, 10);
    expect(sgl.t90Days).toBeCloseTo(4 * dbl.t90Days, 10);
    expect(sgl.t95Days).toBeCloseTo(4 * dbl.t95Days, 10);
    expect(dbl.t50Days).toBeLessThan(dbl.t90Days);
    expect(dbl.t90Days).toBeLessThan(dbl.t95Days);
  });

  it('computes m_v and C_c/e_0 ultimate settlements and time-dependent S(t)', () => {
    const sMv = computeUltimateSettlementMv({
      layerThicknessM: 8,
      mvM2PerKn: 2.5e-4,
      deltaSigmaKpa: 100,
    });
    expect(sMv).toBeCloseTo(0.2, 12);

    const sCc = computeUltimateSettlementCc({
      layerThicknessM: 6,
      initialVoidRatio: 1.0,
      compressionIndex: 0.4,
      sigmaV0PrimeKpa: 100,
      deltaSigmaKpa: 100,
    });
    // 6 * (0.4 / 2.0) * log10(2) = 1.2 * log10(2)
    expect(sCc).toBeCloseTo(1.2 * Math.log10(2), 12);

    expect(computeSettlementAtTime(sMv, TV_50)).toBeCloseTo(0.5 * sMv, 12);
    expect(computeSettlementAtTime(sMv, TV_90)).toBeCloseTo(0.9 * sMv, 12);
    expect(computeSettlementAtTime(sMv, 0)).toBe(0);

    // Non-positive / invalid guards
    expect(
      computeUltimateSettlementMv({ layerThicknessM: 0, mvM2PerKn: 1e-4, deltaSigmaKpa: 50 }),
    ).toBe(0);
    expect(
      computeUltimateSettlementCc({
        layerThicknessM: 6,
        initialVoidRatio: 1.0,
        compressionIndex: 0.4,
        sigmaV0PrimeKpa: 0,
        deltaSigmaKpa: 50,
      }),
    ).toBe(0);
    expect(
      computeUltimateSettlementCc({
        layerThicknessM: 6,
        initialVoidRatio: -0.2,
        compressionIndex: 0.4,
        sigmaV0PrimeKpa: 100,
        deltaSigmaKpa: 50,
      }),
    ).toBe(0);
  });

  it('sampleIsochrone preserves u + Δσ′ = u_0 and integrates to 1 - U(T_v)', () => {
    for (const drainage of ['double', 'single'] as const) {
      for (const timeDays of [5, 36, 150]) {
        const input = { ...DEFAULT_CONSOLIDATION_INPUT, drainage, timeDays };
        const numSegments = 200;
        const pts = sampleIsochrone(input, numSegments);
        expect(pts).toHaveLength(numSegments + 1);
        expect(pts[0].zNorm).toBe(0);
        expect(pts[numSegments].zNorm).toBe(1);

        for (const p of pts) {
          expect(p.porePressureRatio + p.effectiveStressRatio).toBeCloseTo(1, 12);
          expect(p.excessPorePressureKpa + p.effectiveStressIncKpa).toBeCloseTo(
            input.initialExcessPorePressureKpa,
            10,
          );
          expect(p.zM).toBeCloseTo(p.zNorm * input.layerThicknessM, 12);
        }

        // Trapezoidal integral of u/u_0 over z/H in [0, 1] equals 1 - U(T_v)
        let integral = 0;
        for (let i = 0; i < numSegments; i++) {
          const dz = pts[i + 1].zNorm - pts[i].zNorm;
          integral += 0.5 * (pts[i].porePressureRatio + pts[i + 1].porePressureRatio) * dz;
        }
        const tv = computeTimeFactor(
          input.cvM2PerDay,
          input.timeDays,
          input.layerThicknessM,
          input.drainage,
        );
        const expectedRemaining = 1 - computeAverageDegreeOfConsolidation(tv);
        expect(integral).toBeCloseTo(expectedRemaining, 4);
      }
    }
  });

  it('sampleUCurve returns strictly ordered log-spaced points within [0, 1]', () => {
    const pts = sampleUCurve(60);
    expect(pts).toHaveLength(60);
    expect(pts[0].tv).toBeCloseTo(1e-3, 12);
    expect(pts[59].tv).toBeCloseTo(3.0, 12);

    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      expect(p.logTv).toBeCloseTo(Math.log10(p.tv), 12);
      expect(p.sqrtTv).toBeCloseTo(Math.sqrt(p.tv), 12);
      expect(p.uExact).toBeGreaterThanOrEqual(0);
      expect(p.uExact).toBeLessThanOrEqual(1);
      expect(p.uApprox).toBeGreaterThanOrEqual(0);
      expect(p.uApprox).toBeLessThanOrEqual(1);
      if (i > 0) {
        expect(p.tv).toBeGreaterThan(pts[i - 1].tv);
        expect(p.logTv).toBeGreaterThan(pts[i - 1].logTv);
        expect(p.sqrtTv).toBeGreaterThan(pts[i - 1].sqrtTv);
        expect(p.uExact).toBeGreaterThan(pts[i - 1].uExact);
      }
    }
  });
});

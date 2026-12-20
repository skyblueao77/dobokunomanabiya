import { describe, expect, it } from 'vitest';
import { STANDARD_GRAVITY } from './civilPhysics';
import {
  buildMoodyCurves,
  calculatePipeFrictionLoss,
  calculateReynoldsStress,
  classifyPipeFlowRegime,
  generateReynoldsTimeSeries,
  solveColebrookWhite,
} from './hydraulicsPipePhysics';

describe('hydraulicsPipePhysics', () => {
  it('classifies pipe flow regimes accurately', () => {
    expect(classifyPipeFlowRegime(1200)).toBe('laminar');
    expect(classifyPipeFlowRegime(2100)).toBe('laminar');
    expect(classifyPipeFlowRegime(3000)).toBe('transitional');
    expect(classifyPipeFlowRegime(4000)).toBe('turbulent');
  });

  it('computes Reynolds shear stress and total stress decomposition', () => {
    const res = calculateReynoldsStress({
      density: 1000,
      meanVelocity: 1.0,
      uPrimeRms: 0.1,
      vPrimeRms: 0.05,
      correlationCoeff: -0.4,
      kinematicViscosity: 1.0e-6,
      meanShearRate: 20,
    });
    // -1000 * (-0.4 * 0.1 * 0.05) = +2.0 Pa
    expect(res.reynoldsStress).toBeCloseTo(2.0, 8);
    expect(res.viscousStress).toBeCloseTo(0.02, 8);
    expect(res.totalStress).toBeCloseTo(2.02, 8);
    expect(res.turbulenceIntensity).toBeCloseTo(0.1, 8);
    expect(res.turbulentSharePercent).toBeGreaterThan(99);
  });

  it('generates zero-mean Reynolds fluctuation series', () => {
    const samples = generateReynoldsTimeSeries(1.5, 0.2, 60);
    const meanPrime = samples.reduce((s, p) => s + p.uPrime, 0) / samples.length;
    const rms = Math.sqrt(samples.reduce((s, p) => s + p.uPrime * p.uPrime, 0) / samples.length);
    expect(meanPrime).toBeCloseTo(0, 8);
    expect(rms).toBeCloseTo(0.2, 6);
  });

  describe('solveColebrookWhite', () => {
    it('returns exact 64/Re in laminar regime and null at zero Re', () => {
      expect(solveColebrookWhite(0, 0.001).f).toBeNull();
      const lam = solveColebrookWhite(1600, 0.01);
      expect(lam.methodCode).toBe('laminar');
      expect(lam.f).toBeCloseTo(64 / 1600, 10);
    });

    it('satisfies Colebrook-White implicit residual to < 1e-9 across smooth and rough pipes', () => {
      const cases = [
        { re: 1e4, relEps: 0 },
        { re: 1e5, relEps: 0.001 },
        { re: 1e6, relEps: 0.01 },
        { re: 1e7, relEps: 0.05 },
      ];
      for (const c of cases) {
        const res = solveColebrookWhite(c.re, c.relEps);
        expect(res.converged).toBe(true);
        expect(res.f).not.toBeNull();
        const f = res.f!;
        const lhs = 1 / Math.sqrt(f);
        const rhs = -2 * Math.log10(c.relEps / 3.7 + 2.51 / (c.re * Math.sqrt(f)));
        expect(Math.abs(lhs - rhs)).toBeLessThan(1e-9);
        if (c.relEps > 0 && res.swameeJainApprox !== null) {
          expect(Math.abs(f - res.swameeJainApprox) / f).toBeLessThan(0.025);
        }
      }
    });

    it('flags transitional range explicitly', () => {
      const res = solveColebrookWhite(3000, 0.001);
      expect(res.methodCode).toBe('transitional-colebrook');
      expect(res.converged).toBe(true);
    });
  });

  describe('calculatePipeFrictionLoss', () => {
    it('computes Darcy-Weisbach head loss, pressure drop, and EGL/HGL consistently', () => {
      const res = calculatePipeFrictionLoss({
        diameter: 0.2,
        length: 100,
        discharge: 0.05,
        kinematicViscosity: 1.0e-6,
        roughnessMm: 0.2,
        upstreamEgl: 20,
      });
      expect(res.velocity).toBeCloseTo(0.05 / ((Math.PI * 0.04) / 4), 8);
      expect(res.relativeRoughness).toBeCloseTo(0.001, 10);
      expect(res.headLoss).toBeCloseTo(
        res.frictionFactor! * (100 / 0.2) * ((res.velocity ** 2) / (2 * STANDARD_GRAVITY)),
        8
      );
      expect(res.egl1 - res.egl2).toBeCloseTo(res.headLoss, 8);
      expect(res.egl1 - res.hgl1).toBeCloseTo(res.velocityHead, 8);
      expect(res.hgl1 - res.hgl2).toBeCloseTo(res.headLoss, 8);
      expect(res.pressureDropKpa).toBeCloseTo(res.headLoss * STANDARD_GRAVITY, 8);
    });

    it('handles zero discharge safely with no NaN', () => {
      const res = calculatePipeFrictionLoss({
        diameter: 0.2,
        length: 100,
        discharge: 0,
        kinematicViscosity: 1.0e-6,
        roughnessMm: 0.1,
      });
      expect(res.velocity).toBe(0);
      expect(res.frictionFactor).toBeNull();
      expect(res.headLoss).toBe(0);
      expect(Number.isNaN(res.egl2)).toBe(false);
    });
  });

  it('builds Moody curves covering laminar and turbulent ranges', () => {
    const moody = buildMoodyCurves();
    expect(moody.laminar.length).toBeGreaterThanOrEqual(4);
    expect(moody.turbulent).toHaveLength(8);
    // Rougher pipes always have higher friction factor at same high Re
    const smoothLast = moody.turbulent[0].points.at(-1)!.f;
    const roughLast = moody.turbulent.at(-1)!.points.at(-1)!.f;
    expect(roughLast).toBeGreaterThan(smoothLast);
  });
});

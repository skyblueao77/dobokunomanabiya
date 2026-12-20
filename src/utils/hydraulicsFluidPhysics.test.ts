import { describe, expect, it } from 'vitest';
import { STANDARD_GRAVITY } from './civilPhysics';
import {
  calculateContinuity1D,
  calculateHagenPoiseuillePipe,
  calculateNavierStokesScales,
  calculateParallelPlateFlow,
  classifyReynoldsRegime,
} from './hydraulicsFluidPhysics';

describe('hydraulicsFluidPhysics', () => {
  describe('classifyReynoldsRegime', () => {
    it('classifies stokes, laminar, transitional, and turbulent ranges', () => {
      expect(classifyReynoldsRegime(0.2)).toBe('stokes');
      expect(classifyReynoldsRegime(1500)).toBe('laminar');
      expect(classifyReynoldsRegime(2100)).toBe('laminar');
      expect(classifyReynoldsRegime(2500)).toBe('transitional');
      expect(classifyReynoldsRegime(4000)).toBe('turbulent');
      expect(classifyReynoldsRegime(Number.NaN)).toBe('stokes');
    });
  });

  describe('calculateContinuity1D', () => {
    it('conserves discharge and computes Euler Bernoulli pressure drop accurately', () => {
      const res = calculateContinuity1D(0.2, 0.1, 1.0, 1000);
      expect(res.velocityRatio).toBeCloseTo(4, 6);
      expect(res.velocity2).toBeCloseTo(4.0, 6);
      expect(res.area1 * 1.0).toBeCloseTo(res.area2 * res.velocity2, 8);
      // 0.5 * 1000 * (16 - 1) = 7500 Pa
      expect(res.dynamicPressureDelta).toBeCloseTo(7500, 4);
    });
  });

  describe('calculateNavierStokesScales', () => {
    it('computes dimensionless numbers Re, Fr, Eu consistently', () => {
      const res = calculateNavierStokesScales({
        velocity: 0.5,
        length: 0.05,
        kinematicViscosity: 1.0e-6,
        density: 1000,
        pressureDiff: 250,
      });
      expect(res.dynamicViscosity).toBeCloseTo(1.0e-3, 10);
      expect(res.reynoldsNumber).toBeCloseTo(25000, 4);
      expect(res.froudeNumber).toBeCloseTo(0.5 / Math.sqrt(STANDARD_GRAVITY * 0.05), 6);
      expect(res.eulerNumber).toBeCloseTo(250 / (1000 * 0.25), 6);
      expect(res.viscousAccel / res.convectiveAccel).toBeCloseTo(res.invRe, 10);
      expect(res.gravityAccel / res.convectiveAccel).toBeCloseTo(res.invFrSq, 10);
      expect(res.regimeCode).toBe('turbulent');
    });

    it('guards against zero or negative inputs without producing NaN', () => {
      const res = calculateNavierStokesScales({
        velocity: 0,
        length: 0,
        kinematicViscosity: 0,
        density: 0,
        pressureDiff: 0,
      });
      expect(Number.isFinite(res.reynoldsNumber)).toBe(true);
      expect(Number.isFinite(res.froudeNumber)).toBe(true);
      expect(Number.isFinite(res.eulerNumber)).toBe(true);
    });
  });

  describe('calculateParallelPlateFlow', () => {
    it('matches pure Couette flow (dp/dx = 0)', () => {
      const res = calculateParallelPlateFlow({
        gapHeight: 0.01,
        upperVelocity: 0.2,
        pressureGradient: 0,
        kinematicViscosity: 1.0e-4,
        density: 900,
      });
      expect(res.modeCode).toBe('couette');
      expect(res.meanVelocity).toBeCloseTo(0.1, 8);
      expect(res.flowRatePerWidth).toBeCloseTo(0.001, 8);
      expect(res.tauBottom).toBeCloseTo(res.tauTop, 8);
      expect(res.tauBottom).toBeCloseTo((900 * 1.0e-4 * 0.2) / 0.01, 8);
      expect(res.yZeroShear).toBeNull();
      expect(res.hasBackflow).toBe(false);
    });

    it('matches pure plane Poiseuille flow (U = 0)', () => {
      const h = 0.02;
      const mu = 0.01; // rho=1000, nu=1e-5
      const dpdx = -60;
      const res = calculateParallelPlateFlow({
        gapHeight: h,
        upperVelocity: 0,
        pressureGradient: dpdx,
        kinematicViscosity: 1.0e-5,
        density: 1000,
      });
      expect(res.modeCode).toBe('poiseuille');
      const expectedUMax = (h * h * Math.abs(dpdx)) / (8 * mu);
      expect(res.uMax).toBeCloseTo(expectedUMax, 8);
      expect(res.meanVelocity).toBeCloseTo((2 / 3) * expectedUMax, 8);
      expect(res.uMaxPos).toBeCloseTo(h / 2, 8);
      expect(res.yZeroShear).toBeCloseTo(h / 2, 8);
      expect(res.tauBottom).toBeCloseTo((h * Math.abs(dpdx)) / 2, 8);
      expect(res.tauTop).toBeCloseTo(-res.tauBottom, 8);
      expect(res.poiseuilleRatio).toBeNull();
    });

    it('detects adverse pressure gradient backflow in combined Couette-Poiseuille flow', () => {
      const res = calculateParallelPlateFlow({
        gapHeight: 0.01,
        upperVelocity: 0.1,
        pressureGradient: 1200, // strong adverse gradient opposing +x plate motion
        kinematicViscosity: 1.0e-4,
        density: 1000,
      });
      expect(res.modeCode).toBe('combined');
      expect(res.hasBackflow).toBe(true);
      expect(res.uMin).toBeLessThan(0);
      expect(res.yZeroShear).not.toBeNull();
      expect(res.yZeroShear!).toBeGreaterThan(0);
      expect(res.yZeroShear!).toBeLessThan(0.01);
    });
  });

  describe('calculateHagenPoiseuillePipe', () => {
    it('satisfies exact parabolic profile, u_max/v_avg = 2, and f = 64/Re Darcy-Weisbach identity', () => {
      const D = 0.02;
      const L = 10;
      const deltaP = 500;
      const nu = 1.0e-5;
      const rho = 1000;
      const res = calculateHagenPoiseuillePipe({
        diameter: D,
        length: L,
        pressureDrop: deltaP,
        kinematicViscosity: nu,
        density: rho,
      });
      expect(res.velocityRatio).toBeCloseTo(2, 8);
      expect(res.maxVelocity).toBeCloseTo((deltaP * D * D) / (16 * rho * nu * L), 8);
      expect(res.discharge).toBeCloseTo((Math.PI * D ** 4 * deltaP) / (128 * rho * nu * L), 10);
      expect(res.wallShearStress).toBeCloseTo((deltaP * D) / (4 * L), 8);
      expect(res.headLoss).toBeCloseTo(deltaP / (rho * STANDARD_GRAVITY), 8);
      expect(res.frictionFactor).toBeCloseTo(64 / res.reynoldsNumber, 8);
      expect(res.darcyCheckHeadLoss).toBeCloseTo(res.headLoss, 8);
      expect(res.isLaminarValid).toBe(true);
      expect(res.samples).toHaveLength(41);
      expect(res.samples[0].u).toBeCloseTo(0, 10);
      expect(res.samples[20].u).toBeCloseTo(res.maxVelocity, 10);
      expect(res.samples[40].u).toBeCloseTo(0, 10);
    });

    it('handles zero pressure drop without division by zero or NaN', () => {
      const res = calculateHagenPoiseuillePipe({
        diameter: 0.05,
        length: 5,
        pressureDrop: 0,
        kinematicViscosity: 1.0e-6,
      });
      expect(res.meanVelocity).toBe(0);
      expect(res.reynoldsNumber).toBe(0);
      expect(res.frictionFactor).toBeNull();
      expect(res.darcyCheckHeadLoss).toBe(0);
      expect(Number.isNaN(res.headLoss)).toBe(false);
    });

    it('handles negative pressure drop (reverse flow) safely with positive Re and Darcy check', () => {
      const res = calculateHagenPoiseuillePipe({
        diameter: 0.02,
        length: 10,
        pressureDrop: -300,
        kinematicViscosity: 1.0e-5,
      });
      expect(res.meanVelocity).toBeLessThan(0);
      expect(res.reynoldsNumber).toBeGreaterThan(0);
      expect(res.frictionFactor).toBeGreaterThan(0);
      expect(res.darcyCheckHeadLoss).toBeCloseTo(Math.abs(res.headLoss), 8);
    });
  });
});

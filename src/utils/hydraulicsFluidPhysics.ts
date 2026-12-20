import { STANDARD_GRAVITY } from './civilPhysics';

export const WATER_DENSITY_20C = 998.2;
export const STANDARD_WATER_DENSITY = 1000;
export const DEFAULT_WATER_NU_20C = 1.0e-6; // m^2/s (water around 20 C)

export type LaminarPipeRegimeCode = 'stokes' | 'laminar' | 'transitional' | 'turbulent';
export type ParallelPlateModeCode = 'couette' | 'poiseuille' | 'combined';

export interface NavierStokesScaleInputs {
  velocity: number; // Characteristic velocity U (m/s)
  length: number; // Characteristic length L (m)
  kinematicViscosity: number; // Kinematic viscosity nu (m^2/s)
  density?: number; // Fluid density rho (kg/m^3)
  pressureDiff: number; // Characteristic pressure difference Delta p (Pa)
}

export interface NavierStokesScaleResult {
  density: number;
  dynamicViscosity: number; // mu = rho * nu (Pa*s)
  reynoldsNumber: number; // Re = U * L / nu
  froudeNumber: number; // Fr = U / sqrt(g * L)
  eulerNumber: number; // Eu = Delta p / (rho * U^2)
  convectiveAccel: number; // U^2 / L (m/s^2)
  viscousAccel: number; // nu * U / L^2 (m/s^2)
  pressureAccel: number; // Delta p / (rho * L) (m/s^2)
  gravityAccel: number; // g (m/s^2)
  shearStressScale: number; // mu * U / L (Pa)
  invRe: number; // 1 / Re (dimensionless viscous coefficient)
  invFrSq: number; // 1 / Fr^2 (dimensionless gravity coefficient)
  regimeCode: LaminarPipeRegimeCode;
}

export interface Continuity1DResult {
  area1: number; // m^2
  area2: number; // m^2
  discharge: number; // m^3/s
  velocity2: number; // m/s
  velocityRatio: number; // v2 / v1
  dynamicPressureDelta: number; // 0.5 * rho * (v2^2 - v1^2) (Pa), equals p1 - p2 in inviscid horizontal Euler flow
}

export function classifyReynoldsRegime(re: number): LaminarPipeRegimeCode {
  if (!Number.isFinite(re) || re < 1) return 'stokes';
  if (re <= 2100) return 'laminar';
  if (re < 4000) return 'transitional';
  return 'turbulent';
}

/**
 * Computes 1D steady incompressible continuity (A1 v1 = A2 v2) and horizontal
 * inviscid Euler (Bernoulli) pressure change Delta p = p1 - p2 = 0.5 rho (v2^2 - v1^2).
 */
export function calculateContinuity1D(
  diameter1: number,
  diameter2: number,
  velocity1: number,
  density = STANDARD_WATER_DENSITY
): Continuity1DResult {
  const d1 = Math.max(1e-4, Number.isFinite(diameter1) ? diameter1 : 0.1);
  const d2 = Math.max(1e-4, Number.isFinite(diameter2) ? diameter2 : 0.1);
  const v1 = Number.isFinite(velocity1) ? velocity1 : 0;
  const rho = Math.max(1, Number.isFinite(density) ? density : STANDARD_WATER_DENSITY);

  const area1 = (Math.PI * d1 * d1) / 4;
  const area2 = (Math.PI * d2 * d2) / 4;
  const discharge = area1 * v1;
  const velocity2 = discharge / area2;
  const velocityRatio = (d1 / d2) ** 2;
  const dynamicPressureDelta = 0.5 * rho * (velocity2 * velocity2 - v1 * v1);

  return {
    area1,
    area2,
    discharge,
    velocity2,
    velocityRatio,
    dynamicPressureDelta,
  };
}

/**
 * Computes characteristic scales and dimensionless numbers (Re, Fr, Eu) from
 * the nondimensionalized incompressible Navier-Stokes equation.
 */
export function calculateNavierStokesScales(
  inputs: NavierStokesScaleInputs
): NavierStokesScaleResult {
  const U = Math.max(1e-6, Number.isFinite(inputs.velocity) ? Math.abs(inputs.velocity) : 1);
  const L = Math.max(1e-5, Number.isFinite(inputs.length) ? Math.abs(inputs.length) : 1);
  const nu = Math.max(
    1e-9,
    Number.isFinite(inputs.kinematicViscosity) ? Math.abs(inputs.kinematicViscosity) : DEFAULT_WATER_NU_20C
  );
  const rho = Math.max(
    1,
    Number.isFinite(inputs.density ?? STANDARD_WATER_DENSITY)
      ? (inputs.density ?? STANDARD_WATER_DENSITY)
      : STANDARD_WATER_DENSITY
  );
  const deltaP = Number.isFinite(inputs.pressureDiff) ? Math.abs(inputs.pressureDiff) : 0;

  const mu = rho * nu;
  const re = (U * L) / nu;
  const fr = U / Math.sqrt(STANDARD_GRAVITY * L);
  const eu = deltaP / (rho * U * U);
  const convectiveAccel = (U * U) / L;
  const viscousAccel = (nu * U) / (L * L);
  const pressureAccel = deltaP / (rho * L);
  const gravityAccel = STANDARD_GRAVITY;
  const shearStressScale = (mu * U) / L;
  const invRe = re > 1e-12 ? 1 / re : Number.POSITIVE_INFINITY;
  const invFrSq = fr > 1e-12 ? 1 / (fr * fr) : Number.POSITIVE_INFINITY;

  return {
    density: rho,
    dynamicViscosity: mu,
    reynoldsNumber: re,
    froudeNumber: fr,
    eulerNumber: eu,
    convectiveAccel,
    viscousAccel,
    pressureAccel,
    gravityAccel,
    shearStressScale,
    invRe,
    invFrSq,
    regimeCode: classifyReynoldsRegime(re),
  };
}

export interface ParallelPlateInputs {
  gapHeight: number; // Plate spacing h (m)
  upperVelocity: number; // Upper plate velocity U at y = h (m/s)
  pressureGradient: number; // dp/dx (Pa/m); negative drives flow in +x direction
  kinematicViscosity: number; // nu (m^2/s)
  density?: number; // rho (kg/m^3)
}

export interface ParallelPlateSample {
  y: number; // Distance from lower fixed plate (m)
  yNorm: number; // y / h in [0, 1]
  u: number; // Combined velocity u(y) (m/s)
  uCouette: number; // Pure Couette component U * y / h (m/s)
  uPoiseuille: number; // Pure Poiseuille component (m/s)
  tau: number; // Shear stress mu * du/dy (Pa)
}

export interface ParallelPlateResult {
  density: number;
  dynamicViscosity: number; // mu (Pa*s)
  modeCode: ParallelPlateModeCode;
  flowRatePerWidth: number; // q (m^2/s)
  meanVelocity: number; // v_avg = q / h (m/s)
  reynoldsNumber: number; // Re_h = |v_avg| * h / nu
  tauBottom: number; // tau(0) (Pa)
  tauTop: number; // tau(h) (Pa)
  yZeroShear: number | null; // Location in [0, h] where tau(y) = 0, if any
  uMax: number; // Maximum velocity over [0, h] (m/s)
  uMin: number; // Minimum velocity over [0, h] (m/s)
  uMaxPos: number; // y where uMax occurs (m)
  hasBackflow: boolean; // True when uMin < -1e-9 (reverse flow due to adverse dp/dx)
  poiseuilleRatio: number | null; // P* = -(h^2 / (2 mu U)) * dp/dx when |U| > 1e-6
  isLaminarValid: boolean; // Re_h <= 1000..1500 typical parallel-plate laminar threshold (using 1500)
  samples: ParallelPlateSample[];
}

/**
 * Closed-form steady incompressible laminar flow between infinite parallel plates:
 *   y = 0 (fixed), y = h (moving at U), constant pressure gradient dp/dx.
 *
 *   u(y)   = U * (y/h) + (h^2 / (2 mu)) * (-dp/dx) * (y/h) * (1 - y/h)
 *   tau(y) = mu * (U/h) + (h / 2) * (-dp/dx) * (1 - 2 y/h)
 *   q      = U * h / 2 - (h^3 / (12 mu)) * (dp/dx)
 */
export function calculateParallelPlateFlow(inputs: ParallelPlateInputs): ParallelPlateResult {
  const h = Math.max(1e-4, Number.isFinite(inputs.gapHeight) ? inputs.gapHeight : 0.02);
  const U = Number.isFinite(inputs.upperVelocity) ? inputs.upperVelocity : 0;
  const dpdx = Number.isFinite(inputs.pressureGradient) ? inputs.pressureGradient : 0;
  const nu = Math.max(
    1e-9,
    Number.isFinite(inputs.kinematicViscosity) ? inputs.kinematicViscosity : DEFAULT_WATER_NU_20C
  );
  const rho = Math.max(
    1,
    Number.isFinite(inputs.density ?? STANDARD_WATER_DENSITY)
      ? (inputs.density ?? STANDARD_WATER_DENSITY)
      : STANDARD_WATER_DENSITY
  );

  const mu = rho * nu;
  const negDpdx = -dpdx;

  const evalU = (y: number) => {
    const eta = y / h;
    const uCouette = U * eta;
    const uPoiseuille = ((h * h) / (2 * mu)) * negDpdx * eta * (1 - eta);
    return { uCouette, uPoiseuille, u: uCouette + uPoiseuille };
  };

  const evalTau = (y: number) => {
    const eta = y / h;
    return (mu * U) / h + 0.5 * h * negDpdx * (1 - 2 * eta);
  };

  const flowRatePerWidth = 0.5 * U * h + ((h * h * h) / (12 * mu)) * negDpdx;
  const meanVelocity = flowRatePerWidth / h;
  const reynoldsNumber = (Math.abs(meanVelocity) * h) / nu;
  const tauBottom = evalTau(0);
  const tauTop = evalTau(h);

  let yZeroShear: number | null = null;
  if (Math.abs(negDpdx) > 1e-12) {
    const yStar = 0.5 * h + (mu * U) / (h * negDpdx);
    if (yStar >= -1e-12 && yStar <= h + 1e-12) {
      yZeroShear = Math.max(0, Math.min(h, yStar));
    }
  }

  const candidates = [0, h];
  if (yZeroShear !== null) {
    candidates.push(yZeroShear);
  }
  let uMax = -Infinity;
  let uMin = Infinity;
  let uMaxPos = 0;
  for (const cy of candidates) {
    const val = evalU(cy).u;
    if (val > uMax) {
      uMax = val;
      uMaxPos = cy;
    }
    if (val < uMin) {
      uMin = val;
    }
  }

  const hasBackflow = uMin < -1e-9;
  const isCouettePure = Math.abs(dpdx) <= 1e-9;
  const isPoiseuillePure = Math.abs(U) <= 1e-9;
  const modeCode: ParallelPlateModeCode = isCouettePure
    ? 'couette'
    : isPoiseuillePure
      ? 'poiseuille'
      : 'combined';
  const poiseuilleRatio =
    Math.abs(U) > 1e-9 ? ((h * h) / (2 * mu * U)) * negDpdx : null;

  const sampleCount = 40;
  const samples: ParallelPlateSample[] = [];
  for (let i = 0; i <= sampleCount; i++) {
    const yNorm = i / sampleCount;
    const y = yNorm * h;
    const { uCouette, uPoiseuille, u } = evalU(y);
    const tau = evalTau(y);
    samples.push({ y, yNorm, u, uCouette, uPoiseuille, tau });
  }

  return {
    density: rho,
    dynamicViscosity: mu,
    modeCode,
    flowRatePerWidth,
    meanVelocity,
    reynoldsNumber,
    tauBottom,
    tauTop,
    yZeroShear,
    uMax,
    uMin,
    uMaxPos,
    hasBackflow,
    poiseuilleRatio,
    isLaminarValid: reynoldsNumber <= 1500,
    samples,
  };
}

export interface HagenPoiseuilleInputs {
  diameter: number; // Pipe inner diameter D (m)
  length: number; // Pipe length L (m)
  pressureDrop: number; // Delta p = p1 - p2 (Pa)
  kinematicViscosity: number; // nu (m^2/s)
  density?: number; // rho (kg/m^3)
}

export interface PipeProfileSample {
  r: number; // Signed radial coordinate in [-R, R] (m)
  rNorm: number; // r / R in [-1, 1]
  u: number; // Velocity u(r) (m/s)
  tau: number; // Shear stress tau(r) = (dp / 2L) * r (Pa), signed with r
}

export interface HagenPoiseuilleResult {
  radius: number; // R = D / 2 (m)
  area: number; // A = pi D^2 / 4 (m^2)
  density: number;
  dynamicViscosity: number; // mu (Pa*s)
  pressureGradient: number; // Delta p / L (Pa/m)
  maxVelocity: number; // u_max at r = 0 (m/s)
  meanVelocity: number; // v_avg = u_max / 2 (m/s)
  velocityRatio: number; // u_max / v_avg (= 2 when nonzero flow)
  discharge: number; // Q = pi D^4 Delta p / (128 mu L) (m^3/s)
  wallShearStress: number; // tau_0 = Delta p * D / (4 L) (Pa)
  headLoss: number; // h_f = Delta p / (rho * g) (m)
  reynoldsNumber: number; // Re = |v_avg| * D / nu
  frictionFactor: number | null; // f = 64 / Re (null if Re == 0)
  darcyCheckHeadLoss: number; // f * (L / D) * v^2 / (2 g) (m) — matches |headLoss|
  isLaminarValid: boolean; // Re <= 2100
  regimeCode: LaminarPipeRegimeCode;
  samples: PipeProfileSample[];
}

/**
 * Hagen-Poiseuille laminar flow solver for a circular pipe of diameter D and length L.
 * Uses SI units and STANDARD_GRAVITY = 9.80665 m/s^2.
 */
export function calculateHagenPoiseuillePipe(
  inputs: HagenPoiseuilleInputs
): HagenPoiseuilleResult {
  const D = Math.max(1e-4, Number.isFinite(inputs.diameter) ? inputs.diameter : 0.05);
  const L = Math.max(1e-4, Number.isFinite(inputs.length) ? inputs.length : 10);
  const deltaP = Number.isFinite(inputs.pressureDrop) ? inputs.pressureDrop : 0;
  const nu = Math.max(
    1e-9,
    Number.isFinite(inputs.kinematicViscosity) ? inputs.kinematicViscosity : DEFAULT_WATER_NU_20C
  );
  const rho = Math.max(
    1,
    Number.isFinite(inputs.density ?? STANDARD_WATER_DENSITY)
      ? (inputs.density ?? STANDARD_WATER_DENSITY)
      : STANDARD_WATER_DENSITY
  );

  const R = D / 2;
  const area = (Math.PI * D * D) / 4;
  const mu = rho * nu;
  const pressureGradient = deltaP / L;
  const maxVelocity = (pressureGradient * D * D) / (16 * mu);
  const meanVelocity = maxVelocity / 2;
  const discharge = area * meanVelocity;
  const wallShearStress = (pressureGradient * D) / 4;
  const headLoss = deltaP / (rho * STANDARD_GRAVITY);
  const reynoldsNumber = (Math.abs(meanVelocity) * D) / nu;
  const frictionFactor = reynoldsNumber > 1e-12 ? 64 / reynoldsNumber : null;
  const darcyCheckHeadLoss =
    frictionFactor !== null
      ? frictionFactor * (L / D) * ((meanVelocity * meanVelocity) / (2 * STANDARD_GRAVITY))
      : 0;

  const sampleCount = 40;
  const samples: PipeProfileSample[] = [];
  for (let i = 0; i <= sampleCount; i++) {
    const rNorm = -1 + (2 * i) / sampleCount;
    const r = rNorm * R;
    const u = maxVelocity * (1 - rNorm * rNorm);
    const tau = wallShearStress * rNorm;
    samples.push({ r, rNorm, u, tau });
  }

  return {
    radius: R,
    area,
    density: rho,
    dynamicViscosity: mu,
    pressureGradient,
    maxVelocity,
    meanVelocity,
    velocityRatio: Math.abs(meanVelocity) > 1e-15 ? maxVelocity / meanVelocity : 2,
    discharge,
    wallShearStress,
    headLoss,
    reynoldsNumber,
    frictionFactor,
    darcyCheckHeadLoss,
    isLaminarValid: reynoldsNumber <= 2100,
    regimeCode: classifyReynoldsRegime(reynoldsNumber),
    samples,
  };
}

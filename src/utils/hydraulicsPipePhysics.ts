import { STANDARD_GRAVITY } from './civilPhysics';
import { DEFAULT_WATER_NU_20C, STANDARD_WATER_DENSITY } from './hydraulicsFluidPhysics';

export type PipeFlowRegimeCode = 'laminar' | 'transitional' | 'turbulent';
export type FrictionMethodCode = 'none' | 'laminar' | 'transitional-colebrook' | 'colebrook';

export function classifyPipeFlowRegime(re: number): PipeFlowRegimeCode {
  if (!Number.isFinite(re) || re <= 2100) return 'laminar';
  if (re < 4000) return 'transitional';
  return 'turbulent';
}

export interface ReynoldsStressInputs {
  density?: number; // rho (kg/m^3)
  meanVelocity: number; // u_bar (m/s)
  uPrimeRms: number; // sqrt(u'^2_bar) (m/s)
  vPrimeRms: number; // sqrt(v'^2_bar) (m/s)
  correlationCoeff: number; // r_uv in [-1, 1] (typically -0.4 to -0.5 in shear layers)
  kinematicViscosity: number; // nu (m^2/s)
  meanShearRate: number; // d(u_bar)/dy (1/s)
}

export interface ReynoldsStressResult {
  density: number;
  dynamicViscosity: number; // mu (Pa*s)
  turbulenceIntensity: number; // u'_rms / |u_bar| (0 if u_bar == 0)
  uPrimeVPrimeBar: number; // r_uv * u'_rms * v'_rms (m^2/s^2)
  reynoldsStress: number; // tau_t = -rho * u'v'_bar (Pa)
  viscousStress: number; // tau_v = mu * d(u_bar)/dy (Pa)
  totalStress: number; // tau = tau_v + tau_t (Pa)
  turbulentSharePercent: number; // |tau_t| / (|tau_v| + |tau_t|) * 100
}

export function calculateReynoldsStress(inputs: ReynoldsStressInputs): ReynoldsStressResult {
  const rho = Math.max(1, Number.isFinite(inputs.density ?? STANDARD_WATER_DENSITY) ? (inputs.density ?? STANDARD_WATER_DENSITY) : STANDARD_WATER_DENSITY);
  const uBar = Number.isFinite(inputs.meanVelocity) ? inputs.meanVelocity : 0;
  const uRms = Math.max(0, Number.isFinite(inputs.uPrimeRms) ? inputs.uPrimeRms : 0);
  const vRms = Math.max(0, Number.isFinite(inputs.vPrimeRms) ? inputs.vPrimeRms : 0);
  const rUv = Math.max(-1, Math.min(1, Number.isFinite(inputs.correlationCoeff) ? inputs.correlationCoeff : 0));
  const nu = Math.max(1e-9, Number.isFinite(inputs.kinematicViscosity) ? inputs.kinematicViscosity : DEFAULT_WATER_NU_20C);
  const dudy = Number.isFinite(inputs.meanShearRate) ? inputs.meanShearRate : 0;

  const mu = rho * nu;
  const uPrimeVPrimeBar = rUv * uRms * vRms;
  const reynoldsStress = -rho * uPrimeVPrimeBar;
  const viscousStress = mu * dudy;
  const totalStress = viscousStress + reynoldsStress;
  const denom = Math.abs(viscousStress) + Math.abs(reynoldsStress);
  const turbulentSharePercent = denom > 1e-12 ? (Math.abs(reynoldsStress) / denom) * 100 : 0;
  const turbulenceIntensity = Math.abs(uBar) > 1e-9 ? uRms / Math.abs(uBar) : 0;

  return {
    density: rho,
    dynamicViscosity: mu,
    turbulenceIntensity,
    uPrimeVPrimeBar,
    reynoldsStress,
    viscousStress,
    totalStress,
    turbulentSharePercent,
  };
}

export interface ReynoldsTimeSample {
  t: number;
  u: number;
  uMean: number;
  uPrime: number;
}

/**
 * Generates a deterministic pseudo-turbulent time series illustrating Reynolds decomposition
 * u(t) = u_bar + u'(t) with zero sample mean fluctuation.
 */
export function generateReynoldsTimeSeries(
  meanVelocity: number,
  fluctuationRms: number,
  count = 60
): ReynoldsTimeSample[] {
  const n = Math.max(16, count);
  const raw: number[] = [];
  for (let i = 0; i < n; i++) {
    const phase = (2 * Math.PI * i) / n;
    const val =
      0.5 * Math.sin(3 * phase + 0.4) +
      0.32 * Math.sin(7 * phase + 1.7) +
      0.22 * Math.sin(13 * phase + 2.9) +
      0.16 * Math.cos(19 * phase + 0.8);
    raw.push(val);
  }
  const avg = raw.reduce((s, v) => s + v, 0) / n;
  const centered = raw.map((v) => v - avg);
  const variance = centered.reduce((s, v) => s + v * v, 0) / n;
  const scale = variance > 1e-12 ? fluctuationRms / Math.sqrt(variance) : 0;

  return centered.map((c, i) => {
    const uPrime = c * scale;
    return {
      t: i / (n - 1),
      u: meanVelocity + uPrime,
      uMean: meanVelocity,
      uPrime,
    };
  });
}

export interface ColebrookResult {
  f: number | null;
  iterations: number;
  converged: boolean;
  methodCode: FrictionMethodCode;
  swameeJainApprox: number | null;
}

/**
 * Solves the implicit Colebrook-White equation for the Darcy friction factor f:
 *   1 / sqrt(f) = -2 log10( (eps/D)/3.7 + 2.51 / (Re * sqrt(f)) )
 *
 * Uses exact laminar f = 64/Re for Re <= 2100 and safeguarded bisection + Newton
 * bracketed on [0.006, 0.12] for Re > 2100.
 */
export function solveColebrookWhite(
  reynoldsNumber: number,
  relativeRoughness: number
): ColebrookResult {
  if (!Number.isFinite(reynoldsNumber) || reynoldsNumber <= 1e-12) {
    return {
      f: null,
      iterations: 0,
      converged: false,
      methodCode: 'none',
      swameeJainApprox: null,
    };
  }

  const re = Math.abs(reynoldsNumber);
  const relEps = Math.max(0, Number.isFinite(relativeRoughness) ? relativeRoughness : 0);

  if (re <= 2100) {
    return {
      f: 64 / re,
      iterations: 1,
      converged: true,
      methodCode: 'laminar',
      swameeJainApprox: null,
    };
  }

  const sjDenom = Math.log10(relEps / 3.7 + 5.74 / Math.pow(re, 0.9));
  const swameeJainApprox = sjDenom !== 0 ? 0.25 / (sjDenom * sjDenom) : null;

  // Residual g(x) = x + 2 log10(relEps/3.7 + 2.51*x/re), where x = 1/sqrt(f)
  const g = (x: number) => x + 2 * Math.log10(relEps / 3.7 + (2.51 * x) / re);
  let xLow = 1 / Math.sqrt(0.15); // high f
  let xHigh = 1 / Math.sqrt(0.005); // low f

  // Expand bracket defensively if extreme smooth/high-Re
  while (g(xHigh) < 0 && xHigh < 50) {
    xHigh *= 1.5;
  }
  while (g(xLow) > 0 && xLow > 1) {
    xLow *= 0.7;
  }

  let x =
    swameeJainApprox && swameeJainApprox > 0
      ? Math.max(xLow, Math.min(xHigh, 1 / Math.sqrt(swameeJainApprox)))
      : 0.5 * (xLow + xHigh);

  let converged = false;
  let iterations = 0;
  for (let i = 1; i <= 60; i++) {
    iterations = i;
    const fx = g(x);
    if (Math.abs(fx) < 1e-10) {
      converged = true;
      break;
    }
    if (fx > 0) {
      xHigh = x;
    } else {
      xLow = x;
    }
    x = 0.5 * (xLow + xHigh);
    if (Math.abs(xHigh - xLow) < 1e-10) {
      converged = true;
      break;
    }
  }

  const f = 1 / (x * x);
  const methodCode: FrictionMethodCode = re < 4000 ? 'transitional-colebrook' : 'colebrook';

  return {
    f,
    iterations,
    converged,
    methodCode,
    swameeJainApprox,
  };
}

export interface PipeFrictionInputs {
  diameter: number; // Inner diameter D (m)
  length: number; // Pipe length L (m)
  discharge: number; // Flow rate Q (m^3/s)
  kinematicViscosity: number; // nu (m^2/s)
  roughnessMm: number; // Absolute roughness epsilon (mm)
  upstreamEgl?: number; // Upstream energy grade line H1 (m)
  density?: number; // rho (kg/m^3)
}

export interface PipeFrictionResult {
  area: number; // m^2
  velocity: number; // v = Q / A (m/s)
  reynoldsNumber: number; // Re = |v| D / nu
  relativeRoughness: number; // eps / D
  regimeCode: PipeFlowRegimeCode;
  frictionMethodCode: FrictionMethodCode;
  frictionFactor: number | null; // f
  swameeJainApprox: number | null;
  iterations: number;
  velocityHead: number; // v^2 / (2g) (m)
  headLoss: number; // h_f = f * (L/D) * v^2/(2g) (m)
  frictionSlope: number; // I_f = h_f / L (-)
  pressureDropKpa: number; // rho * g * h_f / 1000 (kPa)
  egl1: number; // m
  egl2: number; // m
  hgl1: number; // m
  hgl2: number; // m
}

export function calculatePipeFrictionLoss(inputs: PipeFrictionInputs): PipeFrictionResult {
  const D = Math.max(1e-4, Number.isFinite(inputs.diameter) ? inputs.diameter : 0.2);
  const L = Math.max(1e-4, Number.isFinite(inputs.length) ? inputs.length : 100);
  const Q = Math.max(0, Number.isFinite(inputs.discharge) ? inputs.discharge : 0);
  const nu = Math.max(1e-9, Number.isFinite(inputs.kinematicViscosity) ? inputs.kinematicViscosity : DEFAULT_WATER_NU_20C);
  const epsMm = Math.max(0, Number.isFinite(inputs.roughnessMm) ? inputs.roughnessMm : 0);
  const rho = Math.max(1, Number.isFinite(inputs.density ?? STANDARD_WATER_DENSITY) ? (inputs.density ?? STANDARD_WATER_DENSITY) : STANDARD_WATER_DENSITY);

  const area = (Math.PI * D * D) / 4;
  const velocity = Q / area;
  const reynoldsNumber = (velocity * D) / nu;
  const relativeRoughness = epsMm / 1000 / D;
  const regimeCode = classifyPipeFlowRegime(reynoldsNumber);
  const cb = solveColebrookWhite(reynoldsNumber, relativeRoughness);
  const velocityHead = (velocity * velocity) / (2 * STANDARD_GRAVITY);
  const headLoss = cb.f !== null ? cb.f * (L / D) * velocityHead : 0;
  const frictionSlope = headLoss / L;
  const pressureDropKpa = (rho * STANDARD_GRAVITY * headLoss) / 1000;
  const egl1 = inputs.upstreamEgl ?? Math.max(10, headLoss * 1.35 + velocityHead * 2 + 2);
  const egl2 = egl1 - headLoss;
  const hgl1 = egl1 - velocityHead;
  const hgl2 = egl2 - velocityHead;

  return {
    area,
    velocity,
    reynoldsNumber,
    relativeRoughness,
    regimeCode,
    frictionMethodCode: cb.methodCode,
    frictionFactor: cb.f,
    swameeJainApprox: cb.swameeJainApprox,
    iterations: cb.iterations,
    velocityHead,
    headLoss,
    frictionSlope,
    pressureDropKpa,
    egl1,
    egl2,
    hgl1,
    hgl2,
  };
}

export const MOODY_RELATIVE_ROUGHNESS_LIST = [
  0,
  0.0001,
  0.0005,
  0.001,
  0.005,
  0.01,
  0.02,
  0.05,
] as const;

export interface MoodyCurve {
  relativeRoughness: number;
  points: { re: number; f: number }[];
}

export function buildMoodyCurves(): {
  laminar: { re: number; f: number }[];
  turbulent: MoodyCurve[];
} {
  const laminar = [
    { re: 600, f: 64 / 600 },
    { re: 1000, f: 64 / 1000 },
    { re: 1500, f: 64 / 1500 },
    { re: 2100, f: 64 / 2100 },
  ];

  const reMinLog = Math.log10(4000);
  const reMaxLog = Math.log10(1e8);
  const steps = 28;
  const turbulent: MoodyCurve[] = MOODY_RELATIVE_ROUGHNESS_LIST.map((relEps) => {
    const points: { re: number; f: number }[] = [];
    for (let i = 0; i <= steps; i++) {
      const re = Math.pow(10, reMinLog + ((reMaxLog - reMinLog) * i) / steps);
      const res = solveColebrookWhite(re, relEps);
      if (res.f !== null) {
        points.push({ re, f: res.f });
      }
    }
    return { relativeRoughness: relEps, points };
  });

  return { laminar, turbulent };
}

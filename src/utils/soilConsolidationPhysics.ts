export type DrainageCondition = 'double' | 'single';
export type SettlementMethod = 'mv' | 'cc';

export interface ConsolidationInput {
  layerThicknessM: number; // H (m), > 0
  drainage: DrainageCondition; // 'double' => Hd = H/2, 'single' => Hd = H (drained at top z=0, impermeable at z=H)
  cvM2PerDay: number; // c_v (m^2/day), > 0
  timeDays: number; // t (days), >= 0
  initialExcessPorePressureKpa: number; // u_0 = Δσ (kPa), >= 0
}

export interface ConsolidationSettlementMvInput {
  layerThicknessM: number; // H (m)
  mvM2PerKn: number; // m_v (m^2/kN)
  deltaSigmaKpa: number; // Δσ′ (kPa)
}

export interface ConsolidationSettlementCcInput {
  layerThicknessM: number; // H (m)
  initialVoidRatio: number; // e_0
  compressionIndex: number; // C_c
  sigmaV0PrimeKpa: number; // σ′_v0 (kPa), > 0
  deltaSigmaKpa: number; // Δσ′ (kPa), >= 0
}

export interface IsochronePoint {
  zM: number;
  zNorm: number; // z / H in [0, 1]
  porePressureRatio: number; // u(z, Tv) / u_0 in [0, 1]
  excessPorePressureKpa: number; // u(z, Tv) (kPa)
  effectiveStressIncKpa: number; // Δσ′(z, Tv) = u_0 - u(z, Tv) (kPa)
  effectiveStressRatio: number; // 1 - u/u_0 in [0, 1]
}

export interface UCurvePoint {
  tv: number;
  logTv: number;
  sqrtTv: number;
  uExact: number; // [0, 1]
  uApprox: number; // [0, 1]
}

export interface MilestoneTimes {
  t50Days: number;
  t90Days: number;
  t95Days: number;
}

/** Exact time factor T_v for average degree of consolidation U = 50% */
export const TV_50 = 0.196730739523705;
/** Exact time factor T_v for average degree of consolidation U = 90% */
export const TV_90 = 0.8480854080460254;
/** Exact time factor T_v for average degree of consolidation U = 95% */
export const TV_95 = 1.1290073767296458;

/**
 * Default input parameters for interactive exploration.
 * Soil mechanics sign convention: compression positive (+), tension negative (−).
 * With H = 6 m, double drainage (H_d = 3 m), c_v = 0.05 m²/day, t = 36 days => T_v = 0.2.
 */
export const DEFAULT_CONSOLIDATION_INPUT: ConsolidationInput = {
  layerThicknessM: 6,
  drainage: 'double',
  cvM2PerDay: 0.05,
  timeDays: 36,
  initialExcessPorePressureKpa: 100,
};

const SQRT_PI = Math.sqrt(Math.PI);
const TWO_OVER_SQRT_PI = 2 / SQRT_PI;
const ONE_OVER_SQRT_PI = 1 / SQRT_PI;
const SMALL_TV_THRESHOLD = 0.05;
const SERIES_TOLERANCE = 1e-15;
const MAX_AUTO_TERMS = 4000;
const APPROX_TV_THRESHOLD = 0.283;

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

/**
 * High-accuracy complementary error function erfc(x) for x >= 0.
 * Uses the positive-term Taylor series for erf(x) when x < 1.5 and
 * the Laplace continued fraction via modified Lentz iteration when x >= 1.5.
 */
function erfcPositive(x: number): number {
  if (x <= 0) return 1;
  if (x > 27) return 0; // exp(-x^2) underflows below IEEE-754 double subnormal precision

  const x2 = x * x;

  if (x < 1.5) {
    // erf(x) = (2/sqrt(pi)) * exp(-x^2) * sum_{k=0}^inf (2^k * x^(2k+1)) / (1*3*...*(2k+1))
    let term = x;
    let sum = x;
    for (let k = 1; k < 100; k++) {
      term *= (2 * x2) / (2 * k + 1);
      sum += term;
      if (term <= sum * 1e-16) break;
    }
    const erfVal = TWO_OVER_SQRT_PI * Math.exp(-x2) * sum;
    return clamp(1 - erfVal, 0, 1);
  }

  // erfc(x) = (exp(-x^2) / (x * sqrt(pi))) * [1 / (1 + q / (1 + 2q / (1 + 3q / ...)))]
  // where q = 1 / (2 x^2).
  const q = 0.5 / x2;
  const tiny = 1e-300;
  let f = 1;
  let c = 1;
  let d = 0;

  for (let n = 1; n < 200; n++) {
    const a = n * q;
    d = 1 + a * d;
    if (Math.abs(d) < tiny) d = tiny;
    c = 1 + a / c;
    if (Math.abs(c) < tiny) c = tiny;
    d = 1 / d;
    const delta = c * d;
    f *= delta;
    if (Math.abs(delta - 1) <= 1e-15) break;
  }

  const val = (Math.exp(-x2) * ONE_OVER_SQRT_PI) / (x * f);
  return clamp(val, 0, 1);
}

/**
 * Integrated complementary error function ierfc(x) = exp(-x^2)/sqrt(pi) - x * erfc(x)
 * for x >= 0.
 */
function ierfcPositive(x: number): number {
  if (x <= 0) return ONE_OVER_SQRT_PI;
  if (x > 27) return 0;
  const val = ONE_OVER_SQRT_PI * Math.exp(-x * x) - x * erfcPositive(x);
  return Math.max(0, val);
}

/**
 * Returns the maximum drainage path length H_d (m).
 * Double drainage: H_d = H / 2. Single drainage: H_d = H.
 */
export function getDrainagePathLength(H: number, drainage: DrainageCondition): number {
  if (!Number.isFinite(H) || H <= 0) return 0;
  return drainage === 'double' ? H * 0.5 : H;
}

/**
 * Computes the dimensionless Terzaghi time factor T_v = c_v * t / H_d^2.
 */
export function computeTimeFactor(
  cvM2PerDay: number,
  timeDays: number,
  H: number,
  drainage: DrainageCondition,
): number {
  const hd = getDrainagePathLength(H, drainage);
  if (hd <= 0 || !Number.isFinite(cvM2PerDay) || cvM2PerDay <= 0) return 0;
  if (!Number.isFinite(timeDays) || timeDays <= 0) return 0;
  return (cvM2PerDay * timeDays) / (hd * hd);
}

/**
 * Computes elapsed time t (days) corresponding to time factor T_v: t = T_v * H_d^2 / c_v.
 */
export function computeTimeFromTv(
  tv: number,
  cvM2PerDay: number,
  H: number,
  drainage: DrainageCondition,
): number {
  const hd = getDrainagePathLength(H, drainage);
  if (hd <= 0 || !Number.isFinite(cvM2PerDay) || cvM2PerDay <= 0) return 0;
  if (!Number.isFinite(tv) || tv <= 0) return 0;
  return (tv * hd * hd) / cvM2PerDay;
}

/**
 * Computes normalized excess pore water pressure ratio u(z, T_v) / u_0 in [0, 1].
 * Soil mechanics compression-positive convention: initial uniform loading Δσ produces
 * u_0 = Δσ > 0, which dissipates monotonically toward 0 as effective stress Δσ′ grows.
 *
 * When `terms` is omitted:
 * - For T_v < 0.05, evaluates the exact method-of-images erfc representation so tiny T_v
 *   is free of Gibbs ringing and accurate to machine precision.
 * - For T_v >= 0.05, evaluates the exact Fourier series until exp(-M^2 * T_v) < 1e-15.
 * When `terms` is explicitly provided, evaluates the exact Fourier series with `terms` terms.
 */
export function computePorePressureRatio(
  zNorm: number,
  tv: number,
  drainage: DrainageCondition,
  terms?: number,
): number {
  if (!Number.isFinite(zNorm)) return 0;
  const zn = clamp(zNorm, 0, 1);

  // Enforce exact drained boundary conditions (z = 0 always; z = H for double drainage)
  if (zn === 0 || (drainage === 'double' && zn === 1)) {
    return 0;
  }

  if (!Number.isFinite(tv)) {
    return tv === Infinity ? 0 : 1;
  }
  if (tv <= 0) {
    return 1;
  }

  const zScaled = drainage === 'double' ? 2 * zn : zn;

  if (terms === undefined && tv < SMALL_TV_THRESHOLD) {
    // Symmetric folding onto (0, 1] for double drainage
    const zEff = zScaled <= 1 ? zScaled : 2 - zScaled;
    const invTwoSqrtTv = 0.5 / Math.sqrt(tv);
    let drainedRatio = 0;

    for (let n = 0; n < 50; n++) {
      const a1 = (2 * n + zEff) * invTwoSqrtTv;
      const a2 = (2 * n + 2 - zEff) * invTwoSqrtTv;
      const contrib = erfcPositive(a1) + erfcPositive(a2);
      drainedRatio += n % 2 === 0 ? contrib : -contrib;
      if (contrib < SERIES_TOLERANCE) break;
    }

    return clamp(1 - drainedRatio, 0, 1);
  }

  const maxTerms =
    terms === undefined ? MAX_AUTO_TERMS : Math.max(1, Math.floor(terms));
  let sum = 0;

  for (let m = 0; m < maxTerms; m++) {
    const bigM = ((2 * m + 1) * Math.PI) * 0.5;
    const decay = Math.exp(-bigM * bigM * tv);
    if (terms === undefined && decay < SERIES_TOLERANCE) break;
    sum += (2 / bigM) * Math.sin(bigM * zScaled) * decay;
  }

  return clamp(sum, 0, 1);
}

/**
 * Computes the exact average degree of consolidation U(T_v) in [0, 1].
 *
 * Fourier series: U(T_v) = 1 - sum_{m=0}^{N-1} (2 / M^2) * exp(-M^2 * T_v), M = (2m + 1) * π / 2.
 * When `terms` is omitted and 0 < T_v < 0.05, uses the mathematically identical
 * method-of-images ierfc expansion for rapid, ringing-free convergence.
 */
export function computeAverageDegreeOfConsolidation(
  tv: number,
  terms?: number,
): number {
  if (!Number.isFinite(tv)) {
    return tv > 0 ? 1 : 0;
  }
  if (tv <= 0) return 0;

  if (terms === undefined && tv < SMALL_TV_THRESHOLD) {
    const sqrtTv = Math.sqrt(tv);
    const invSqrtTv = 1 / sqrtTv;
    let sum = 0;

    for (let n = 1; n < 50; n++) {
      const term = ierfcPositive(n * invSqrtTv);
      sum += n % 2 === 1 ? -term : term;
      if (term < SERIES_TOLERANCE) break;
    }

    return clamp(2 * sqrtTv * ONE_OVER_SQRT_PI + 4 * sqrtTv * sum, 0, 1);
  }

  const maxTerms =
    terms === undefined ? MAX_AUTO_TERMS : Math.max(1, Math.floor(terms));
  let remaining = 0;

  for (let m = 0; m < maxTerms; m++) {
    const bigM = ((2 * m + 1) * Math.PI) * 0.5;
    const decay = Math.exp(-bigM * bigM * tv);
    const term = (2 / (bigM * bigM)) * decay;
    remaining += term;
    if (terms === undefined && decay < SERIES_TOLERANCE) break;
  }

  return clamp(1 - remaining, 0, 1);
}

/**
 * Computes the standard Casagrande / Taylor approximation for average degree of consolidation:
 * - T_v <= 0.283: U ≈ sqrt(4 * T_v / π)
 * - T_v >  0.283: U ≈ 1 - 10^(-(T_v + 0.085) / 0.933)
 */
export function computeApproxDegreeOfConsolidation(tv: number): number {
  if (!Number.isFinite(tv)) {
    return tv > 0 ? 1 : 0;
  }
  if (tv <= 0) return 0;

  if (tv <= APPROX_TV_THRESHOLD) {
    return clamp(Math.sqrt((4 * tv) / Math.PI), 0, 1);
  }

  return clamp(1 - 10 ** (-(tv + 0.085) / 0.933), 0, 1);
}

/**
 * Inverts the exact Terzaghi U(T_v) relationship via bisection to find T_v for a target U.
 */
export function computeTvForTargetU(targetU: number): number {
  if (!Number.isFinite(targetU) || targetU <= 0) return 0;
  if (targetU >= 1) return Number.POSITIVE_INFINITY;

  let lo = 0;
  let hi = 1;
  while (computeAverageDegreeOfConsolidation(hi) < targetU && hi < 1e6) {
    hi *= 2;
  }

  for (let iter = 0; iter < 80; iter++) {
    const mid = 0.5 * (lo + hi);
    if (computeAverageDegreeOfConsolidation(mid) < targetU) {
      lo = mid;
    } else {
      hi = mid;
    }
    if (hi - lo <= Math.max(1e-15, hi * 1e-14)) break;
  }

  return 0.5 * (lo + hi);
}

/**
 * Computes milestone consolidation times t_50, t_90, and t_95 (days).
 */
export function computeMilestoneTimes(
  cvM2PerDay: number,
  H: number,
  drainage: DrainageCondition,
): MilestoneTimes {
  return {
    t50Days: computeTimeFromTv(TV_50, cvM2PerDay, H, drainage),
    t90Days: computeTimeFromTv(TV_90, cvM2PerDay, H, drainage),
    t95Days: computeTimeFromTv(TV_95, cvM2PerDay, H, drainage),
  };
}

/**
 * Computes ultimate primary consolidation settlement S_∞ (m) using the
 * coefficient of volume compressibility m_v method: S_∞ = m_v * Δσ′ * H.
 */
export function computeUltimateSettlementMv(
  input: ConsolidationSettlementMvInput,
): number {
  const { layerThicknessM, mvM2PerKn, deltaSigmaKpa } = input;
  if (
    !Number.isFinite(layerThicknessM) ||
    !Number.isFinite(mvM2PerKn) ||
    !Number.isFinite(deltaSigmaKpa) ||
    layerThicknessM <= 0 ||
    mvM2PerKn <= 0 ||
    deltaSigmaKpa <= 0
  ) {
    return 0;
  }
  // 1 kPa = 1 kN/m^2, so m_v (m^2/kN) * Δσ′ (kN/m^2) is dimensionless strain
  return mvM2PerKn * deltaSigmaKpa * layerThicknessM;
}

/**
 * Computes ultimate primary consolidation settlement S_∞ (m) for a normally
 * consolidated clay using the compression index C_c and initial void ratio e_0:
 * S_∞ = H * (C_c / (1 + e_0)) * log10((σ′_v0 + Δσ′) / σ′_v0).
 */
export function computeUltimateSettlementCc(
  input: ConsolidationSettlementCcInput,
): number {
  const {
    layerThicknessM,
    initialVoidRatio,
    compressionIndex,
    sigmaV0PrimeKpa,
    deltaSigmaKpa,
  } = input;

  if (
    !Number.isFinite(layerThicknessM) ||
    !Number.isFinite(initialVoidRatio) ||
    !Number.isFinite(compressionIndex) ||
    !Number.isFinite(sigmaV0PrimeKpa) ||
    !Number.isFinite(deltaSigmaKpa) ||
    layerThicknessM <= 0 ||
    initialVoidRatio < 0 ||
    compressionIndex <= 0 ||
    sigmaV0PrimeKpa <= 0 ||
    deltaSigmaKpa <= 0
  ) {
    return 0;
  }

  return (
    layerThicknessM *
    (compressionIndex / (1 + initialVoidRatio)) *
    Math.log10((sigmaV0PrimeKpa + deltaSigmaKpa) / sigmaV0PrimeKpa)
  );
}

/**
 * Computes consolidation settlement S(t) = U(T_v) * S_∞ (m).
 */
export function computeSettlementAtTime(
  ultimateSettlementM: number,
  tv: number,
): number {
  if (!Number.isFinite(ultimateSettlementM) || ultimateSettlementM <= 0) {
    return 0;
  }
  return ultimateSettlementM * computeAverageDegreeOfConsolidation(tv);
}

/**
 * Samples excess pore water pressure and effective stress increment along depth z in [0, H].
 * Returns `numSegments + 1` evenly spaced points including both boundaries z = 0 and z = H.
 */
export function sampleIsochrone(
  input: ConsolidationInput,
  numSegments = 40,
): IsochronePoint[] {
  const segments = Math.max(2, Math.floor(numSegments));
  const H = Number.isFinite(input.layerThicknessM) && input.layerThicknessM > 0
    ? input.layerThicknessM
    : 0;
  const u0 =
    Number.isFinite(input.initialExcessPorePressureKpa) &&
    input.initialExcessPorePressureKpa > 0
      ? input.initialExcessPorePressureKpa
      : 0;
  const tv = computeTimeFactor(
    input.cvM2PerDay,
    input.timeDays,
    input.layerThicknessM,
    input.drainage,
  );

  const points: IsochronePoint[] = [];
  for (let i = 0; i <= segments; i++) {
    const zNorm = i / segments;
    const zM = zNorm * H;
    const porePressureRatio = computePorePressureRatio(zNorm, tv, input.drainage);
    const effectiveStressRatio = 1 - porePressureRatio;
    const excessPorePressureKpa = u0 * porePressureRatio;
    const effectiveStressIncKpa = u0 * effectiveStressRatio;

    points.push({
      zM,
      zNorm,
      porePressureRatio,
      excessPorePressureKpa,
      effectiveStressIncKpa,
      effectiveStressRatio,
    });
  }

  return points;
}

/**
 * Samples the Terzaghi U-T_v curve over logarithmically spaced T_v in [1e-3, 3.0].
 */
export function sampleUCurve(numPoints = 80): UCurvePoint[] {
  const count = Math.max(2, Math.floor(numPoints));
  const tvMin = 1e-3;
  const tvMax = 3.0;
  const logMin = Math.log10(tvMin);
  const logMax = Math.log10(tvMax);

  const points: UCurvePoint[] = [];
  for (let i = 0; i < count; i++) {
    const frac = i / (count - 1);
    const logTv = logMin + frac * (logMax - logMin);
    const tv = i === 0 ? tvMin : i === count - 1 ? tvMax : 10 ** logTv;

    points.push({
      tv,
      logTv,
      sqrtTv: Math.sqrt(tv),
      uExact: computeAverageDegreeOfConsolidation(tv),
      uApprox: computeApproxDegreeOfConsolidation(tv),
    });
  }

  return points;
}

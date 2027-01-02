import { STANDARD_GRAVITY } from './civilPhysics';
import { degToRad } from './mathUtils';

export const WATER_DENSITY_KG_M3 = 1000;
export const CAVITATION_GAUGE_LIMIT_KPA = -75;

function pipeAreaM2(diameterMm: number): number {
  const dM = Math.max(0.01, diameterMm / 1000);
  return (Math.PI * dM * dM) / 4;
}

// ============================================================
// Ch.1 ベルヌーイの定理・ベンチュリ計・ピトー管・EGL/HGL
// ============================================================

export interface VenturiBernoulliInputs {
  d1Mm: number; // upstream diameter (mm)
  d2Mm: number; // throat diameter (mm)
  dischargeM3s: number; // Q (m³/s)
  z1M: number; // datum elevation 1 (m)
  z2M: number; // datum elevation 2 (m)
  p1Kpa: number; // upstream gauge pressure (kPa)
  headLossM: number; // h_L (m)
  manometerSG: number; // e.g., 13.6 for mercury
}

export interface BernoulliProfileSample {
  s: number; // 0..1 normalized longitudinal station
  dM: number;
  zM: number;
  vMs: number;
  pressureHeadM: number;
  velocityHeadM: number;
  hglM: number;
  eglM: number;
}

export interface VenturiBernoulliResult {
  a1M2: number;
  a2M2: number;
  v1Ms: number;
  v2Ms: number;
  pressureHead1M: number;
  velocityHead1M: number;
  pressureHead2M: number;
  velocityHead2M: number;
  egl1M: number;
  hgl1M: number;
  egl2M: number;
  hgl2M: number;
  p2Kpa: number;
  deltaPKpa: number; // p1 - p2 (kPa)
  deltaPiezometricM: number; // hgl1 - hgl2 (m)
  manometerDeltaHM: number; // U-tube deflection Δh (m)
  pitotStagnationRiseM: number; // v1^2 / (2g)
  pitotTotalKpa: number;
  isCavitationRisk: boolean;
  conservationResidualM: number;
  profile: BernoulliProfileSample[];
}

export function solveVenturiBernoulli(inputs: VenturiBernoulliInputs): VenturiBernoulliResult {
  const g = STANDARD_GRAVITY;
  const rho = WATER_DENSITY_KG_M3;
  const gammaN = rho * g;
  const q = Math.max(0, inputs.dischargeM3s);
  const hl = Math.max(0, inputs.headLossM);

  const a1M2 = pipeAreaM2(inputs.d1Mm);
  const a2M2 = pipeAreaM2(inputs.d2Mm);
  const v1Ms = q / a1M2;
  const v2Ms = q / a2M2;

  const velocityHead1M = (v1Ms * v1Ms) / (2 * g);
  const velocityHead2M = (v2Ms * v2Ms) / (2 * g);
  const pressureHead1M = (inputs.p1Kpa * 1000) / gammaN;

  const hgl1M = inputs.z1M + pressureHead1M;
  const egl1M = hgl1M + velocityHead1M;
  const egl2M = egl1M - hl;
  const hgl2M = egl2M - velocityHead2M;
  const pressureHead2M = hgl2M - inputs.z2M;
  const p2Kpa = (pressureHead2M * gammaN) / 1000;

  const deltaPKpa = inputs.p1Kpa - p2Kpa;
  const deltaPiezometricM = hgl1M - hgl2M;
  const manometerDeltaHM =
    inputs.manometerSG > 1.001 ? deltaPiezometricM / (inputs.manometerSG - 1) : 0;

  const pitotStagnationRiseM = velocityHead1M;
  const pitotTotalKpa = inputs.p1Kpa + (rho * v1Ms * v1Ms) / 2000;
  const isCavitationRisk = p2Kpa < CAVITATION_GAUGE_LIMIT_KPA;
  const conservationResidualM =
    inputs.z1M + pressureHead1M + velocityHead1M - (inputs.z2M + pressureHead2M + velocityHead2M + hl);

  // Smooth converging profile for EGL/HGL visualization (0 -> 0.5 throat -> 1.0 exit)
  const d1M = Math.max(0.01, inputs.d1Mm / 1000);
  const d2M = Math.max(0.01, inputs.d2Mm / 1000);
  const profile: BernoulliProfileSample[] = [];
  const steps = 28;
  for (let i = 0; i <= steps; i++) {
    const s = i / steps;
    let blend = 0;
    if (s <= 0.25) {
      blend = 0;
    } else if (s <= 0.65) {
      const t = (s - 0.25) / 0.4;
      blend = 0.5 - 0.5 * Math.cos(Math.PI * t);
    } else {
      blend = 1;
    }
    const dM = d1M + (d2M - d1M) * blend;
    const zM = inputs.z1M + (inputs.z2M - inputs.z1M) * blend;
    const area = (Math.PI * dM * dM) / 4;
    const vMs = q / area;
    const vh = (vMs * vMs) / (2 * g);
    const eglM = egl1M - hl * blend;
    const hglM = eglM - vh;
    profile.push({
      s,
      dM,
      zM,
      vMs,
      pressureHeadM: hglM - zM,
      velocityHeadM: vh,
      hglM,
      eglM,
    });
  }

  return {
    a1M2,
    a2M2,
    v1Ms,
    v2Ms,
    pressureHead1M,
    velocityHead1M,
    pressureHead2M,
    velocityHead2M,
    egl1M,
    hgl1M,
    egl2M,
    hgl2M,
    p2Kpa,
    deltaPKpa,
    deltaPiezometricM,
    manometerDeltaHM,
    pitotStagnationRiseM,
    pitotTotalKpa,
    isCavitationRisk,
    conservationResidualM,
    profile,
  };
}

// ============================================================
// Ch.2 オリフィス・堰・局所損失（ボルダ–カルノー）
// ============================================================

export interface OrificeJetInputs {
  headM: number; // H (m)
  orificeDiameterMm: number; // d (mm)
  cv: number; // velocity coefficient
  cc: number; // contraction coefficient
  dropY0M: number; // vertical drop y0 (m)
}

export interface OrificeJetResult {
  cd: number;
  areaM2: number;
  vTheoMs: number;
  vActualMs: number;
  qM3s: number;
  qLs: number;
  jetReachXM: number;
  headLossM: number;
}

export function solveOrificeJet(inputs: OrificeJetInputs): OrificeJetResult {
  const g = STANDARD_GRAVITY;
  const h = Math.max(0.01, inputs.headM);
  const y0 = Math.max(0.01, inputs.dropY0M);
  const cv = Math.max(0.1, Math.min(1, inputs.cv));
  const cc = Math.max(0.1, Math.min(1, inputs.cc));
  const cd = cv * cc;
  const areaM2 = pipeAreaM2(inputs.orificeDiameterMm);
  const vTheoMs = Math.sqrt(2 * g * h);
  const vActualMs = cv * vTheoMs;
  const qM3s = cd * areaM2 * vTheoMs;
  const jetReachXM = 2 * cv * Math.sqrt(h * y0);
  const headLossM = (1 - cv * cv) * h;
  return {
    cd,
    areaM2,
    vTheoMs,
    vActualMs,
    qM3s,
    qLs: qM3s * 1000,
    jetReachXM,
    headLossM,
  };
}

export interface WeirFlowInputs {
  weirType: 'rectangular' | 'v-notch';
  headM: number; // H (m)
  widthM: number; // B (m, rectangular)
  notchAngleDeg: number; // θ (deg, V-notch)
  cd: number;
}

export interface WeirFlowResult {
  qM3s: number;
  qLs: number;
  exponent: number; // 1.5 or 2.5
}

export function solveWeirFlow(inputs: WeirFlowInputs): WeirFlowResult {
  const g = STANDARD_GRAVITY;
  const h = Math.max(0, inputs.headM);
  const cd = Math.max(0.1, Math.min(1, inputs.cd));
  const root2g = Math.sqrt(2 * g);
  if (inputs.weirType === 'rectangular') {
    const b = Math.max(0.05, inputs.widthM);
    const qM3s = (2 / 3) * cd * b * root2g * Math.pow(h, 1.5);
    return { qM3s, qLs: qM3s * 1000, exponent: 1.5 };
  }
  const halfRad = degToRad(Math.max(10, Math.min(140, inputs.notchAngleDeg)) / 2);
  const qM3s = (8 / 15) * cd * Math.tan(halfRad) * root2g * Math.pow(h, 2.5);
  return { qM3s, qLs: qM3s * 1000, exponent: 2.5 };
}

export interface SuddenExpansionInputs {
  d1Mm: number;
  d2Mm: number; // >= d1Mm
  dischargeM3s: number;
}

export interface SuddenExpansionResult {
  a1M2: number;
  a2M2: number;
  v1Ms: number;
  v2Ms: number;
  zetaE: number; // (1 - A1/A2)^2
  headLossM: number; // (v1 - v2)^2 / (2g)
  deltaPKpa: number; // p2 - p1 = ρ v2 (v1 - v2)
  energyMomentumResidualM: number;
}

export function solveSuddenExpansion(inputs: SuddenExpansionInputs): SuddenExpansionResult {
  const g = STANDARD_GRAVITY;
  const rho = WATER_DENSITY_KG_M3;
  const q = Math.max(0, inputs.dischargeM3s);
  const d1 = Math.max(10, inputs.d1Mm);
  const d2 = Math.max(d1, inputs.d2Mm);
  const a1M2 = pipeAreaM2(d1);
  const a2M2 = pipeAreaM2(d2);
  const v1Ms = q / a1M2;
  const v2Ms = q / a2M2;
  const zetaE = (1 - a1M2 / a2M2) ** 2;
  const headLossM = ((v1Ms - v2Ms) ** 2) / (2 * g);
  const deltaPKpa = (rho * v2Ms * (v1Ms - v2Ms)) / 1000;
  const energyMomentumResidualM =
    (deltaPKpa * 1000) / (rho * g) + (v2Ms * v2Ms - v1Ms * v1Ms) / (2 * g) + headLossM;
  return {
    a1M2,
    a2M2,
    v1Ms,
    v2Ms,
    zetaE,
    headLossM,
    deltaPKpa,
    energyMomentumResidualM,
  };
}

export interface SuddenContractionInputs {
  d1Mm: number; // >= d2Mm
  d2Mm: number;
  dischargeM3s: number;
}

export interface SuddenContractionResult {
  areaRatio: number; // A2 / A1
  cc: number; // vena contracta coefficient 0.62 + 0.38 (A2/A1)^3
  zetaC: number; // (1/Cc - 1)^2
  v1Ms: number;
  v2Ms: number;
  headLossM: number; // zetaC * v2^2 / (2g)
}

export function solveSuddenContraction(inputs: SuddenContractionInputs): SuddenContractionResult {
  const g = STANDARD_GRAVITY;
  const q = Math.max(0, inputs.dischargeM3s);
  const d2 = Math.max(10, inputs.d2Mm);
  const d1 = Math.max(d2, inputs.d1Mm);
  const a1 = pipeAreaM2(d1);
  const a2 = pipeAreaM2(d2);
  const areaRatio = a2 / a1;
  const cc = 0.62 + 0.38 * areaRatio ** 3;
  const zetaC = (1 / cc - 1) ** 2;
  const v1Ms = q / a1;
  const v2Ms = q / a2;
  const headLossM = (zetaC * v2Ms * v2Ms) / (2 * g);
  return {
    areaRatio,
    cc,
    zetaC,
    v1Ms,
    v2Ms,
    headLossM,
  };
}

// ============================================================
// Ch.3 運動量方程式（ベンド管スラスト力・噴流と湾曲羽根）
// ============================================================

export interface PipeBendForceInputs {
  d1Mm: number;
  d2Mm: number;
  dischargeM3s: number;
  p1Kpa: number;
  bendAngleDeg: number; // 0..180 deg CCW deflection from +x
  headLossM: number;
}

export interface PipeBendForceResult {
  a1M2: number;
  a2M2: number;
  v1Ms: number;
  v2Ms: number;
  p2Kpa: number;
  pressureForce1Kn: number;
  pressureForce2Kn: number;
  momentumFlux1Kn: number;
  momentumFlux2Kn: number;
  fxOnBendKn: number; // fluid -> bend/thrust block (+x)
  fyOnBendKn: number; // fluid -> bend/thrust block (+y)
  fMagKn: number;
  fAngleDeg: number;
}

export function solvePipeBendForce(inputs: PipeBendForceInputs): PipeBendForceResult {
  const g = STANDARD_GRAVITY;
  const rho = WATER_DENSITY_KG_M3;
  const q = Math.max(0, inputs.dischargeM3s);
  const hl = Math.max(0, inputs.headLossM);
  const thetaRad = degToRad(Math.max(0, Math.min(180, inputs.bendAngleDeg)));

  const a1M2 = pipeAreaM2(inputs.d1Mm);
  const a2M2 = pipeAreaM2(inputs.d2Mm);
  const v1Ms = q / a1M2;
  const v2Ms = q / a2M2;

  const p2Kpa =
    inputs.p1Kpa + (rho * (v1Ms * v1Ms - v2Ms * v2Ms)) / 2000 - (rho * g * hl) / 1000;

  const pressureForce1Kn = inputs.p1Kpa * a1M2;
  const pressureForce2Kn = p2Kpa * a2M2;
  const momentumFlux1Kn = (rho * q * v1Ms) / 1000;
  const momentumFlux2Kn = (rho * q * v2Ms) / 1000;

  // Fluid -> Bend thrust force (opposite of reaction R exerted by bend on fluid)
  const fxOnBendKn =
    pressureForce1Kn + momentumFlux1Kn - (pressureForce2Kn + momentumFlux2Kn) * Math.cos(thetaRad);
  const fyOnBendKn = -(pressureForce2Kn + momentumFlux2Kn) * Math.sin(thetaRad);
  const fMagKn = Math.hypot(fxOnBendKn, fyOnBendKn);
  const fAngleDeg = fMagKn > 1e-9 ? (Math.atan2(fyOnBendKn, fxOnBendKn) * 180) / Math.PI : 0;

  return {
    a1M2,
    a2M2,
    v1Ms,
    v2Ms,
    p2Kpa,
    pressureForce1Kn,
    pressureForce2Kn,
    momentumFlux1Kn,
    momentumFlux2Kn,
    fxOnBendKn,
    fyOnBendKn,
    fMagKn,
    fAngleDeg,
  };
}

export interface JetVaneForceInputs {
  dischargeM3s: number;
  velocityMs: number;
  vaneAngleDeg: number; // deflection angle θ (0..180 deg)
}

export interface JetVaneForceResult {
  fxOnVaneKn: number;
  fyOnVaneKn: number;
  fMagKn: number;
  fMagFormulaCheckKn: number; // 2 ρ Q v sin(θ/2) / 1000
}

export function solveJetVaneForce(inputs: JetVaneForceInputs): JetVaneForceResult {
  const rho = WATER_DENSITY_KG_M3;
  const q = Math.max(0, inputs.dischargeM3s);
  const v = Math.max(0, inputs.velocityMs);
  const thetaRad = degToRad(Math.max(0, Math.min(180, inputs.vaneAngleDeg)));
  const rqvKn = (rho * q * v) / 1000;
  const fxOnVaneKn = rqvKn * (1 - Math.cos(thetaRad));
  const fyOnVaneKn = -rqvKn * Math.sin(thetaRad);
  const fMagKn = Math.hypot(fxOnVaneKn, fyOnVaneKn);
  const fMagFormulaCheckKn = 2 * rqvKn * Math.sin(thetaRad / 2);
  return { fxOnVaneKn, fyOnVaneKn, fMagKn, fMagFormulaCheckKn };
}

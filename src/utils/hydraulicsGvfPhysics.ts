import { STANDARD_GRAVITY } from './civilPhysics';

export type GvfSlopeClass = 'M' | 'S' | 'C' | 'H' | 'A';
export type GvfProfileType =
  | 'M1'
  | 'M2'
  | 'M3'
  | 'S1'
  | 'S2'
  | 'S3'
  | 'C1'
  | 'C3'
  | 'H2'
  | 'H3'
  | 'A2'
  | 'A3'
  | 'uniform'
  | 'critical';

export type GvfStopReason =
  | 'reach-completed'
  | 'normal-approached'
  | 'critical-approached'
  | 'critical-boundary'
  | 'uniform-flow'
  | 'min-depth-reached'
  | 'max-steps';

export interface GvfBaseInputs {
  discharge: number; // Q (m^3/s)
  width: number; // B (m)
  roughness: number; // n (-)
  bedSlope: number; // I0 (-); positive downward, 0 horizontal, negative adverse
}

export interface GvfClassificationInputs extends GvfBaseInputs {
  depth: number; // h (m)
}

export interface GvfClassificationResult {
  unitDischarge: number; // q = Q / B (m^2/s)
  criticalDepth: number; // h_c (m)
  criticalSlope: number; // I_c (-)
  normalDepth: number | null; // h_0 (m), null for I0 <= 0
  slopeClass: GvfSlopeClass;
  profileType: GvfProfileType;
  froude: number; // Fr
  frictionSlope: number; // I_e (-)
  dhdx: number | null; // dh/dx = (I0 - Ie) / (1 - Fr^2), null when singular near Fr=1
  isNearCritical: boolean;
  isRising: boolean; // dh/dx > 0
  isFalling: boolean; // dh/dx < 0
  marchDirection: 'upstream' | 'downstream';
}

export function evalRectFrictionSlope(
  q: number,
  width: number,
  roughness: number,
  depth: number
): number {
  const h = Math.max(1e-4, depth);
  const w = Math.max(1e-4, width);
  const A = w * h;
  const P = w + 2 * h;
  const R = A / P;
  const v = q / h;
  return (roughness * roughness * v * v) / Math.pow(R, 4 / 3);
}

export function evalRectSpecificEnergy(q: number, depth: number): number {
  const h = Math.max(1e-4, depth);
  return h + (q * q) / (2 * STANDARD_GRAVITY * h * h);
}

/**
 * Solves Manning's normal depth h0 for a rectangular open channel using safeguarded bisection.
 * Returns null for horizontal (I0 == 0) or adverse (I0 < 0) slopes.
 */
export function solveRectNormalDepth(
  discharge: number,
  width: number,
  roughness: number,
  bedSlope: number
): number | null {
  if (!Number.isFinite(bedSlope) || bedSlope <= 1e-7) return null;
  const Q = Math.max(1e-4, discharge);
  const B = Math.max(0.2, width);
  const n = Math.max(0.008, roughness);
  const sqrtI = Math.sqrt(bedSlope);

  const flowAt = (h: number) => {
    const A = B * h;
    const R = A / (B + 2 * h);
    return (A / n) * Math.pow(R, 2 / 3) * sqrtI;
  };

  let lo = 1e-4;
  let hi = 5.0;
  while (flowAt(hi) < Q && hi < 500) {
    hi *= 2;
  }

  for (let i = 0; i < 80; i++) {
    const mid = 0.5 * (lo + hi);
    const diff = flowAt(mid) - Q;
    if (Math.abs(diff) <= Math.max(1e-8, Q * 1e-8) || hi - lo < 1e-7) {
      return mid;
    }
    if (diff > 0) hi = mid;
    else lo = mid;
  }
  return 0.5 * (lo + hi);
}

export function classifyGvfProfile(inputs: GvfClassificationInputs): GvfClassificationResult {
  const Q = Math.max(0.1, Number.isFinite(inputs.discharge) ? inputs.discharge : 5);
  const B = Math.max(0.5, Number.isFinite(inputs.width) ? inputs.width : 3);
  const n = Math.max(0.008, Number.isFinite(inputs.roughness) ? inputs.roughness : 0.015);
  const I0 = Number.isFinite(inputs.bedSlope) ? inputs.bedSlope : 0.001;
  const h = Math.max(0.02, Number.isFinite(inputs.depth) ? inputs.depth : 1.0);

  const q = Q / B;
  const hc = Math.cbrt((q * q) / STANDARD_GRAVITY);
  const criticalSlope = evalRectFrictionSlope(q, B, n, hc);
  const h0 = solveRectNormalDepth(Q, B, n, I0);
  const ie = evalRectFrictionSlope(q, B, n, h);
  const v = q / h;
  const fr = v / Math.sqrt(STANDARD_GRAVITY * h);
  const denom = 1 - fr * fr;
  const isNearCritical = Math.abs(denom) < 0.02;
  const dhdx = isNearCritical ? null : (I0 - ie) / denom;

  let slopeClass: GvfSlopeClass;
  if (I0 < -1e-7) slopeClass = 'A';
  else if (Math.abs(I0) <= 1e-7) slopeClass = 'H';
  else if (h0 !== null && Math.abs(h0 - hc) / hc < 0.015) slopeClass = 'C';
  else if (h0 !== null && h0 > hc) slopeClass = 'M';
  else slopeClass = 'S';

  let profileType: GvfProfileType;
  if (h0 !== null && Math.abs(h - h0) / h0 < 0.005) {
    profileType = 'uniform';
  } else if (Math.abs(h - hc) / hc < 0.008) {
    profileType = 'critical';
  } else if (slopeClass === 'M' && h0 !== null) {
    profileType = h > h0 ? 'M1' : h > hc ? 'M2' : 'M3';
  } else if (slopeClass === 'S' && h0 !== null) {
    profileType = h > hc ? 'S1' : h > h0 ? 'S2' : 'S3';
  } else if (slopeClass === 'C') {
    profileType = h > hc ? 'C1' : 'C3';
  } else if (slopeClass === 'H') {
    profileType = h > hc ? 'H2' : 'H3';
  } else {
    profileType = h > hc ? 'A2' : 'A3';
  }

  return {
    unitDischarge: q,
    criticalDepth: hc,
    criticalSlope,
    normalDepth: h0,
    slopeClass,
    profileType,
    froude: fr,
    frictionSlope: ie,
    dhdx,
    isNearCritical,
    isRising: dhdx !== null && dhdx > 1e-6,
    isFalling: dhdx !== null && dhdx < -1e-6,
    marchDirection: fr < 1 ? 'upstream' : 'downstream',
  };
}

export interface GvfStation {
  x: number; // Distance from upstream end (m)
  bedZ: number; // Channel bed elevation relative to downstream end (m)
  depth: number; // h (m)
  waterSurfaceZ: number; // bedZ + h (m)
  specificEnergy: number; // E (m)
  frictionSlope: number; // I_e (-)
  froude: number; // Fr
  dhdx: number | null;
}

export interface GvfComputationInputs extends GvfBaseInputs {
  boundaryDepth: number; // h_b (m)
  reachLength: number; // Target tracking distance L (m)
}

export interface GvfComputationResult {
  classification: GvfClassificationResult;
  marchDirection: 'upstream' | 'downstream';
  stopReason: GvfStopReason;
  stations: GvfStation[];
  totalTrackedLength: number; // m
}

/**
 * Direct Step Method for gradually varied flow in a rectangular open channel.
 * Subcritical profiles march strictly upstream from the downstream control depth;
 * supercritical profiles march strictly downstream from the upstream control depth.
 */
export function computeGvfDirectStep(
  inputs: GvfComputationInputs
): GvfComputationResult {
  const Q = Math.max(0.1, Number.isFinite(inputs.discharge) ? inputs.discharge : 6);
  const B = Math.max(0.5, Number.isFinite(inputs.width) ? inputs.width : 3);
  const n = Math.max(0.008, Number.isFinite(inputs.roughness) ? inputs.roughness : 0.015);
  const I0 = Number.isFinite(inputs.bedSlope) ? inputs.bedSlope : 0.001;
  const hb = Math.max(0.05, Number.isFinite(inputs.boundaryDepth) ? inputs.boundaryDepth : 1.8);
  const targetL = Math.max(10, Math.min(2000, Number.isFinite(inputs.reachLength) ? inputs.reachLength : 200));

  const cls = classifyGvfProfile({ discharge: Q, width: B, roughness: n, bedSlope: I0, depth: hb });
  const q = cls.unitDischarge;
  const hc = cls.criticalDepth;
  const h0 = cls.normalDepth;
  const marchDirection = cls.marchDirection;

  const makeStation = (distFromBoundary: number, h: number): GvfStation => {
    const ie = evalRectFrictionSlope(q, B, n, h);
    const e = evalRectSpecificEnergy(q, h);
    const fr = (q / h) / Math.sqrt(STANDARD_GRAVITY * h);
    const denom = 1 - fr * fr;
    const dhdx = Math.abs(denom) < 0.02 ? null : (I0 - ie) / denom;
    return {
      x: distFromBoundary, // temporarily store distance from boundary; converted below
      bedZ: 0,
      depth: h,
      waterSurfaceZ: 0,
      specificEnergy: e,
      frictionSlope: ie,
      froude: fr,
      dhdx,
    };
  };

  if (Math.abs(hb - hc) / hc < 0.012 || cls.isNearCritical) {
    const st = makeStation(0, hb);
    st.x = 0;
    st.waterSurfaceZ = hb;
    return {
      classification: cls,
      marchDirection,
      stopReason: 'critical-boundary',
      stations: [st],
      totalTrackedLength: 0,
    };
  }

  if (cls.profileType === 'uniform' || cls.dhdx === null) {
    const stations: GvfStation[] = [];
    const nPts = 10;
    for (let i = 0; i <= nPts; i++) {
      const x = (targetL * i) / nPts;
      const bedZ = (targetL - x) * I0;
      const st = makeStation(x, hb);
      st.bedZ = bedZ;
      st.waterSurfaceZ = bedZ + hb;
      stations.push(st);
    }
    return {
      classification: cls,
      marchDirection,
      stopReason: 'uniform-flow',
      stations,
      totalTrackedLength: targetL,
    };
  }

  // Marching step sign in depth h:
  // If marching upstream (x decreases, dx_phys < 0), Δh = -dh/dx * |dx|
  // If marching downstream (x increases, dx_phys > 0), Δh = +dh/dx * |dx|
  const hSign = marchDirection === 'upstream' ? (cls.dhdx > 0 ? -1 : 1) : (cls.dhdx > 0 ? 1 : -1);

  const raw: GvfStation[] = [makeStation(0, hb)];
  let currH = hb;
  let currDist = 0;
  let stopReason: GvfStopReason = 'max-steps';
  const maxSteps = 40;

  for (let step = 0; step < maxSteps; step++) {
    const baseDh = Math.max(0.015, Math.min(0.12, Math.abs(currH - (h0 ?? hc)) * 0.14));
    let nextH = currH + hSign * baseDh;

    // Prevent crossing critical depth hc
    if (hSign < 0 && currH > hc && nextH <= hc * 1.02) {
      nextH = hc * 1.02;
    } else if (hSign > 0 && currH < hc && nextH >= hc * 0.98) {
      nextH = hc * 0.98;
    }

    // Prevent overshooting normal depth h0
    if (h0 !== null) {
      if (hSign < 0 && currH > h0 && nextH < h0 * 1.01) nextH = h0 * 1.01;
      if (hSign > 0 && currH < h0 && nextH > h0 * 0.99) nextH = h0 * 0.99;
    }

    let hitMinDepthFloor = false;
    if (nextH < 0.05) {
      if (currH <= 0.05 + 1e-6) {
        stopReason = 'min-depth-reached';
        break;
      }
      nextH = 0.05;
      hitMinDepthFloor = true;
    }

    const ie1 = evalRectFrictionSlope(q, B, n, currH);
    const ie2 = evalRectFrictionSlope(q, B, n, nextH);
    const ieAvg = 0.5 * (ie1 + ie2);
    const e1 = evalRectSpecificEnergy(q, currH);
    const e2 = evalRectSpecificEnergy(q, nextH);
    const slopeDiff = I0 - ieAvg;

    if (Math.abs(slopeDiff) < 1e-7) {
      stopReason = 'normal-approached';
      break;
    }

    const dxPhys = (e2 - e1) / slopeDiff; // positive downstream
    const absDx = Math.abs(dxPhys);
    if (!Number.isFinite(absDx) || absDx <= 1e-5) {
      stopReason = hitMinDepthFloor ? 'min-depth-reached' : 'normal-approached';
      break;
    }

    if (currDist + absDx >= targetL) {
      const frac = (targetL - currDist) / absDx;
      const clippedH = currH + (nextH - currH) * frac;
      currDist = targetL;
      raw.push(makeStation(currDist, clippedH));
      stopReason = 'reach-completed';
      break;
    }

    currDist += absDx;
    currH = nextH;
    raw.push(makeStation(currDist, currH));

    if (hitMinDepthFloor) {
      stopReason = 'min-depth-reached';
      break;
    }
    if ((currH - hc) * hSign < 0 && Math.abs(currH - hc) / hc <= 0.025) {
      stopReason = 'critical-approached';
      break;
    }
    if (h0 !== null && Math.abs(currH - h0) / h0 <= 0.015) {
      stopReason = 'normal-approached';
      break;
    }
  }

  const totalLen = Math.max(0, currDist);
  const stations: GvfStation[] = raw
    .map((s) => {
      const x = marchDirection === 'upstream' ? totalLen - s.x : s.x;
      const bedZ = (totalLen - x) * I0;
      return {
        ...s,
        x,
        bedZ,
        waterSurfaceZ: bedZ + s.depth,
      };
    })
    .sort((a, b) => a.x - b.x);

  return {
    classification: cls,
    marchDirection,
    stopReason,
    stations,
    totalTrackedLength: totalLen,
  };
}

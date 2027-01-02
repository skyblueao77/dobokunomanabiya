export interface CompoundSubSection {
  id: 'main' | 'left' | 'right';
  area: number; // A_i (m^2)
  wettedPerimeter: number; // P_i (m) — excludes vertical fluid dividing interfaces
  hydraulicRadius: number; // R_i = A_i / P_i (m)
  roughness: number; // n_i (-)
  velocity: number; // v_i (m/s)
  discharge: number; // Q_i (m^3/s)
  sharePercent: number; // Q_i / Q * 100
}

export interface CompoundChannelInputs {
  mainWidth: number; // Low-water main channel width B1 (m)
  bankHeight: number; // Bank height hb from main bed to floodplain (m)
  floodWidthLeft: number; // Left floodplain width BfL (m)
  floodWidthRight: number; // Right floodplain width BfR (m)
  depth: number; // Water depth h measured from main channel bed (m)
  slope: number; // Downward bed slope I (-)
  mainRoughness: number; // n1 (-)
  floodRoughness: number; // n2 (-)
}

export interface CompoundChannelResult {
  isOverbank: boolean;
  floodDepth: number; // max(0, h - hb) (m)
  main: CompoundSubSection;
  left: CompoundSubSection;
  right: CompoundSubSection;
  totalArea: number; // A (m^2)
  totalPerimeter: number; // P (m)
  compositeHydraulicRadius: number; // R = A / P (m)
  totalDischarge: number; // Q = sum Q_i (m^3/s)
  meanVelocity: number; // v_mean = Q / A (m/s)
  alpha: number; // Energy (Coriolis) correction coefficient >= 1.0
  floodSharePercent: number; // (Q_L + Q_R) / Q * 100
  singleSectionNaiveQ: number; // Naive Q using total A, P and mainRoughness n1 only
}

function makeSubSection(
  id: CompoundSubSection['id'],
  area: number,
  perimeter: number,
  roughness: number,
  slope: number
): Omit<CompoundSubSection, 'sharePercent'> {
  if (area <= 1e-12 || perimeter <= 1e-12) {
    return { id, area: 0, wettedPerimeter: 0, hydraulicRadius: 0, roughness, velocity: 0, discharge: 0 };
  }
  const r = area / perimeter;
  const v = (1 / roughness) * Math.pow(r, 2 / 3) * Math.sqrt(slope);
  const q = area * v;
  return { id, area, wettedPerimeter: perimeter, hydraulicRadius: r, roughness, velocity: v, discharge: q };
}

/**
 * Computes uniform flow in a compound rectangular open channel (main channel + left/right floodplains).
 * Strictly excludes imaginary vertical dividing planes from the wetted perimeter P_i of every sub-section.
 */
export function calculateCompoundChannelFlow(
  inputs: CompoundChannelInputs
): CompoundChannelResult {
  const b1 = Math.max(0.5, Number.isFinite(inputs.mainWidth) ? inputs.mainWidth : 4);
  const hb = Math.max(0.2, Number.isFinite(inputs.bankHeight) ? inputs.bankHeight : 1.5);
  const bfL = Math.max(0, Number.isFinite(inputs.floodWidthLeft) ? inputs.floodWidthLeft : 0);
  const bfR = Math.max(0, Number.isFinite(inputs.floodWidthRight) ? inputs.floodWidthRight : 0);
  const h = Math.max(0.1, Number.isFinite(inputs.depth) ? inputs.depth : 1.0);
  const I = Math.max(1e-5, Number.isFinite(inputs.slope) ? inputs.slope : 0.001);
  const n1 = Math.max(0.008, Number.isFinite(inputs.mainRoughness) ? inputs.mainRoughness : 0.025);
  const n2 = Math.max(0.008, Number.isFinite(inputs.floodRoughness) ? inputs.floodRoughness : 0.04);

  const isOverbank = h > hb + 1e-9;
  const hf = isOverbank ? h - hb : 0;

  // Main channel wetted perimeter stops at bank top hb only on sides with an active floodplain (dividing interface excluded)
  const pMain =
    b1 +
    (isOverbank && bfL > 1e-9 ? hb : h) +
    (isOverbank && bfR > 1e-9 ? hb : h);
  const mainRaw = makeSubSection('main', b1 * h, pMain, n1, I);

  const leftRaw = isOverbank && bfL > 1e-9
    ? makeSubSection('left', bfL * hf, bfL + hf, n2, I)
    : makeSubSection('left', 0, 0, n2, I);

  const rightRaw = isOverbank && bfR > 1e-9
    ? makeSubSection('right', bfR * hf, bfR + hf, n2, I)
    : makeSubSection('right', 0, 0, n2, I);

  const totalArea = mainRaw.area + leftRaw.area + rightRaw.area;
  const totalPerimeter = mainRaw.wettedPerimeter + leftRaw.wettedPerimeter + rightRaw.wettedPerimeter;
  const compositeHydraulicRadius = totalPerimeter > 1e-12 ? totalArea / totalPerimeter : 0;
  const totalDischarge = mainRaw.discharge + leftRaw.discharge + rightRaw.discharge;
  const meanVelocity = totalArea > 1e-12 ? totalDischarge / totalArea : 0;

  const sumQv2 =
    mainRaw.discharge * mainRaw.velocity ** 2 +
    leftRaw.discharge * leftRaw.velocity ** 2 +
    rightRaw.discharge * rightRaw.velocity ** 2;
  const alpha =
    totalDischarge > 1e-12 && meanVelocity > 1e-12
      ? Math.max(1.0, sumQv2 / (totalDischarge * meanVelocity ** 2))
      : 1.0;

  const toShare = (q: number) => (totalDischarge > 1e-12 ? (q / totalDischarge) * 100 : 0);
  const main: CompoundSubSection = { ...mainRaw, sharePercent: toShare(mainRaw.discharge) };
  const left: CompoundSubSection = { ...leftRaw, sharePercent: toShare(leftRaw.discharge) };
  const right: CompoundSubSection = { ...rightRaw, sharePercent: toShare(rightRaw.discharge) };

  const singleSectionNaiveQ =
    totalArea * (1 / n1) * Math.pow(compositeHydraulicRadius, 2 / 3) * Math.sqrt(I);

  return {
    isOverbank,
    floodDepth: hf,
    main,
    left,
    right,
    totalArea,
    totalPerimeter,
    compositeHydraulicRadius,
    totalDischarge,
    meanVelocity,
    alpha,
    floodSharePercent: left.sharePercent + right.sharePercent,
    singleSectionNaiveQ,
  };
}

export interface RoughnessSegment {
  perimeter: number; // P_i (m)
  roughness: number; // n_i (-)
}

export interface EquivalentRoughnessInputs {
  segments: readonly RoughnessSegment[];
  area: number; // A (m^2)
  slope: number; // I (-)
}

export interface EquivalentRoughnessResult {
  totalPerimeter: number; // P = sum P_i (m)
  hydraulicRadius: number; // R = A / P (m)
  equivalentRoughness: number; // Horton-Einstein n_e = (sum(P_i * n_i^1.5) / P)^(2/3)
  arithmeticRoughness: number; // Weighted arithmetic mean sum(P_i * n_i) / P
  meanVelocity: number; // v = (1/n_e) R^(2/3) I^(1/2) (m/s)
  discharge: number; // Q = A v (m^3/s)
  weightedContributions: number[]; // P_i * n_i^1.5 / sum(P_i * n_i^1.5) * 100
}

/**
 * Horton-Einstein composite (equivalent) Manning roughness formula:
 *   n_e = ( sum(P_i * n_i^(3/2)) / sum(P_i) )^(2/3)
 */
export function calculateEquivalentRoughness(
  inputs: EquivalentRoughnessInputs
): EquivalentRoughnessResult {
  const validSegs = inputs.segments.map((s) => ({
    p: Math.max(0, Number.isFinite(s.perimeter) ? s.perimeter : 0),
    n: Math.max(0.008, Number.isFinite(s.roughness) ? s.roughness : 0.02),
  }));
  const A = Math.max(0.01, Number.isFinite(inputs.area) ? inputs.area : 1);
  const I = Math.max(1e-5, Number.isFinite(inputs.slope) ? inputs.slope : 0.001);

  const totalPerimeter = validSegs.reduce((acc, s) => acc + s.p, 0);
  if (totalPerimeter <= 1e-12) {
    return {
      totalPerimeter: 0,
      hydraulicRadius: 0,
      equivalentRoughness: 0.02,
      arithmeticRoughness: 0.02,
      meanVelocity: 0,
      discharge: 0,
      weightedContributions: validSegs.map(() => 0),
    };
  }

  const sumPni15 = validSegs.reduce((acc, s) => acc + s.p * Math.pow(s.n, 1.5), 0);
  const sumPni = validSegs.reduce((acc, s) => acc + s.p * s.n, 0);
  const equivalentRoughness = Math.pow(sumPni15 / totalPerimeter, 2 / 3);
  const arithmeticRoughness = sumPni / totalPerimeter;
  const hydraulicRadius = A / totalPerimeter;
  const meanVelocity = (1 / equivalentRoughness) * Math.pow(hydraulicRadius, 2 / 3) * Math.sqrt(I);
  const discharge = A * meanVelocity;
  const weightedContributions = validSegs.map((s) =>
    sumPni15 > 1e-12 ? ((s.p * Math.pow(s.n, 1.5)) / sumPni15) * 100 : 0
  );

  return {
    totalPerimeter,
    hydraulicRadius,
    equivalentRoughness,
    arithmeticRoughness,
    meanVelocity,
    discharge,
    weightedContributions,
  };
}

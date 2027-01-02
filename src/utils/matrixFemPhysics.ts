import { clampNum, round2, round3 } from './structuralEnergyPhysics';

export { clampNum, round2, round3 };

export type LinearSolveResult =
  | { ok: true; x: number[]; det: number }
  | { ok: false; reason: 'singular' | 'dimension-mismatch'; det: number; x: number[] };

function maxMatrixEntryAbs(A: number[][]): number {
  let maxEntry = 0;
  for (const row of A) {
    for (const val of row) {
      if (!Number.isFinite(val)) return Infinity;
      const absVal = Math.abs(val);
      if (absVal > maxEntry) maxEntry = absVal;
    }
  }
  return maxEntry;
}

export function solveLinearSystem(A: number[][], b: number[]): LinearSolveResult {
  const n = A.length;
  if (n === 0 || b.length !== n || A.some((row) => row.length !== n)) {
    return { ok: false, reason: 'dimension-mismatch', det: 0, x: [] };
  }

  const maxEntry = maxMatrixEntryAbs(A);
  if (!Number.isFinite(maxEntry) || maxEntry === 0) {
    return { ok: false, reason: 'singular', det: 0, x: [] };
  }
  const singularTol = 1e-12 * maxEntry;

  const mat = A.map((row) => [...row]);
  const rhs = [...b];
  let detSign = 1;
  let det = 1;

  for (let k = 0; k < n; k++) {
    let pivotRow = k;
    let maxAbs = Math.abs(mat[k][k]);
    for (let r = k + 1; r < n; r++) {
      const val = Math.abs(mat[r][k]);
      if (val > maxAbs) {
        maxAbs = val;
        pivotRow = r;
      }
    }

    if (!Number.isFinite(maxAbs) || maxAbs <= singularTol) {
      return { ok: false, reason: 'singular', det: 0, x: [] };
    }

    if (pivotRow !== k) {
      [mat[k], mat[pivotRow]] = [mat[pivotRow], mat[k]];
      [rhs[k], rhs[pivotRow]] = [rhs[pivotRow], rhs[k]];
      detSign *= -1;
    }

    const pivot = mat[k][k];
    det *= pivot;

    for (let r = k + 1; r < n; r++) {
      const factor = mat[r][k] / pivot;
      if (factor === 0) continue;
      mat[r][k] = 0;
      for (let c = k + 1; c < n; c++) {
        mat[r][c] -= factor * mat[k][c];
      }
      rhs[r] -= factor * rhs[k];
    }
  }

  const x = new Array<number>(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    let sum = rhs[i];
    for (let j = i + 1; j < n; j++) {
      sum -= mat[i][j] * x[j];
    }
    x[i] = sum / mat[i][i];
  }

  return { ok: true, x, det: det * detSign };
}

export function invertMatrix(
  A: number[][]
): { ok: true; inv: number[][] } | { ok: false; inv: number[][] } {
  const n = A.length;
  if (n === 0 || A.some((row) => row.length !== n)) {
    return { ok: false, inv: [] };
  }
  const maxEntry = maxMatrixEntryAbs(A);
  if (!Number.isFinite(maxEntry) || maxEntry === 0) {
    return { ok: false, inv: [] };
  }
  const singularTol = 1e-12 * maxEntry;

  const aug = A.map((row, i) => [
    ...row,
    ...Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)),
  ]);

  for (let k = 0; k < n; k++) {
    let pivotRow = k;
    let maxAbs = Math.abs(aug[k][k]);
    for (let r = k + 1; r < n; r++) {
      const val = Math.abs(aug[r][k]);
      if (val > maxAbs) {
        maxAbs = val;
        pivotRow = r;
      }
    }
    if (!Number.isFinite(maxAbs) || maxAbs <= singularTol) {
      return { ok: false, inv: [] };
    }
    if (pivotRow !== k) {
      [aug[k], aug[pivotRow]] = [aug[pivotRow], aug[k]];
    }
    const pivot = aug[k][k];
    for (let c = 0; c < 2 * n; c++) {
      aug[k][c] /= pivot;
    }
    for (let r = 0; r < n; r++) {
      if (r === k) continue;
      const factor = aug[r][k];
      if (factor === 0) continue;
      for (let c = 0; c < 2 * n; c++) {
        aug[r][c] -= factor * aug[k][c];
      }
    }
  }

  return { ok: true, inv: aug.map((row) => row.slice(n)) };
}

export function matMul(A: number[][], B: number[][]): number[][] {
  const rows = A.length;
  const cols = B[0]?.length ?? 0;
  const inner = B.length;
  const out = Array.from({ length: rows }, () => new Array<number>(cols).fill(0));
  for (let i = 0; i < rows; i++) {
    for (let k = 0; k < inner; k++) {
      const aik = A[i][k];
      if (aik === 0) continue;
      for (let j = 0; j < cols; j++) {
        out[i][j] += aik * B[k][j];
      }
    }
  }
  return out;
}

export function matTranspose(A: number[][]): number[][] {
  const rows = A.length;
  const cols = A[0]?.length ?? 0;
  return Array.from({ length: cols }, (_, j) =>
    Array.from({ length: rows }, (__, i) => A[i][j])
  );
}

export function matVecMul(A: number[][], v: number[]): number[] {
  return A.map((row) => row.reduce((acc, val, j) => acc + val * v[j], 0));
}

// ============================================================================
// Topic 8: Matrix Structural Analysis (Springs, 2D Truss, 2-Element Beam)
// ============================================================================

export type SpringTopology = 'series-2' | 'parallel-series-3';

export interface SpringSystemInputs {
  topology: SpringTopology;
  k1: number;
  k2: number;
  k3: number;
  f2: number;
  f3: number;
}

export interface SpringSystemResult {
  topology: SpringTopology;
  k1: number;
  k2: number;
  k3: number;
  f2: number;
  f3: number;
  globalK: number[][];
  /** Element tags contributing to each [i][j] entry for color-coded assembly UI */
  contributions: ('e1' | 'e2' | 'e3')[][][];
  reducedKff: number[][];
  reducedKffInv: number[][];
  displacements: [number, number, number];
  reactionR1: number;
  elementForces: { id: string; force: number; stiffness: number }[];
  equilibriumResidual: number;
}

export function solveSpringSystem(raw: SpringSystemInputs): SpringSystemResult {
  const k1 = clampNum(raw.k1, 20, 1000);
  const k2 = clampNum(raw.k2, 20, 1000);
  const k3 = raw.topology === 'parallel-series-3' ? clampNum(raw.k3, 20, 1000) : 0;
  const f2 = clampNum(raw.f2, -100, 150);
  const f3 = clampNum(raw.f3, -100, 150);

  const globalK = [
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
  ];
  const contributions: ('e1' | 'e2' | 'e3')[][][] = Array.from({ length: 3 }, () =>
    Array.from({ length: 3 }, () => [])
  );

  const addSpring = (i: number, j: number, kVal: number, tag: 'e1' | 'e2' | 'e3') => {
    globalK[i][i] += kVal;
    globalK[i][j] -= kVal;
    globalK[j][i] -= kVal;
    globalK[j][j] += kVal;
    contributions[i][i].push(tag);
    contributions[i][j].push(tag);
    contributions[j][i].push(tag);
    contributions[j][j].push(tag);
  };

  addSpring(0, 1, k1, 'e1');
  addSpring(1, 2, k2, 'e2');
  if (raw.topology === 'parallel-series-3') {
    addSpring(0, 2, k3, 'e3');
  }

  const reducedKff = [
    [globalK[1][1], globalK[1][2]],
    [globalK[2][1], globalK[2][2]],
  ];
  const invRes = invertMatrix(reducedKff);
  const reducedKffInv = invRes.ok ? invRes.inv : [[0, 0], [0, 0]];
  const sol = solveLinearSystem(reducedKff, [f2, f3]);
  const [u2, u3] = sol.ok ? sol.x : [0, 0];
  const displacements: [number, number, number] = [0, u2, u3];
  const reactionR1 =
    globalK[0][0] * displacements[0] +
    globalK[0][1] * displacements[1] +
    globalK[0][2] * displacements[2];

  const elementForces = [
    { id: '1', force: k1 * (u2 - 0), stiffness: k1 },
    { id: '2', force: k2 * (u3 - u2), stiffness: k2 },
  ];
  if (raw.topology === 'parallel-series-3') {
    elementForces.push({ id: '3', force: k3 * (u3 - 0), stiffness: k3 });
  }

  return {
    topology: raw.topology,
    k1,
    k2,
    k3,
    f2,
    f3,
    globalK,
    contributions,
    reducedKff,
    reducedKffInv,
    displacements,
    reactionR1,
    elementForces,
    equilibriumResidual: reactionR1 + f2 + f3,
  };
}

export interface Truss2DInputs {
  spanX: number;
  heightY: number;
  node3X: number;
  ea1: number;
  ea2: number;
  fx: number;
  fy: number;
}

export interface TrussMemberResult {
  id: 1 | 2;
  fromNode: 1 | 2;
  toNode: 3;
  length: number;
  cos: number;
  sin: number;
  angleDeg: number;
  ea: number;
  stiffness4x4: number[][];
  axialForce: number; // tension positive
  axialStressRatio: number;
}

export interface Truss2DResult {
  spanX: number;
  heightY: number;
  node3X: number;
  fx: number;
  fy: number;
  members: [TrussMemberResult, TrussMemberResult];
  globalK6x6: number[][];
  reducedKff2x2: number[][];
  u3Mm: number;
  v3Mm: number;
  reactions: { r1x: number; r1y: number; r2x: number; r2y: number };
  residualFx: number;
  residualFy: number;
}

export function solve2DTruss(raw: Truss2DInputs): Truss2DResult {
  const spanX = clampNum(raw.spanX, 2, 12);
  const heightY = clampNum(raw.heightY, 1, 8);
  const node3X = clampNum(raw.node3X, 0.5, spanX - 0.5);
  const ea1 = clampNum(raw.ea1, 1000, 500000);
  const ea2 = clampNum(raw.ea2, 1000, 500000);
  const fx = clampNum(raw.fx, -120, 120);
  const fy = clampNum(raw.fy, -150, 100);

  const coords: [number, number][] = [
    [0, 0],
    [spanX, 0],
    [node3X, heightY],
  ];

  const makeBar = (
    id: 1 | 2,
    fromIdx: 0 | 1,
    ea: number
  ): TrussMemberResult => {
    const dx = coords[2][0] - coords[fromIdx][0];
    const dy = coords[2][1] - coords[fromIdx][1];
    const length = Math.hypot(dx, dy);
    const cos = dx / length;
    const sin = dy / length;
    const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
    const k = ea / length;
    const c2 = cos * cos;
    const s2 = sin * sin;
    const cs = cos * sin;
    const stiffness4x4 = [
      [k * c2, k * cs, -k * c2, -k * cs],
      [k * cs, k * s2, -k * cs, -k * s2],
      [-k * c2, -k * cs, k * c2, k * cs],
      [-k * cs, -k * s2, k * cs, k * s2],
    ];
    return {
      id,
      fromNode: (fromIdx + 1) as 1 | 2,
      toNode: 3,
      length,
      cos,
      sin,
      angleDeg,
      ea,
      stiffness4x4,
      axialForce: 0,
      axialStressRatio: 0,
    };
  };

  const m1 = makeBar(1, 0, ea1);
  const m2 = makeBar(2, 1, ea2);

  const globalK6x6 = Array.from({ length: 6 }, () => new Array<number>(6).fill(0));
  const assemble = (member: TrussMemberResult, nFrom: number, nTo: number) => {
    const map = [nFrom * 2, nFrom * 2 + 1, nTo * 2, nTo * 2 + 1];
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        globalK6x6[map[r]][map[c]] += member.stiffness4x4[r][c];
      }
    }
  };
  assemble(m1, 0, 2);
  assemble(m2, 1, 2);

  const reducedKff2x2 = [
    [globalK6x6[4][4], globalK6x6[4][5]],
    [globalK6x6[5][4], globalK6x6[5][5]],
  ];
  const sol = solveLinearSystem(reducedKff2x2, [fx, fy]);
  const [u3, v3] = sol.ok ? sol.x : [0, 0];
  const uAll = [0, 0, 0, 0, u3, v3];
  const forcesAll = matVecMul(globalK6x6, uAll);

  m1.axialForce = (m1.ea / m1.length) * (m1.cos * u3 + m1.sin * v3);
  m2.axialForce = (m2.ea / m2.length) * (m2.cos * u3 + m2.sin * v3);

  const maxF = Math.max(1, Math.abs(m1.axialForce), Math.abs(m2.axialForce));
  m1.axialStressRatio = m1.axialForce / maxF;
  m2.axialStressRatio = m2.axialForce / maxF;

  const reactions = {
    r1x: forcesAll[0],
    r1y: forcesAll[1],
    r2x: forcesAll[2],
    r2y: forcesAll[3],
  };

  return {
    spanX,
    heightY,
    node3X,
    fx,
    fy,
    members: [m1, m2],
    globalK6x6,
    reducedKff2x2,
    u3Mm: u3 * 1000,
    v3Mm: v3 * 1000,
    reactions,
    residualFx: reactions.r1x + reactions.r2x + fx,
    residualFy: reactions.r1y + reactions.r2y + fy,
  };
}

export type Beam2ElSupport = 'simple' | 'propped-cantilever';

export interface Beam2ElInputs {
  supportType: Beam2ElSupport;
  span: number;
  ei: number;
  pointLoad: number;
}

export interface Beam2ElResult {
  supportType: Beam2ElSupport;
  span: number;
  elementLength: number;
  ei: number;
  pointLoad: number;
  elementStiffness4x4: number[][];
  globalK6x6: number[][];
  /** Nodal displacements [v1(mm), theta1(mrad), v2(mm), theta2(mrad), v3(mm), theta3(mrad)] */
  displacementsMmMrad: number[];
  midspanDeflectionMm: number;
  analyticalDeflectionMm: number;
  reactionA_kN: number;
  momentA_kNm: number;
  reactionB_kN: number;
  samples: { x: number; vMm: number }[];
}

export function solveEulerBernoulliBeam2El(
  raw: Beam2ElInputs
): Beam2ElResult {
  const span = clampNum(raw.span, 2, 16);
  const ei = clampNum(raw.ei, 1000, 100000);
  const pointLoad = clampNum(raw.pointLoad, 0, 200);
  const Le = span / 2;
  const c = ei / Le ** 3;

  // Downward v positive, clockwise theta positive
  const ke = [
    [12 * c, 6 * Le * c, -12 * c, 6 * Le * c],
    [6 * Le * c, 4 * Le * Le * c, -6 * Le * c, 2 * Le * Le * c],
    [-12 * c, -6 * Le * c, 12 * c, -6 * Le * c],
    [6 * Le * c, 2 * Le * Le * c, -6 * Le * c, 4 * Le * Le * c],
  ];

  const globalK = Array.from({ length: 6 }, () => new Array<number>(6).fill(0));
  for (let r = 0; r < 4; r++) {
    for (let col = 0; col < 4; col++) {
      globalK[r][col] += ke[r][col];
      globalK[r + 2][col + 2] += ke[r][col];
    }
  }

  // Free DOFs: simple -> [theta1(1), v2(2), theta2(3), theta3(5)]; propped -> [v2(2), theta2(3), theta3(5)]
  const freeDofs = raw.supportType === 'simple' ? [1, 2, 3, 5] : [2, 3, 5];
  const fGlobal = [0, 0, pointLoad, 0, 0, 0];

  const kff = freeDofs.map((ri) => freeDofs.map((ci) => globalK[ri][ci]));
  const ff = freeDofs.map((ri) => fGlobal[ri]);
  const sol = solveLinearSystem(kff, ff);

  const u = new Array<number>(6).fill(0);
  if (sol.ok) {
    freeDofs.forEach((dof, idx) => {
      u[dof] = sol.x[idx];
    });
  }

  const r = matVecMul(globalK, u);
  // Upward reaction at A & B (opposite to downward v): -r[0], -r[4]; moment at A (hogging negative): r[1]
  const reactionA_kN = -r[0];
  const momentA_kNm = r[1];
  const reactionB_kN = -r[4];

  const analyticalDeflectionM =
    raw.supportType === 'simple'
      ? (pointLoad * span ** 3) / (48 * ei)
      : (7 * pointLoad * span ** 3) / (768 * ei);

  // Sample exact Hermite interpolation along both elements
  const evalHermite = (vL: number, thL: number, vR: number, thR: number, xi: number) => {
    const n1 = 1 - 3 * xi * xi + 2 * xi * xi * xi;
    const n2 = Le * (xi - 2 * xi * xi + xi * xi * xi);
    const n3 = 3 * xi * xi - 2 * xi * xi * xi;
    const n4 = Le * (-xi * xi + xi * xi * xi);
    return n1 * vL + n2 * thL + n3 * vR + n4 * thR;
  };

  const samples: { x: number; vMm: number }[] = [];
  for (let i = 0; i <= 20; i++) {
    const xi = i / 20;
    samples.push({ x: xi * Le, vMm: evalHermite(u[0], u[1], u[2], u[3], xi) * 1000 });
  }
  for (let i = 1; i <= 20; i++) {
    const xi = i / 20;
    samples.push({ x: Le + xi * Le, vMm: evalHermite(u[2], u[3], u[4], u[5], xi) * 1000 });
  }

  return {
    supportType: raw.supportType,
    span,
    elementLength: Le,
    ei,
    pointLoad,
    elementStiffness4x4: ke,
    globalK6x6: globalK,
    displacementsMmMrad: u.map((val) => val * 1000),
    midspanDeflectionMm: u[2] * 1000,
    analyticalDeflectionMm: analyticalDeflectionM * 1000,
    reactionA_kN,
    momentA_kNm,
    reactionB_kN,
    samples,
  };
}

// ============================================================================
// Topic 10: 1D Bar FEM Formulation
// ============================================================================

export interface Bar1DFemInputs {
  length: number;
  areaCm2: number;
  youngsGPa: number;
  bodyForceB: number;
  tipLoadP: number;
  numElements: number;
}

export interface Bar1DFemResult {
  length: number;
  areaM2: number;
  eaKn: number;
  bodyForceB: number;
  tipLoadP: number;
  numElements: number;
  elementLength: number;
  nodePositions: number[];
  nodalDisplacementsMm: number[];
  exactNodalDisplacementsMm: number[];
  elementStressesMPa: number[];
  samples: { x: number; uFemMm: number; uExactMm: number; stressFemMPa: number; stressExactMPa: number }[];
}

export function solve1DBarFem(raw: Bar1DFemInputs): Bar1DFemResult {
  const length = clampNum(raw.length, 1, 10);
  const areaCm2 = clampNum(raw.areaCm2, 1, 200);
  const youngsGPa = clampNum(raw.youngsGPa, 10, 400);
  const bodyForceB = clampNum(raw.bodyForceB, 0, 100);
  const tipLoadP = clampNum(raw.tipLoadP, 0, 200);
  const numElements = Math.round(clampNum(raw.numElements, 1, 8));

  const areaM2 = areaCm2 * 1e-4;
  // E [kN/m^2] = youngsGPa * 1e6 -> EA [kN]
  const eaKn = youngsGPa * 1e6 * areaM2;
  const Le = length / numElements;
  const nNodes = numElements + 1;
  const keVal = eaKn / Le;

  const K = Array.from({ length: nNodes }, () => new Array<number>(nNodes).fill(0));
  const f = new Array<number>(nNodes).fill(0);
  const feVal = (bodyForceB * Le) / 2;

  for (let e = 0; e < numElements; e++) {
    K[e][e] += keVal;
    K[e][e + 1] -= keVal;
    K[e + 1][e] -= keVal;
    K[e + 1][e + 1] += keVal;
    f[e] += feVal;
    f[e + 1] += feVal;
  }
  f[nNodes - 1] += tipLoadP;

  // Apply Dirichlet BC u_0 = 0
  const freeN = nNodes - 1;
  const kff = Array.from({ length: freeN }, (_, i) =>
    Array.from({ length: freeN }, (__, j) => K[i + 1][j + 1])
  );
  const ff = f.slice(1);
  const sol = solveLinearSystem(kff, ff);
  const uMeters = [0, ...(sol.ok ? sol.x : new Array<number>(freeN).fill(0))];

  const exactU = (x: number) => ((tipLoadP + bodyForceB * length) * x - 0.5 * bodyForceB * x * x) / eaKn;
  const exactStressMPa = (x: number) => (tipLoadP + bodyForceB * (length - x)) / (areaM2 * 1000);

  const nodePositions = Array.from({ length: nNodes }, (_, i) => i * Le);
  const nodalDisplacementsMm = uMeters.map((v) => v * 1000);
  const exactNodalDisplacementsMm = nodePositions.map((x) => exactU(x) * 1000);

  const elementStressesMPa = Array.from({ length: numElements }, (_, e) => {
    const eps = (uMeters[e + 1] - uMeters[e]) / Le;
    const stressKpa = youngsGPa * 1e6 * eps;
    return stressKpa / 1000; // MPa
  });

  const samples: Bar1DFemResult['samples'] = [];
  for (let e = 0; e < numElements; e++) {
    const sub = 6;
    for (let s = 0; s <= sub; s++) {
      if (e > 0 && s === 0) continue;
      const ratio = s / sub;
      const x = e * Le + ratio * Le;
      const uFemM = (1 - ratio) * uMeters[e] + ratio * uMeters[e + 1];
      samples.push({
        x,
        uFemMm: uFemM * 1000,
        uExactMm: exactU(x) * 1000,
        stressFemMPa: elementStressesMPa[e],
        stressExactMPa: exactStressMPa(x),
      });
    }
  }

  return {
    length,
    areaM2,
    eaKn,
    bodyForceB,
    tipLoadP,
    numElements,
    elementLength: Le,
    nodePositions,
    nodalDisplacementsMm,
    exactNodalDisplacementsMm,
    elementStressesMPa,
    samples,
  };
}

// ============================================================================
// Topic 12: Excel FEM Workbook Model + CSV/TSV Exporter
// ============================================================================

export type ExcelFemMode = '1d-bar-2el' | '2d-truss-2bar';

export interface ExcelCell {
  row: number; // 1-based
  col: number; // 0-based (A=0, B=1, ...)
  ref: string;
  rawValue: string | number;
  displayValue: string;
  formula?: string;
  role: 'header' | 'label' | 'input' | 'formula' | 'result';
  dependencies?: string[];
  note?: string;
}

export interface ExcelFemWorkbook {
  mode: ExcelFemMode;
  locale: 'ja' | 'en';
  numRows: number;
  numCols: number;
  cells: ExcelCell[];
  cellMap: Record<string, ExcelCell>;
}

function colLetter(col: number): string {
  return String.fromCharCode(65 + col);
}

export function buildExcelFemWorkbook(opts: {
  mode: ExcelFemMode;
  locale: 'ja' | 'en';
  ea1?: number;
  ea2?: number;
  l1?: number;
  l2?: number;
  f2?: number;
  f3?: number;
  spanX?: number;
  heightY?: number;
  fx?: number;
  fy?: number;
}): ExcelFemWorkbook {
  const { locale, mode } = opts;
  const cells: ExcelCell[] = [];
  const push = (
    row: number,
    col: number,
    rawValue: string | number,
    displayValue: string,
    role: ExcelCell['role'],
    formula?: string,
    dependencies?: string[],
    note?: string
  ) => {
    cells.push({
      row,
      col,
      ref: `${colLetter(col)}${row}`,
      rawValue,
      displayValue,
      role,
      formula,
      dependencies,
      note,
    });
  };

  if (mode === '1d-bar-2el') {
    const ea1 = clampNum(opts.ea1 ?? 200, 20, 2000);
    const ea2 = clampNum(opts.ea2 ?? 200, 20, 2000);
    const l1 = clampNum(opts.l1 ?? 1, 0.5, 5);
    const l2 = clampNum(opts.l2 ?? 1, 0.5, 5);
    const f2 = clampNum(opts.f2 ?? 30, -100, 200);
    const f3 = clampNum(opts.f3 ?? 20, -100, 200);

    const k1 = ea1 / l1;
    const k2 = ea2 / l2;
    const Kff = [
      [k1 + k2, -k2],
      [-k2, k2],
    ];
    const inv = invertMatrix(Kff);
    const invM = inv.ok ? inv.inv : [[0, 0], [0, 0]];
    const u2 = invM[0][0] * f2 + invM[0][1] * f3;
    const u3 = invM[1][0] * f2 + invM[1][1] * f3;
    const n1 = k1 * u2;
    const n2 = k2 * (u3 - u2);
    const r1 = -n1;

    push(1, 0, locale === 'en' ? '1D 2-Element Bar FEM (Excel Model)' : 'Excel 1次元2要素棒要素 FEM シート', locale === 'en' ? '1D 2-Element Bar FEM (Excel Model)' : 'Excel 1次元2要素棒要素 FEM シート', 'header');
    push(2, 0, locale === 'en' ? 'Input Parameters' : '入力パラメータ', locale === 'en' ? 'Input Parameters' : '入力パラメータ', 'header');

    push(3, 0, 'EA1 (kN)', 'EA1 (kN)', 'label');
    push(3, 1, ea1, String(round2(ea1)), 'input');
    push(3, 3, 'EA2 (kN)', 'EA2 (kN)', 'label');
    push(3, 4, ea2, String(round2(ea2)), 'input');

    push(4, 0, 'L1 (m)', 'L1 (m)', 'label');
    push(4, 1, l1, String(round2(l1)), 'input');
    push(4, 3, 'L2 (m)', 'L2 (m)', 'label');
    push(4, 4, l2, String(round2(l2)), 'input');

    push(5, 0, 'k1 = EA1/L1', 'k1 = EA1/L1', 'label');
    push(5, 1, k1, String(round2(k1)), 'formula', '=B3/B4', ['B3', 'B4']);
    push(5, 3, 'k2 = EA2/L2', 'k2 = EA2/L2', 'label');
    push(5, 4, k2, String(round2(k2)), 'formula', '=E3/E4', ['E3', 'E4']);

    push(6, 0, 'F2 (kN)', 'F2 (kN)', 'label');
    push(6, 1, f2, String(round2(f2)), 'input');
    push(6, 3, 'F3 (kN)', 'F3 (kN)', 'label');
    push(6, 4, f3, String(round2(f3)), 'input');

    push(8, 0, locale === 'en' ? 'Global K (3x3) & Force' : '全体剛性行列 K (3x3) と荷重', locale === 'en' ? 'Global K (3x3) & Force' : '全体剛性行列 K (3x3) と荷重', 'header');
    push(9, 1, 'u1', 'u1', 'header');
    push(9, 2, 'u2', 'u2', 'header');
    push(9, 3, 'u3', 'u3', 'header');
    push(9, 5, 'f_app', 'f_app', 'header');

    push(10, 0, 'DOF 1 (u1=0)', 'DOF 1 (u1=0)', 'label');
    push(10, 1, k1, String(round2(k1)), 'formula', '=B5', ['B5']);
    push(10, 2, -k1, String(round2(-k1)), 'formula', '=-B5', ['B5']);
    push(10, 3, 0, '0', 'label');
    push(10, 5, 0, '0', 'label');

    push(11, 0, 'DOF 2 (u2)', 'DOF 2 (u2)', 'label');
    push(11, 1, -k1, String(round2(-k1)), 'formula', '=-B5', ['B5']);
    push(11, 2, k1 + k2, String(round2(k1 + k2)), 'formula', '=B5+E5', ['B5', 'E5']);
    push(11, 3, -k2, String(round2(-k2)), 'formula', '=-E5', ['E5']);
    push(11, 5, f2, String(round2(f2)), 'formula', '=B6', ['B6']);

    push(12, 0, 'DOF 3 (u3)', 'DOF 3 (u3)', 'label');
    push(12, 1, 0, '0', 'label');
    push(12, 2, -k2, String(round2(-k2)), 'formula', '=-E5', ['E5']);
    push(12, 3, k2, String(round2(k2)), 'formula', '=E5', ['E5']);
    push(12, 5, f3, String(round2(f3)), 'formula', '=E6', ['E6']);

    push(14, 1, 'K_ff (2x2)', 'K_ff (2x2)', 'header');
    push(14, 3, 'K_ff^(-1) [MINVERSE]', 'K_ff^(-1) [MINVERSE]', 'header');
    push(14, 6, 'u_free [MMULT] (m)', 'u_free [MMULT] (m)', 'header');

    push(15, 0, 'Row 1 (u2)', 'Row 1 (u2)', 'label');
    push(15, 1, Kff[0][0], String(round2(Kff[0][0])), 'formula', '=C11', ['C11']);
    push(15, 2, Kff[0][1], String(round2(Kff[0][1])), 'formula', '=D11', ['D11']);
    push(15, 3, invM[0][0], invM[0][0].toFixed(4), 'formula', '=INDEX(MINVERSE(B15:C16),1,1)', ['B15', 'C15', 'B16', 'C16']);
    push(15, 4, invM[0][1], invM[0][1].toFixed(4), 'formula', '=INDEX(MINVERSE(B15:C16),1,2)', ['B15', 'C15', 'B16', 'C16']);
    push(15, 6, u2, u2.toFixed(4), 'result', '=INDEX(MMULT(D15:E16,F11:F12),1,1)', ['D15', 'E15', 'F11', 'F12']);

    push(16, 0, 'Row 2 (u3)', 'Row 2 (u3)', 'label');
    push(16, 1, Kff[1][0], String(round2(Kff[1][0])), 'formula', '=C12', ['C12']);
    push(16, 2, Kff[1][1], String(round2(Kff[1][1])), 'formula', '=D12', ['D12']);
    push(16, 3, invM[1][0], invM[1][0].toFixed(4), 'formula', '=INDEX(MINVERSE(B15:C16),2,1)', ['B15', 'C15', 'B16', 'C16']);
    push(16, 4, invM[1][1], invM[1][1].toFixed(4), 'formula', '=INDEX(MINVERSE(B15:C16),2,2)', ['B15', 'C15', 'B16', 'C16']);
    push(16, 6, u3, u3.toFixed(4), 'result', '=INDEX(MMULT(D15:E16,F11:F12),2,1)', ['D16', 'E16', 'F11', 'F12']);

    push(18, 0, 'N1 (kN)', 'N1 (kN)', 'label');
    push(18, 1, n1, String(round2(n1)), 'result', '=B5*G15', ['B5', 'G15']);
    push(18, 3, 'N2 (kN)', 'N2 (kN)', 'label');
    push(18, 4, n2, String(round2(n2)), 'result', '=E5*(G16-G15)', ['E5', 'G15', 'G16']);
    push(18, 5, 'R1 (kN)', 'R1 (kN)', 'label');
    push(18, 6, r1, String(round2(r1)), 'result', '=-B18', ['B18']);

    const cellMap = Object.fromEntries(cells.map((c) => [c.ref, c]));
    return { mode, locale, numRows: 18, numCols: 7, cells, cellMap };
  }

  // mode === '2d-truss-2bar' (symmetric 2-bar truss at x1=0, x2=spanX, apex x3=spanX/2)
  const spanX = clampNum(opts.spanX ?? 6, 2, 12);
  const heightY = clampNum(opts.heightY ?? 4, 1, 8);
  const ea = clampNum(opts.ea1 ?? 20000, 1000, 200000);
  const fx = clampNum(opts.fx ?? 30, -100, 100);
  const fy = clampNum(opts.fy ?? -40, -150, 100);

  const truss = solve2DTruss({
    spanX,
    heightY,
    node3X: spanX / 2,
    ea1: ea,
    ea2: ea,
    fx,
    fy,
  });
  const m1 = truss.members[0];
  const m2 = truss.members[1];
  const Kff = truss.reducedKff2x2;
  const inv = invertMatrix(Kff);
  const invM = inv.ok ? inv.inv : [[0, 0], [0, 0]];
  const u3m = truss.u3Mm / 1000;
  const v3m = truss.v3Mm / 1000;

  push(1, 0, locale === 'en' ? '2D 2-Bar Truss FEM (Excel Model)' : 'Excel 2次元トラス FEM シート', locale === 'en' ? '2D 2-Bar Truss FEM (Excel Model)' : 'Excel 2次元トラス FEM シート', 'header');
  push(2, 0, locale === 'en' ? 'Geometry & Stiffness' : '幾何・剛性入力', locale === 'en' ? 'Geometry & Stiffness' : '幾何・剛性入力', 'header');

  push(3, 0, 'Span Lx (m)', 'Span Lx (m)', 'label');
  push(3, 1, spanX, String(round2(spanX)), 'input');
  push(3, 3, 'Height h (m)', 'Height h (m)', 'label');
  push(3, 4, heightY, String(round2(heightY)), 'input');

  push(4, 0, 'EA (kN)', 'EA (kN)', 'label');
  push(4, 1, ea, String(round2(ea)), 'input');
  push(4, 3, 'Le (m)', 'Le (m)', 'label');
  push(4, 4, m1.length, String(round3(m1.length)), 'formula', '=SQRT((B3/2)^2+E3^2)', ['B3', 'E3']);

  push(5, 0, 'c1 = cos θ1', 'c1 = cos θ1', 'label');
  push(5, 1, m1.cos, String(round3(m1.cos)), 'formula', '=(B3/2)/E4', ['B3', 'E4']);
  push(5, 3, 's1 = sin θ1', 's1 = sin θ1', 'label');
  push(5, 4, m1.sin, String(round3(m1.sin)), 'formula', '=E3/E4', ['E3', 'E4']);

  push(6, 0, 'Fx (kN)', 'Fx (kN)', 'label');
  push(6, 1, fx, String(round2(fx)), 'input');
  push(6, 3, 'Fy (kN)', 'Fy (kN)', 'label');
  push(6, 4, fy, String(round2(fy)), 'input');

  push(8, 1, 'K_ff (2x2)', 'K_ff (2x2)', 'header');
  push(8, 3, 'K_ff^(-1) [MINVERSE]', 'K_ff^(-1) [MINVERSE]', 'header');
  push(8, 6, 'u3, v3 [MMULT] (m)', 'u3, v3 [MMULT] (m)', 'header');

  push(9, 0, 'DOF u3', 'DOF u3', 'label');
  push(9, 1, Kff[0][0], String(round2(Kff[0][0])), 'formula', '=2*(B4/E4)*B5^2', ['B4', 'E4', 'B5']);
  push(9, 2, Kff[0][1], String(round2(Kff[0][1])), 'formula', '=0', []);
  push(9, 3, invM[0][0], invM[0][0].toFixed(5), 'formula', '=INDEX(MINVERSE(B9:C10),1,1)', ['B9', 'C9', 'B10', 'C10']);
  push(9, 4, invM[0][1], invM[0][1].toFixed(5), 'formula', '=INDEX(MINVERSE(B9:C10),1,2)', ['B9', 'C9', 'B10', 'C10']);
  push(9, 6, u3m, u3m.toFixed(5), 'result', '=D9*B6+E9*E6', ['D9', 'E9', 'B6', 'E6']);

  push(10, 0, 'DOF v3', 'DOF v3', 'label');
  push(10, 1, Kff[1][0], String(round2(Kff[1][0])), 'formula', '=0', []);
  push(10, 2, Kff[1][1], String(round2(Kff[1][1])), 'formula', '=2*(B4/E4)*E5^2', ['B4', 'E4', 'E5']);
  push(10, 3, invM[1][0], invM[1][0].toFixed(5), 'formula', '=INDEX(MINVERSE(B9:C10),2,1)', ['B9', 'C9', 'B10', 'C10']);
  push(10, 4, invM[1][1], invM[1][1].toFixed(5), 'formula', '=INDEX(MINVERSE(B9:C10),2,2)', ['B9', 'C9', 'B10', 'C10']);
  push(10, 6, v3m, v3m.toFixed(5), 'result', '=D10*B6+E10*E6', ['D10', 'E10', 'B6', 'E6']);

  push(12, 0, 'N1 (kN)', 'N1 (kN)', 'label');
  push(12, 1, m1.axialForce, String(round2(m1.axialForce)), 'result', '=(B4/E4)*(B5*G9+E5*G10)', ['B4', 'E4', 'B5', 'E5', 'G9', 'G10']);
  push(12, 3, 'N2 (kN)', 'N2 (kN)', 'label');
  push(12, 4, m2.axialForce, String(round2(m2.axialForce)), 'result', '=(B4/E4)*(-B5*G9+E5*G10)', ['B4', 'E4', 'B5', 'E5', 'G9', 'G10']);

  const cellMap = Object.fromEntries(cells.map((c) => [c.ref, c]));
  return { mode, locale, numRows: 12, numCols: 7, cells, cellMap };
}

function escapeCsvField(raw: string): string {
  if (/[",\n\r]/.test(raw)) {
    return `"${raw.replace(/"/g, '""')}"`;
  }
  return raw;
}

export function toExcelDelimited(
  workbook: ExcelFemWorkbook,
  delimiter: ',' | '\t',
  withUtf8Bom: boolean
): string {
  const lines: string[] = [];
  for (let r = 1; r <= workbook.numRows; r++) {
    const cols: string[] = [];
    for (let c = 0; c < workbook.numCols; c++) {
      const ref = `${colLetter(c)}${r}`;
      const cell = workbook.cellMap[ref];
      if (!cell) {
        cols.push('');
      } else {
        const content = cell.formula ?? String(cell.rawValue);
        cols.push(delimiter === ',' ? escapeCsvField(content) : content.replace(/[\t\r\n]/g, ' '));
      }
    }
    lines.push(cols.join(delimiter));
  }
  return (withUtf8Bom ? '\uFEFF' : '') + lines.join('\r\n');
}

// ============================================================================
// Topics 13 & 14: 2D Constant Strain Triangle (CST) Plane Elasticity FEM
// ============================================================================

export type PlaneElasticityMode = 'plane-stress' | 'plane-strain';
export type PlaneElasticityLoadCase = 'uniaxial-tension' | 'cantilever-tip-shear';

export function buildConstitutiveMatrixD(
  E_kPa: number,
  nu: number,
  mode: PlaneElasticityMode
): number[][] {
  if (mode === 'plane-stress') {
    const safeNu = clampNum(nu, 0, 0.5);
    const c = E_kPa / (1 - safeNu * safeNu);
    return [
      [c, c * safeNu, 0],
      [c * safeNu, c, 0],
      [0, 0, c * ((1 - safeNu) / 2)],
    ];
  }
  const safeNu = clampNum(nu, 0, 0.499);
  const c = E_kPa / ((1 + safeNu) * (1 - 2 * safeNu));
  return [
    [c * (1 - safeNu), c * safeNu, 0],
    [c * safeNu, c * (1 - safeNu), 0],
    [0, 0, c * ((1 - 2 * safeNu) / 2)],
  ];
}

export function computeCstElement(
  coords: [[number, number], [number, number], [number, number]],
  thickness: number,
  D: number[][]
): { area: number; B: number[][]; Ke: number[][]; aspectRatio: number } {
  const [[x1, y1], [x2, y2], [x3, y3]] = coords;
  const twoA = (x2 - x1) * (y3 - y1) - (x3 - x1) * (y2 - y1);
  const l12 = Math.hypot(x2 - x1, y2 - y1);
  const l23 = Math.hypot(x3 - x2, y3 - y2);
  const l31 = Math.hypot(x1 - x3, y1 - y3);
  const maxEdge = Math.max(l12, l23, l31);
  const minEdge = Math.max(1e-9, Math.min(l12, l23, l31));

  if (Math.abs(twoA) < 1e-12) {
    return {
      area: 0,
      B: Array.from({ length: 3 }, () => Array<number>(6).fill(0)),
      Ke: Array.from({ length: 6 }, () => Array<number>(6).fill(0)),
      aspectRatio: maxEdge / minEdge,
    };
  }

  const area = Math.abs(twoA) / 2;
  const inv2A = 1 / twoA;

  const b1 = y2 - y3;
  const b2 = y3 - y1;
  const b3 = y1 - y2;
  const g1 = x3 - x2;
  const g2 = x1 - x3;
  const g3 = x2 - x1;

  const B = [
    [b1 * inv2A, 0, b2 * inv2A, 0, b3 * inv2A, 0],
    [0, g1 * inv2A, 0, g2 * inv2A, 0, g3 * inv2A],
    [g1 * inv2A, b1 * inv2A, g2 * inv2A, b2 * inv2A, g3 * inv2A, b3 * inv2A],
  ];

  const Bt = matTranspose(B);
  const DB = matMul(D, B);
  const BtDB = matMul(Bt, DB);
  const factor = thickness * area;
  const Ke = BtDB.map((row) => row.map((val) => val * factor));

  return { area, B, Ke, aspectRatio: maxEdge / minEdge };
}

export interface PlaneElasticityInputs {
  length: number;
  height: number;
  thickness: number;
  youngsGPa: number;
  poisson: number;
  nx: number;
  ny: number;
  mode: PlaneElasticityMode;
  loadCase: PlaneElasticityLoadCase;
  /** MPa for uniaxial-tension; total downward shear force P (kN) for cantilever-tip-shear */
  loadMagnitude: number;
}

export interface CstElementStressResult {
  id: number;
  nodeIds: [number, number, number];
  area: number;
  aspectRatio: number;
  B: number[][];
  strain: [number, number, number]; // [ex, ey, gxy]
  sigmaX_MPa: number;
  sigmaY_MPa: number;
  tauXY_MPa: number;
  sigma1_MPa: number;
  sigma2_MPa: number;
  vonMises_MPa: number;
}

export interface PlaneElasticityResult {
  length: number;
  height: number;
  thickness: number;
  youngsGPa: number;
  poisson: number;
  nx: number;
  ny: number;
  mode: PlaneElasticityMode;
  loadCase: PlaneElasticityLoadCase;
  D_GPa: number[][];
  nodes: { id: number; x: number; y: number; uxMm: number; uyMm: number }[];
  elements: CstElementStressResult[];
  totalDofs: number;
  rightEdgeMeanUxMm: number;
  rightEdgeMeanDownwardVyMm: number;
  beamTheoryTipDeflectionMm: number;
  beamTheoryRatio: number;
  maxAspectRatio: number;
  maxVonMisesMPa: number;
  reactionSumX_kN: number;
  reactionSumY_kN: number;
  appliedSumX_kN: number;
  appliedSumY_kN: number;
}

export function solvePlaneElasticityMesh(
  raw: PlaneElasticityInputs
): PlaneElasticityResult {
  const length = clampNum(raw.length, 0.5, 10);
  const height = clampNum(raw.height, 0.2, 4);
  const thickness = clampNum(raw.thickness, 0.02, 2);
  const youngsGPa = clampNum(raw.youngsGPa, 5, 300);
  const poisson = clampNum(raw.poisson, 0.05, 0.45);
  const nx = Math.round(clampNum(raw.nx, 1, 8));
  const ny = Math.round(clampNum(raw.ny, 1, 4));
  const loadMag = clampNum(raw.loadMagnitude, 0.1, 500);

  const E_kPa = youngsGPa * 1e6;
  const D_kPa = buildConstitutiveMatrixD(E_kPa, poisson, raw.mode);
  const D_GPa = D_kPa.map((row) => row.map((v) => v / 1e6));

  const dx = length / nx;
  const dy = height / ny;
  const nCols = nx + 1;
  const nRows = ny + 1;
  const nodeIndex = (ix: number, iy: number) => iy * nCols + ix;

  const baseCoords: [number, number][] = [];
  for (let iy = 0; iy < nRows; iy++) {
    for (let ix = 0; ix < nCols; ix++) {
      baseCoords.push([ix * dx, iy * dy]);
    }
  }

  const numNodes = baseCoords.length;
  const totalDofs = numNodes * 2;
  const K = Array.from({ length: totalDofs }, () => new Array<number>(totalDofs).fill(0));
  const f = new Array<number>(totalDofs).fill(0);

  const elementMeta: {
    id: number;
    nodeIds: [number, number, number];
    area: number;
    aspectRatio: number;
    B: number[][];
  }[] = [];

  let elId = 0;
  for (let iy = 0; iy < ny; iy++) {
    for (let ix = 0; ix < nx; ix++) {
      const n00 = nodeIndex(ix, iy);
      const n10 = nodeIndex(ix + 1, iy);
      const n11 = nodeIndex(ix + 1, iy + 1);
      const n01 = nodeIndex(ix, iy + 1);

      const tris: [number, number, number][] = [
        [n00, n10, n11],
        [n00, n11, n01],
      ];
      for (const tri of tris) {
        const triCoords: [[number, number], [number, number], [number, number]] = [
          baseCoords[tri[0]],
          baseCoords[tri[1]],
          baseCoords[tri[2]],
        ];
        const cst = computeCstElement(triCoords, thickness, D_kPa);
        const dofMap = [
          tri[0] * 2,
          tri[0] * 2 + 1,
          tri[1] * 2,
          tri[1] * 2 + 1,
          tri[2] * 2,
          tri[2] * 2 + 1,
        ];
        for (let r = 0; r < 6; r++) {
          for (let c = 0; c < 6; c++) {
            K[dofMap[r]][dofMap[c]] += cst.Ke[r][c];
          }
        }
        elementMeta.push({
          id: elId++,
          nodeIds: tri,
          area: cst.area,
          aspectRatio: cst.aspectRatio,
          B: cst.B,
        });
      }
    }
  }

  // Consistent edge nodal forces on x = length
  const totalEdgeForce =
    raw.loadCase === 'uniaxial-tension'
      ? loadMag * 1000 * height * thickness // MPa -> kPa * m^2 = kN
      : loadMag; // kN total downward shear
  for (let iy = 0; iy < ny; iy++) {
    const segForce = totalEdgeForce / ny;
    const nBot = nodeIndex(nx, iy);
    const nTop = nodeIndex(nx, iy + 1);
    if (raw.loadCase === 'uniaxial-tension') {
      f[nBot * 2] += segForce * 0.5;
      f[nTop * 2] += segForce * 0.5;
    } else {
      f[nBot * 2 + 1] -= segForce * 0.5;
      f[nTop * 2 + 1] -= segForce * 0.5;
    }
  }

  // Boundary conditions
  const fixedSet = new Set<number>();
  if (raw.loadCase === 'uniaxial-tension') {
    for (let iy = 0; iy < nRows; iy++) {
      fixedSet.add(nodeIndex(0, iy) * 2); // u = 0 along x = 0
    }
    fixedSet.add(nodeIndex(0, 0) * 2 + 1); // v = 0 at (0, 0) only so Poisson contraction is free
  } else {
    for (let iy = 0; iy < nRows; iy++) {
      fixedSet.add(nodeIndex(0, iy) * 2);
      fixedSet.add(nodeIndex(0, iy) * 2 + 1);
    }
  }

  const freeDofs: number[] = [];
  for (let d = 0; d < totalDofs; d++) {
    if (!fixedSet.has(d)) freeDofs.push(d);
  }

  const Kff = freeDofs.map((r) => freeDofs.map((c) => K[r][c]));
  const ff = freeDofs.map((r) => f[r]);
  const sol = solveLinearSystem(Kff, ff);

  const u = new Array<number>(totalDofs).fill(0);
  if (sol.ok) {
    freeDofs.forEach((d, idx) => {
      u[d] = sol.x[idx];
    });
  }

  const ku = matVecMul(K, u);
  let reactionSumX = 0;
  let reactionSumY = 0;
  for (const d of fixedSet) {
    const rVal = ku[d] - f[d];
    if (d % 2 === 0) reactionSumX += rVal;
    else reactionSumY += rVal;
  }

  let appliedSumX = 0;
  let appliedSumY = 0;
  for (let i = 0; i < numNodes; i++) {
    appliedSumX += f[i * 2];
    appliedSumY += f[i * 2 + 1];
  }

  const nodes = baseCoords.map(([x, y], id) => ({
    id,
    x,
    y,
    uxMm: u[id * 2] * 1000,
    uyMm: u[id * 2 + 1] * 1000,
  }));

  const elements: CstElementStressResult[] = elementMeta.map((el) => {
    const ue = [
      u[el.nodeIds[0] * 2],
      u[el.nodeIds[0] * 2 + 1],
      u[el.nodeIds[1] * 2],
      u[el.nodeIds[1] * 2 + 1],
      u[el.nodeIds[2] * 2],
      u[el.nodeIds[2] * 2 + 1],
    ];
    const strainArr = matVecMul(el.B, ue);
    const stressKpa = matVecMul(D_kPa, strainArr);
    const sx = stressKpa[0] / 1000;
    const sy = stressKpa[1] / 1000;
    const txy = stressKpa[2] / 1000;
    const avg = 0.5 * (sx + sy);
    const rad = Math.hypot(0.5 * (sx - sy), txy);
    const s1 = avg + rad;
    const s2 = avg - rad;
    const sz = raw.mode === 'plane-strain' ? poisson * (sx + sy) : 0;
    const vm = Math.sqrt(
      0.5 * ((sx - sy) ** 2 + (sy - sz) ** 2 + (sz - sx) ** 2 + 6 * txy ** 2)
    );
    return {
      id: el.id,
      nodeIds: el.nodeIds,
      area: el.area,
      aspectRatio: el.aspectRatio,
      B: el.B,
      strain: [strainArr[0], strainArr[1], strainArr[2]],
      sigmaX_MPa: sx,
      sigmaY_MPa: sy,
      tauXY_MPa: txy,
      sigma1_MPa: s1,
      sigma2_MPa: s2,
      vonMises_MPa: vm,
    };
  });

  let sumRightUx = 0;
  let sumRightDownVy = 0;
  for (let iy = 0; iy < nRows; iy++) {
    const nid = nodeIndex(nx, iy);
    sumRightUx += nodes[nid].uxMm;
    sumRightDownVy += -nodes[nid].uyMm;
  }
  const rightEdgeMeanUxMm = sumRightUx / nRows;
  const rightEdgeMeanDownwardVyMm = sumRightDownVy / nRows;

  const inertia = (thickness * height ** 3) / 12;
  const planeFactor = raw.mode === 'plane-strain' ? 1 - poisson * poisson : 1;
  const beamTheoryTipDeflectionMm =
    raw.loadCase === 'cantilever-tip-shear'
      ? ((loadMag * length ** 3 * planeFactor) / (3 * E_kPa * inertia)) * 1000
      : 0;
  const beamTheoryRatio =
    beamTheoryTipDeflectionMm > 0
      ? rightEdgeMeanDownwardVyMm / beamTheoryTipDeflectionMm
      : 1;

  return {
    length,
    height,
    thickness,
    youngsGPa,
    poisson,
    nx,
    ny,
    mode: raw.mode,
    loadCase: raw.loadCase,
    D_GPa,
    nodes,
    elements,
    totalDofs,
    rightEdgeMeanUxMm,
    rightEdgeMeanDownwardVyMm,
    beamTheoryTipDeflectionMm,
    beamTheoryRatio,
    maxAspectRatio: Math.max(...elements.map((e) => e.aspectRatio)),
    maxVonMisesMPa: Math.max(...elements.map((e) => e.vonMises_MPa)),
    reactionSumX_kN: reactionSumX,
    reactionSumY_kN: reactionSumY,
    appliedSumX_kN: appliedSumX,
    appliedSumY_kN: appliedSumY,
  };
}

export interface FemConvergencePoint {
  label: string;
  nx: number;
  ny: number;
  numElements: number;
  dofs: number;
  tipDeflectionMm: number;
  ratioToBeamTheory: number;
  maxAspectRatio: number;
}

export function analyzeFemConvergence(raw: {
  length: number;
  height: number;
  thickness: number;
  youngsGPa: number;
  poisson: number;
  loadP: number;
}): FemConvergencePoint[] {
  const meshes: [number, number][] = [
    [1, 1],
    [2, 1],
    [3, 2],
    [4, 2],
    [6, 3],
    [8, 4],
  ];
  return meshes.map(([nx, ny]) => {
    const res = solvePlaneElasticityMesh({
      length: raw.length,
      height: raw.height,
      thickness: raw.thickness,
      youngsGPa: raw.youngsGPa,
      poisson: raw.poisson,
      nx,
      ny,
      mode: 'plane-stress',
      loadCase: 'cantilever-tip-shear',
      loadMagnitude: raw.loadP,
    });
    return {
      label: `${nx}×${ny}`,
      nx,
      ny,
      numElements: res.elements.length,
      dofs: res.totalDofs,
      tipDeflectionMm: res.rightEdgeMeanDownwardVyMm,
      ratioToBeamTheory: res.beamTheoryRatio,
      maxAspectRatio: res.maxAspectRatio,
    };
  });
}

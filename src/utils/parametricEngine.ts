import type { Exercise, ExerciseDifficulty } from './exerciseUtils';
import { MAX_EXERCISE_SEED, parseSafeSeedParam } from './exerciseUtils';

export const DEFAULT_PARAMETRIC_SEED = 202601;

export interface ParametricExerciseTemplate {
  id: string;
  label: string;
  difficulty: ExerciseDifficulty;
  build: (seed: number) => Exercise;
}

/**
 * Deterministic Mulberry32 PRNG keyed by a clamped positive 32-bit seed.
 */
export function createRng(rawSeed: number): () => number {
  const safe = parseSafeSeedParam(String(Math.trunc(rawSeed))) ?? DEFAULT_PARAMETRIC_SEED;
  let a = safe >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function randInt(rng: () => number, min: number, max: number): number {
  const lo = Math.ceil(Math.min(min, max));
  const hi = Math.floor(Math.max(min, max));
  return lo + Math.floor(rng() * (hi - lo + 1));
}

export function randStep(
  rng: () => number,
  min: number,
  max: number,
  step: number
): number {
  const safeStep = Math.max(1e-6, Math.abs(step));
  const steps = Math.max(0, Math.floor((max - min + safeStep * 1e-6) / safeStep));
  const idx = randInt(rng, 0, steps);
  const val = min + idx * safeStep;
  return Number(Math.min(max, val).toFixed(6));
}

export function pickOne<T>(rng: () => number, list: readonly T[]): T {
  const idx = randInt(rng, 0, list.length - 1);
  return list[idx];
}

export function generateRandomSeed(excludeSeed?: number): number {
  const draw = (): number => {
    if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
      const buf = new Uint32Array(1);
      crypto.getRandomValues(buf);
      return 1 + (buf[0] % (MAX_EXERCISE_SEED - 1));
    }
    return 1 + Math.floor(Math.random() * 999999);
  };
  let next = draw();
  if (excludeSeed !== undefined && next === excludeSeed) {
    next = next >= MAX_EXERCISE_SEED ? 1 : next + 1;
  }
  return next;
}

export function roundTo(value: number, decimals = 2): number {
  const factor = 10 ** decimals;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

export function hasSafeConditionNumber(det: number, scale: number, minRatio = 1e-4): boolean {
  return Number.isFinite(det) && Math.abs(det) >= Math.max(1e-9, Math.abs(scale) * minRatio);
}

export function ensurePositiveDenominator(val: number, minAbs = 1e-6): boolean {
  return Number.isFinite(val) && Math.abs(val) >= minAbs;
}

import { describe, expect, it } from 'vitest';
import { UNIT_EXERCISE_IDS } from '../data/curriculum';
import type { Exercise } from '../components/continuum/ChapterExercisePanel';
import { buildBeamExercises } from '../components/modules/beamDiagramExercises';
import { buildCantileverExercises } from '../components/modules/cantileverBeamExercises';
import { buildMohrExercises } from '../components/modules/mohrCircleExercises';
import { buildOpenChannelExercises } from '../components/modules/openChannelExercises';
import { buildRankineExercises } from '../components/modules/rankineEarthExercises';
import { buildEnergyExercises } from '../components/modules/specificEnergyExercises';
import { buildMatrixStructuralExercises } from '../components/modules/matrixStructuralExercises';
import {
  STANDARD_GRAVITY,
  calculateCantileverBeam,
  calculateOpenChannelFlow,
  calculateRankineEarthPressure,
  calculateSimplySupportedBeam,
  calculateSpecificEnergyAndJump,
} from './civilPhysics';
import type { TranslateFn } from './i18n';
import { solveSpringSystem } from './matrixFemPhysics';
import { calculateMohrCircle } from './mohrPhysics';

const HAS_JAPANESE_RE = /[\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FFF]/;
const jaT: TranslateFn = <T,>(ja: T): T => ja;
const enT: TranslateFn = <T,>(_ja: T, en: T): T => en;
const noop = () => {};

function getById(exercises: Exercise[], id: string): Exercise {
  const found = exercises.find((ex) => ex.id === id);
  expect(found, `Missing exercise ${id}`).toBeDefined();
  return found!;
}

describe('standalone unit exercises integrity & physics cross-verification', () => {
  const standaloneBuilders = [
    { unitId: 'beam-sfd-bmd' as const, build: (t: TranslateFn) => buildBeamExercises(noop, t) },
    {
      unitId: 'cantilever-beam' as const,
      build: (t: TranslateFn) => buildCantileverExercises(noop, t),
    },
    {
      unitId: 'matrix-structural-analysis' as const,
      build: (t: TranslateFn) => buildMatrixStructuralExercises(noop, t),
    },
    {
      unitId: 'open-channel-flow' as const,
      build: (t: TranslateFn) => buildOpenChannelExercises(noop, t),
    },
    {
      unitId: 'specific-energy-jump' as const,
      build: (t: TranslateFn) => buildEnergyExercises(noop, t),
    },
    {
      unitId: 'rankine-earth-pressure' as const,
      build: (t: TranslateFn) => buildRankineExercises(noop, t),
    },
    { unitId: 'mohr-circle' as const, build: (t: TranslateFn) => buildMohrExercises(noop, t) },
  ];

  it('keeps exercise IDs synchronized with UNIT_EXERCISE_IDS and free of Japanese leaks or raw $ in TeX fields', () => {
    for (const { unitId, build } of standaloneBuilders) {
      const jaList = build(jaT);
      const enList = build(enT);

      expect(jaList.map((ex) => ex.id)).toEqual([...UNIT_EXERCISE_IDS[unitId]]);
      expect(enList.map((ex) => ex.id)).toEqual([...UNIT_EXERCISE_IDS[unitId]]);

      for (const ex of [...jaList, ...enList]) {
        if (ex.mathContext) {
          expect(ex.mathContext).not.toContain('$');
        }
        for (const step of ex.steps) {
          expect(step.math).not.toContain('$');
        }
      }

      for (const ex of enList) {
        expect(ex.title).not.toMatch(HAS_JAPANESE_RE);
        expect(ex.category).not.toMatch(HAS_JAPANESE_RE);
        expect(ex.statement).not.toMatch(HAS_JAPANESE_RE);
        expect(ex.hint).not.toMatch(HAS_JAPANESE_RE);
        expect(ex.answerSummary).not.toMatch(HAS_JAPANESE_RE);
        if (ex.inputHint) expect(ex.inputHint).not.toMatch(HAS_JAPANESE_RE);
        for (const choice of ex.choices ?? []) {
          expect(choice.label).not.toMatch(HAS_JAPANESE_RE);
        }
        for (const step of ex.steps) {
          expect(step.label).not.toMatch(HAS_JAPANESE_RE);
          expect(step.math).not.toMatch(HAS_JAPANESE_RE);
        }
      }
    }
  });

  it('uses unified g = 9.80665 m/s^2 across hydraulics exercises without 9.81 or 9.807 drift', () => {
    expect(STANDARD_GRAVITY).toBe(9.80665);
    const channelAndEnergy = [
      ...buildOpenChannelExercises(noop, jaT),
      ...buildOpenChannelExercises(noop, enT),
      ...buildEnergyExercises(noop, jaT),
      ...buildEnergyExercises(noop, enT),
    ];

    for (const ex of channelAndEnergy) {
      const texts = [
        ex.statement,
        ex.hint,
        ex.answerSummary,
        ...ex.steps.map((s) => `${s.label} ${s.math}`),
      ];
      for (const text of texts) {
        expect(text).not.toContain('9.81');
        expect(text).not.toContain('9.807');
      }
    }
  });

  it('verifies simply supported & cantilever beam exercise answers against physics solvers', () => {
    const beamExercises = buildBeamExercises(noop, jaT);
    const b1 = getById(beamExercises, 'beam-q1');
    const b1Res = calculateSimplySupportedBeam({ span: 6, pointLoad: 40, loadPos: 3, udl: 0 });
    expect(Math.abs(b1Res.maxMoment - b1.expectedValue!)).toBeLessThanOrEqual(b1.tolerance!);

    const b2 = getById(beamExercises, 'beam-q2');
    const b2Res = calculateSimplySupportedBeam({ span: 8, pointLoad: 0, loadPos: 4, udl: 6 });
    expect(Math.abs(b2Res.maxMoment - b2.expectedValue!)).toBeLessThanOrEqual(b2.tolerance!);

    const b3 = getById(beamExercises, 'beam-q3');
    const b3Res = calculateSimplySupportedBeam({ span: 6, pointLoad: 30, loadPos: 2, udl: 4 });
    expect(Math.abs(b3Res.ra - b3.expectedValue!)).toBeLessThanOrEqual(b3.tolerance!);

    const cantExercises = buildCantileverExercises(noop, jaT);
    const c1 = getById(cantExercises, 'cantilever-q1');
    const c1Res = calculateCantileverBeam({
      span: 4,
      pointLoad: 20,
      loadPos: 4,
      udl: 0,
      endMoment: 0,
      elasticModulusGPa: 25,
      sectionWidth: 0.3,
      sectionHeight: 0.5,
    });
    expect(Math.abs(Math.abs(c1Res.reactionMoment) - c1.expectedValue!)).toBeLessThanOrEqual(
      c1.tolerance!
    );

    const c2 = getById(cantExercises, 'cantilever-q2');
    const c2Res = calculateCantileverBeam({
      span: 4,
      pointLoad: 0,
      loadPos: 2,
      udl: 10,
      endMoment: 0,
      elasticModulusGPa: 25,
      sectionWidth: 0.3,
      sectionHeight: 0.5,
    });
    expect(Math.abs(c2Res.tipDeflectionMm - c2.expectedValue!)).toBeLessThanOrEqual(c2.tolerance!);

    const c3 = getById(cantExercises, 'cantilever-q3');
    const c3Res = calculateCantileverBeam({
      span: 4,
      pointLoad: 30,
      loadPos: 2,
      udl: 0,
      endMoment: 15,
      elasticModulusGPa: 25,
      sectionWidth: 0.3,
      sectionHeight: 0.5,
    });
    expect(Math.abs(Math.abs(c3Res.reactionMoment) - c3.expectedValue!)).toBeLessThanOrEqual(
      c3.tolerance!
    );
  });

  it('verifies open-channel & specific-energy exercise answers against physics solvers', () => {
    const channelExercises = buildOpenChannelExercises(noop, jaT);
    const ch1 = getById(channelExercises, 'channel-q1');
    const ch1Res = calculateOpenChannelFlow({
      bottomWidth: 2.0,
      depth: 1.0,
      sideSlope: 0,
      slopeRatio: 0.001,
      roughness: 0.015,
    });
    expect(Math.abs(ch1Res.hydraulicRadius - ch1.expectedValue!)).toBeLessThanOrEqual(
      ch1.tolerance!
    );

    const ch2 = getById(channelExercises, 'channel-q2');
    const ch2Res = calculateOpenChannelFlow({
      bottomWidth: 2.0,
      depth: 1.0,
      sideSlope: 1.0,
      slopeRatio: 0.001,
      roughness: 0.015,
    });
    expect(Math.abs(ch2Res.area - ch2.expectedValue!)).toBeLessThanOrEqual(ch2.tolerance!);

    const ch3 = getById(channelExercises, 'channel-q3');
    const ch3Res = calculateOpenChannelFlow({
      bottomWidth: 1.5,
      depth: 0.6,
      sideSlope: 0,
      slopeRatio: 0.015,
      roughness: 0.013,
    });
    expect(ch3Res.regimeCode).toBe('supercritical');
    expect(ch3.correctChoiceId).toBe('super');

    const energyExercises = buildEnergyExercises(noop, jaT);
    const energyRes = calculateSpecificEnergyAndJump({
      discharge: 6,
      width: 3,
      depth1: 0.4,
    });

    const e1 = getById(energyExercises, 'energy-q1');
    expect(Math.abs(energyRes.criticalDepth - e1.expectedValue!)).toBeLessThanOrEqual(
      e1.tolerance!
    );

    const e2 = getById(energyExercises, 'energy-q2');
    expect(energyRes.sequentDepth).not.toBeNull();
    expect(Math.abs(energyRes.sequentDepth! - e2.expectedValue!)).toBeLessThanOrEqual(
      e2.tolerance!
    );

    const e3 = getById(energyExercises, 'energy-q3');
    expect(Math.abs(energyRes.energyLoss - e3.expectedValue!)).toBeLessThanOrEqual(e3.tolerance!);
  });

  it('verifies Rankine earth pressure & Mohr circle exercise answers against physics solvers', () => {
    const rankineExercises = buildRankineExercises(noop, jaT);
    const r1 = getById(rankineExercises, 'rankine-q1');
    const r1Res = calculateRankineEarthPressure({
      height: 4,
      gamma: 18,
      phi: 30,
      c: 0,
      q: 0,
    });
    expect(Math.abs(r1Res.totalActiveForce - r1.expectedValue!)).toBeLessThanOrEqual(
      r1.tolerance!
    );

    const r2 = getById(rankineExercises, 'rankine-q2');
    const r2Res = calculateRankineEarthPressure({
      height: 6,
      gamma: 20,
      phi: 30,
      c: 0,
      q: 40,
    });
    expect(r2Res.activeForceHeight).not.toBeNull();
    expect(Math.abs(r2Res.activeForceHeight! - r2.expectedValue!)).toBeLessThanOrEqual(
      r2.tolerance!
    );

    const r3 = getById(rankineExercises, 'rankine-q3');
    const r3Res = calculateRankineEarthPressure({
      height: 5,
      gamma: 18,
      phi: 0,
      c: 18,
      q: 0,
    });
    expect(Math.abs(r3Res.tensionCrackDepth - r3.expectedValue!)).toBeLessThanOrEqual(
      r3.tolerance!
    );

    const mohrExercises = buildMohrExercises(noop, jaT);
    const m1 = getById(mohrExercises, 'mohr-q1');
    const m1Res = calculateMohrCircle({
      sigma1: 220,
      sigma3: 100,
      theta: 30,
      c: 20,
      phi: 30,
      u: 0,
      useEffectiveStress: false,
    });
    expect(Math.abs(m1Res.sigmaThetaTotal - m1.expectedValue!)).toBeLessThanOrEqual(m1.tolerance!);

    const m2 = getById(mohrExercises, 'mohr-q2');
    const m2Res = calculateMohrCircle({
      sigma1: 260,
      sigma3: 120,
      theta: 45,
      c: 20,
      phi: 30,
      u: 50,
      useEffectiveStress: true,
    });
    expect(Math.abs(m2Res.centerEff - m2.expectedValue!)).toBeLessThanOrEqual(m2.tolerance!);

    const m3 = getById(mohrExercises, 'mohr-q3');
    const m3Res = calculateMohrCircle({
      sigma1: m3.expectedValue!,
      sigma3: 100,
      theta: 60,
      c: 15,
      phi: 30,
      u: 0,
      useEffectiveStress: false,
    });
    expect(Math.abs(m3Res.radius - m3Res.maxAllowableRadius)).toBeLessThan(0.05);
  });

  it('verifies matrix structural analysis exercises against direct stiffness solvers', () => {
    const matrixExercises = buildMatrixStructuralExercises(noop, jaT);
    const mq1 = getById(matrixExercises, 'matrix-q1');
    const springRes = solveSpringSystem({
      topology: 'series-2',
      k1: 200,
      k2: 100,
      k3: 100,
      f2: 0,
      f3: 40,
    });
    expect(Math.abs(springRes.displacements[2] - mq1.expectedValue!)).toBeLessThanOrEqual(
      mq1.tolerance!
    );

    const mq2 = getById(matrixExercises, 'matrix-q2');
    const k11 = 1000 * Math.cos(Math.PI / 6) ** 2;
    expect(Math.abs(k11 - mq2.expectedValue!)).toBeLessThanOrEqual(mq2.tolerance!);
  });
});

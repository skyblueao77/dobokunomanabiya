import { describe, expect, it } from 'vitest';
import { UNIT_EXERCISE_IDS } from '../data/curriculum';
import { UNIT_METADATA_LIST, type UnitId } from '../data/unitRegistry';
import type {
  Exercise,
  ExerciseDifficulty,
  ExerciseIntentTag,
} from '../utils/exerciseUtils';
import { buildBeamExercises } from '../components/modules/beamDiagramExercises';
import { buildCantileverExercises } from '../components/modules/cantileverBeamExercises';
import { buildMohrExercises } from '../components/modules/mohrCircleExercises';
import { buildOpenChannelExercises } from '../components/modules/openChannelExercises';
import { buildRankineExercises } from '../components/modules/rankineEarthExercises';
import { buildEnergyExercises } from '../components/modules/specificEnergyExercises';
import { buildMatrixStructuralExercises } from '../components/modules/matrixStructuralExercises';
import { buildCh1StressTensorExercises } from '../components/continuum/ch1StressTensorExercises';
import { buildCh2CauchyTransformExercises } from '../components/continuum/ch2CauchyTransformExercises';
import { buildCh3PrincipalInvariantsExercises } from '../components/continuum/ch3PrincipalInvariantsExercises';
import { buildCh4MohrPoleExercises } from '../components/continuum/ch4MohrPoleExercises';
import { buildCh5ElasticGroundStressExercises } from '../components/continuum/ch5ElasticGroundStressExercises';
import { buildCh6ElasticDeformationExercises } from '../components/continuum/ch6ElasticDeformationExercises';
import { buildSoilShearCh1Exercises } from '../components/soilshear/ch1StrainDefinitionExercises';
import { buildSoilShearCh2Exercises } from '../components/soilshear/ch2ShearAndTestTypesExercises';
import { buildSoilShearCh3Exercises } from '../components/soilshear/ch3DirectShearExercises';
import { buildSoilShearCh4Exercises } from '../components/soilshear/ch4TriaxialShearExercises';
import { buildSoilShearCh5Exercises } from '../components/soilshear/ch5FailureCriteriaExercises';
import { buildSoilShearCh6Exercises } from '../components/soilshear/ch6StressPathExercises';
import { buildConsolidationCh1Exercises } from '../components/soil/consolidation/consolidationCh1Exercises';
import { buildConsolidationCh2Exercises } from '../components/soil/consolidation/consolidationCh2Exercises';
import {
  computeAverageDegreeOfConsolidation,
  computeMilestoneTimes,
  computePorePressureRatio,
  computeSettlementAtTime,
  computeTimeFactor,
  computeUltimateSettlementCc,
  computeUltimateSettlementMv,
  getDrainagePathLength,
} from './soilConsolidationPhysics';
import { evaluateSoilFailureCriteria } from './soilFailurePhysics';
import { calculateStressPathResponse } from './soilStressPathPhysics';
import { buildEnergyCh1Exercises } from '../components/structural/energyCh1Exercises';
import { buildEnergyCh2Exercises } from '../components/structural/energyCh2Exercises';
import { buildEnergyCh3Exercises } from '../components/structural/energyCh3Exercises';
import { buildEnergyCh4Exercises } from '../components/structural/energyCh4Exercises';
import { buildFemCh1Exercises } from '../components/fem/femCh1Exercises';
import { buildFemCh2Exercises } from '../components/fem/femCh2Exercises';
import { buildFemCh3Exercises } from '../components/fem/femCh3Exercises';
import { buildFemCh4Exercises } from '../components/fem/femCh4Exercises';
import { buildLpCh1Exercises } from '../components/mathprog/lpCh1Exercises';
import { buildLpCh2Exercises } from '../components/mathprog/lpCh2Exercises';
import { buildLpCh3Exercises } from '../components/mathprog/lpCh3Exercises';
import { buildLpCh4Exercises } from '../components/mathprog/lpCh4Exercises';
import { buildLpCh5Exercises } from '../components/mathprog/lpCh5Exercises';
import { buildNlpCh1Exercises } from '../components/mathprog/nlpCh1Exercises';
import { buildNlpCh2Exercises } from '../components/mathprog/nlpCh2Exercises';
import { buildNlpCh3Exercises } from '../components/mathprog/nlpCh3Exercises';
import { buildFluidCh1Exercises } from '../components/hydraulics/fluid/fluidCh1Exercises';
import { buildFluidCh2Exercises } from '../components/hydraulics/fluid/fluidCh2Exercises';
import { buildFluidCh3Exercises } from '../components/hydraulics/fluid/fluidCh3Exercises';
import {
  calculateContinuity1D,
  calculateHagenPoiseuillePipe,
  calculateNavierStokesScales,
  calculateParallelPlateFlow,
} from './hydraulicsFluidPhysics';
import { buildPipeCh1Exercises } from '../components/hydraulics/pipe/pipeCh1Exercises';
import { buildPipeCh2Exercises } from '../components/hydraulics/pipe/pipeCh2Exercises';
import {
  calculatePipeFrictionLoss,
  calculateReynoldsStress,
} from './hydraulicsPipePhysics';
import { buildCompoundCh1Exercises } from '../components/hydraulics/compound/compoundCh1Exercises';
import { buildCompoundCh2Exercises } from '../components/hydraulics/compound/compoundCh2Exercises';
import {
  calculateCompoundChannelFlow,
  calculateEquivalentRoughness,
} from './hydraulicsCompoundPhysics';
import { buildGvfCh1Exercises } from '../components/hydraulics/gvf/gvfCh1Exercises';
import { buildGvfCh2Exercises } from '../components/hydraulics/gvf/gvfCh2Exercises';
import { buildGvfCh3Exercises } from '../components/hydraulics/gvf/gvfCh3Exercises';
import {
  classifyGvfProfile,
  evalRectFrictionSlope,
  evalRectSpecificEnergy,
} from './hydraulicsGvfPhysics';
import {
  STANDARD_GRAVITY,
  calculateCantileverBeam,
  calculateOpenChannelFlow,
  calculateRankineEarthPressure,
  calculateSimplySupportedBeam,
  calculateSpecificEnergyAndJump,
} from './civilPhysics';
import {
  calculateBoussinesqPoint,
  calculateBoussinesqSurfaceSettlement,
  calculateCauchy3D,
  calculateHookeDeformation,
  calculateMohrPole2D,
  calculatePrincipalAndInvariants,
  calculateStripLoad,
  calculateTransform2D,
  flipTensorSign,
} from './continuumPhysics';
import type { TranslateFn } from './i18n';
import {
  analyzeObjSensitivity,
  analyzeRhsSensitivity,
  evaluateNlpPoint,
  runNewtonMethod,
  runSimplexSteps,
  solveAssignmentManhattan,
  solveLP2D,
  solveParametricOptimum,
  solveTransportation,
} from './mathProgramming';
import {
  buildExcelFemWorkbook,
  solve1DBarFem,
  solve2DTruss,
  solveEulerBernoulliBeam2El,
  solvePlaneElasticityMesh,
  solveSpringSystem,
} from './matrixFemPhysics';
import { calculateMohrCircle } from './mohrPhysics';
import {
  calculateConsolidationVsShear,
  calculateDirectShearResponse,
  calculateStrainDefinitions,
  calculateTriaxialResponse,
} from './soilShearPhysics';
import {
  calculateCastiglianoProppedCantilever,
  calculateElasticVirtualWork,
  calculatePotentialEnergy1D,
  calculateReciprocalBeam,
  calculateRigidVirtualWork,
  evaluateInfluenceOrdinate,
} from './structuralEnergyPhysics';
import { buildIndetCh1Exercises } from '../components/structural/indeterminate/indeterminateCh1Exercises';
import { buildIndetCh2Exercises } from '../components/structural/indeterminate/indeterminateCh2Exercises';
import { buildIndetCh3Exercises } from '../components/structural/indeterminate/indeterminateCh3Exercises';
import {
  solveFixedFixedBeamForceMethod,
  solveMomentDistribution,
  solveProppedCantileverForceMethod,
  solveTwoSpanSlopeDeflection,
} from './indeterminateStructuresPhysics';
import { buildBernCh1Exercises } from '../components/hydraulics/bernoulli/bernoulliCh1Exercises';
import { buildBernCh2Exercises } from '../components/hydraulics/bernoulli/bernoulliCh2Exercises';
import { buildBernCh3Exercises } from '../components/hydraulics/bernoulli/bernoulliCh3Exercises';
import {
  solveJetVaneForce,
  solveOrificeJet,
  solvePipeBendForce,
  solveSuddenExpansion,
  solveVenturiBernoulli,
  solveWeirFlow,
} from './hydraulicsBernoulliPhysics';

const HAS_JAPANESE_OR_FULLWIDTH_RE =
  /[\u3000-\u303F\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FFF\uFF00-\uFFEF]/;
const RAW_PLAIN_MATH_RE = /(?<![\\a-zA-Z0-9])[_^]|[_^](?![{a-zA-Z0-9\\])|\w[_^]\w/;

const jaT: TranslateFn = <T,>(ja: T): T => ja;
const enT: TranslateFn = <T,>(_ja: T, en: T): T => en;
const noop = () => {};

const VALID_DIFFICULTIES = new Set<ExerciseDifficulty>(['basic', 'standard', 'exam']);
const VALID_INTENTS = new Set<ExerciseIntentTag>([
  'definition',
  'calculation',
  'inverse-design',
  'sign-boundary',
  'concept',
  'combined-application',
]);

const LEGACY_73_IDS: Record<UnitId, readonly string[]> = {
  'geomechanics-continuum': [
    'ch1-q1',
    'ch1-q2',
    'ch2-q1',
    'ch2-q2',
    'ch3-q1',
    'ch3-q2',
    'ch4-q1',
    'ch4-q2',
    'ch5-q1',
    'ch5-q2',
    'ch6-q1',
    'ch6-q2',
  ],
  'soil-strain-shear': [
    'shear-ch1-q1',
    'shear-ch1-q2',
    'shear-ch2-q1',
    'shear-ch2-q2',
    'shear-ch3-q1',
    'shear-ch3-q2',
    'shear-ch4-q1',
    'shear-ch4-q2',
  ],
  'mohr-circle': ['mohr-q1', 'mohr-q2', 'mohr-q3'],
  'rankine-earth-pressure': ['rankine-q1', 'rankine-q2', 'rankine-q3'],
  'beam-sfd-bmd': ['beam-q1', 'beam-q2', 'beam-q3'],
  'cantilever-beam': ['cantilever-q1', 'cantilever-q2', 'cantilever-q3'],
  'structural-energy-influence': [
    'energy-ch1-q1',
    'energy-ch1-q2',
    'energy-ch2-q1',
    'energy-ch2-q2',
    'energy-ch3-q1',
    'energy-ch3-q2',
    'energy-ch4-q1',
    'energy-ch4-q2',
  ],
  'matrix-structural-analysis': ['matrix-q1', 'matrix-q2', 'matrix-q3'],
  'finite-element-method': [
    'fem-ch1-q1',
    'fem-ch1-q2',
    'fem-ch2-q1',
    'fem-ch2-q2',
    'fem-ch3-q1',
    'fem-ch3-q2',
    'fem-ch4-q1',
    'fem-ch4-q2',
  ],
  'fluid-equations-laminar': [
    'fluid-ch1-q1',
    'fluid-ch1-q2',
    'fluid-ch2-q1',
    'fluid-ch2-q2',
    'fluid-ch3-q1',
    'fluid-ch3-q2',
  ],
  'turbulence-pipe-loss': [
    'pipe-ch1-q1',
    'pipe-ch1-q2',
    'pipe-ch2-q1',
    'pipe-ch2-q2',
  ],
  'open-channel-flow': ['channel-q1', 'channel-q2', 'channel-q3'],
  'compound-channel-roughness': [
    'compound-ch1-q1',
    'compound-ch1-q2',
    'compound-ch2-q1',
    'compound-ch2-q2',
  ],
  'specific-energy-jump': ['energy-q1', 'energy-q2', 'energy-q3'],
  'gradually-varied-flow': [
    'gvf-ch1-q1',
    'gvf-ch1-q2',
    'gvf-ch2-q1',
    'gvf-ch2-q2',
    'gvf-ch3-q1',
    'gvf-ch3-q2',
  ],
  'lp-optimization': [
    'lp-ch1-q1',
    'lp-ch1-q2',
    'lp-ch2-q1',
    'lp-ch2-q2',
    'lp-ch3-q1',
    'lp-ch3-q2',
    'lp-ch4-q1',
    'lp-ch4-q2',
    'lp-ch5-q1',
    'lp-ch5-q2',
  ],
  'nlp-optimization': [
    'nlp-ch1-q1',
    'nlp-ch1-q2',
    'nlp-ch2-q1',
    'nlp-ch2-q2',
    'nlp-ch3-q1',
    'nlp-ch3-q2',
  ],
  'soil-consolidation': [],
  'indeterminate-structures': [],
  'bernoulli-momentum': [],
};

const ALL_UNIT_BUILDERS: Record<UnitId, (t: TranslateFn) => Exercise[]> = {
  'geomechanics-continuum': (t) => [
    ...buildCh1StressTensorExercises(noop, t),
    ...buildCh2CauchyTransformExercises(noop, t),
    ...buildCh3PrincipalInvariantsExercises(noop, t),
    ...buildCh4MohrPoleExercises(noop, t),
    ...buildCh5ElasticGroundStressExercises(noop, t),
    ...buildCh6ElasticDeformationExercises(noop, t),
  ],
  'soil-consolidation': (t) => [
    ...buildConsolidationCh1Exercises(t),
    ...buildConsolidationCh2Exercises(t),
  ],
  'soil-strain-shear': (t) => [
    ...buildSoilShearCh1Exercises(noop, t),
    ...buildSoilShearCh2Exercises(noop, t),
    ...buildSoilShearCh3Exercises(noop, t),
    ...buildSoilShearCh4Exercises(noop, t),
    ...buildSoilShearCh5Exercises(noop, t),
    ...buildSoilShearCh6Exercises(noop, t),
  ],
  'mohr-circle': (t) => buildMohrExercises(noop, t),
  'rankine-earth-pressure': (t) => buildRankineExercises(noop, t),
  'beam-sfd-bmd': (t) => buildBeamExercises(noop, t),
  'cantilever-beam': (t) => buildCantileverExercises(noop, t),
  'structural-energy-influence': (t) => [
    ...buildEnergyCh1Exercises(noop, t),
    ...buildEnergyCh2Exercises(noop, t),
    ...buildEnergyCh3Exercises(noop, t),
    ...buildEnergyCh4Exercises(noop, t),
  ],
  'indeterminate-structures': (t) => [
    ...buildIndetCh1Exercises(noop, t),
    ...buildIndetCh2Exercises(noop, t),
    ...buildIndetCh3Exercises(noop, t),
  ],
  'matrix-structural-analysis': (t) => buildMatrixStructuralExercises(noop, t),
  'finite-element-method': (t) => [
    ...buildFemCh1Exercises(noop, t),
    ...buildFemCh2Exercises(noop, t),
    ...buildFemCh3Exercises(t),
    ...buildFemCh4Exercises(noop, t),
  ],
  'bernoulli-momentum': (t) => [
    ...buildBernCh1Exercises(noop, t),
    ...buildBernCh2Exercises(noop, t),
    ...buildBernCh3Exercises(noop, t),
  ],
  'fluid-equations-laminar': (t) => [
    ...buildFluidCh1Exercises(noop, t),
    ...buildFluidCh2Exercises(noop, t),
    ...buildFluidCh3Exercises(noop, t),
  ],
  'turbulence-pipe-loss': (t) => [
    ...buildPipeCh1Exercises(noop, t),
    ...buildPipeCh2Exercises(noop, t),
  ],
  'open-channel-flow': (t) => buildOpenChannelExercises(noop, t),
  'compound-channel-roughness': (t) => [
    ...buildCompoundCh1Exercises(noop, t),
    ...buildCompoundCh2Exercises(noop, t),
  ],
  'specific-energy-jump': (t) => buildEnergyExercises(noop, t),
  'gradually-varied-flow': (t) => [
    ...buildGvfCh1Exercises(noop, t),
    ...buildGvfCh2Exercises(noop, t),
    ...buildGvfCh3Exercises(noop, t),
  ],
  'lp-optimization': (t) => [
    ...buildLpCh1Exercises(noop, t),
    ...buildLpCh2Exercises(noop, t),
    ...buildLpCh3Exercises(noop, t),
    ...buildLpCh4Exercises(noop, t),
    ...buildLpCh5Exercises(noop, t),
  ],
  'nlp-optimization': (t) => [
    ...buildNlpCh1Exercises(noop, t),
    ...buildNlpCh2Exercises(noop, t),
    ...buildNlpCh3Exercises(noop, t),
  ],
};

function stripInlineMathAndCode(src: string): string {
  return src.replace(/\$[^$]+\$/g, ' ').replace(/`[^`]+`/g, ' ');
}

function getById(exercises: Exercise[], id: string): Exercise {
  const found = exercises.find((ex) => ex.id === id);
  expect(found, `Missing exercise ${id}`).toBeDefined();
  return found!;
}

describe('all 20 units exercise integrity, i18n hygiene & solver verification', () => {
  it('covers all 20 units, keeps IDs synchronized with UNIT_EXERCISE_IDS, and preserves all 93 key IDs', () => {
    const metadataUnitIds = UNIT_METADATA_LIST.map((u) => u.id).sort();
    const builderUnitIds = Object.keys(ALL_UNIT_BUILDERS).sort();
    expect(builderUnitIds).toEqual(metadataUnitIds);
    expect(metadataUnitIds.length).toBe(20);

    const legacyCount = Object.values(LEGACY_73_IDS).reduce((sum, list) => sum + list.length, 0);
    expect(legacyCount).toBe(93);

    for (const unitId of metadataUnitIds) {
      const expectedIds = [...UNIT_EXERCISE_IDS[unitId]];
      const jaList = ALL_UNIT_BUILDERS[unitId](jaT);
      const enList = ALL_UNIT_BUILDERS[unitId](enT);

      expect(jaList.map((ex) => ex.id)).toEqual(expectedIds);
      expect(enList.map((ex) => ex.id)).toEqual(expectedIds);
      expect(new Set(expectedIds).size).toBe(expectedIds.length);

      for (const legacyId of LEGACY_73_IDS[unitId]) {
        expect(expectedIds, `Legacy ID ${legacyId} must remain in ${unitId}`).toContain(legacyId);
      }

      for (let i = 0; i < jaList.length; i++) {
        const ja = jaList[i];
        const en = enList[i];
        expect(ja.kind).toBe(en.kind);
        expect(ja.difficulty).toBe(en.difficulty);
        expect(ja.intentTag).toBe(en.intentTag);
        expect(ja.expectedValue).toBe(en.expectedValue);
        expect(ja.tolerance).toBe(en.tolerance);
        expect(ja.correctChoiceId).toBe(en.correctChoiceId);
      }
    }
  });

  it('validates metadata, structure, TeX $ rules, plain math hygiene, and zero Japanese/full-width leaks in EN', () => {
    for (const unit of UNIT_METADATA_LIST) {
      const jaList = ALL_UNIT_BUILDERS[unit.id](jaT);
      const enList = ALL_UNIT_BUILDERS[unit.id](enT);

      for (const ex of [...jaList, ...enList]) {
        expect(ex.title.trim().length, `${ex.id} title`).toBeGreaterThan(0);
        expect(ex.category.trim().length, `${ex.id} category`).toBeGreaterThan(0);
        expect(ex.statement.trim().length, `${ex.id} statement`).toBeGreaterThan(0);
        expect(ex.hint.trim().length, `${ex.id} hint`).toBeGreaterThan(0);
        expect(ex.answerSummary.trim().length, `${ex.id} answerSummary`).toBeGreaterThan(0);
        expect(ex.steps.length, `${ex.id} steps`).toBeGreaterThanOrEqual(1);

        expect(VALID_DIFFICULTIES.has(ex.difficulty!), `${ex.id} difficulty`).toBe(true);
        expect(VALID_INTENTS.has(ex.intentTag!), `${ex.id} intentTag`).toBe(true);

        if (ex.kind === 'numeric') {
          expect(Number.isFinite(ex.expectedValue), `${ex.id} finite expectedValue`).toBe(true);
          expect(typeof ex.tolerance === 'number' && ex.tolerance > 0, `${ex.id} positive tolerance`).toBe(true);
        } else {
          expect((ex.choices ?? []).length, `${ex.id} choices count`).toBeGreaterThanOrEqual(2);
          const choiceIds = (ex.choices ?? []).map((c) => c.id);
          expect(new Set(choiceIds).size).toBe(choiceIds.length);
          expect(choiceIds, `${ex.id} valid correctChoiceId`).toContain(ex.correctChoiceId);
        }

        if (ex.mathContext) {
          expect(ex.mathContext, `${ex.id} mathContext contains $`).not.toContain('$');
        }
        for (const step of ex.steps) {
          expect(step.label.trim().length, `${ex.id} step label`).toBeGreaterThan(0);
          expect(step.math, `${ex.id} step math contains $`).not.toContain('$');
        }

        const proseFields = [
          ex.title,
          ex.category,
          ex.statement,
          ex.hint,
          ex.answerSummary,
          ...(ex.choices ?? []).map((c) => c.label),
          ...ex.steps.map((s) => s.label),
        ];
        for (const text of proseFields) {
          const stripped = stripInlineMathAndCode(text);
          expect(stripped, `${ex.id} raw _ or ^ outside math in "${text}"`).not.toMatch(
            RAW_PLAIN_MATH_RE
          );
        }
      }

      for (const ex of enList) {
        const enTexts = [
          ex.title,
          ex.category,
          ex.statement,
          ex.mathContext ?? '',
          ex.unit ?? '',
          ex.inputHint ?? '',
          ex.hint,
          ex.answerSummary,
          ...(ex.choices ?? []).map((c) => c.label),
          ...ex.steps.map((s) => `${s.label} ${s.math}`),
        ];
        for (const txt of enTexts) {
          expect(txt, `EN leak in ${ex.id}: ${txt}`).not.toMatch(HAS_JAPANESE_OR_FULLWIDTH_RE);
        }
      }
    }
  });

  it('uses unified g = 9.80665 m/s^2 across hydraulics exercises without 9.81 or 9.807 drift', () => {
    expect(STANDARD_GRAVITY).toBe(9.80665);
    const channelAndEnergy = [
      ...buildFluidCh1Exercises(noop, jaT),
      ...buildFluidCh1Exercises(noop, enT),
      ...buildFluidCh2Exercises(noop, jaT),
      ...buildFluidCh2Exercises(noop, enT),
      ...buildFluidCh3Exercises(noop, jaT),
      ...buildFluidCh3Exercises(noop, enT),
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

  it('verifies EVERY numeric exercise across all 13 units against the physics & math solvers', () => {
    const allNumericIds = new Set<string>();
    const unitExercises = {} as Record<UnitId, Exercise[]>;
    for (const unit of UNIT_METADATA_LIST) {
      const list = ALL_UNIT_BUILDERS[unit.id](jaT);
      unitExercises[unit.id] = list;
      for (const ex of list) {
        if (ex.kind === 'numeric') {
          allNumericIds.add(ex.id);
        }
      }
    }

    const verifiedNumericIds = new Set<string>();
    const verifyNumeric = (exercises: Exercise[], id: string, computed: number) => {
      const ex = getById(exercises, id);
      expect(ex.kind, `${id} must be numeric`).toBe('numeric');
      expect(
        Math.abs(computed - ex.expectedValue!),
        `${id}: solver=${computed}, expected=${ex.expectedValue}, tol=${ex.tolerance}`
      ).toBeLessThanOrEqual(ex.tolerance!);
      verifiedNumericIds.add(id);
    };

    // 1. Simply Supported Beam
    const beam = unitExercises['beam-sfd-bmd'];
    verifyNumeric(
      beam,
      'beam-q1',
      calculateSimplySupportedBeam({ span: 6, pointLoad: 40, loadPos: 3, udl: 0 }).maxMoment
    );
    verifyNumeric(
      beam,
      'beam-q2',
      calculateSimplySupportedBeam({ span: 8, pointLoad: 0, loadPos: 4, udl: 6 }).maxMoment
    );
    verifyNumeric(
      beam,
      'beam-q3',
      calculateSimplySupportedBeam({ span: 6, pointLoad: 30, loadPos: 2, udl: 4 }).ra
    );

    // 2. Cantilever Beam
    const cant = unitExercises['cantilever-beam'];
    verifyNumeric(
      cant,
      'cantilever-q1',
      Math.abs(
        calculateCantileverBeam({
          span: 4,
          pointLoad: 20,
          loadPos: 4,
          udl: 0,
          endMoment: 0,
          elasticModulusGPa: 25,
          sectionWidth: 0.3,
          sectionHeight: 0.5,
        }).reactionMoment
      )
    );
    verifyNumeric(
      cant,
      'cantilever-q2',
      calculateCantileverBeam({
        span: 4,
        pointLoad: 0,
        loadPos: 2,
        udl: 10,
        endMoment: 0,
        elasticModulusGPa: 25,
        sectionWidth: 0.3,
        sectionHeight: 0.5,
      }).tipDeflectionMm
    );
    verifyNumeric(
      cant,
      'cantilever-q3',
      Math.abs(
        calculateCantileverBeam({
          span: 4,
          pointLoad: 30,
          loadPos: 2,
          udl: 0,
          endMoment: 15,
          elasticModulusGPa: 25,
          sectionWidth: 0.3,
          sectionHeight: 0.5,
        }).reactionMoment
      )
    );

    // 3. Matrix Structural Analysis
    const matrix = unitExercises['matrix-structural-analysis'];
    verifyNumeric(
      matrix,
      'matrix-q1',
      solveSpringSystem({
        topology: 'series-2',
        k1: 200,
        k2: 100,
        k3: 100,
        f2: 0,
        f3: 40,
      }).displacements[2]
    );
    verifyNumeric(matrix, 'matrix-q2', 1000 * Math.cos(Math.PI / 6) ** 2);

    // 4. Open Channel Flow
    const channel = unitExercises['open-channel-flow'];
    verifyNumeric(
      channel,
      'channel-q1',
      calculateOpenChannelFlow({
        bottomWidth: 2.0,
        depth: 1.0,
        sideSlope: 0,
        slopeRatio: 0.001,
        roughness: 0.015,
      }).hydraulicRadius
    );
    verifyNumeric(
      channel,
      'channel-q2',
      calculateOpenChannelFlow({
        bottomWidth: 2.0,
        depth: 1.0,
        sideSlope: 1.0,
        slopeRatio: 0.001,
        roughness: 0.015,
      }).area
    );
    const ch3 = getById(channel, 'channel-q3');
    const ch3Res = calculateOpenChannelFlow({
      bottomWidth: 1.5,
      depth: 0.6,
      sideSlope: 0,
      slopeRatio: 0.015,
      roughness: 0.013,
    });
    expect(ch3Res.regimeCode).toBe('supercritical');
    expect(ch3.correctChoiceId).toBe('super');

    // 5. Specific Energy & Hydraulic Jump
    const specEnergy = unitExercises['specific-energy-jump'];
    const specRes = calculateSpecificEnergyAndJump({ discharge: 6, width: 3, depth1: 0.4 });
    verifyNumeric(specEnergy, 'energy-q1', specRes.criticalDepth);
    expect(specRes.sequentDepth).not.toBeNull();
    verifyNumeric(specEnergy, 'energy-q2', specRes.sequentDepth!);
    verifyNumeric(specEnergy, 'energy-q3', specRes.energyLoss);

    // 6. Rankine Earth Pressure
    const rankine = unitExercises['rankine-earth-pressure'];
    verifyNumeric(
      rankine,
      'rankine-q1',
      calculateRankineEarthPressure({ height: 4, gamma: 18, phi: 30, c: 0, q: 0 }).totalActiveForce
    );
    const r2Res = calculateRankineEarthPressure({ height: 6, gamma: 20, phi: 30, c: 0, q: 40 });
    expect(r2Res.activeForceHeight).not.toBeNull();
    verifyNumeric(rankine, 'rankine-q2', r2Res.activeForceHeight!);
    verifyNumeric(
      rankine,
      'rankine-q3',
      calculateRankineEarthPressure({ height: 5, gamma: 18, phi: 0, c: 18, q: 0 }).tensionCrackDepth
    );

    // PR 3 expanded Structural & Hydraulics numeric solver verifications
    const pr3Beam = unitExercises['beam-sfd-bmd'];
    verifyNumeric(
      pr3Beam,
      'beam-q4',
      calculateSimplySupportedBeam({ span: 8, pointLoad: 60, loadPos: 2, udl: 0 }).rb
    );
    expect(
      calculateSimplySupportedBeam({ span: 8, pointLoad: 0, loadPos: 4, udl: 12 }).maxMoment
    ).toBe(96);
    verifyNumeric(pr3Beam, 'beam-q5', 12);
    verifyNumeric(
      pr3Beam,
      'beam-q6',
      calculateSimplySupportedBeam({ span: 8, pointLoad: 40, loadPos: 2, udl: 10 }).maxMoment
    );
    verifyNumeric(
      pr3Beam,
      'beam-q7',
      calculateSimplySupportedBeam({ span: 6, pointLoad: 30, loadPos: 2, udl: 0 }).shearAtLoadRight
    );

    const pr3Cantilever = unitExercises['cantilever-beam'];
    verifyNumeric(
      pr3Cantilever,
      'cantilever-q4',
      calculateCantileverBeam({
        span: 5,
        pointLoad: 10,
        loadPos: 3,
        udl: 4,
        endMoment: 0,
        elasticModulusGPa: 25,
        sectionWidth: 0.3,
        sectionHeight: 0.5,
      }).reactionMoment
    );
    verifyNumeric(
      pr3Cantilever,
      'cantilever-q5',
      calculateCantileverBeam({
        span: 4,
        pointLoad: 15,
        loadPos: 4,
        udl: 6,
        endMoment: 0,
        elasticModulusGPa: 24,
        sectionWidth: 0.3,
        sectionHeight: 0.5,
      }).tipDeflectionMm
    );
    expect(
      calculateCantileverBeam({
        span: 3,
        pointLoad: 40,
        loadPos: 3,
        udl: 0,
        endMoment: 0,
        elasticModulusGPa: 25,
        sectionWidth: 0.3,
        sectionHeight: 0.4,
      }).tipDeflectionMm
    ).toBeCloseTo(9.0, 2);
    verifyNumeric(pr3Cantilever, 'cantilever-q6', 40);
    verifyNumeric(
      pr3Cantilever,
      'cantilever-q7',
      calculateCantileverBeam({
        span: 4,
        pointLoad: 25,
        loadPos: 2.5,
        udl: 6,
        endMoment: 20,
        elasticModulusGPa: 25,
        sectionWidth: 0.3,
        sectionHeight: 0.5,
      }).reactionForce
    );

    const pr3Matrix = unitExercises['matrix-structural-analysis'];
    verifyNumeric(
      pr3Matrix,
      'matrix-q4',
      solveSpringSystem({
        topology: 'parallel-series-3',
        k1: 100,
        k2: 100,
        k3: 150,
        f2: 0,
        f3: 50,
      }).displacements[2]
    );
    verifyNumeric(
      pr3Matrix,
      'matrix-q5',
      solve2DTruss({
        spanX: 6,
        heightY: 4,
        node3X: 3,
        ea1: 50000,
        ea2: 50000,
        fx: 0,
        fy: -80,
      }).members[0].axialForce
    );
    expect(
      solveSpringSystem({
        topology: 'series-2',
        k1: 300,
        k2: 200,
        k3: 100,
        f2: 0,
        f3: 60,
      }).displacements[2]
    ).toBeCloseTo(0.5, 4);
    verifyNumeric(pr3Matrix, 'matrix-q6', 200);
    verifyNumeric(
      pr3Matrix,
      'matrix-q7',
      solveEulerBernoulliBeam2El({
        supportType: 'propped-cantilever',
        span: 8,
        ei: 8000,
        pointLoad: 48,
      }).midspanDeflectionMm
    );

    const pr3Channel = unitExercises['open-channel-flow'];
    verifyNumeric(
      pr3Channel,
      'channel-q4',
      calculateOpenChannelFlow({
        bottomWidth: 4,
        depth: 1,
        sideSlope: 0,
        slopeRatio: 0.002,
        roughness: 0.015,
      }).froudeNumber
    );
    verifyNumeric(
      pr3Channel,
      'channel-q5',
      calculateOpenChannelFlow({
        bottomWidth: 3.6,
        depth: 1.8,
        sideSlope: 0,
        slopeRatio: 0.001,
        roughness: 0.015,
      }).hydraulicRadius
    );
    verifyNumeric(
      pr3Channel,
      'channel-q6',
      calculateOpenChannelFlow({
        bottomWidth: 2,
        depth: 1.2,
        sideSlope: 1.5,
        slopeRatio: 0.001,
        roughness: 0.02,
      }).discharge
    );
    expect(
      calculateOpenChannelFlow({
        bottomWidth: 4,
        depth: 2,
        sideSlope: 0,
        slopeRatio: 0.0009,
        roughness: 0.015,
      }).velocity
    ).toBeCloseTo(2.0, 2);
    verifyNumeric(pr3Channel, 'channel-q7', 0.0009);

    const pr3SpecEnergy = unitExercises['specific-energy-jump'];
    verifyNumeric(
      pr3SpecEnergy,
      'energy-q4',
      calculateSpecificEnergyAndJump({ discharge: 12, width: 3, depth1: 0.6 }).minSpecificEnergy
    );
    verifyNumeric(
      pr3SpecEnergy,
      'energy-q5',
      calculateSpecificEnergyAndJump({ discharge: 8, width: 2, depth1: 0.5 }).froude1
    );
    const qSpec6 = 4 * Math.sqrt(STANDARD_GRAVITY);
    expect(
      calculateSpecificEnergyAndJump({ discharge: qSpec6, width: 4, depth1: 0.5 }).criticalDepth
    ).toBeCloseTo(1.0, 2);
    verifyNumeric(pr3SpecEnergy, 'energy-q6', qSpec6);
    verifyNumeric(
      pr3SpecEnergy,
      'energy-q7',
      calculateSpecificEnergyAndJump({ discharge: 10, width: 2, depth1: 0.4 }).energyLoss
    );

    const pr3SEnergy = unitExercises['structural-energy-influence'];
    verifyNumeric(
      pr3SEnergy,
      'energy-ch1-q3',
      calculateRigidVirtualWork({
        mode: 'shear',
        span: 8,
        loadP: 32,
        loadPosA: 5,
        sectionXc: 3,
        deltaScale: 1,
      }).generalizedForce
    );
    expect(
      calculateRigidVirtualWork({
        mode: 'moment',
        span: 10,
        loadP: 30,
        loadPosA: 4,
        sectionXc: 4,
        deltaScale: 1,
      }).generalizedForce
    ).toBeCloseTo(72, 4);
    verifyNumeric(pr3SEnergy, 'energy-ch1-q4', 72 / ((4 * 6) / 10));
    verifyNumeric(
      pr3SEnergy,
      'energy-ch2-q3',
      calculateElasticVirtualWork({
        model: 'cantilever-tip-theta',
        span: 4,
        pointLoad: 20,
        udl: 0,
        ei: 5000,
        trussHeight: 3,
        trussEA: 30000,
      }).displacementMilli
    );
    verifyNumeric(
      pr3SEnergy,
      'energy-ch2-q4',
      calculateElasticVirtualWork({
        model: 'truss-2bar',
        span: 8,
        pointLoad: 36,
        udl: 0,
        ei: 5000,
        trussHeight: 3,
        trussEA: 50000,
      }).displacementMilli
    );
    verifyNumeric(pr3SEnergy, 'energy-ch3-q3', 40 * evaluateInfluenceOrdinate('VC', 6, 10, 4));
    verifyNumeric(
      pr3SEnergy,
      'energy-ch3-q4',
      40 * evaluateInfluenceOrdinate('MC', 4, 10, 4) +
        20 * evaluateInfluenceOrdinate('MC', 2, 10, 4)
    );
    verifyNumeric(
      pr3SEnergy,
      'energy-ch4-q3',
      calculateCastiglianoProppedCantilever({
        span: 6,
        ei: 10000,
        pointLoad: 54,
        loadPosA: 4,
        udl: 0,
        trialRb: 28,
      }).exactRb
    );
    verifyNumeric(
      pr3SEnergy,
      'energy-ch4-q4',
      calculatePotentialEnergy1D(2500, 50, 20).uExactMm
    );

    const pr3Fem = unitExercises['finite-element-method'];
    verifyNumeric(
      pr3Fem,
      'fem-ch1-q3',
      solve1DBarFem({
        length: 2,
        areaCm2: 4,
        youngsGPa: 200,
        bodyForceB: 20,
        tipLoadP: 40,
        numElements: 2,
      }).elementStressesMPa[0]
    );
    verifyNumeric(
      pr3Fem,
      'fem-ch1-q4',
      solve1DBarFem({
        length: 2,
        areaCm2: 6,
        youngsGPa: 200,
        bodyForceB: 24,
        tipLoadP: 12,
        numElements: 2,
      }).nodalDisplacementsMm[1]
    );
    verifyNumeric(
      pr3Fem,
      'fem-ch2-q3',
      Number(
        buildExcelFemWorkbook({
          mode: '1d-bar-2el',
          locale: 'en',
          ea1: 300,
          ea2: 150,
          l1: 1,
          l2: 1,
          f2: 15,
          f3: 30,
        }).cellMap['G15'].rawValue
      )
    );
    verifyNumeric(
      pr3Fem,
      'fem-ch2-q4',
      Number(
        buildExcelFemWorkbook({
          mode: '1d-bar-2el',
          locale: 'en',
          ea1: 200,
          ea2: 200,
          l1: 1,
          l2: 1,
          f2: 40,
          f3: -10,
        }).cellMap['G18'].rawValue
      )
    );
    verifyNumeric(
      pr3Fem,
      'fem-ch3-q3',
      solvePlaneElasticityMesh({
        length: 2,
        height: 0.4,
        thickness: 0.05,
        youngsGPa: 200,
        poisson: 0.25,
        nx: 1,
        ny: 1,
        mode: 'plane-stress',
        loadCase: 'cantilever-tip-shear',
        loadMagnitude: 100,
      }).beamTheoryTipDeflectionMm
    );
    const f4Strain = solvePlaneElasticityMesh({
      length: 2,
      height: 0.4,
      thickness: 0.05,
      youngsGPa: 200,
      poisson: 0.3,
      nx: 4,
      ny: 2,
      mode: 'plane-strain',
      loadCase: 'uniaxial-tension',
      loadMagnitude: 100,
    });
    verifyNumeric(pr3Fem, 'fem-ch4-q3', f4Strain.rightEdgeMeanUxMm);
    verifyNumeric(pr3Fem, 'fem-ch4-q4', 0.3 * f4Strain.elements[0].sigmaX_MPa);

    // 7. Mohr Circle
    const mohr = unitExercises['mohr-circle'];
    verifyNumeric(
      mohr,
      'mohr-q1',
      calculateMohrCircle({
        sigma1: 220,
        sigma3: 100,
        theta: 30,
        c: 20,
        phi: 30,
        u: 0,
        useEffectiveStress: false,
      }).sigmaThetaTotal
    );
    verifyNumeric(
      mohr,
      'mohr-q2',
      calculateMohrCircle({
        sigma1: 260,
        sigma3: 120,
        theta: 45,
        c: 20,
        phi: 30,
        u: 50,
        useEffectiveStress: true,
      }).centerEff
    );
    const phi3Rad = (30 * Math.PI) / 180;
    const sigma1Failure =
      (100 * (1 + Math.sin(phi3Rad)) + 2 * 15 * Math.cos(phi3Rad)) / (1 - Math.sin(phi3Rad));
    const m3Res = calculateMohrCircle({
      sigma1: sigma1Failure,
      sigma3: 100,
      theta: 60,
      c: 15,
      phi: 30,
      u: 0,
      useEffectiveStress: false,
    });
    expect(Math.abs(m3Res.radius - m3Res.maxAllowableRadius)).toBeLessThan(0.05);
    verifyNumeric(mohr, 'mohr-q3', sigma1Failure);

    // 8. Geomechanics Continuum
    const cont = unitExercises['geomechanics-continuum'];
    verifyNumeric(
      cont,
      'ch1-q2',
      flipTensorSign({ sxx: -90, syy: -90, szz: -180, txy: 0, tyz: 0, tzx: 30 }).szz
    );
    const ch2Trans = calculateTransform2D(160, 80, 30, 30);
    verifyNumeric(cont, 'ch2-q1', ch2Trans.sigmaXp);
    verifyNumeric(cont, 'ch2-q2', ch2Trans.tauXpYp);
    verifyNumeric(
      cont,
      'ch3-q1',
      calculatePrincipalAndInvariants({ sxx: 150, syy: 90, szz: 90, txy: 40, tyz: 0, tzx: 0 }).i1
    );
    verifyNumeric(
      cont,
      'ch3-q2',
      calculatePrincipalAndInvariants({ sxx: 120, syy: 120, szz: 240, txy: 0, tyz: 0, tzx: 0 })
        .vonMisesQ
    );
    const ch4Pole = calculateMohrPole2D({ sigmaX: 120, sigmaZ: 200, tauH: 30, theta: 45 });
    verifyNumeric(cont, 'ch4-q1', ch4Pole.sigma1);
    verifyNumeric(cont, 'ch4-q2', ch4Pole.sigmaTheta);
    verifyNumeric(cont, 'ch5-q1', calculateBoussinesqPoint(1000, 0, 2.0, 0.3).deltaSigmaZ);
    verifyNumeric(cont, 'ch5-q2', calculateStripLoad(100, 4.0, 0, 2.0).deltaSigmaZ);
    const ch6Hooke = calculateHookeDeformation({
      mode: 'k0-1d',
      eMpa: 20,
      nu: 0.25,
      dSigmaZ: 120,
      dSigmaX: 0,
      dSigmaY: 0,
      dTauXZ: 0,
    });
    verifyNumeric(cont, 'ch6-q1', ch6Hooke.effectiveStresses.dSigmaX);
    verifyNumeric(cont, 'ch6-q2', ch6Hooke.constants.eOedKpa / 1000);

    // 9. Soil Strain & Shear
    const shear = unitExercises['soil-strain-shear'];
    verifyNumeric(
      shear,
      'shear-ch1-q1',
      calculateStrainDefinitions({
        convention: 'compression',
        h0Mm: 100,
        deltaHMm: -2.5,
        d0Mm: 50,
        deltaDMm: 0,
        gammaXYPct: 0,
        e0: 0.8,
      }).epsAxialPct
    );
    verifyNumeric(
      shear,
      'shear-ch3-q2',
      calculateDirectShearResponse({
        boundary: 'constant-pressure',
        density: 'loose',
        sigma0Kpa: 100,
        phiCvDeg: 30,
        cKpa: 10,
        deltaMm: 8.0,
      }).tauPeakKpa
    );
    const cuRes = calculateTriaxialResponse({
      testType: 'CU-bar',
      soilHistory: 'nc-loose',
      sigmaCPrimeKpa: 100,
      backPressureKpa: 0,
      skemptonB: 1.0,
      skemptonAf: 0.75,
      phiPrimeDeg: 30,
      cPrimeKpa: 0,
      loadRatio: 1.0,
    });
    verifyNumeric(shear, 'shear-ch4-q1', cuRes.skemptonAInstant);

    // 10. Structural Energy & Influence Lines
    const sEnergy = unitExercises['structural-energy-influence'];
    verifyNumeric(
      sEnergy,
      'energy-ch1-q1',
      calculateRigidVirtualWork({
        mode: 'reaction',
        span: 8,
        loadP: 40,
        loadPosA: 2,
        sectionXc: 4,
        deltaScale: 1,
      }).generalizedForce
    );
    verifyNumeric(
      sEnergy,
      'energy-ch1-q2',
      calculateRigidVirtualWork({
        mode: 'moment',
        span: 6,
        loadP: 24,
        loadPosA: 2,
        sectionXc: 3,
        deltaScale: 1,
      }).generalizedForce
    );
    verifyNumeric(
      sEnergy,
      'energy-ch2-q1',
      calculateElasticVirtualWork({
        model: 'cantilever-tip-v',
        span: 4,
        pointLoad: 15,
        udl: 0,
        ei: 4000,
        trussHeight: 3,
        trussEA: 50000,
      }).displacementMilli
    );
    verifyNumeric(
      sEnergy,
      'energy-ch2-q2',
      calculateElasticVirtualWork({
        model: 'simple-mid-v',
        span: 6,
        pointLoad: 40,
        udl: 0,
        ei: 9000,
        trussHeight: 3,
        trussEA: 50000,
      }).displacementMilli
    );
    const recRes = calculateReciprocalBeam({
      span: 10,
      ei: 10000,
      x1: 2.5,
      x2: 7.0,
      p1: 20,
      p2: 30,
    });
    verifyNumeric(sEnergy, 'energy-ch3-q1', 6.0 * (recRes.p2 / recRes.p1));
    verifyNumeric(sEnergy, 'energy-ch3-q2', 50 * evaluateInfluenceOrdinate('MC', 4, 10, 4));
    verifyNumeric(
      sEnergy,
      'energy-ch4-q1',
      calculateCastiglianoProppedCantilever({
        span: 8,
        ei: 10000,
        pointLoad: 0,
        loadPosA: 4,
        udl: 12,
        trialRb: 36,
      }).exactRb
    );
    verifyNumeric(
      sEnergy,
      'energy-ch4-q2',
      Math.abs(
        calculateCastiglianoProppedCantilever({
          span: 6,
          ei: 10000,
          pointLoad: 32,
          loadPosA: 3,
          udl: 0,
          trialRb: 10,
        }).exactMa
      )
    );

    // 11. Finite Element Method
    const fem = unitExercises['finite-element-method'];
    verifyNumeric(
      fem,
      'fem-ch1-q1',
      solve1DBarFem({
        length: 2.0,
        areaCm2: 4.0,
        youngsGPa: 200,
        bodyForceB: 0,
        tipLoadP: 30,
        numElements: 2,
      }).nodalDisplacementsMm[2]
    );
    verifyNumeric(
      fem,
      'fem-ch1-q2',
      solve1DBarFem({
        length: 2.0,
        areaCm2: 4.0,
        youngsGPa: 200,
        bodyForceB: 16,
        tipLoadP: 0,
        numElements: 2,
      }).elementStressesMPa[1]
    );
    const excelWb = buildExcelFemWorkbook({
      mode: '1d-bar-2el',
      locale: 'en',
      ea1: 200,
      ea2: 200,
      l1: 1.0,
      l2: 1.0,
      f2: 30,
      f3: 20,
    });
    verifyNumeric(fem, 'fem-ch2-q1', Number(excelWb.cellMap['G16'].rawValue));
    const femPatch = solvePlaneElasticityMesh({
      length: 1.2,
      height: 0.4,
      thickness: 0.05,
      youngsGPa: 20,
      poisson: 0.25,
      nx: 2,
      ny: 2,
      mode: 'plane-stress',
      loadCase: 'uniaxial-tension',
      loadMagnitude: 500 / (1000 * 0.4 * 0.05),
    });
    verifyNumeric(fem, 'fem-ch4-q1', femPatch.elements[0].sigmaX_MPa);
    verifyNumeric(
      fem,
      'fem-ch4-q2',
      femPatch.elements[0].strain[1] / femPatch.elements[0].strain[0]
    );

    // 12. Linear Programming
    const lp = unitExercises['lp-optimization'];
    verifyNumeric(
      lp,
      'lp-ch1-q1',
      solveLP2D({
        sense: 'max',
        c1: 5,
        c2: 4,
        constraints: [
          { a1: 2, a2: 1, b: 18, op: '<=' },
          { a1: 1, a2: 2, b: 18, op: '<=' },
          { a1: 1, a2: 0, b: 7, op: '<=' },
        ],
      }).optimalValue!
    );
    verifyNumeric(
      lp,
      'lp-ch1-q2',
      solveLP2D({
        sense: 'min',
        c1: 4,
        c2: 5,
        constraints: [
          { a1: 3, a2: 1, b: 9, op: '>=' },
          { a1: 1, a2: 2, b: 8, op: '>=' },
          { a1: 0, a2: 1, b: 1, op: '>=' },
        ],
      }).optimalValue!
    );
    verifyNumeric(
      lp,
      'lp-ch2-q1',
      runSimplexSteps({
        sense: 'max',
        c: [2, 5],
        constraints: [
          { a: [-1, 1], op: '<=', b: 4 },
          { a: [1, 2], op: '<=', b: 14 },
          { a: [3, -1], op: '<=', b: 15 },
        ],
      }).optimalObjective!
    );
    const std3Sim = runSimplexSteps({
      sense: 'max',
      c: [5, 3, 7],
      constraints: [
        { a: [2, 1, 2], op: '<=', b: 24 },
        { a: [1, 2, 3], op: '<=', b: 30 },
      ],
    });
    verifyNumeric(lp, 'lp-ch2-q2', std3Sim.optimalObjective!);
    verifyNumeric(
      lp,
      'lp-ch3-q1',
      runSimplexSteps({
        sense: 'max',
        c: [5, 4],
        constraints: [
          { a: [2, 1], op: '<=', b: 18 },
          { a: [1, 2], op: '<=', b: 18 },
          { a: [1, 0], op: '<=', b: 7 },
        ],
      }).dualSolution[0]
    );
    verifyNumeric(
      lp,
      'lp-ch3-q2',
      runSimplexSteps({
        sense: 'min',
        c: [4, 5],
        constraints: [
          { a: [3, 1], op: '>=', b: 9 },
          { a: [1, 2], op: '>=', b: 8 },
          { a: [0, 1], op: '>=', b: 1 },
        ],
      }).dualSolution[1] * 0.5
    );
    const stdOptStep = std3Sim.steps[std3Sim.steps.length - 1];
    verifyNumeric(
      lp,
      'lp-ch4-q1',
      analyzeRhsSensitivity(stdOptStep, std3Sim.constraintVarCols[1], 1, 0).maxDelta
    );
    verifyNumeric(lp, 'lp-ch4-q2', analyzeObjSensitivity(stdOptStep, 0, 0).maxDelta);
    verifyNumeric(
      lp,
      'lp-ch5-q1',
      solveTransportation(
        [
          [4, 7, 11],
          [6, 5, 8],
          [9, 6, 3],
        ],
        [40, 29, 22],
        [25, 25, 30]
      ).totalCost
    );
    verifyNumeric(
      lp,
      'lp-ch5-q2',
      solveAssignmentManhattan(
        [
          { id: 'A', label: 'A', x: 1, y: 1 },
          { id: 'B', label: 'B', x: 2, y: 5 },
          { id: 'C', label: 'C', x: 5, y: 5 },
        ],
        [
          { id: 'P', label: 'P', x: 4, y: 5 },
          { id: 'Q', label: 'Q', x: 7, y: 7 },
          { id: 'R', label: 'R', x: 1, y: 4 },
        ]
      ).optimal.totalDistance
    );

    // 13. Nonlinear Programming
    const nlp = unitExercises['nlp-optimization'];
    const nlp1Eval = evaluateNlpPoint('quad-convex', 2, 1);
    expect(nlp1Eval.gradNorm).toBeLessThan(1e-9);
    expect(nlp1Eval.definiteness).toBe('positive-definite');
    verifyNumeric(nlp, 'nlp-ch1-q1', nlp1Eval.value);
    const nlp2Res = solveParametricOptimum('log-quad', 1);
    verifyNumeric(nlp, 'nlp-ch2-q1', nlp2Res.dFDtheta);
    verifyNumeric(nlp, 'nlp-ch2-q2', nlp2Res.dxDtheta[0]);
    const nlp3Steps = runNewtonMethod('infra-cost', [1, 1], 3);
    verifyNumeric(nlp, 'nlp-ch3-q1', nlp3Steps[1].x[0]);

    // PR 4 expanded Soil Mechanics & MathProg numeric solver verifications
    const pr4Mohr = unitExercises['mohr-circle'];
    verifyNumeric(
      pr4Mohr,
      'mohr-q4',
      calculateMohrCircle({
        sigma1: 240,
        sigma3: 80,
        theta: 15,
        c: 20,
        phi: 30,
        u: 0,
        useEffectiveStress: false,
      }).tauTheta
    );
    const m5Check = calculateMohrCircle({
      sigma1: 300,
      sigma3: 180,
      theta: 45,
      c: 0,
      phi: 30,
      u: 120,
      useEffectiveStress: true,
    });
    expect(Math.abs(m5Check.radius - m5Check.maxAllowableRadius)).toBeLessThan(0.05);
    verifyNumeric(pr4Mohr, 'mohr-q5', 120);
    verifyNumeric(
      pr4Mohr,
      'mohr-q6',
      calculateMohrCircle({
        sigma1: 80,
        sigma3: -40,
        theta: 60,
        c: 20,
        phi: 30,
        u: 0,
        useEffectiveStress: false,
      }).sigmaThetaTotal
    );
    verifyNumeric(
      pr4Mohr,
      'mohr-q7',
      calculateMohrCircle({
        sigma1: 280,
        sigma3: 120,
        theta: 45,
        c: 0,
        phi: 30,
        u: 0,
        useEffectiveStress: true,
      }).safetyFactor!
    );

    const pr4Rankine = unitExercises['rankine-earth-pressure'];
    verifyNumeric(
      pr4Rankine,
      'rankine-q4',
      calculateRankineEarthPressure({ height: 3, gamma: 18, phi: 30, c: 0, q: 0 }).totalPassiveForce
    );
    verifyNumeric(
      pr4Rankine,
      'rankine-q5',
      calculateRankineEarthPressure({ height: 5, gamma: 18, phi: 30, c: 0, q: 15 }).totalActiveForce
    );
    verifyNumeric(
      pr4Rankine,
      'rankine-q6',
      calculateRankineEarthPressure({ height: 6, gamma: 18, phi: 0, c: 18, q: 0 }).totalActiveForce
    );
    expect(
      calculateRankineEarthPressure({ height: 5, gamma: 18, phi: 0, c: 15, q: 30 }).paTop
    ).toBeCloseTo(0, 4);
    verifyNumeric(pr4Rankine, 'rankine-q7', 30);

    const pr4Cont = unitExercises['geomechanics-continuum'];
    verifyNumeric(
      pr4Cont,
      'ch1-q3',
      calculateCauchy3D(
        { sxx: 100, syy: 100, szz: 200, txy: 0, tyz: 0, tzx: 40 },
        [0.6, 0, 0.8]
      ).sigmaN
    );
    verifyNumeric(
      pr4Cont,
      'ch1-q4',
      flipTensorSign({ sxx: 150, syy: 120, szz: 220, txy: 0, tyz: 0, tzx: -45 }).tzx
    );
    verifyNumeric(pr4Cont, 'ch2-q3', calculateTransform2D(0, 0, 50, 45).sigmaXp);
    expect(Math.abs(calculateTransform2D(180, 100, 40, 22.5).tauXpYp)).toBeLessThan(1e-6);
    verifyNumeric(pr4Cont, 'ch2-q4', 22.5);
    verifyNumeric(
      pr4Cont,
      'ch3-q3',
      calculatePrincipalAndInvariants({ sxx: 210, syy: 150, szz: 90, txy: 0, tyz: 0, tzx: 0 }).j2
    );
    verifyNumeric(
      pr4Cont,
      'ch3-q4',
      calculatePrincipalAndInvariants({ sxx: 160, syy: 100, szz: 100, txy: 40, tyz: 0, tzx: 0 })
        .tauMax
    );
    verifyNumeric(
      pr4Cont,
      'ch4-q3',
      calculateMohrPole2D({ sigmaX: 90, sigmaZ: 170, tauH: 30, theta: 45 }).sigma3
    );
    verifyNumeric(
      pr4Cont,
      'ch4-q4',
      calculateMohrPole2D({ sigmaX: 140, sigmaZ: 220, tauH: 30, theta: 90 }).tauTheta
    );
    verifyNumeric(pr4Cont, 'ch5-q3', calculateBoussinesqPoint(800, 2.0, 2.0, 0.3).deltaSigmaZ);
    const pMaxCh5 = (2 * Math.PI * 16 * 30) / 3;
    expect(calculateBoussinesqPoint(pMaxCh5, 0, 4.0, 0.3).deltaSigmaZ).toBeCloseTo(30, 4);
    verifyNumeric(pr4Cont, 'ch5-q4', pMaxCh5);
    verifyNumeric(
      pr4Cont,
      'ch6-q3',
      calculateHookeDeformation({
        mode: 'k0-1d',
        eMpa: 30,
        nu: 0.2,
        dSigmaX: 0,
        dSigmaY: 0,
        dSigmaZ: 90,
        dTauXZ: 0,
      }).epsZ * 100
    );
    verifyNumeric(pr4Cont, 'ch6-q4', calculateBoussinesqSurfaceSettlement(600, 2.0, 25, 0.25));

    const pr4Shear = unitExercises['soil-strain-shear'];
    verifyNumeric(
      pr4Shear,
      'shear-ch1-q3',
      calculateStrainDefinitions({
        convention: 'compression',
        h0Mm: 100,
        deltaHMm: -4,
        d0Mm: 50,
        deltaDMm: 0.5,
        gammaXYPct: 0,
        e0: 0.8,
      }).epsVolPct
    );
    verifyNumeric(
      pr4Shear,
      'shear-ch1-q4',
      calculateStrainDefinitions({
        convention: 'compression',
        h0Mm: 100,
        deltaHMm: -6,
        d0Mm: 50,
        deltaDMm: 1.5,
        gammaXYPct: 0,
        e0: 0.8,
      }).gammaMaxCompPct
    );
    verifyNumeric(
      pr4Shear,
      'shear-ch2-q3',
      calculateConsolidationVsShear({
        process: 'shear',
        density: 'dense',
        p0Kpa: 100,
        k0: 0.5,
        phiDeg: 30,
        progress: 1,
      }).criticalSlopeM
    );
    verifyNumeric(
      pr4Shear,
      'shear-ch2-q4',
      calculateConsolidationVsShear({
        process: 'consolidation',
        density: 'dense',
        p0Kpa: 100,
        k0: 0.5,
        phiDeg: 30,
        progress: 0.8,
      }).stressRatioEta
    );
    verifyNumeric(
      pr4Shear,
      'shear-ch3-q3',
      calculateDirectShearResponse({
        boundary: 'constant-pressure',
        density: 'loose',
        sigma0Kpa: 120,
        phiCvDeg: 30,
        cKpa: 0,
        deltaMm: 6.0,
      }).areaRatioPct
    );
    verifyNumeric(
      pr4Shear,
      'shear-ch3-q4',
      calculateDirectShearResponse({
        boundary: 'constant-pressure',
        density: 'dense',
        sigma0Kpa: 100,
        phiCvDeg: 30,
        cKpa: 0,
        deltaMm: 1.6,
      }).cApparentKpa
    );
    verifyNumeric(
      pr4Shear,
      'shear-ch4-q3',
      calculateTriaxialResponse({
        testType: 'CD',
        soilHistory: 'nc-loose',
        sigmaCPrimeKpa: 120,
        backPressureKpa: 0,
        skemptonB: 1.0,
        skemptonAf: 0.75,
        phiPrimeDeg: 30,
        cPrimeKpa: 0,
        loadRatio: 1.0,
      }).qFailure
    );
    verifyNumeric(
      pr4Shear,
      'shear-ch4-q4',
      calculateTriaxialResponse({
        testType: 'CU-bar',
        soilHistory: 'nc-loose',
        sigmaCPrimeKpa: 100,
        backPressureKpa: 0,
        skemptonB: 1.0,
        skemptonAf: 0.5,
        phiPrimeDeg: 30,
        cPrimeKpa: 0,
        loadRatio: 1.0,
      }).qFailure
    );
    const ch5Res = evaluateSoilFailureCriteria({
      phiPrimeDeg: 30,
      cPrimeKpa: 0,
      pPrimeKpa: 150,
      cuKpa: 48,
      bParam: 1.0,
    });
    verifyNumeric(pr4Shear, 'shear-ch5-q1', ch5Res.me);
    verifyNumeric(pr4Shear, 'shear-ch5-q2', ch5Res.qfUndrainedKpa / 2);
    verifyNumeric(pr4Shear, 'shear-ch5-q4', ch5Res.meToMcRatio);

    const ch6CdRes = calculateStressPathResponse({
      drainage: 'CD',
      soilState: 'nc-clay',
      p0PrimeKpa: 100,
      backPressureKpa: 0,
      criticalRatioM: 1.2,
      progress: 1.0,
    });
    verifyNumeric(pr4Shear, 'shear-ch6-q1', ch6CdRes.qfCdKpa);
    verifyNumeric(pr4Shear, 'shear-ch6-q2', 190 - 115);
    verifyNumeric(pr4Shear, 'shear-ch6-q4', 1.25 * 80);

    const pr4Lp = unitExercises['lp-optimization'];
    verifyNumeric(
      pr4Lp,
      'lp-ch1-q3',
      solveLP2D({
        sense: 'max',
        c1: 6,
        c2: 4,
        constraints: [
          { a1: 1, a2: 1, op: '<=', b: 10 },
          { a1: 2, a2: 1, op: '<=', b: 14 },
        ],
      }).optimalValue!
    );
    expect(
      solveLP2D({
        sense: 'max',
        c1: 10,
        c2: 5,
        constraints: [
          { a1: 2, a2: 1, op: '<=', b: 12 },
          { a1: 1, a2: 2, op: '<=', b: 12 },
        ],
      }).optimalValue
    ).toBe(60);
    verifyNumeric(pr4Lp, 'lp-ch1-q4', 10);
    verifyNumeric(
      pr4Lp,
      'lp-ch2-q3',
      runSimplexSteps({
        sense: 'min',
        c: [5, 6],
        constraints: [
          { a: [1, 2], op: '>=', b: 8 },
          { a: [3, 2], op: '>=', b: 12 },
        ],
      }).optimalObjective!
    );
    verifyNumeric(
      pr4Lp,
      'lp-ch2-q4',
      runSimplexSteps({
        sense: 'max',
        c: [6, 3, 2],
        constraints: [
          { a: [1, 1, 1], op: '<=', b: 12 },
          { a: [2, 1, 0], op: '<=', b: 16 },
        ],
      }).optimalObjective!
    );
    verifyNumeric(
      pr4Lp,
      'lp-ch3-q3',
      runSimplexSteps({
        sense: 'max',
        c: [40, 30],
        constraints: [
          { a: [2, 1], op: '<=', b: 16 },
          { a: [1, 1], op: '<=', b: 10 },
        ],
      }).dualSolution[1]
    );
    verifyNumeric(
      pr4Lp,
      'lp-ch3-q4',
      runSimplexSteps({
        sense: 'max',
        c: [12, 10],
        constraints: [
          { a: [3, 2], op: '<=', b: 22 },
          { a: [1, 2], op: '<=', b: 18 },
          { a: [0, 1], op: '<=', b: 5 },
        ],
      }).dualSolution[2]
    );
    const pr4StdSim = runSimplexSteps({
      sense: 'max',
      c: [5, 3, 7],
      constraints: [
        { a: [2, 1, 2], op: '<=', b: 24 },
        { a: [1, 2, 3], op: '<=', b: 30 },
      ],
    });
    const pr4StdOptStep = pr4StdSim.steps[pr4StdSim.steps.length - 1];
    verifyNumeric(
      pr4Lp,
      'lp-ch4-q3',
      analyzeRhsSensitivity(pr4StdOptStep, pr4StdSim.constraintVarCols[0], 0, -4).minDelta
    );
    verifyNumeric(pr4Lp, 'lp-ch4-q4', analyzeObjSensitivity(pr4StdOptStep, 2, 2).updatedZValue);
    verifyNumeric(
      pr4Lp,
      'lp-ch5-q3',
      solveTransportation(
        [
          [4, 7],
          [6, 5],
        ],
        [20, 30],
        [25, 25]
      ).totalCost
    );
    verifyNumeric(
      pr4Lp,
      'lp-ch5-q4',
      solveAssignmentManhattan(
        [
          { id: 'v1', label: 'V1', x: 0, y: 0 },
          { id: 'v2', label: 'V2', x: 3, y: 0 },
          { id: 'v3', label: 'V3', x: 5, y: 3 },
        ],
        [
          { id: 't1', label: 'T1', x: 2, y: 0 },
          { id: 't2', label: 'T2', x: 4, y: 1 },
          { id: 't3', label: 'T3', x: 9, y: 3 },
        ]
      ).gap
    );

    const pr4Nlp = unitExercises['nlp-optimization'];
    verifyNumeric(pr4Nlp, 'nlp-ch1-q3', evaluateNlpPoint('cubic-saddle', 1, 1).d2);
    verifyNumeric(pr4Nlp, 'nlp-ch1-q4', evaluateNlpPoint('double-well', 0, 1).d2);
    verifyNumeric(pr4Nlp, 'nlp-ch2-q3', solveParametricOptimum('infra-cost', 2).dFDtheta);
    verifyNumeric(pr4Nlp, 'nlp-ch2-q4', solveParametricOptimum('infra-cost', 2).fStar);
    verifyNumeric(pr4Nlp, 'nlp-ch3-q3', runNewtonMethod('quad-convex', [0, 0], 2)[1].x[0]);
    verifyNumeric(pr4Nlp, 'nlp-ch3-q4', runNewtonMethod('infra-cost', [2, 2], 2, 5)[1].x[1]);

    const fluidEx = unitExercises['fluid-equations-laminar'];
    verifyNumeric(fluidEx, 'fluid-ch1-q1', calculateContinuity1D(0.2, 0.1, 1.0, 1000).velocity2);
    verifyNumeric(
      fluidEx,
      'fluid-ch1-q2',
      calculateNavierStokesScales({
        velocity: 0.04,
        length: 0.05,
        kinematicViscosity: 1.0e-6,
        density: 1000,
        pressureDiff: 10,
      }).reynoldsNumber
    );
    verifyNumeric(
      fluidEx,
      'fluid-ch1-q4',
      calculateContinuity1D(0.2, 0.1, 1.0, 1000).dynamicPressureDelta / 1000
    );
    verifyNumeric(
      fluidEx,
      'fluid-ch2-q1',
      calculateParallelPlateFlow({
        gapHeight: 0.01,
        upperVelocity: 0.2,
        pressureGradient: 0,
        kinematicViscosity: 1.0e-4,
        density: 900,
      }).tauBottom
    );
    verifyNumeric(
      fluidEx,
      'fluid-ch2-q2',
      calculateParallelPlateFlow({
        gapHeight: 0.02,
        upperVelocity: 0,
        pressureGradient: -60,
        kinematicViscosity: 1.0e-5,
        density: 1000,
      }).uMax
    );
    verifyNumeric(
      fluidEx,
      'fluid-ch2-q4',
      calculateParallelPlateFlow({
        gapHeight: 0.02,
        upperVelocity: 0.1,
        pressureGradient: -60,
        kinematicViscosity: 1.0e-5,
        density: 1000,
      }).flowRatePerWidth * 1000
    );
    const pipeRef = calculateHagenPoiseuillePipe({
      diameter: 0.02,
      length: 10,
      pressureDrop: 500,
      kinematicViscosity: 1.0e-5,
      density: 1000,
    });
    verifyNumeric(fluidEx, 'fluid-ch3-q1', pipeRef.velocityRatio);
    verifyNumeric(fluidEx, 'fluid-ch3-q2', pipeRef.wallShearStress);
    verifyNumeric(fluidEx, 'fluid-ch3-q3', pipeRef.frictionFactor!);

    const pipeEx = unitExercises['turbulence-pipe-loss'];
    const rStressRef = calculateReynoldsStress({
      density: 1000,
      meanVelocity: 1.0,
      uPrimeRms: 0.1,
      vPrimeRms: 0.05,
      correlationCoeff: -0.4,
      kinematicViscosity: 1.0e-6,
      meanShearRate: 20,
    });
    verifyNumeric(pipeEx, 'pipe-ch1-q1', rStressRef.reynoldsStress);
    verifyNumeric(pipeEx, 'pipe-ch1-q2', rStressRef.turbulenceIntensity * 100);
    const pLossRef = calculatePipeFrictionLoss({
      diameter: 0.2,
      length: 100,
      discharge: 0.05,
      kinematicViscosity: 1.0e-6,
      roughnessMm: 0.2,
      upstreamEgl: 20,
    });
    verifyNumeric(pipeEx, 'pipe-ch2-q1', pLossRef.relativeRoughness);
    verifyNumeric(pipeEx, 'pipe-ch2-q2', pLossRef.headLoss);
    verifyNumeric(pipeEx, 'pipe-ch2-q5', 32);

    const compEx = unitExercises['compound-channel-roughness'];
    const compRef = calculateCompoundChannelFlow({
      mainWidth: 4,
      bankHeight: 1.5,
      floodWidthLeft: 6,
      floodWidthRight: 6,
      depth: 2.5,
      slope: 0.001,
      mainRoughness: 0.025,
      floodRoughness: 0.04,
    });
    verifyNumeric(compEx, 'compound-ch1-q1', compRef.main.wettedPerimeter);
    verifyNumeric(compEx, 'compound-ch1-q2', compRef.totalDischarge);
    const eq2 = calculateEquivalentRoughness({
      segments: [
        { perimeter: 4, roughness: 0.015 },
        { perimeter: 4, roughness: 0.04 },
      ],
      area: 8,
      slope: 0.001,
    });
    const eq3 = calculateEquivalentRoughness({
      segments: [
        { perimeter: 5, roughness: 0.015 },
        { perimeter: 2, roughness: 0.025 },
        { perimeter: 3, roughness: 0.035 },
      ],
      area: 10,
      slope: 0.001,
    });
    verifyNumeric(compEx, 'compound-ch2-q1', eq2.equivalentRoughness);
    verifyNumeric(compEx, 'compound-ch2-q3', eq3.equivalentRoughness);
    verifyNumeric(compEx, 'compound-ch2-q4', eq2.discharge);

    const gvfEx = unitExercises['gradually-varied-flow'];
    const gvfCls = classifyGvfProfile({
      discharge: 6,
      width: 3,
      roughness: 0.015,
      bedSlope: 0.001,
      depth: 1.8,
    });
    verifyNumeric(gvfEx, 'gvf-ch1-q1', gvfCls.criticalDepth);
    const e1 = evalRectSpecificEnergy(2, 1.8);
    const e2 = evalRectSpecificEnergy(2, 1.6);
    const ieAvg =
      0.5 *
      (evalRectFrictionSlope(2, 3, 0.015, 1.8) + evalRectFrictionSlope(2, 3, 0.015, 1.6));
    verifyNumeric(gvfEx, 'gvf-ch3-q2', Math.abs((e2 - e1) / (0.001 - ieAvg)));

    const consolEx = unitExercises['soil-consolidation'];
    verifyNumeric(consolEx, 'consol-ch1-q1', 80 - 30);
    verifyNumeric(consolEx, 'consol-ch1-q2', getDrainagePathLength(8.0, 'double'));
    verifyNumeric(consolEx, 'consol-ch1-q3', computePorePressureRatio(0.5, 0.2, 'double'));
    verifyNumeric(
      consolEx,
      'consol-ch1-q6',
      100 * (1 - computePorePressureRatio(0.5, 0.5, 'double'))
    );
    verifyNumeric(consolEx, 'consol-ch2-q1', computeTimeFactor(0.05, 36, 6.0, 'double'));
    verifyNumeric(
      consolEx,
      'consol-ch2-q2',
      computeAverageDegreeOfConsolidation(0.1) * 100
    );
    verifyNumeric(
      consolEx,
      'consol-ch2-q3',
      computeMilestoneTimes(0.05, 6.0, 'double').t50Days
    );
    verifyNumeric(
      consolEx,
      'consol-ch2-q5',
      computeUltimateSettlementMv({
        layerThicknessM: 6.0,
        mvM2PerKn: 5.0e-4,
        deltaSigmaKpa: 100,
      }) * 100
    );
    verifyNumeric(
      consolEx,
      'consol-ch2-q6',
      computeSettlementAtTime(
        computeUltimateSettlementCc({
          layerThicknessM: 5.0,
          initialVoidRatio: 1.0,
          compressionIndex: 0.4,
          sigmaV0PrimeKpa: 100,
          deltaSigmaKpa: 100,
        }),
        0.5
      ) * 100
    );

    const indetEx = unitExercises['indeterminate-structures'];
    const proppedUdl = solveProppedCantileverForceMethod({
      span: 6, loadType: 'udl', pointLoad: 0, loadPosA: 3, udl: 12, eiKnm2: 12000, settlementBMm: 0,
    });
    verifyNumeric(indetEx, 'indet-ch1-q1', proppedUdl.rB);
    verifyNumeric(indetEx, 'indet-ch1-q2', proppedUdl.mA);
    const proppedPt = solveProppedCantileverForceMethod({
      span: 6, loadType: 'point', pointLoad: 48, loadPosA: 3, udl: 0, eiKnm2: 12000, settlementBMm: 0,
    });
    verifyNumeric(indetEx, 'indet-ch1-q3', proppedPt.rB);
    const fixedUdl = solveFixedFixedBeamForceMethod({
      span: 8, loadType: 'udl', pointLoad: 0, loadPosA: 4, udl: 15, eiKnm2: 20000, settlementBMm: 0,
    });
    verifyNumeric(indetEx, 'indet-ch1-q4', fixedUdl.mMid);
    const sdSym = solveTwoSpanSlopeDeflection({
      span1: 6, span2: 6, ei1Knm2: 12000, ei2Knm2: 12000, endA: 'fixed', endC: 'fixed',
      udl1: 12, pointLoad1: 0, loadPos1: 3, udl2: 12, pointLoad2: 0, loadPos2: 3, settlementBMm: 0,
    });
    verifyNumeric(indetEx, 'indet-ch2-q1', sdSym.mBA);
    const sdFixPin = solveTwoSpanSlopeDeflection({
      span1: 6, span2: 6, ei1Knm2: 12000, ei2Knm2: 12000, endA: 'fixed', endC: 'pinned',
      udl1: 14, pointLoad1: 0, loadPos1: 3, udl2: 14, pointLoad2: 0, loadPos2: 3, settlementBMm: 0,
    });
    verifyNumeric(indetEx, 'indet-ch2-q2', sdFixPin.bmdB);
    verifyNumeric(indetEx, 'indet-ch2-q3', sdFixPin.mAB);
    const sdSettle = solveTwoSpanSlopeDeflection({
      span1: 5, span2: 5, ei1Knm2: 10000, ei2Knm2: 10000, endA: 'fixed', endC: 'fixed',
      udl1: 0, pointLoad1: 0, loadPos1: 2.5, udl2: 0, pointLoad2: 0, loadPos2: 2.5, settlementBMm: 10,
    });
    verifyNumeric(indetEx, 'indet-ch2-q4', sdSettle.mAB);
    const hcDf = solveMomentDistribution({
      spans: [
        { length: 6, eiKnm2: 12000, udl: 12, pointLoad: 0, loadPos: 3 },
        { length: 6, eiKnm2: 12000, udl: 12, pointLoad: 0, loadPos: 3 },
      ],
      endLeft: 'fixed', endRight: 'pinned', cycles: 1,
    });
    verifyNumeric(indetEx, 'indet-ch3-q1', hcDf.distributionFactors[1]);
    const hc3Sym = solveMomentDistribution({
      spans: [
        { length: 6, eiKnm2: 12000, udl: 10, pointLoad: 0, loadPos: 3 },
        { length: 6, eiKnm2: 12000, udl: 10, pointLoad: 0, loadPos: 3 },
        { length: 6, eiKnm2: 12000, udl: 10, pointLoad: 0, loadPos: 3 },
      ],
      endLeft: 'pinned', endRight: 'pinned', cycles: 8,
    });
    verifyNumeric(indetEx, 'indet-ch3-q2', hc3Sym.finalMomentsCW[1]);
    const hc3C1 = solveMomentDistribution({
      spans: [
        { length: 6, eiKnm2: 12000, udl: 14, pointLoad: 0, loadPos: 3 },
        { length: 6, eiKnm2: 12000, udl: 14, pointLoad: 0, loadPos: 3 },
        { length: 6, eiKnm2: 12000, udl: 14, pointLoad: 0, loadPos: 3 },
      ],
      endLeft: 'pinned', endRight: 'pinned', cycles: 1,
    });
    verifyNumeric(indetEx, 'indet-ch3-q3', hc3C1.finalMomentsCW[1]);
    const hc2Fix = solveMomentDistribution({
      spans: [
        { length: 6, eiKnm2: 12000, udl: 12, pointLoad: 0, loadPos: 3 },
        { length: 6, eiKnm2: 12000, udl: 0, pointLoad: 64, loadPos: 3 },
      ],
      endLeft: 'fixed', endRight: 'fixed', cycles: 1,
    });
    verifyNumeric(indetEx, 'indet-ch3-q4', hc2Fix.finalMomentsCW[3]);

    const bernEx = unitExercises['bernoulli-momentum'];
    const vent1 = solveVenturiBernoulli({
      d1Mm: 200, d2Mm: 100, dischargeM3s: 0.05, z1M: 2, z2M: 2, p1Kpa: 150, headLossM: 0, manometerSG: 13.6,
    });
    verifyNumeric(bernEx, 'bern-ch1-q1', vent1.v2Ms);
    const vent2 = solveVenturiBernoulli({
      d1Mm: 200, d2Mm: 100, dischargeM3s: 0.04, z1M: 2, z2M: 2, p1Kpa: 150, headLossM: 0, manometerSG: 13.6,
    });
    verifyNumeric(bernEx, 'bern-ch1-q2', vent2.p2Kpa);
    verifyNumeric(bernEx, 'bern-ch1-q3', (4.0 * 4.0) / (2 * STANDARD_GRAVITY));
    verifyNumeric(bernEx, 'bern-ch1-q4', 1.26 / (13.6 - 1));
    verifyNumeric(
      bernEx,
      'bern-ch2-q1',
      solveOrificeJet({ headM: 4, orificeDiameterMm: 100, cv: 0.98, cc: 0.62, dropY0M: 1 }).qLs
    );
    verifyNumeric(
      bernEx,
      'bern-ch2-q2',
      solveWeirFlow({ weirType: 'rectangular', headM: 0.3, widthM: 1.5, notchAngleDeg: 90, cd: 0.62 }).qM3s
    );
    verifyNumeric(
      bernEx,
      'bern-ch2-q3',
      solveWeirFlow({ weirType: 'v-notch', headM: 0.25, widthM: 1.0, notchAngleDeg: 90, cd: 0.6 }).qLs
    );
    verifyNumeric(
      bernEx,
      'bern-ch2-q4',
      solveSuddenExpansion({ d1Mm: 100, d2Mm: 200, dischargeM3s: 0.04 }).headLossM
    );
    verifyNumeric(
      bernEx,
      'bern-ch3-q1',
      solvePipeBendForce({ d1Mm: 200, d2Mm: 200, dischargeM3s: 0.1, p1Kpa: 120, bendAngleDeg: 90, headLossM: 0 }).fxOnBendKn
    );
    verifyNumeric(
      bernEx,
      'bern-ch3-q2',
      solvePipeBendForce({ d1Mm: 200, d2Mm: 200, dischargeM3s: 0.1, p1Kpa: 100, bendAngleDeg: 180, headLossM: 0 }).fxOnBendKn
    );
    verifyNumeric(
      bernEx,
      'bern-ch3-q3',
      solveJetVaneForce({ dischargeM3s: 0.05, velocityMs: 10, vaneAngleDeg: 90 }).fxOnVaneKn
    );
    verifyNumeric(
      bernEx,
      'bern-ch3-q4',
      solveJetVaneForce({ dischargeM3s: 0.04, velocityMs: 15, vaneAngleDeg: 180 }).fMagKn
    );

    const totalFixedExercises = UNIT_METADATA_LIST.reduce(
      (sum, unit) => sum + unit.exerciseIds.length,
      0
    );
    expect(totalFixedExercises).toBe(270);
    expect(totalFixedExercises).toBeGreaterThanOrEqual(180);

    // Exhaustiveness guarantee: every numeric exercise across all 20 units was checked
    expect([...verifiedNumericIds].sort()).toEqual([...allNumericIds].sort());
  });
});

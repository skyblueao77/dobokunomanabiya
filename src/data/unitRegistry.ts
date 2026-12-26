import type React from 'react';
import type { ConcreteSubjectId } from './subjectCatalog';
import type { FeedbackContext } from '../utils/feedback';

export type UnitLevel = '基礎' | '応用' | '重要単元';
export type UnitBudgetKind = 'standalone' | 'course-shell';

export interface UnitLocalizedMetadata {
  readonly title: string;
  readonly subtitle: string;
  readonly stepLabel: string;
  readonly tags: readonly string[];
}

export interface UnitMetadataEntry {
  readonly id: string;
  readonly subjectId: ConcreteSubjectId;
  readonly title: string;
  readonly subtitle: string;
  readonly level: UnitLevel;
  readonly stepLabel: string;
  readonly recommendedOrder: number;
  readonly chapterCount: number;
  readonly estimatedMinutes: number;
  readonly tags: readonly string[];
  readonly en: UnitLocalizedMetadata;
  readonly exerciseIds: readonly string[];
  readonly previewKind: string;
  readonly budgetKind: UnitBudgetKind;
}

/**
 * 新しい単元を追加する場合は:
 * 1) UNIT_METADATA_LIST に単元定義を1オブジェクト追加（en メタデータ必須）
 * 2) UNIT_LOADERS に `() => import(...)` を1行追加
 * 3) seoUnitsCatalog.json / seoUnitsCatalog.en.json に SEO/FAQ/代表公式を追加
 * （App.tsx / PortalHeader.tsx / ReferencePage.tsx の手動編集は不要です）
 */
export const UNIT_METADATA_LIST = [
  {
    id: 'mohr-circle',
    subjectId: 'soil',
    title: 'モールの応力円・破壊規準',
    subtitle: '圧縮正規約、回転角 2θ、モール・クーロン破壊包絡線、有効応力と間隙水圧',
    level: '重要単元',
    stepLabel: 'Step 1・基本',
    recommendedOrder: 5,
    chapterCount: 1,
    estimatedMinutes: 20,
    tags: ['圧縮正', '破壊規準', '有効応力'],
    en: {
      title: "Mohr's Circle of Stress & Failure Criterion",
      subtitle:
        'Compression-positive convention, 2θ rotation, Mohr–Coulomb failure envelope, and Terzaghi effective stress',
      stepLabel: 'Step 1 · Basics',
      tags: ['Compression (+)', 'Failure Criterion', 'Effective Stress'],
    },
    exerciseIds: [
      'mohr-q1',
      'mohr-q2',
      'mohr-q3',
      'mohr-q4',
      'mohr-q5',
      'mohr-q6',
      'mohr-q7',
      'mohr-q8',
    ],
    previewKind: 'mohr-circle',
    budgetKind: 'standalone',
  },
  {
    id: 'rankine-earth-pressure',
    subjectId: 'soil',
    title: 'ランキン土圧（主働・受働土圧）',
    subtitle: '擁壁背面の土圧係数 Ka・Kp、合力の作用位置、粘着力 c の影響',
    level: '応用',
    stepLabel: 'Step 2・応用',
    recommendedOrder: 6,
    chapterCount: 1,
    estimatedMinutes: 15,
    tags: ['擁壁設計', 'Ka / Kp', '土圧合力'],
    en: {
      title: 'Rankine Earth Pressure (Active & Passive)',
      subtitle:
        'Retaining-wall coefficients Ka & Kp, resultant force location, tension crack depth, and cohesion c',
      stepLabel: 'Step 2 · Applied',
      tags: ['Retaining Wall', 'Ka / Kp', 'Resultant Force'],
    },
    exerciseIds: [
      'rankine-q1',
      'rankine-q2',
      'rankine-q3',
      'rankine-q4',
      'rankine-q5',
      'rankine-q6',
      'rankine-q7',
      'rankine-q8',
    ],
    previewKind: 'rankine-earth-pressure',
    budgetKind: 'standalone',
  },
  {
    id: 'soil-strain-shear',
    subjectId: 'soil',
    title: 'ひずみの定義と土のせん断特性（一面・三軸・破壊条件・応力経路）',
    subtitle:
      '圧縮正規約によるひずみ定義・圧密との対比・一面せん断・三軸試験・土の破壊条件（3次元破壊曲面）・応力経路とダイレイタンシー（CSL・液状化）（全6章）',
    level: '重要単元',
    stepLabel: 'Step 3・体系コース',
    recommendedOrder: 7,
    chapterCount: 6,
    estimatedMinutes: 70,
    tags: ['ひずみの定義', '圧縮正', '一面・三軸せん断', '破壊条件・π平面', '応力経路・CSL', 'ダイレイタンシー'],
    en: {
      title: 'Strain, Soil Shear, Failure Criteria & Stress Paths',
      subtitle:
        'Compression-positive strains, shear vs. consolidation, direct & triaxial tests, effective/total & 3D failure criteria, and TSP/ESP stress paths with dilatancy, CSL & liquefaction (6 chapters)',
      stepLabel: 'Step 3 · Core Course',
      tags: ['Strain Definitions', 'Compression (+)', 'Direct & Triaxial', 'Failure Surfaces', 'TSP/ESP & CSL', 'Dilatancy'],
    },
    exerciseIds: [
      'shear-ch1-q1',
      'shear-ch1-q2',
      'shear-ch1-q3',
      'shear-ch1-q4',
      'shear-ch1-q5',
      'shear-ch2-q1',
      'shear-ch2-q2',
      'shear-ch2-q3',
      'shear-ch2-q4',
      'shear-ch2-q5',
      'shear-ch3-q1',
      'shear-ch3-q2',
      'shear-ch3-q3',
      'shear-ch3-q4',
      'shear-ch3-q5',
      'shear-ch4-q1',
      'shear-ch4-q2',
      'shear-ch4-q3',
      'shear-ch4-q4',
      'shear-ch4-q5',
      'shear-ch5-q1',
      'shear-ch5-q2',
      'shear-ch5-q3',
      'shear-ch5-q4',
      'shear-ch5-q5',
      'shear-ch6-q1',
      'shear-ch6-q2',
      'shear-ch6-q3',
      'shear-ch6-q4',
      'shear-ch6-q5',
    ],
    previewKind: 'soil-strain-shear',
    budgetKind: 'course-shell',
  },
  {
    id: 'geomechanics-continuum',
    subjectId: 'soil',
    title: '地盤の応力と変形（連続体力学〜弾性地盤）',
    subtitle:
      '多次元応力・コーシーの公式・主応力と不変量・モールの応力円と用極法・弾性地盤内の応力（Boussinesq/重ね合わせ）と変形（全6章）',
    level: '重要単元',
    stepLabel: 'Step 4・発展コース',
    recommendedOrder: 8,
    chapterCount: 6,
    estimatedMinutes: 60,
    tags: ['応力テンソル', 'コーシーの公式', '主応力・不変量', '用極法', 'Boussinesq'],
    en: {
      title: 'Ground Stress & Deformation (Continuum Mechanics to Elastic Soil)',
      subtitle:
        'Multi-dimensional stress tensors, Cauchy formula, principal stresses & invariants, Mohr pole method, Boussinesq ground stresses & elastic settlement (6 chapters)',
      stepLabel: 'Step 4 · Advanced Course',
      tags: ['Stress Tensor', 'Cauchy Formula', 'Invariants', 'Pole Method', 'Boussinesq'],
    },
    exerciseIds: [
      'ch1-q1',
      'ch1-q2',
      'ch1-q3',
      'ch1-q4',
      'ch1-q5',
      'ch2-q1',
      'ch2-q2',
      'ch2-q3',
      'ch2-q4',
      'ch2-q5',
      'ch3-q1',
      'ch3-q2',
      'ch3-q3',
      'ch3-q4',
      'ch3-q5',
      'ch4-q1',
      'ch4-q2',
      'ch4-q3',
      'ch4-q4',
      'ch4-q5',
      'ch5-q1',
      'ch5-q2',
      'ch5-q3',
      'ch5-q4',
      'ch5-q5',
      'ch6-q1',
      'ch6-q2',
      'ch6-q3',
      'ch6-q4',
      'ch6-q5',
    ],
    previewKind: 'geomechanics-continuum',
    budgetKind: 'course-shell',
  },
  {
    id: 'soil-consolidation',
    subjectId: 'soil',
    title: '一次元圧密（Terzaghi の圧密理論）',
    subtitle: '過剰間隙水圧の等時曲線、有効応力移行、時間係数 Tv と圧密度 U(Tv)、mv 法・Cc/e0 法による沈下時間予測（全2章）',
    level: '重要単元',
    stepLabel: 'Step 5・圧密理論',
    recommendedOrder: 14,
    chapterCount: 2,
    estimatedMinutes: 35,
    tags: ['圧密理論', '等時曲線', '時間係数 Tv', '圧密度 U', '沈下予測'],
    en: {
      title: '1D Consolidation (Terzaghi Theory)',
      subtitle: 'Excess pore pressure isochrones, effective stress transfer, time factor Tv, degree of consolidation U(Tv), and mv / Cc–e0 settlement prediction (2 chapters)',
      stepLabel: 'Step 5 · Consolidation',
      tags: ['Consolidation', 'Isochrones', 'Time Factor Tv', 'Degree U', 'Settlement'],
    },
    exerciseIds: [
      'consol-ch1-q1',
      'consol-ch1-q2',
      'consol-ch1-q3',
      'consol-ch1-q4',
      'consol-ch1-q5',
      'consol-ch1-q6',
      'consol-ch2-q1',
      'consol-ch2-q2',
      'consol-ch2-q3',
      'consol-ch2-q4',
      'consol-ch2-q5',
      'consol-ch2-q6',
    ],
    previewKind: 'soil-consolidation',
    budgetKind: 'course-shell',
  },
  {
    id: 'beam-sfd-bmd',
    subjectId: 'structural',
    title: '単純梁の SFD・BMD 解析',
    subtitle: '集中荷重・等分布荷重を受ける静定ばりの支点反力と最大曲げモーメント',
    level: '基礎',
    stepLabel: 'Step 1・入門',
    recommendedOrder: 1,
    chapterCount: 1,
    estimatedMinutes: 15,
    tags: ['SFD', 'BMD', '支点反力'],
    en: {
      title: 'Simply Supported Beam: SFD & BMD Analysis',
      subtitle:
        'Support reactions, shear force diagram (SFD), and bending moment diagram (BMD) under point & distributed loads',
      stepLabel: 'Step 1 · Intro',
      tags: ['SFD', 'BMD', 'Support Reactions'],
    },
    exerciseIds: [
      'beam-q1',
      'beam-q2',
      'beam-q3',
      'beam-q4',
      'beam-q5',
      'beam-q6',
      'beam-q7',
      'beam-q8',
    ],
    previewKind: 'beam-sfd-bmd',
    budgetKind: 'standalone',
  },
  {
    id: 'cantilever-beam',
    subjectId: 'structural',
    title: '片持ち梁の SFD・BMD とたわみ解析',
    subtitle: '固定端反力・集中モーメント・断面二次モーメント EI・弾性曲線による自由端たわみ',
    level: '応用',
    stepLabel: 'Step 2・応用',
    recommendedOrder: 2,
    chapterCount: 1,
    estimatedMinutes: 20,
    tags: ['片持ち梁', 'たわみ曲線', '断面二次モーメント'],
    en: {
      title: 'Cantilever Beam: SFD, BMD & Deflection',
      subtitle:
        'Fixed-end reactions, end moment, second moment of area EI, and tip deflection via elastic curve',
      stepLabel: 'Step 2 · Applied',
      tags: ['Cantilever', 'Deflection Curve', 'Moment of Inertia'],
    },
    exerciseIds: [
      'cantilever-q1',
      'cantilever-q2',
      'cantilever-q3',
      'cantilever-q4',
      'cantilever-q5',
      'cantilever-q6',
      'cantilever-q7',
      'cantilever-q8',
    ],
    previewKind: 'cantilever-beam',
    budgetKind: 'standalone',
  },
  {
    id: 'structural-energy-influence',
    subjectId: 'structural',
    title: '仮想仕事・エネルギー法と影響線（剛体・弾性体・相反定理・カステリアーノ）',
    subtitle:
      '剛体の仮想仕事（機構法）・弾性体の単位荷重法・マクスウェル/ベッティの相反定理と影響線・カステリアーノの第1/第2定理と最小仕事の原理（全4章）',
    level: '重要単元',
    stepLabel: 'Step 3・体系コース',
    recommendedOrder: 11,
    chapterCount: 4,
    estimatedMinutes: 50,
    tags: ['仮想仕事', '単位荷重法', '相反定理', '影響線', 'カステリアーノの定理', '最小仕事'],
    en: {
      title: "Virtual Work, Energy Methods & Influence Lines (Maxwell-Betti & Castigliano)",
      subtitle:
        "Rigid-body & elastic virtual work (unit load method), Maxwell-Betti reciprocity, moving-load influence lines, and Castigliano's theorems & Least Work (4 chapters)",
      stepLabel: 'Step 3 · Core Course',
      tags: ['Virtual Work', 'Unit Load Method', 'Reciprocal Theorem', 'Influence Line', 'Castigliano', 'Least Work'],
    },
    exerciseIds: [
      'energy-ch1-q1',
      'energy-ch1-q2',
      'energy-ch1-q3',
      'energy-ch1-q4',
      'energy-ch1-q5',
      'energy-ch2-q1',
      'energy-ch2-q2',
      'energy-ch2-q3',
      'energy-ch2-q4',
      'energy-ch2-q5',
      'energy-ch3-q1',
      'energy-ch3-q2',
      'energy-ch3-q3',
      'energy-ch3-q4',
      'energy-ch3-q5',
      'energy-ch4-q1',
      'energy-ch4-q2',
      'energy-ch4-q3',
      'energy-ch4-q4',
      'energy-ch4-q5',
    ],
    previewKind: 'structural-energy-influence',
    budgetKind: 'course-shell',
  },
  {
    id: 'matrix-structural-analysis',
    subjectId: 'structural',
    title: 'マトリックス構造力学（直接剛性法：ばね・2Dトラス・連続梁）',
    subtitle:
      '要素剛性行列の組み立て・座標変換・境界条件適用（Kff uf = ff）から支点反力と部材力・曲げモーメントの回収まで対話学習',
    level: '応用',
    stepLabel: 'Step 4・解析基礎',
    recommendedOrder: 12,
    chapterCount: 1,
    estimatedMinutes: 35,
    tags: ['直接剛性法', '全体剛性行列', '座標変換', '2Dトラス', 'Hermite 梁要素'],
    en: {
      title: 'Matrix Structural Analysis (Direct Stiffness Method)',
      subtitle:
        'Element stiffness assembly, 2D truss coordinate transformation, boundary-condition reduction, and 2-element Euler-Bernoulli beams',
      stepLabel: 'Step 4 · Matrix Analysis',
      tags: ['Direct Stiffness', 'Global K', 'Transformation', '2D Truss', 'Beam Element'],
    },
    exerciseIds: [
      'matrix-q1',
      'matrix-q2',
      'matrix-q3',
      'matrix-q4',
      'matrix-q5',
      'matrix-q6',
      'matrix-q7',
      'matrix-q8',
    ],
    previewKind: 'matrix-structural-analysis',
    budgetKind: 'standalone',
  },
  {
    id: 'finite-element-method',
    subjectId: 'structural',
    title: '有限要素法 (FEM) コース（定式化・Excel実践・計算技巧・平面弾性）',
    subtitle:
      '弱形式とガラーキン法、Excel（MINVERSE/MMULT + CSV出力）による実装、収束性・ロッキング対策・境界条件、定ひずみ三角形 CST 平面弾性解析（全4章）',
    level: '重要単元',
    stepLabel: 'Step 5・発展コース',
    recommendedOrder: 13,
    chapterCount: 4,
    estimatedMinutes: 60,
    tags: ['有限要素法', 'ガラーキン法', 'Excel FEM', 'せん断ロッキング', 'CST要素', '平面弾性'],
    en: {
      title: 'Finite Element Method (Formulation, Excel FEM, Tips & 2D Plane Elasticity)',
      subtitle:
        'Weak form & Galerkin method, interactive Excel MINVERSE/MMULT workbook with CSV/TSV export, convergence/BC tips, and 2D CST plane stress/strain (4 chapters)',
      stepLabel: 'Step 5 · Advanced Course',
      tags: ['FEM', 'Galerkin Method', 'Excel FEM', 'Convergence', 'CST Element', 'Plane Elasticity'],
    },
    exerciseIds: [
      'fem-ch1-q1',
      'fem-ch1-q2',
      'fem-ch1-q3',
      'fem-ch1-q4',
      'fem-ch1-q5',
      'fem-ch2-q1',
      'fem-ch2-q2',
      'fem-ch2-q3',
      'fem-ch2-q4',
      'fem-ch2-q5',
      'fem-ch3-q1',
      'fem-ch3-q2',
      'fem-ch3-q3',
      'fem-ch3-q4',
      'fem-ch3-q5',
      'fem-ch4-q1',
      'fem-ch4-q2',
      'fem-ch4-q3',
      'fem-ch4-q4',
      'fem-ch4-q5',
    ],
    previewKind: 'finite-element-method',
    budgetKind: 'course-shell',
  },
  {
    id: 'fluid-equations-laminar',
    subjectId: 'hydraulics',
    title: '流体の運動方程式と層流（クエット・ハーゲン・ポアズイユ）',
    subtitle:
      '連続の式・オイラー／ナビエ・ストークス方程式の無次元化、平行平板間流れ（クエット／平板間ポアズイユ）、円管層流（f = 64/Re）（全3章）',
    level: '基礎',
    stepLabel: 'Step 1・基礎方程式',
    recommendedOrder: 3,
    chapterCount: 3,
    estimatedMinutes: 35,
    tags: ['ナビエ・ストークス', 'クエット流れ', 'ハーゲン・ポアズイユ', '層流'],
    en: {
      title: 'Fluid Equations of Motion & Laminar Flow (Couette & Hagen–Poiseuille)',
      subtitle:
        'Nondimensionalized continuity, Euler & Navier–Stokes equations, parallel-plate Couette/Poiseuille flow, and circular pipe laminar flow (f = 64/Re) (3 chapters)',
      stepLabel: 'Step 1 · Equations & Laminar',
      tags: ['Navier–Stokes', 'Couette Flow', 'Hagen–Poiseuille', 'Laminar'],
    },
    exerciseIds: [
      'fluid-ch1-q1',
      'fluid-ch1-q2',
      'fluid-ch1-q3',
      'fluid-ch1-q4',
      'fluid-ch2-q1',
      'fluid-ch2-q2',
      'fluid-ch2-q3',
      'fluid-ch2-q4',
      'fluid-ch3-q1',
      'fluid-ch3-q2',
      'fluid-ch3-q3',
      'fluid-ch3-q4',
    ],
    previewKind: 'fluid-equations-laminar',
    budgetKind: 'course-shell',
  },
  {
    id: 'turbulence-pipe-loss',
    subjectId: 'hydraulics',
    title: '乱流と管路の摩擦損失（レイノルズ方程式・ダルシー・ワイズバッハ）',
    subtitle:
      'レイノルズ分解・レイノルズ応力、ダルシー・ワイズバッハ式、コールブルック・ホワイト式、ムーディ線図、EGL/HGL（全2章）',
    level: '応用',
    stepLabel: 'Step 2・乱流と管路',
    recommendedOrder: 4,
    chapterCount: 2,
    estimatedMinutes: 30,
    tags: ['レイノルズ応力', 'ダルシー・ワイズバッハ', 'コールブルック式', 'ムーディ線図'],
    en: {
      title: 'Turbulence & Pipe Friction Loss (Reynolds, Darcy–Weisbach & Moody)',
      subtitle:
        'Reynolds decomposition & turbulent shear stress, Darcy–Weisbach head loss, Colebrook–White solver, Moody diagram, and EGL/HGL (2 chapters)',
      stepLabel: 'Step 2 · Turbulence & Pipes',
      tags: ['Reynolds Stress', 'Darcy–Weisbach', 'Colebrook–White', 'Moody Chart'],
    },
    exerciseIds: [
      'pipe-ch1-q1',
      'pipe-ch1-q2',
      'pipe-ch1-q3',
      'pipe-ch1-q4',
      'pipe-ch2-q1',
      'pipe-ch2-q2',
      'pipe-ch2-q3',
      'pipe-ch2-q4',
      'pipe-ch2-q5',
    ],
    previewKind: 'turbulence-pipe-loss',
    budgetKind: 'course-shell',
  },
  {
    id: 'open-channel-flow',
    subjectId: 'hydraulics',
    title: '開水路等流・マニングの公式',
    subtitle: '台形・長方形断面の径深 R、平均流速 v、流量 Q、常流・射流の判定',
    level: '基礎',
    stepLabel: 'Step 3・開水路等流',
    recommendedOrder: 4,
    chapterCount: 1,
    estimatedMinutes: 15,
    tags: ['マニング式', 'フルード数', '常流/射流'],
    en: {
      title: "Uniform Open-Channel Flow & Manning's Formula",
      subtitle:
        'Hydraulic radius R, mean velocity v, discharge Q, and Froude regime in trapezoidal & rectangular channels',
      stepLabel: 'Step 3 · Uniform Flow',
      tags: ["Manning's Formula", 'Froude Number', 'Subcritical / Supercritical'],
    },
    exerciseIds: [
      'channel-q1',
      'channel-q2',
      'channel-q3',
      'channel-q4',
      'channel-q5',
      'channel-q6',
      'channel-q7',
      'channel-q8',
    ],
    previewKind: 'open-channel-flow',
    budgetKind: 'standalone',
  },
  {
    id: 'compound-channel-roughness',
    subjectId: 'hydraulics',
    title: '複断面水路と等価粗度（複合開水路の等流）',
    subtitle:
      '低水路・高水敷の領域分割（仮想境界面除外）、合成流量とエネルギー補正係数 α、Horton–Einstein の等価粗度式（全2章）',
    level: '応用',
    stepLabel: 'Step 4・複断面と等価粗度',
    recommendedOrder: 6,
    chapterCount: 2,
    estimatedMinutes: 25,
    tags: ['複断面水路', '等価粗度', 'Horton–Einstein', 'エネルギー補正係数'],
    en: {
      title: 'Compound Open Channels & Equivalent Roughness',
      subtitle:
        'Sub-section division excluding vertical interfaces, Coriolis coefficient α, and Horton–Einstein composite roughness (2 chapters)',
      stepLabel: 'Step 4 · Compound Channels',
      tags: ['Compound Channel', 'Equivalent Roughness', 'Horton–Einstein', 'Coriolis α'],
    },
    exerciseIds: [
      'compound-ch1-q1',
      'compound-ch1-q2',
      'compound-ch1-q3',
      'compound-ch1-q4',
      'compound-ch2-q1',
      'compound-ch2-q2',
      'compound-ch2-q3',
      'compound-ch2-q4',
    ],
    previewKind: 'compound-channel-roughness',
    budgetKind: 'course-shell',
  },
  {
    id: 'specific-energy-jump',
    subjectId: 'hydraulics',
    title: '比エネルギー曲線・限界水深・跳水（Hydraulic Jump）',
    subtitle: '比エネルギー E-h 曲線、限界水深 hc・交代水深、ベランジェ式による共役水深と減勢損失 ΔE',
    level: '応用',
    stepLabel: 'Step 5・急変流と跳水',
    recommendedOrder: 5,
    chapterCount: 1,
    estimatedMinutes: 20,
    tags: ['比エネルギー', '限界水深', '跳水', 'エネルギー損失'],
    en: {
      title: 'Specific Energy Curve, Critical Depth & Hydraulic Jump',
      subtitle:
        'E-h curve, critical depth hc, alternate depths, Belanger sequent depth h2, and energy loss ΔE',
      stepLabel: 'Step 5 · Rapidly Varied Flow',
      tags: ['Specific Energy', 'Critical Depth', 'Hydraulic Jump', 'Energy Loss'],
    },
    exerciseIds: [
      'energy-q1',
      'energy-q2',
      'energy-q3',
      'energy-q4',
      'energy-q5',
      'energy-q6',
      'energy-q7',
      'energy-q8',
    ],
    previewKind: 'specific-energy-jump',
    budgetKind: 'standalone',
  },
  {
    id: 'gradually-varied-flow',
    subjectId: 'hydraulics',
    title: '開水路の不等流（漸変流・水面形分類と直接ステップ法）',
    subtitle:
      '漸変流基礎方程式の符号解析、M1〜S3・C・H・A 水面形分類、直接ステップ法による縦断水面追跡（全3章）',
    level: '応用',
    stepLabel: 'Step 6・不等流と水面形',
    recommendedOrder: 7,
    chapterCount: 3,
    estimatedMinutes: 30,
    tags: ['不等流', '漸変流', '水面形分類', '直接ステップ法', '背水曲線'],
    en: {
      title: 'Gradually Varied Flow (Profile Classification & Direct Step)',
      subtitle:
        'GVF governing equation sign analysis, M1–S3/C/H/A water-surface profiles, and direct-step longitudinal tracking (3 chapters)',
      stepLabel: 'Step 6 · Gradually Varied Flow',
      tags: ['Gradually Varied Flow', 'Water Surface Profile', 'Direct Step Method', 'Backwater'],
    },
    exerciseIds: [
      'gvf-ch1-q1',
      'gvf-ch1-q2',
      'gvf-ch1-q3',
      'gvf-ch2-q1',
      'gvf-ch2-q2',
      'gvf-ch2-q3',
      'gvf-ch3-q1',
      'gvf-ch3-q2',
      'gvf-ch3-q3',
    ],
    previewKind: 'gradually-varied-flow',
    budgetKind: 'course-shell',
  },
  {
    id: 'lp-optimization',
    subjectId: 'math-programming',
    title: '線形計画法（図解法〜シンプレックス・双対・輸送計画）',
    subtitle:
      '定式化・図解法・ピボット掃き出し法・シンプレックスタブロー・双対理論と相補性・感度分析・輸送/割当問題（全5章）',
    level: '重要単元',
    stepLabel: 'Step 1・体系コース',
    recommendedOrder: 9,
    chapterCount: 5,
    estimatedMinutes: 60,
    tags: ['図解法', 'シンプレックス法', '双対理論', '感度分析', '輸送/割当'],
    en: {
      title: 'Linear Programming (Graphical, Simplex, Duality & Transportation)',
      subtitle:
        'LP formulation & graphical solver, pivoting, simplex tableau, duality & complementarity, sensitivity analysis, and transportation/assignment (5 chapters)',
      stepLabel: 'Step 1 · Core Course',
      tags: ['Graphical LP', 'Simplex Method', 'Duality', 'Sensitivity', 'Transportation'],
    },
    exerciseIds: [
      'lp-ch1-q1',
      'lp-ch1-q2',
      'lp-ch1-q3',
      'lp-ch1-q4',
      'lp-ch1-q5',
      'lp-ch2-q1',
      'lp-ch2-q2',
      'lp-ch2-q3',
      'lp-ch2-q4',
      'lp-ch2-q5',
      'lp-ch3-q1',
      'lp-ch3-q2',
      'lp-ch3-q3',
      'lp-ch3-q4',
      'lp-ch3-q5',
      'lp-ch4-q1',
      'lp-ch4-q2',
      'lp-ch4-q3',
      'lp-ch4-q4',
      'lp-ch4-q5',
      'lp-ch5-q1',
      'lp-ch5-q2',
      'lp-ch5-q3',
      'lp-ch5-q4',
      'lp-ch5-q5',
    ],
    previewKind: 'lp-optimization',
    budgetKind: 'course-shell',
  },
  {
    id: 'nlp-optimization',
    subjectId: 'math-programming',
    title: '非線形計画法（最適性条件・狭義凸性・ニュートン法）',
    subtitle:
      '一階/二階最適性条件とヘッセ行列・狭義凸性とパラメータ感度分析・包絡線定理・多変数ニュートン法（全3章）',
    level: '応用',
    stepLabel: 'Step 2・発展コース',
    recommendedOrder: 10,
    chapterCount: 3,
    estimatedMinutes: 40,
    tags: ['ヘッセ行列', '狭義凸性', '包絡線定理', 'ニュートン法'],
    en: {
      title: "Nonlinear Programming (Optimality, Strict Convexity & Newton's Method)",
      subtitle:
        "1st/2nd-order optimality & Hessian test, strict convexity & sensitivity, Envelope Theorem, and multivariate Newton's method (3 chapters)",
      stepLabel: 'Step 2 · Advanced Course',
      tags: ['Hessian', 'Strict Convexity', 'Envelope Theorem', "Newton's Method"],
    },
    exerciseIds: [
      'nlp-ch1-q1',
      'nlp-ch1-q2',
      'nlp-ch1-q3',
      'nlp-ch1-q4',
      'nlp-ch1-q5',
      'nlp-ch2-q1',
      'nlp-ch2-q2',
      'nlp-ch2-q3',
      'nlp-ch2-q4',
      'nlp-ch2-q5',
      'nlp-ch3-q1',
      'nlp-ch3-q2',
      'nlp-ch3-q3',
      'nlp-ch3-q4',
      'nlp-ch3-q5',
    ],
    previewKind: 'nlp-optimization',
    budgetKind: 'course-shell',
  },
] as const satisfies readonly UnitMetadataEntry[];

export type UnitId = (typeof UNIT_METADATA_LIST)[number]['id'];

export interface StandardUnitModuleProps {
  unitId: UnitId;
  isCompleted: boolean;
  onToggleUnitComplete: () => void;
  completedExerciseIds: string[];
  onToggleExerciseDone: (exerciseId: string) => void;
  onMarkExerciseDone: (exerciseId: string) => void;
  onBackToPortal: () => void;
  onNavigateUnit: (unitId: UnitId, search?: string) => void;
  onOpenFeedback: (contextOverride?: Partial<FeedbackContext>) => void;
}

export type UnitModuleLoader = () => Promise<{
  default: React.ComponentType<StandardUnitModuleProps>;
}>;

export const UNIT_LOADERS: Record<UnitId, UnitModuleLoader> = {
  'geomechanics-continuum': () =>
    import('../components/modules/GeomechanicsCourseModule') as Promise<{
      default: React.ComponentType<StandardUnitModuleProps>;
    }>,
  'soil-consolidation': () =>
    import('../components/modules/SoilConsolidationCourseModule') as Promise<{
      default: React.ComponentType<StandardUnitModuleProps>;
    }>,
  'soil-strain-shear': () =>
    import('../components/modules/SoilStrainShearCourseModule') as Promise<{
      default: React.ComponentType<StandardUnitModuleProps>;
    }>,
  'mohr-circle': () =>
    import('../components/modules/MohrCircleModule') as Promise<{
      default: React.ComponentType<StandardUnitModuleProps>;
    }>,
  'rankine-earth-pressure': () =>
    import('../components/modules/RankineEarthModule') as Promise<{
      default: React.ComponentType<StandardUnitModuleProps>;
    }>,
  'beam-sfd-bmd': () =>
    import('../components/modules/BeamDiagramModule') as Promise<{
      default: React.ComponentType<StandardUnitModuleProps>;
    }>,
  'cantilever-beam': () =>
    import('../components/modules/CantileverBeamModule') as Promise<{
      default: React.ComponentType<StandardUnitModuleProps>;
    }>,
  'structural-energy-influence': () =>
    import('../components/modules/StructuralEnergyCourseModule') as Promise<{
      default: React.ComponentType<StandardUnitModuleProps>;
    }>,
  'matrix-structural-analysis': () =>
    import('../components/modules/MatrixStructuralModule') as Promise<{
      default: React.ComponentType<StandardUnitModuleProps>;
    }>,
  'finite-element-method': () =>
    import('../components/modules/FiniteElementCourseModule') as Promise<{
      default: React.ComponentType<StandardUnitModuleProps>;
    }>,
  'fluid-equations-laminar': () =>
    import('../components/modules/FluidEquationsCourseModule') as Promise<{
      default: React.ComponentType<StandardUnitModuleProps>;
    }>,
  'turbulence-pipe-loss': () =>
    import('../components/modules/TurbulencePipeCourseModule') as Promise<{
      default: React.ComponentType<StandardUnitModuleProps>;
    }>,
  'open-channel-flow': () =>
    import('../components/modules/OpenChannelModule') as Promise<{
      default: React.ComponentType<StandardUnitModuleProps>;
    }>,
  'compound-channel-roughness': () =>
    import('../components/modules/CompoundChannelCourseModule') as Promise<{
      default: React.ComponentType<StandardUnitModuleProps>;
    }>,
  'specific-energy-jump': () =>
    import('../components/modules/SpecificEnergyModule') as Promise<{
      default: React.ComponentType<StandardUnitModuleProps>;
    }>,
  'gradually-varied-flow': () =>
    import('../components/modules/GraduallyVariedFlowCourseModule') as Promise<{
      default: React.ComponentType<StandardUnitModuleProps>;
    }>,
  'lp-optimization': () =>
    import('../components/modules/LinearProgrammingCourseModule') as Promise<{
      default: React.ComponentType<StandardUnitModuleProps>;
    }>,
  'nlp-optimization': () =>
    import('../components/modules/NonlinearProgrammingCourseModule') as Promise<{
      default: React.ComponentType<StandardUnitModuleProps>;
    }>,
};

export type UnitRegistryItem = (typeof UNIT_METADATA_LIST)[number] & {
  readonly hasPracticeSet: boolean;
  readonly exerciseCount: number;
  loadModule: UnitModuleLoader;
};

export const UNIT_REGISTRY: readonly UnitRegistryItem[] = UNIT_METADATA_LIST.map((meta) => ({
  ...meta,
  hasPracticeSet: meta.exerciseIds.length > 0,
  exerciseCount: meta.exerciseIds.length,
  loadModule: UNIT_LOADERS[meta.id],
}));

import type { ConcreteSubjectId } from './subjectCatalog';
import type { UnitId } from './unitRegistry';
import type { Locale } from '../utils/i18n';

export type SyllabusItemStatus = 'published' | 'planned';

export interface SyllabusChapterItem {
  /** URL query value (`?ch=<ch>`). Must match the course module's chapter ID. */
  readonly ch: number;
  /** Numberless chapter label; sequential display numbers are assigned at render time. */
  readonly titleJa: string;
  readonly titleEn: string;
}

/**
 * Unified syllabus/TOC entry shared by both published and planned chapters.
 *
 * Design rules:
 * - `id` is a semantic, immutable identifier (never include chapter numbers).
 * - `order` uses sparse increments (10, 20, 30, ...) so inserting or reordering
 *   chapters never requires rewriting existing IDs, URLs, or localStorage keys.
 * - Titles must not embed leading numbers (`1.`, `Step 3`, etc.); display
 *   numbers are computed dynamically from sort order at render time.
 * - Promoting a planned chapter later only requires flipping `status` to
 *   `'published'` and attaching its `unitId` registered in `unitRegistry.ts`.
 */
export interface SyllabusEntry {
  readonly id: string;
  readonly subjectId: ConcreteSubjectId;
  readonly status: SyllabusItemStatus;
  readonly order: number;
  readonly unitId?: UnitId;
  readonly titleJa?: string;
  readonly titleEn?: string;
  readonly shortDescJa?: string;
  readonly shortDescEn?: string;
  readonly chapters?: readonly SyllabusChapterItem[];
}

export interface NumberedSyllabusItem {
  readonly entry: SyllabusEntry;
  /** 1-based sequential chapter number within the subject, computed dynamically. */
  readonly chapterNumber: number;
  readonly isPublished: boolean;
  readonly title: string;
  readonly description: string;
}

export const SYLLABUS_ENTRIES: readonly SyllabusEntry[] = [
  // ── 構造力学 (Structural Mechanics: 5 published + 4 planned = 9) ──
  {
    id: 'beam-sfd-bmd',
    subjectId: 'structural',
    status: 'published',
    order: 10,
    unitId: 'beam-sfd-bmd',
  },
  {
    id: 'cantilever-beam',
    subjectId: 'structural',
    status: 'published',
    order: 20,
    unitId: 'cantilever-beam',
  },
  {
    id: 'section-properties-beam-stress',
    subjectId: 'structural',
    status: 'planned',
    order: 30,
    titleJa: '断面諸量と梁の応力',
    titleEn: 'Section Properties & Beam Stresses',
    shortDescJa: '図心・断面二次モーメント・曲げ／せん断応力',
    shortDescEn: 'Centroid, moment of inertia, bending & shear stress',
  },
  {
    id: 'determinate-truss-frame',
    subjectId: 'structural',
    status: 'planned',
    order: 40,
    titleJa: '静定トラス・静定ラーメンの部材力解析',
    titleEn: 'Statically Determinate Trusses & Frames',
    shortDescJa: '節点法・切断法・ラーメンの反力と断面力図',
    shortDescEn: 'Method of joints, sections, and frame force diagrams',
  },
  {
    id: 'structural-energy-influence',
    subjectId: 'structural',
    status: 'published',
    order: 50,
    unitId: 'structural-energy-influence',
    chapters: [
      { ch: 1, titleJa: '剛体の仮想仕事', titleEn: 'Rigid-Body Virtual Work' },
      { ch: 2, titleJa: '弾性体の仮想仕事', titleEn: 'Elastic Virtual Work' },
      { ch: 3, titleJa: '相反定理と影響線', titleEn: 'Reciprocal & Influence Lines' },
      { ch: 4, titleJa: 'カステリアーノの定理・最小仕事', titleEn: "Castigliano's Theorems" },
    ],
  },
  {
    id: 'indeterminate-structures',
    subjectId: 'structural',
    status: 'published',
    order: 60,
    unitId: 'indeterminate-structures',
    chapters: [
      { ch: 1, titleJa: '応力法（適合条件）', titleEn: 'Force Method' },
      { ch: 2, titleJa: 'たわみ角法', titleEn: 'Slope-Deflection' },
      { ch: 3, titleJa: '固定モーメント法', titleEn: 'Moment Distribution' },
    ],
  },
  {
    id: 'matrix-structural-analysis',
    subjectId: 'structural',
    status: 'published',
    order: 70,
    unitId: 'matrix-structural-analysis',
  },
  {
    id: 'finite-element-method',
    subjectId: 'structural',
    status: 'published',
    order: 80,
    unitId: 'finite-element-method',
    chapters: [
      { ch: 1, titleJa: '有限要素法 定式化', titleEn: 'FEM Formulation' },
      { ch: 2, titleJa: 'Excel 有限要素法', titleEn: 'Excel FEM Sheet' },
      { ch: 3, titleJa: 'FEM計算のポイント', titleEn: 'Computation Tips' },
      { ch: 4, titleJa: '平面弾性問題 (CST)', titleEn: '2D Plane Elasticity' },
    ],
  },
  {
    id: 'column-buckling-stability',
    subjectId: 'structural',
    status: 'planned',
    order: 90,
    titleJa: '柱の座屈と安定解析',
    titleEn: 'Column Buckling & Stability',
    shortDescJa: 'オイラー座屈・細長比・支持条件係数',
    shortDescEn: 'Euler buckling, slenderness ratio, and end conditions',
  },

  // ── 水理学 (Hydraulics: 7 published + 3 planned = 10) ──
  {
    id: 'hydrostatics',
    subjectId: 'hydraulics',
    status: 'planned',
    order: 10,
    titleJa: '静水力学',
    titleEn: 'Hydrostatics',
    shortDescJa: '静水圧・平面／曲面の全水圧・浮力',
    shortDescEn: 'Hydrostatic pressure, forces on plane/curved surfaces & buoyancy',
  },
  {
    id: 'bernoulli-momentum',
    subjectId: 'hydraulics',
    status: 'published',
    order: 20,
    unitId: 'bernoulli-momentum',
    chapters: [
      { ch: 1, titleJa: 'ベルヌーイの定理とEGL・HGL', titleEn: 'Bernoulli & EGL/HGL' },
      { ch: 2, titleJa: 'オリフィス・堰・局所損失', titleEn: 'Orifice, Weir & Losses' },
      { ch: 3, titleJa: '運動量方程式とスラスト力', titleEn: 'Momentum & Thrust' },
    ],
  },
  {
    id: 'fluid-equations-laminar',
    subjectId: 'hydraulics',
    status: 'published',
    order: 30,
    unitId: 'fluid-equations-laminar',
    chapters: [
      { ch: 1, titleJa: '流体の運動方程式', titleEn: 'Fluid Equations' },
      { ch: 2, titleJa: '平行平板間の層流', titleEn: 'Parallel Plates' },
      { ch: 3, titleJa: '円管内の層流', titleEn: 'Hagen–Poiseuille' },
    ],
  },
  {
    id: 'turbulence-pipe-loss',
    subjectId: 'hydraulics',
    status: 'published',
    order: 40,
    unitId: 'turbulence-pipe-loss',
    chapters: [
      { ch: 1, titleJa: '乱流とレイノルズ方程式', titleEn: 'Turbulence & Reynolds' },
      { ch: 2, titleJa: '管路の摩擦損失とムーディ線図', titleEn: 'Darcy–Weisbach & Moody' },
    ],
  },
  {
    id: 'pipe-network-pumps',
    subjectId: 'hydraulics',
    status: 'planned',
    order: 50,
    titleJa: '管網計算とポンプ・水車',
    titleEn: 'Pipe Networks, Pumps & Turbines',
    shortDescJa: 'ハーディ・クロス法・揚程・比速度',
    shortDescEn: 'Hardy Cross method, pump head, and specific speed',
  },
  {
    id: 'open-channel-flow',
    subjectId: 'hydraulics',
    status: 'published',
    order: 60,
    unitId: 'open-channel-flow',
  },
  {
    id: 'compound-channel-roughness',
    subjectId: 'hydraulics',
    status: 'published',
    order: 70,
    unitId: 'compound-channel-roughness',
    chapters: [
      { ch: 1, titleJa: '複断面水路の等流', titleEn: 'Compound Channel Flow' },
      { ch: 2, titleJa: '等価粗度（合成粗度係数）', titleEn: 'Equivalent Roughness' },
    ],
  },
  {
    id: 'specific-energy-jump',
    subjectId: 'hydraulics',
    status: 'published',
    order: 80,
    unitId: 'specific-energy-jump',
  },
  {
    id: 'gradually-varied-flow',
    subjectId: 'hydraulics',
    status: 'published',
    order: 90,
    unitId: 'gradually-varied-flow',
    chapters: [
      { ch: 1, titleJa: '不等流の基礎方程式', titleEn: 'GVF Governing Equation' },
      { ch: 2, titleJa: '水面形の分類 (M・S・C・H・A)', titleEn: 'Profile Classification' },
      { ch: 3, titleJa: '直接ステップ法計算', titleEn: 'Direct Step Computation' },
    ],
  },
  {
    id: 'unsteady-flow-dimensional',
    subjectId: 'hydraulics',
    status: 'planned',
    order: 100,
    titleJa: '不定流・洪水追跡と次元解析',
    titleEn: 'Unsteady Flow, Flood Routing & Dimensional Analysis',
    shortDescJa: '相似則・フルード／レイノルズ相似・貯留関数法',
    shortDescEn: 'Similitude laws, flood routing, and dimensional groups',
  },

  // ── 土質力学 (Soil Mechanics: 5 published + 4 planned = 9) ──
  {
    id: 'soil-physical-properties',
    subjectId: 'soil',
    status: 'planned',
    order: 10,
    titleJa: '土の基本的な物理的性質',
    titleEn: 'Physical Properties of Soil',
    shortDescJa: '三相構成・間隙比・粒度・コンシステンシー',
    shortDescEn: 'Phase relations, void ratio, gradation & consistency',
  },
  {
    id: 'seepage-permeability',
    subjectId: 'soil',
    status: 'planned',
    order: 20,
    titleJa: '土中の水の流れと透水',
    titleEn: 'Seepage & Permeability',
    shortDescJa: 'ダルシー則・流線網・ボイリング',
    shortDescEn: "Darcy's law, flow nets, and boiling failure",
  },
  {
    id: 'mohr-circle',
    subjectId: 'soil',
    status: 'published',
    order: 30,
    unitId: 'mohr-circle',
  },
  {
    id: 'rankine-earth-pressure',
    subjectId: 'soil',
    status: 'published',
    order: 40,
    unitId: 'rankine-earth-pressure',
  },
  {
    id: 'soil-strain-shear',
    subjectId: 'soil',
    status: 'published',
    order: 50,
    unitId: 'soil-strain-shear',
    chapters: [
      { ch: 1, titleJa: 'ひずみの定義', titleEn: 'Strain Definitions' },
      { ch: 2, titleJa: 'せん断と試験分類', titleEn: 'Shear & Test Types' },
      { ch: 3, titleJa: '一面せん断（直接せん断）', titleEn: 'Direct Shear Test' },
      { ch: 4, titleJa: '三軸せん断（間接せん断）', titleEn: 'Triaxial Shear Test' },
      { ch: 5, titleJa: '土の破壊条件', titleEn: 'Failure Criteria' },
      { ch: 6, titleJa: '応力経路とダイレイタンシー', titleEn: 'Stress Paths & Dilatancy' },
    ],
  },
  {
    id: 'geomechanics-continuum',
    subjectId: 'soil',
    status: 'published',
    order: 60,
    unitId: 'geomechanics-continuum',
    chapters: [
      { ch: 1, titleJa: '多次元応力の表現', titleEn: '3D Stress Tensor' },
      { ch: 2, titleJa: 'コーシーの公式・変換', titleEn: 'Cauchy & Rotation' },
      { ch: 3, titleJa: '主応力と不変量', titleEn: 'Principals & Invariants' },
      { ch: 4, titleJa: 'モール円と用極法', titleEn: "Mohr's Circle & Pole" },
      { ch: 5, titleJa: '弾性地盤内の応力', titleEn: 'Elastic Ground Stress' },
      { ch: 6, titleJa: '弾性地盤の応力と変形', titleEn: 'Stress & Deformation' },
    ],
  },
  {
    id: 'soil-consolidation',
    subjectId: 'soil',
    status: 'published',
    order: 70,
    unitId: 'soil-consolidation',
    chapters: [
      { ch: 1, titleJa: '圧密メカニズムと等時曲線', titleEn: 'Mechanism & Isochrones' },
      { ch: 2, titleJa: '時間係数・圧密度と沈下予測', titleEn: 'Time Factor & Settlement' },
    ],
  },
  {
    id: 'slope-stability',
    subjectId: 'soil',
    status: 'planned',
    order: 80,
    titleJa: '斜面の安定解析',
    titleEn: 'Slope Stability Analysis',
    shortDescJa: '円弧すべり・フェレニウス法・ビショップ法',
    shortDescEn: 'Circular slip, Fellenius, and Bishop methods',
  },
  {
    id: 'bearing-capacity-foundations',
    subjectId: 'soil',
    status: 'planned',
    order: 90,
    titleJa: '地盤の支持力と浅い基礎',
    titleEn: 'Bearing Capacity & Shallow Foundations',
    shortDescJa: 'テルツァーギ支持力公式・支持力係数',
    shortDescEn: "Terzaghi's bearing capacity equation and factors",
  },

  // ── 数理計画 (Optimization: 2 published + 3 planned = 5) ──
  {
    id: 'lp-optimization',
    subjectId: 'math-programming',
    status: 'published',
    order: 10,
    unitId: 'lp-optimization',
    chapters: [
      { ch: 1, titleJa: '定式化と図解法', titleEn: 'Formulation & Graphical' },
      { ch: 2, titleJa: 'シンプレックス法', titleEn: 'Simplex Method' },
      { ch: 3, titleJa: '双対理論と相補性', titleEn: 'Duality & Complementarity' },
      { ch: 4, titleJa: '感度分析', titleEn: 'Sensitivity Analysis' },
      { ch: 5, titleJa: '輸送問題と割当問題', titleEn: 'Transport & Assignment' },
    ],
  },
  {
    id: 'nlp-optimization',
    subjectId: 'math-programming',
    status: 'published',
    order: 20,
    unitId: 'nlp-optimization',
    chapters: [
      { ch: 1, titleJa: '最適性条件とヘッセ行列', titleEn: 'Optimality Conditions & Hessian' },
      { ch: 2, titleJa: '狭義凸性と感度分析', titleEn: 'Strict Convexity & Sensitivity' },
      { ch: 3, titleJa: 'ニュートン法と収束', titleEn: "Newton's Method & Convergence" },
    ],
  },
  {
    id: 'network-planning-pert',
    subjectId: 'math-programming',
    status: 'planned',
    order: 30,
    titleJa: 'ネットワーク計画',
    titleEn: 'Network Planning & Scheduling',
    shortDescJa: '最短経路・最大流・PERT/CPM 工程管理',
    shortDescEn: 'Shortest path, max flow, and PERT/CPM scheduling',
  },
  {
    id: 'integer-dynamic-programming',
    subjectId: 'math-programming',
    status: 'planned',
    order: 40,
    titleJa: '整数計画法・動的計画法',
    titleEn: 'Integer & Dynamic Programming',
    shortDescJa: '分枝限定法・最適配分',
    shortDescEn: 'Branch-and-bound and optimal resource allocation',
  },
  {
    id: 'traffic-assignment-equilibrium',
    subjectId: 'math-programming',
    status: 'planned',
    order: 50,
    titleJa: '交通配分と利用者均衡',
    titleEn: 'Traffic Assignment & User Equilibrium',
    shortDescJa: 'ワードロップの原則・四段階推計法の基礎',
    shortDescEn: "Wardrop's principles and four-step modeling basics",
  },
];

export function sortSyllabusEntries(
  entries: readonly SyllabusEntry[],
  subjectId: ConcreteSubjectId
): SyllabusEntry[] {
  return entries
    .map((entry, idx) => ({ entry, idx }))
    .filter(({ entry }) => entry.subjectId === subjectId)
    .sort((a, b) => a.entry.order - b.entry.order || a.idx - b.idx)
    .map(({ entry }) => entry);
}

/**
 * Dynamically numbers syllabus entries for a subject based on sparse `order`
 * values (with stable array-order tie-breaking). Never relies on embedded
 * numbers in IDs or titles.
 */
export function numberSyllabusForSubject(
  entries: readonly SyllabusEntry[],
  subjectId: ConcreteSubjectId,
  resolvePublished?: (unitId: UnitId) => { title: string; description: string } | undefined,
  locale: Locale = 'ja'
): NumberedSyllabusItem[] {
  return sortSyllabusEntries(entries, subjectId).map((entry, index) => {
    const isPublished = entry.status === 'published' && Boolean(entry.unitId);
    const resolved = isPublished && entry.unitId ? resolvePublished?.(entry.unitId) : undefined;
    const fallbackTitle = locale === 'en' ? (entry.titleEn ?? entry.id) : (entry.titleJa ?? entry.id);
    const fallbackDesc = locale === 'en' ? (entry.shortDescEn ?? '') : (entry.shortDescJa ?? '');
    return {
      entry,
      chapterNumber: index + 1,
      isPublished,
      title: resolved?.title ?? fallbackTitle,
      description: resolved?.description ?? fallbackDesc,
    };
  });
}

export function getPublishedSyllabusCount(
  entries: readonly SyllabusEntry[] = SYLLABUS_ENTRIES
): number {
  return entries.filter((entry) => entry.status === 'published' && Boolean(entry.unitId)).length;
}

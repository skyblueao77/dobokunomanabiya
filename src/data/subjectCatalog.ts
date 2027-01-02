export type SubjectThemeKey =
  | 'structural'
  | 'hydraulics'
  | 'soil'
  | 'math-programming'
  | 'emerald'
  | 'rose'
  | 'cyan'
  | 'slate';

export type SubjectIconKey =
  | 'beam'
  | 'waves'
  | 'layers'
  | 'sigma'
  | 'compass'
  | 'building'
  | 'globe'
  | 'chart';

export interface SubjectDefinition {
  readonly id: string;
  readonly name: string;
  readonly englishName: string;
  readonly enShortName: string;
  readonly description: string;
  readonly descriptionEn: string;
  readonly themeKey: SubjectThemeKey;
  readonly iconKey: SubjectIconKey;
}

/**
 * 新しい科目を追加する場合は、この配列に1要素を追加するだけで
 * ルーティング、ヘッダー、ホーム画面のテーマ配色に自動反映されます。
 */
export const SUBJECT_CATALOG = [
  {
    id: 'structural',
    name: '構造力学',
    englishName: 'Structural Mechanics',
    enShortName: 'Structural',
    description:
      '静定ばりの反力・SFD・BMD・たわみ、仮想仕事・相反定理・影響線・カステリアーノの定理、マトリックス構造力学（直接剛性法）・有限要素法（Excel実践・平面弾性CST）',
    descriptionEn:
      'Support reactions, SFD/BMD, elastic deflection, virtual work, reciprocal theorem, influence lines, Castigliano energy methods, matrix structural analysis, and finite element method (Excel FEM & 2D CST)',
    themeKey: 'structural',
    iconKey: 'beam',
  },
  {
    id: 'hydraulics',
    name: '水理学',
    englishName: 'Hydraulics',
    enShortName: 'Hydraulics',
    description: '流体の運動方程式・層流、乱流と管路摩擦損失、開水路等流・複断面水路・比エネルギーと跳水・不等流（水面形分類と直接ステップ法）',
    descriptionEn:
      "Fluid equations & laminar flow, turbulence & pipe friction loss, open-channel uniform & compound flow, specific energy & hydraulic jumps, and gradually varied flow",
    themeKey: 'hydraulics',
    iconKey: 'waves',
  },
  {
    id: 'soil',
    name: '土質力学',
    englishName: 'Soil Mechanics',
    enShortName: 'Soil',
    description: '応力状態・破壊規準・土圧・有効応力・一次元圧密・せん断など地盤工学の基盤単元',
    descriptionEn:
      'Stress state, failure criteria, earth pressure, 1D consolidation, shear testing, and continuum geomechanics',
    themeKey: 'soil',
    iconKey: 'layers',
  },
  {
    id: 'math-programming',
    name: '数理計画',
    englishName: 'Optimization',
    enShortName: 'Optimization',
    description: '線形計画・シンプレックス法・双対理論・感度分析・非線形最適化の基盤単元',
    descriptionEn:
      'Linear programming, simplex method, duality, sensitivity analysis, and nonlinear optimization',
    themeKey: 'math-programming',
    iconKey: 'sigma',
  },
] as const satisfies readonly SubjectDefinition[];

export type ConcreteSubjectId = (typeof SUBJECT_CATALOG)[number]['id'];
export type SubjectId = 'all' | ConcreteSubjectId;
export type SubjectMeta = (typeof SUBJECT_CATALOG)[number];

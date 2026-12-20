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
    description: '流体の運動方程式・層流、乱流と管路摩擦損失（ムーディ線図）、開水路等流・マニングの公式・比エネルギー曲線・限界水深・跳水解析',
    descriptionEn:
      "Fluid equations & laminar flow, turbulence & pipe friction loss (Moody chart), open-channel uniform flow, Manning's formula, specific energy curves, critical depth, and hydraulic jumps",
    themeKey: 'hydraulics',
    iconKey: 'waves',
  },
  {
    id: 'soil',
    name: '土質力学',
    englishName: 'Soil Mechanics',
    enShortName: 'Soil',
    description: '応力状態・破壊規準・土圧・有効応力など地盤工学の基盤単元',
    descriptionEn:
      'Stress state, failure criteria, earth pressure, shear testing, and continuum geomechanics',
    themeKey: 'soil',
    iconKey: 'layers',
  },
  {
    id: 'math-programming',
    name: '数理計画',
    englishName: 'Mathematical Programming',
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

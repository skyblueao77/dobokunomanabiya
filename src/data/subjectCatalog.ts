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
  readonly description: string;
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
    description: '静定ばり（単純梁・片持ち梁）の反力・SFD・BMD・弾性たわみ解析',
    themeKey: 'structural',
    iconKey: 'beam',
  },
  {
    id: 'hydraulics',
    name: '水理学',
    englishName: 'Hydraulics',
    description: '開水路等流・マニングの公式・比エネルギー曲線・限界水深・跳水解析',
    themeKey: 'hydraulics',
    iconKey: 'waves',
  },
  {
    id: 'soil',
    name: '土質力学',
    englishName: 'Soil Mechanics',
    description: '応力状態・破壊規準・土圧・有効応力など地盤工学の基盤単元',
    themeKey: 'soil',
    iconKey: 'layers',
  },
  {
    id: 'math-programming',
    name: '数理計画',
    englishName: 'Mathematical Programming',
    description: '線形計画・シンプレックス法・双対理論・感度分析・非線形最適化の基盤単元',
    themeKey: 'math-programming',
    iconKey: 'sigma',
  },
] as const satisfies readonly SubjectDefinition[];

export type ConcreteSubjectId = (typeof SUBJECT_CATALOG)[number]['id'];
export type SubjectId = 'all' | ConcreteSubjectId;
export type SubjectMeta = (typeof SUBJECT_CATALOG)[number];

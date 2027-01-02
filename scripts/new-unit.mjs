#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token.startsWith('--')) {
      const key = token.slice(2);
      const next = argv[i + 1];
      if (!next || next.startsWith('--')) {
        args[key] = 'true';
      } else {
        args[key] = next;
        i += 1;
      }
    }
  }
  return args;
}

function toPascalCase(kebab) {
  return kebab
    .split('-')
    .filter(Boolean)
    .map((part) => part[0].toUpperCase() + part.slice(1))
    .join('');
}

const args = parseArgs(process.argv.slice(2));
const unitId = (args.id || '').trim();
const subjectId = (args.subject || '').trim();
const title = (args.title || '').trim() || `${unitId} 学習シミュレーター`;
const defaultEnTitle = `${toPascalCase(unitId)
  .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
  .replace(/([A-Z])([A-Z][a-z])/g, '$1 $2')} Simulator`;
const titleEn = (args['title-en'] || '').trim() || defaultEnTitle;
const level = args.level || '基礎';
const minutes = Number(args.minutes || 20);

if (!unitId || !/^[a-z0-9-]+$/.test(unitId)) {
  console.error(
    'Usage: npm run new:unit -- --id <kebab-case-id> --subject <subject-id> [--title "単元タイトル"] [--title-en "English Unit Title"] [--level 基礎|応用|重要単元] [--minutes 20]'
  );
  process.exit(1);
}
if (!subjectId) {
  console.error('Error: --subject is required (e.g., structural, hydraulics, soil, math-programming)');
  process.exit(1);
}

const componentName = `${toPascalCase(unitId)}Module`;
const modulePath = path.join(rootDir, 'src', 'components', 'modules', `${componentName}.tsx`);

if (fs.existsSync(modulePath)) {
  console.error(`Error: Module already exists at ${modulePath}`);
  process.exit(1);
}

const moduleTemplate = `import React, { useMemo, useState } from 'react';
import type { StandardUnitModuleProps } from '../../data/unitRegistry';
import { getSubjectMeta, getSubjectName } from '../../data/curriculum';
import { useI18n } from '../../utils/i18n';
import { UnitHeaderShell } from '../UnitHeaderShell';
import { SliderInput } from '../SliderInput';
import { MathText } from '../MathText';
import { UnitTabsBar, UnitTabsProvider } from '../UnitTabs';
import { ChapterExercisePanel, type Exercise } from '../continuum/ChapterExercisePanel';

const DEFAULT_PARAM = 10;

export const ${componentName}: React.FC<StandardUnitModuleProps> = ({
  unitId,
  isCompleted,
  onToggleUnitComplete,
  completedExerciseIds,
  onToggleExerciseDone,
  onMarkExerciseDone,
  onBackToPortal,
  onOpenFeedback,
}) => {
  const { locale, t } = useI18n();
  const subject = getSubjectMeta('${subjectId}' as Parameters<typeof getSubjectMeta>[0]);
  const subjectName = getSubjectName(subject, locale);
  const [paramA, setParamA] = useState(DEFAULT_PARAM);

  const exercises = useMemo<Exercise[]>(
    () => [
      {
        id: '${unitId}-q1',
        category: t('基本確認', 'Concept Check'),
        title: t('問1：基本値の確認', 'Q1: Baseline Parameter Check'),
        statement: t(
          'パラメータ $a = 10$ のときの確認問題です。数値 10 を入力して判定してください。',
          'Verify the baseline calculation with parameter $a = 10$. Enter 10 and check your answer.'
        ),
        kind: 'numeric',
        expectedValue: 10,
        tolerance: 0.1,
        unit: '',
        inputHint: t('例: 10', 'e.g. 10'),
        hint: t(
          'サンプル問題です。物理式と解説を書き換えてご使用ください。',
          'This is a placeholder problem. Replace it with domain-specific governing equations and worked steps.'
        ),
        steps: [{ label: t('計算式', 'Formula'), math: 'a = 10' }],
        answerSummary: '$a = 10$',
      },
    ],
    [t]
  );

  return (
    <div className="space-y-6">
      <UnitHeaderShell
        unitId={unitId}
        subjectTheme={subject.themeKey}
        subjectName={subjectName}
        title={t(${JSON.stringify(title)}, ${JSON.stringify(titleEn)})}
        description={t(
          'この単元の概要文をここに記述してください。',
          'Describe the scope, assumptions, and governing equations for this unit.'
        )}
        isCompleted={isCompleted}
        onToggleUnitComplete={onToggleUnitComplete}
        onBackToPortal={onBackToPortal}
        onResetDefaults={() => setParamA(DEFAULT_PARAM)}
        onOpenFeedback={onOpenFeedback}
      />

      <UnitTabsProvider exerciseCount={exercises.length} solvedCount={completedExerciseIds.length}>
        {({ activeTab, panelId, activeTabId }) => (
          <>
            <UnitTabsBar />
            <div
              id={panelId}
              role="tabpanel"
              aria-labelledby={activeTabId}
              data-active-tab={activeTab}
              className="unit-tab-content space-y-6"
            >
              <section data-unit-tab-section="notes" className="app-surface rounded-xl p-4 sm:p-5 space-y-3">
                <h2 className="text-base font-bold">{t('要点・支配方程式', 'Key Notes & Governing Equations')}</h2>
                <p className="text-sm app-text-muted">
                  <MathText
                    text={t(
                      'ここに前提条件・符号規約・支配方程式を記述します。',
                      'Document sign conventions, assumptions, and governing equations here.'
                    )}
                  />
                </p>
              </section>

              <div
                data-unit-tab-section="sim"
                className="simulator-grid grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start"
              >
                <aside className="simulator-controls lg:col-span-4 app-surface rounded-xl p-4 space-y-4">
                  <h2 className="text-sm font-bold border-b border-[var(--border-subtle)] pb-2">
                    {t('パラメータ設定', 'Parameters')}
                  </h2>
                  <SliderInput
                    label={t('サンプルパラメータ', 'Sample Parameter')}
                    symbol="a"
                    symbolTex="a"
                    value={paramA}
                    min={1}
                    max={50}
                    step={1}
                    unit=""
                    onChange={setParamA}
                  />
                </aside>

                <section className="lg:col-span-8 app-surface rounded-xl p-4 sm:p-5 space-y-4">
                  <h2 className="text-sm font-bold">{t('図解・計算結果', 'Diagram & Results')}</h2>
                  <p className="text-sm app-text-muted">
                    <MathText
                      text={t(
                        \`現在の設定値：$a = \${paramA}$\`,
                        \`Current parameter value: $a = \${paramA}$\`
                      )}
                    />
                  </p>
                </section>
              </div>

              <div data-unit-tab-section="exercise">
                <ChapterExercisePanel
                  chapterTitle={t(${JSON.stringify(title)}, ${JSON.stringify(titleEn)})}
                  heading={t('演習問題（自動採点対応）', 'Practice Problems (Auto-Graded)')}
                  progressLabel={t('演習達成', 'Solved')}
                  exercises={exercises}
                  completedIds={completedExerciseIds}
                  onToggleDone={onToggleExerciseDone}
                  onMarkDone={onMarkExerciseDone}
                />
              </div>
            </div>
          </>
        )}
      </UnitTabsProvider>
    </div>
  );
};

export default ${componentName};
`;

fs.mkdirSync(path.dirname(modulePath), { recursive: true });
fs.writeFileSync(modulePath, moduleTemplate.replace(/\r\n/g, '\n'), 'utf8');

const safeMinutes = Number.isFinite(minutes) ? minutes : 20;

const seoHomeJa = JSON.parse(
  fs.readFileSync(path.join(rootDir, 'src', 'data', 'seoHomeCatalog.json'), 'utf8')
);
const seoHomeEn = JSON.parse(
  fs.readFileSync(path.join(rootDir, 'src', 'data', 'seoHomeCatalog.en.json'), 'utf8')
);
const validSubjectIds = Object.keys(seoHomeJa.subjects);
if (!validSubjectIds.includes(subjectId)) {
  console.error(`Error: Unknown --subject "${subjectId}". Valid values: ${validSubjectIds.join(', ')}`);
  process.exit(1);
}
const subjectJaLabel = seoHomeJa.subjects[subjectId]?.name || subjectId;
const subjectEnLabel = seoHomeEn.subjects[subjectId]?.englishName || seoHomeEn.subjects[subjectId]?.name || subjectId;

const seoUnitsPath = path.join(rootDir, 'src', 'data', 'seoUnitsCatalog.json');
const seoUnits = JSON.parse(fs.readFileSync(seoUnitsPath, 'utf8'));
if (!seoUnits.units[unitId]) {
  seoUnits.units[unitId] = {
    path: `/unit/${unitId}`,
    markdownPath: `/unit/${unitId}.md`,
    subjectId,
    title: `${title}｜${subjectJaLabel}｜土木の学び舎`,
    shortTitle: title,
    description: `${title}の図解シミュレーターと計算途中式・演習問題を学べます。`,
    h1: title,
    lead: `${title}をインタラクティブな図解と演習問題で学びます。`,
    keywords: [title, subjectJaLabel, '土木工学', '学習シミュレーター'],
    educationalLevel: '大学・高専',
    timeRequired: `PT${safeMinutes}M`,
    keyFormulas: [
      {
        name: '代表公式',
        formula: 'y = f(x)',
        tex: 'y = f(x)',
        meaning: '単元の代表公式をここに記載してください。',
      },
    ],
    learningObjectives: [`${title}の基本原理と計算手順の理解`],
  };
  seoUnits.unitFaqs[unitId] = [
    {
      question: `${title}では何を学べますか？`,
      answer: `${title}の基本概念を図解シミュレーターと自動採点付き演習で学べます。`,
    },
  ];
  fs.writeFileSync(seoUnitsPath, JSON.stringify(seoUnits, null, 2) + '\n', 'utf8');
}

const seoUnitsEnPath = path.join(rootDir, 'src', 'data', 'seoUnitsCatalog.en.json');
if (fs.existsSync(seoUnitsEnPath)) {
  const seoUnitsEn = JSON.parse(fs.readFileSync(seoUnitsEnPath, 'utf8'));
  if (!seoUnitsEn.units[unitId]) {
    seoUnitsEn.units[unitId] = {
      path: `/en/unit/${unitId}`,
      markdownPath: `/en/unit/${unitId}.md`,
      subjectId,
      title: `${titleEn} | ${subjectEnLabel} | Doboku no Manabiya`,
      shortTitle: titleEn,
      description: `Explore interactive visualizations, step-by-step calculations, and practice exercises for ${titleEn}.`,
      h1: titleEn,
      lead: `Study ${titleEn} through interactive diagrams and auto-graded exercises.`,
      keywords: [titleEn, subjectEnLabel, 'Civil Engineering', 'Interactive Simulator'],
      educationalLevel: 'Undergraduate & KOSEN',
      timeRequired: `PT${safeMinutes}M`,
      keyFormulas: [
        {
          name: 'Representative Governing Equation',
          formula: 'y = f(x)',
          tex: 'y = f(x)',
          meaning: 'Describe the core governing equation for this unit.',
        },
      ],
      learningObjectives: [`Understand the core principles and workflow of ${titleEn}`],
    };
    seoUnitsEn.unitFaqs[unitId] = [
      {
        question: `What will I learn in ${titleEn}?`,
        answer: `You can interactively adjust parameters, inspect step-by-step calculations, and check your understanding with auto-graded problems for ${titleEn}.`,
      },
    ];
    fs.writeFileSync(seoUnitsEnPath, JSON.stringify(seoUnitsEn, null, 2) + '\n', 'utf8');
  }
}

console.log(`Created module scaffold: ${path.relative(rootDir, modulePath)}`);
console.log(`Updated JA SEO catalog: ${path.relative(rootDir, seoUnitsPath)}`);
console.log(`Updated EN SEO catalog: ${path.relative(rootDir, seoUnitsEnPath)}`);
console.log('\nNext steps:');
console.log(
  `1. Add '${unitId}' entry to UNIT_METADATA_LIST in src/data/unitRegistry.ts (level: '${level}', exerciseIds: ['${unitId}-q1'], including required en metadata):`
);
console.log(`   en: { title: ${JSON.stringify(titleEn)}, subtitle: '...', stepLabel: 'Step ...', tags: ['...'] }`);
console.log(
  `2. Add '${unitId}': () => import('../components/modules/${componentName}') to UNIT_LOADERS in src/data/unitRegistry.ts.`
);
console.log('3. Update formulas/FAQs in both seoUnitsCatalog.json and seoUnitsCatalog.en.json.');
console.log('4. Run: npm run lint && npm test && npm run build && npm run check:budgets && npm run test:e2e');

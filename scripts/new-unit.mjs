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
const level = args.level || '基礎';
const minutes = Number(args.minutes || 20);

if (!unitId || !/^[a-z0-9-]+$/.test(unitId)) {
  console.error('Usage: npm run new:unit -- --id <kebab-case-id> --subject <subject-id> [--title "単元タイトル"] [--level 基礎|応用|重要単元] [--minutes 20]');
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
import { getSubjectMeta } from '../../data/curriculum';
import { UnitHeaderShell } from '../UnitHeaderShell';
import { SliderInput } from '../SliderInput';
import { MathText } from '../MathText';
import { ChapterExercisePanel, type ContinuumExercise } from '../continuum/ChapterExercisePanel';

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
  const subject = getSubjectMeta('${subjectId}' as Parameters<typeof getSubjectMeta>[0]);
  const [paramA, setParamA] = useState(DEFAULT_PARAM);

  const exercises = useMemo<ContinuumExercise[]>(
    () => [
      {
        id: '${unitId}-q1',
        category: '基本確認',
        title: '問1：基本値の確認',
        statement: 'パラメータ $a = 10$ のときの確認問題です。数値 10 を入力して判定してください。',
        kind: 'numeric',
        expectedValue: 10,
        tolerance: 0.1,
        unit: '',
        inputHint: '例: 10',
        hint: 'サンプル問題です。物理式と解説を書き換えてご使用ください。',
        steps: [{ label: '計算式', math: 'a = 10' }],
        answerSummary: '$a = 10$',
      },
    ],
    []
  );

  return (
    <div className="space-y-6">
      <UnitHeaderShell
        unitId={unitId}
        subjectTheme={subject.themeKey}
        subjectName={subject.name}
        title="${title}"
        description="この単元の概要文をここに記述してください。"
        isCompleted={isCompleted}
        onToggleUnitComplete={onToggleUnitComplete}
        onBackToPortal={onBackToPortal}
        onResetDefaults={() => setParamA(DEFAULT_PARAM)}
        onOpenFeedback={onOpenFeedback}
      />

      <div className="simulator-grid grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
        <aside className="simulator-controls lg:col-span-4 app-surface rounded-xl p-4 space-y-4">
          <h2 className="text-sm font-bold border-b border-[var(--border-subtle)] pb-2">
            パラメータ設定
          </h2>
          <SliderInput
            id="${unitId}-param-a"
            label="サンプルパラメータ a"
            value={paramA}
            min={1}
            max={50}
            step={1}
            unit=""
            onChange={setParamA}
          />
        </aside>

        <section className="lg:col-span-8 app-surface rounded-xl p-4 sm:p-5 space-y-4">
          <h2 className="text-sm font-bold">図解・計算結果</h2>
          <p className="text-sm app-text-muted">
            <MathText text="現在の設定値：$a = ${'${paramA}'}$" />
          </p>
        </section>
      </div>

      <ChapterExercisePanel
        chapterTitle="${title}"
        heading="演習問題（自動採点対応）"
        progressLabel="演習達成"
        exercises={exercises}
        completedIds={completedExerciseIds}
        onToggleDone={onToggleExerciseDone}
        onMarkDone={onMarkExerciseDone}
      />
    </div>
  );
};

export default ${componentName};
`;

fs.mkdirSync(path.dirname(modulePath), { recursive: true });
fs.writeFileSync(modulePath, moduleTemplate.replace(/\r\n/g, '\n'), 'utf8');

const seoUnitsPath = path.join(rootDir, 'src', 'data', 'seoUnitsCatalog.json');
const seoUnits = JSON.parse(fs.readFileSync(seoUnitsPath, 'utf8'));
if (!seoUnits.units[unitId]) {
  seoUnits.units[unitId] = {
    path: `/unit/${unitId}`,
    markdownPath: `/unit/${unitId}.md`,
    subjectId,
    title: `${title}｜${subjectId}｜土木の学び舎`,
    shortTitle: title,
    description: `${title}の図解シミュレーターと計算途中式・演習問題を学べます。`,
    h1: title,
    lead: `${title}をインタラクティブな図解と演習問題で学びます。`,
    keywords: [title, '土木工学', '学習シミュレーター'],
    educationalLevel: '大学・高専',
    timeRequired: `PT${Number.isFinite(minutes) ? minutes : 20}M`,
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

console.log(`Created module scaffold: ${path.relative(rootDir, modulePath)}`);
console.log(`Updated SEO catalog:   ${path.relative(rootDir, seoUnitsPath)}`);
console.log('\nNext steps:');
console.log(`1. Add '${unitId}' entry to UNIT_METADATA_LIST in src/data/unitRegistry.ts (level: '${level}', exerciseIds: ['${unitId}-q1']).`);
console.log(`2. Add '${unitId}': () => import('../components/modules/${componentName}') to UNIT_LOADERS in src/data/unitRegistry.ts.`);
console.log('3. Run: npm run lint && npm test && npm run build && npm run check:budgets');

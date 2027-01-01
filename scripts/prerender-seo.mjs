import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { INDEXNOW_KEY } from './notify-indexnow.mjs';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const distDir = path.join(rootDir, 'dist');
const publicDir = path.join(rootDir, 'public');
const ssrEntryPath = path.join(rootDir, '.ssr-tmp', 'entry-server.js');

const AI_CRAWLER_BOTS = [
  'OAI-SearchBot',
  'ChatGPT-User',
  'GPTBot',
  'ClaudeBot',
  'Claude-SearchBot',
  'PerplexityBot',
  'Google-Extended',
  'Applebot-Extended',
];

const SIGN_CONVENTIONS = {
  soil: {
    html: {
      ja: '日本の標準教科書規約：圧縮正（＋）・引張負（−）。有効応力 σ′ = σ − u。',
      en: 'Japanese textbook standard: Compression positive (+), tension negative (−). Effective stress σ′ = σ − u.',
    },
    md: {
      ja: '日本の標準教科書規約に基づき圧縮正（＋）・引張負（−）を採用。',
      en: 'Compression positive (+), tension negative (−) per standard Japanese civil engineering textbooks.',
    },
  },
  structural: {
    html: {
      ja: '日本の標準教科書規約：曲げモーメント図 (BMD) は下側引張正（正値は下側・負値は上側に描画）、鉛直たわみは下向き正。',
      en: 'Japanese textbook standard: Bending Moment Diagram (BMD) drawn on the tension side (positive downward); downward vertical deflection is positive.',
    },
    md: {
      ja: '曲げモーメント図 (BMD) は下側引張正、鉛直たわみは下向き正を採用。',
      en: 'Bending Moment Diagram (BMD) drawn on the tension side (positive downward); downward vertical deflection is positive.',
    },
  },
  hydraulics: {
    html: {
      ja: '標準重力加速度 g = 9.80665 m/s²、下り勾配 I > 0 を正。',
      en: 'Standard gravity g = 9.80665 m/s²; downward channel bed slope I > 0 is positive.',
    },
    md: {
      ja: '標準重力加速度 g = 9.80665 m/s²、下り勾配 I > 0 を正として採用。',
      en: 'Standard gravity g = 9.80665 m/s²; downward channel slope I > 0 is positive.',
    },
  },
  'math-programming': {
    html: {
      ja: '標準形主問題・双対問題の強双対性（cᵀx* = bᵀy*）およびヘッセ行列の正定値判定（H ≻ 0 で狭義極小）。',
      en: 'Standard primal–dual optimality (cᵀx* = bᵀy*) and Hessian definiteness conventions (H ≻ 0 for strict local minimum).',
    },
    md: {
      ja: '標準形主問題・双対問題の強双対性（cᵀx* = bᵀy*）およびヘッセ行列の正定値判定（H ≻ 0 で狭義極小）を採用。',
      en: 'Standard primal–dual optimality (cᵀx* = bᵀy*) and Hessian definiteness (H ≻ 0 for strict local minimum).',
    },
  },
  default: {
    html: {
      ja: '日本の大学・高専の標準教科書規約に準拠しています。',
      en: 'Follows Japanese university/KOSEN civil engineering textbook conventions.',
    },
    md: {
      ja: '日本の標準教科書規約に準拠。',
      en: 'Follows standard Japanese civil engineering textbook conventions.',
    },
  },
};

function getSignConvention(subjectId, format, isEn) {
  const entry = SIGN_CONVENTIONS[subjectId] ?? SIGN_CONVENTIONS.default;
  return entry[format][isEn ? 'en' : 'ja'];
}

function formatDurationLabel(isoDuration, isEn) {
  const match = /^PT(?:(\d+)H)?(?:(\d+)M)?$/i.exec(String(isoDuration ?? '').trim());
  if (!match) return String(isoDuration ?? '');
  const totalMinutes = (Number(match[1] ?? 0) * 60) + Number(match[2] ?? 0);
  if (totalMinutes <= 0) return String(isoDuration ?? '');
  if (isEn) {
    if (totalMinutes >= 60 && totalMinutes % 60 === 0) {
      const h = totalMinutes / 60;
      return `${h} ${h === 1 ? 'hr' : 'hrs'}`;
    }
    return `${totalMinutes} min`;
  }
  return `約${totalMinutes}分`;
}

function resolveGitLastModForPaths(relPaths, fallbackDate) {
  const existing = relPaths.filter((p) => fs.existsSync(path.join(rootDir, p)));
  const args =
    existing.length > 0
      ? ['log', '-1', '--format=%cs', '--', ...existing]
      : ['log', '-1', '--format=%cs'];
  try {
    const out = execFileSync('git', args, { cwd: rootDir, encoding: 'utf8' }).trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(out)) return out;
  } catch {
    // Fall back when git history is unavailable
  }
  return fallbackDate;
}

const repoLatestDate = resolveGitLastModForPaths([], new Date().toISOString().slice(0, 10));

function collectUnitSourcePaths() {
  const regPath = path.join(rootDir, 'src', 'data', 'unitRegistry.ts');
  const regText = fs.readFileSync(regPath, 'utf8');
  const unitPaths = new Map();
  const matches = regText.matchAll(
    /'([a-z0-9-]+)':\s*\(\)\s*=>\s*import\('\.\.\/components\/modules\/([^']+)'\)/g
  );
  for (const [, unitId, moduleName] of matches) {
    const moduleRel = path.posix.join('src/components/modules', `${moduleName}.tsx`);
    const paths = [moduleRel];
    const moduleAbs = path.join(rootDir, moduleRel);
    if (fs.existsSync(moduleAbs)) {
      const moduleSrc = fs.readFileSync(moduleAbs, 'utf8');
      const dirMatches = moduleSrc.matchAll(/import\(['"]\.\.\/([^/'"]+)\/([^'"]+)['"]\)/g);
      for (const [, dirName, subPath] of dirMatches) {
        if (dirName === 'modules') continue;
        const candidateDir = path.posix.join('src/components', dirName, path.posix.dirname(subPath));
        const normalizedDir = candidateDir.endsWith('/.') ? candidateDir.slice(0, -2) : candidateDir;
        if (!paths.includes(normalizedDir) && fs.existsSync(path.join(rootDir, normalizedDir))) {
          paths.push(normalizedDir);
        }
      }
    }
    unitPaths.set(unitId, paths);
  }
  return unitPaths;
}

const unitSourcePathsMap = collectUnitSourcePaths();

function interpolateStringsDeep(value, counts, interpolateFn) {
  if (typeof value === 'string') {
    return interpolateFn(value, counts);
  }
  if (Array.isArray(value)) {
    return value.map((item) => interpolateStringsDeep(item, counts, interpolateFn));
  }
  if (value && typeof value === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      out[k] = interpolateStringsDeep(v, counts, interpolateFn);
    }
    return out;
  }
  return value;
}

function loadCatalogForLocale(locale, counts, interpolateFn) {
  const homeFile = locale === 'en' ? 'seoHomeCatalog.en.json' : 'seoHomeCatalog.json';
  const unitsFile = locale === 'en' ? 'seoUnitsCatalog.en.json' : 'seoUnitsCatalog.json';
  const homeCatalog = JSON.parse(
    fs.readFileSync(path.join(rootDir, 'src', 'data', homeFile), 'utf8')
  );
  const unitsCatalog = JSON.parse(
    fs.readFileSync(path.join(rootDir, 'src', 'data', unitsFile), 'utf8')
  );
  return interpolateStringsDeep(
    {
      ...homeCatalog,
      lastModified: repoLatestDate,
      routes: {
        ...homeCatalog.routes,
        ...unitsCatalog.routes,
      },
      units: unitsCatalog.units,
      unitFaqs: unitsCatalog.unitFaqs,
    },
    counts,
    interpolateFn
  );
}

if (!fs.existsSync(ssrEntryPath)) {
  throw new Error(`SSR entry bundle not found: ${ssrEntryPath}`);
}
const {
  renderRouteToHtml,
  buildRouteSeoData,
  SEO_COUNTS,
  interpolateSeoCounts,
} = await import(pathToFileURL(ssrEntryPath).href);

const catalogs = {
  ja: loadCatalogForLocale('ja', SEO_COUNTS, interpolateSeoCounts),
  en: loadCatalogForLocale('en', SEO_COUNTS, interpolateSeoCounts),
};

const rawSiteUrl = process.env.SITE_URL || process.env.VITE_SITE_URL || catalogs.ja.defaultSiteUrl;
const siteUrl = rawSiteUrl.replace(/\/+$/, '');

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeJsonForHtmlScript(obj) {
  return JSON.stringify(obj).replace(/</g, '\\u003c');
}

function writeUtf8Lf(filePath, content) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content.replace(/\r\n/g, '\n'), 'utf8');
}

function routePathToDistFile(routePath) {
  const clean = routePath.replace(/^\/+/, '');
  return clean ? path.join(distDir, clean, 'index.html') : path.join(distDir, 'index.html');
}

function buildDescriptorsForLocale(locale, catalog, buildRouteSeoData) {
  const routes = [];
  const allUnits = Object.entries(catalog.units);
  const isEn = locale === 'en';
  const homeHref = isEn ? '/en' : '/';
  const homeLabel = isEn ? 'Home' : 'ホーム';
  const refLabel = isEn ? 'Formulas & Unit Converter' : '公式チートシート・単位換算';
  const legalLabel = isEn
    ? 'Terms, Disclaimer, Privacy, Ethics & Accessibility'
    : '利用規約・免責事項・プライバシーポリシー・技術者倫理・アクセシビリティ方針';

  const maxDate = (dates) => dates.filter(Boolean).sort().at(-1) || repoLatestDate;
  const unitLastModMap = new Map();
  for (const [unitId] of allUnits) {
    const srcPaths = unitSourcePathsMap.get(unitId) ?? [];
    unitLastModMap.set(unitId, resolveGitLastModForPaths(srcPaths, repoLatestDate));
  }
  const subjectLastModMap = new Map();
  for (const subjectId of Object.keys(catalog.subjects)) {
    const subjUnitDates = allUnits
      .filter(([, uMeta]) => uMeta.subjectId === subjectId)
      .map(([unitId]) => unitLastModMap.get(unitId));
    const catalogDate = resolveGitLastModForPaths(['src/data/subjectCatalog.ts'], repoLatestDate);
    subjectLastModMap.set(subjectId, maxDate([...subjUnitDates, catalogDate]));
  }
  const homeLastMod = maxDate([
    ...Array.from(unitLastModMap.values()),
    resolveGitLastModForPaths(['src/components/PortalHome.tsx', 'src/components/PortalHeader.tsx'], repoLatestDate),
  ]);
  const legalLastMod = resolveGitLastModForPaths(['src/components/LegalPage.tsx'], repoLatestDate);
  const refLastMod = resolveGitLastModForPaths(['src/components/ReferencePage.tsx'], repoLatestDate);

  // 1. Home ("/" or "/en")
  {
    const seo = buildRouteSeoData('home', 'all', siteUrl, locale, homeLastMod);

    routes.push({
      ...seo,
      outputFile: routePathToDistFile(seo.path),
      lastmod: homeLastMod,
      useReactSsr: true,
    });
  }

  // 2. Subject pages ("/subject/<id>" or "/en/subject/<id>")
  for (const subjectId of Object.keys(catalog.subjects)) {
    const subjectLastMod = subjectLastModMap.get(subjectId) ?? repoLatestDate;
    const seo = buildRouteSeoData('home', subjectId, siteUrl, locale, subjectLastMod);

    routes.push({
      ...seo,
      outputFile: routePathToDistFile(seo.path),
      lastmod: subjectLastMod,
      useReactSsr: true,
    });
  }

  // 3. Unit pages ("/unit/<id>" or "/en/unit/<id>")
  for (const [unitId, uMeta] of allUnits) {
    const sMeta = catalog.subjects[uMeta.subjectId];
    const faqs = catalog.unitFaqs[unitId] ?? [];
    const unitLastMod = unitLastModMap.get(unitId) ?? repoLatestDate;
    const seo = buildRouteSeoData(unitId, uMeta.subjectId, siteUrl, locale, unitLastMod);
    const signConvention = getSignConvention(uMeta.subjectId, 'html', isEn);
    const siblingUnits = allUnits.filter(
      ([id, meta]) => id !== unitId && meta.subjectId === uMeta.subjectId
    );
    const refPath = isEn ? '/en/reference' : '/reference';

    const formulaItems = uMeta.keyFormulas
      .map(
        (f) =>
          `<div class="app-surface-subtle rounded-lg p-3 space-y-1"><dt class="text-xs font-bold">${escapeHtml(f.name)}</dt><dd class="text-xs font-mono-num">${escapeHtml(f.formula)} — ${escapeHtml(f.meaning)}</dd></div>`
      )
      .join('\n        ');
    const objItems = uMeta.learningObjectives
      .map((obj) => `<li>${escapeHtml(obj)}</li>`)
      .join('\n        ');
    const faqItems = faqs
      .map(
        (faq) =>
          `<article class="app-surface-subtle rounded-lg p-3.5 space-y-1"><h3 class="text-sm font-bold">${escapeHtml(faq.question)}</h3><p class="text-xs sm:text-sm app-text-muted">${escapeHtml(faq.answer)}</p></article>`
      )
      .join('\n        ');
    const relatedItems = [
      ...siblingUnits.map(
        ([, rel]) =>
          `<li><a href="${escapeHtml(rel.path)}" class="underline">${escapeHtml(rel.shortTitle)}</a></li>`
      ),
      `<li><a href="${refPath}" class="underline font-semibold">${isEn ? 'Formula Cheat Sheet & Unit Converter' : '公式チートシート・単位換算'}</a></li>`,
    ].join('\n        ');

    const rootHtml = `
      <header class="site-header border-b border-[var(--border-subtle)] bg-[var(--surface-card)]">
        <div class="mx-auto max-w-7xl px-4 py-3 text-xs app-text-muted">
          <nav aria-label="${isEn ? 'Breadcrumb' : 'パンくずリスト'}"><a href="${homeHref}">${homeLabel}</a> &gt; <a href="${escapeHtml(sMeta.path)}">${escapeHtml(sMeta.name)}</a> &gt; <span>${escapeHtml(uMeta.shortTitle)}</span></nav>
        </div>
      </header>
      <main id="main-content" class="mx-auto max-w-7xl px-4 sm:px-6 py-6 space-y-6">
        <aside aria-label="${isEn ? 'Notice on educational use and verification' : '学習用・実務利用不可に関する注意'}" class="app-notice-banner rounded-xl px-4 py-3 text-xs sm:text-sm leading-relaxed">
          <p><strong class="app-notice-accent">${isEn ? 'Educational Calculation Notebook' : '学習用ノート'}</strong>${isEn ? ': Content and calculation results may contain errors or simplifications. Cross-check with textbooks; never use for practical engineering design or construction.' : '：掲載内容・計算結果には誤りやモデルの単純化が含まれる場合があります。教科書・公的基準と照合のうえ利用し、実務設計・施工・意思決定には使用しないでください。'}</p>
        </aside>
        <article class="app-surface rounded-xl p-6 space-y-4">
          <h1 class="text-xl sm:text-2xl font-bold">${escapeHtml(uMeta.h1)}</h1>
          <section aria-label="${isEn ? 'Summary (TL;DR)' : '概要（直接回答）'}" class="app-surface-subtle rounded-lg p-4 space-y-1">
            <h2 class="text-sm font-bold">${isEn ? 'Summary (TL;DR)' : '概要（TL;DR）'}</h2>
            <p class="text-sm app-text-muted">${escapeHtml(seo.description)}</p>
          </section>
          <p class="text-sm app-text-muted">${escapeHtml(uMeta.lead)}</p>
          <p class="text-xs app-text-muted"><strong>${isEn ? 'Sign Convention' : '採用符号規約'}</strong>${isEn ? ': ' : '：'}${escapeHtml(signConvention)}</p>
          <p class="text-xs app-text-muted">${isEn ? `Level: ${escapeHtml(uMeta.educationalLevel)} | Est. Time: ${escapeHtml(formatDurationLabel(uMeta.timeRequired, true))} | Markdown: ` : `対象水準：${escapeHtml(uMeta.educationalLevel)} ｜ 所要目安：${escapeHtml(formatDurationLabel(uMeta.timeRequired, false))} ｜ Markdown：`}<a href="${escapeHtml(uMeta.markdownPath)}">${escapeHtml(uMeta.markdownPath)}</a></p>
          <section class="space-y-2">
            <h2 class="text-base font-bold">${isEn ? 'Learning Objectives' : '学習目標'}</h2>
            <ul class="list-disc pl-5 space-y-1 text-sm app-text-muted">
        ${objItems}
            </ul>
          </section>
          <section class="space-y-2">
            <h2 class="text-base font-bold">${isEn ? 'Key Formulas & Definitions' : '主要公式と定義'}</h2>
            <dl class="grid grid-cols-1 md:grid-cols-2 gap-3">
        ${formulaItems}
            </dl>
          </section>
          <section class="space-y-2">
            <h2 class="text-base font-bold">${isEn ? 'Frequently Asked Questions (FAQ)' : 'よくある質問（FAQ）'}</h2>
        ${faqItems}
          </section>
          <nav aria-label="${isEn ? 'Related units and reference' : '関連単元・リファレンス'}" class="space-y-2 border-t border-[var(--border-subtle)] pt-4">
            <h2 class="text-base font-bold">${isEn ? 'Related Units & Reference' : '関連単元・公式チートシート'}</h2>
            <ul class="list-disc pl-5 space-y-1 text-sm app-text-muted">
        ${relatedItems}
            </ul>
          </nav>
        </article>
      </main>`;

    routes.push({
      ...seo,
      outputFile: routePathToDistFile(seo.path),
      lastmod: unitLastMod,
      rootHtml,
      useReactSsr: false,
    });
  }

  // 4. Legal page ("/legal" or "/en/legal")
  {
    const meta = catalog.routes.legal;
    const seo = buildRouteSeoData('legal', 'all', siteUrl, locale, legalLastMod);

    const objItems = meta.learningObjectives
      .map((obj) => `<li>${escapeHtml(obj)}</li>`)
      .join('\n        ');
    const rootHtml = `
      <header class="site-header border-b border-[var(--border-subtle)] bg-[var(--surface-card)]">
        <div class="mx-auto max-w-7xl px-4 py-3 text-xs app-text-muted">
          <nav aria-label="${isEn ? 'Breadcrumb' : 'パンくずリスト'}"><a href="${homeHref}">${homeLabel}</a> &gt; <span>${legalLabel}</span></nav>
        </div>
      </header>
      <main id="main-content" class="mx-auto max-w-4xl px-4 sm:px-6 py-6 space-y-6">
        <article class="app-surface rounded-xl p-6 space-y-4">
          <h1 class="text-xl sm:text-2xl font-bold">${escapeHtml(meta.h1)}</h1>
          <p class="text-sm app-text-muted">${escapeHtml(meta.lead)}</p>
          <ul class="list-disc pl-5 space-y-1 text-sm app-text-muted">
        ${objItems}
          </ul>
          <p class="text-sm"><a href="${homeHref}" class="underline">${isEn ? 'Back to Portal' : 'ポータル一覧へ戻る'}</a></p>
        </article>
      </main>`;

    routes.push({
      ...seo,
      outputFile: routePathToDistFile(seo.path),
      lastmod: legalLastMod,
      rootHtml,
      useReactSsr: false,
    });
  }

  // 5. Reference page ("/reference" or "/en/reference")
  {
    const meta = catalog.routes.reference;
    const seo = buildRouteSeoData('reference', 'all', siteUrl, locale, refLastMod);

    const objItems = meta.learningObjectives
      .map((obj) => `<li>${escapeHtml(obj)}</li>`)
      .join('\n        ');
    const signRows = Object.entries(catalog.subjects)
      .map(
        ([sid, sMeta]) =>
          `<tr><th scope="row" class="text-left p-2">${escapeHtml(sMeta.name)}</th><td class="p-2">${escapeHtml(getSignConvention(sid, 'html', isEn))}</td></tr>`
      )
      .join('\n        ');
    const subjectLinks = Object.entries(catalog.subjects)
      .map(([sid, sMeta]) => {
        const sUnits = allUnits
          .filter(([, u]) => u.subjectId === sid)
          .map(([, u]) => `<li><a href="${escapeHtml(u.path)}" class="underline">${escapeHtml(u.shortTitle)}</a></li>`)
          .join('\n        ');
        return `<section class="space-y-1">
          <h3 class="text-sm font-bold"><a href="${escapeHtml(sMeta.path)}" class="underline">${escapeHtml(sMeta.name)}</a></h3>
          <ul class="list-disc pl-5 space-y-1 text-xs sm:text-sm app-text-muted">${sUnits}</ul>
        </section>`;
      })
      .join('\n        ');

    const rootHtml = `
      <header class="site-header border-b border-[var(--border-subtle)] bg-[var(--surface-card)]">
        <div class="mx-auto max-w-7xl px-4 py-3 text-xs app-text-muted">
          <nav aria-label="${isEn ? 'Breadcrumb' : 'パンくずリスト'}"><a href="${homeHref}">${homeLabel}</a> &gt; <span>${refLabel}</span></nav>
        </div>
      </header>
      <main id="main-content" class="mx-auto max-w-4xl px-4 sm:px-6 py-6 space-y-6">
        <article class="app-surface rounded-xl p-6 space-y-4">
          <h1 class="text-xl sm:text-2xl font-bold">${escapeHtml(meta.h1)}</h1>
          <p class="text-sm app-text-muted">${escapeHtml(seo.description)}</p>
          <section class="space-y-2">
            <h2 class="text-base font-bold">${isEn ? 'Learning Objectives' : '収録内容'}</h2>
            <ul class="list-disc pl-5 space-y-1 text-sm app-text-muted">
        ${objItems}
            </ul>
          </section>
          <section class="space-y-2">
            <h2 class="text-base font-bold">${isEn ? 'Standard Sign Conventions' : '日本の土木工学標準 符号規約'}</h2>
            <table class="w-full text-xs sm:text-sm border-collapse">
              <thead><tr><th scope="col" class="text-left p-2">${isEn ? 'Subject' : '科目'}</th><th scope="col" class="text-left p-2">${isEn ? 'Convention' : '規約・定数'}</th></tr></thead>
              <tbody>
        ${signRows}
              </tbody>
            </table>
          </section>
          <section class="space-y-3">
            <h2 class="text-base font-bold">${isEn ? 'All Units Index' : '収録単元一覧'}</h2>
        ${subjectLinks}
          </section>
          <p class="text-sm"><a href="${homeHref}" class="underline">${isEn ? 'Back to Portal' : 'ポータル一覧へ戻る'}</a></p>
        </article>
      </main>`;

    routes.push({
      ...seo,
      outputFile: routePathToDistFile(seo.path),
      lastmod: refLastMod,
      rootHtml,
      useReactSsr: false,
    });
  }

  return routes;
}

function buildAllRouteDescriptors(buildRouteSeoData) {
  return [
    ...buildDescriptorsForLocale('ja', catalogs.ja, buildRouteSeoData),
    ...buildDescriptorsForLocale('en', catalogs.en, buildRouteSeoData),
  ];
}

function extractScriptElements(html) {
  const lower = html.toLowerCase();
  const results = [];
  let cursor = 0;

  while (cursor < lower.length) {
    const start = lower.indexOf('<script', cursor);
    if (start === -1) break;

    const afterName = lower[start + 7];
    if (afterName !== undefined && !/[\s>]/.test(afterName)) {
      cursor = start + 7;
      continue;
    }

    const openEnd = html.indexOf('>', start + 7);
    if (openEnd === -1) {
      throw new Error(`Unterminated <script> opening tag at index ${start}`);
    }

    let closeStart = lower.indexOf('</script', openEnd + 1);
    while (closeStart !== -1) {
      const ch = lower[closeStart + 8];
      if (ch === '>' || (ch !== undefined && /\s/.test(ch))) {
        break;
      }
      closeStart = lower.indexOf('</script', closeStart + 8);
    }
    if (closeStart === -1) {
      throw new Error(`Missing </script> closing tag for <script> at index ${start}`);
    }

    const closeEnd = html.indexOf('>', closeStart + 8);
    if (closeEnd === -1) {
      throw new Error(`Unterminated </script> closing tag at index ${closeStart}`);
    }

    results.push({
      start,
      end: closeEnd + 1,
      attrs: html.slice(start + 7, openEnd),
      body: html.slice(openEnd + 1, closeStart),
    });
    cursor = closeEnd + 1;
  }

  return results;
}

function replaceTitleElement(html, newTitle) {
  const lower = html.toLowerCase();
  const start = lower.indexOf('<title>');
  if (start === -1) return html;
  const closeStart = lower.indexOf('</title', start + 7);
  if (closeStart === -1) return html;
  const closeEnd = html.indexOf('>', closeStart + 7);
  if (closeEnd === -1) return html;
  return (
    html.slice(0, start) +
    `<title>${escapeHtml(newTitle)}</title>` +
    html.slice(closeEnd + 1)
  );
}

function inlineAppStylesheet(html) {
  const linkMatch =
    html.match(
      /<link\b[^>]*\brel=["']stylesheet["'][^>]*\bhref=["'](\/assets\/index-[^"']+\.css)["'][^>]*>/i
    ) ||
    html.match(
      /<link\b[^>]*\bhref=["'](\/assets\/index-[^"']+\.css)["'][^>]*\brel=["']stylesheet["'][^>]*>/i
    );
  if (!linkMatch) {
    throw new Error('Could not find entry stylesheet <link> in template index.html');
  }
  const relCssPath = linkMatch[1].replace(/^\/+/, '');
  const cssFilePath = path.join(distDir, relCssPath);
  if (!fs.existsSync(cssFilePath)) {
    throw new Error(`Entry stylesheet not found at ${cssFilePath}`);
  }
  const cssText = fs.readFileSync(cssFilePath, 'utf8');
  if (/<\/style/i.test(cssText)) {
    throw new Error(`Unsafe </style sequence found inside ${cssFilePath}`);
  }
  return html.replace(linkMatch[0], () => `<style id="app-styles">${cssText}</style>`);
}

function replaceMetaContent(html, attr, key, value) {
  const escapedKey = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`(<meta\\s+${attr}="${escapedKey}"\\s+content=")[^"]*(")`, 'is');
  if (!re.test(html)) {
    throw new Error(`Template index.html is missing <meta ${attr}="${key}" content="...">`);
  }
  return html.replace(re, (_m, p1, p2) => `${p1}${escapeHtml(value)}${p2}`);
}

function renderHtmlFromTemplate(template, descriptor, renderRouteToHtml) {
  let html = template.replace(
    /<html\s+lang="[^"]*"/i,
    () => `<html lang="${escapeHtml(descriptor.locale)}"`
  );
  html = replaceTitleElement(html, descriptor.title);

  html = replaceMetaContent(html, 'name', 'description', descriptor.description);
  if (descriptor.robots) {
    html = replaceMetaContent(html, 'name', 'robots', descriptor.robots);
  }

  // Strip template hreflang links, then insert route-specific hreflang links right after canonical
  html = html.replace(
    /\s*<link\b[^>]*\brel="alternate"[^>]*\bhreflang="[^"]*"[^>]*\/?>/gi,
    ''
  );
  const hreflangMarkup = descriptor.alternateUrls
    ? `\n    <link rel="alternate" hreflang="ja" href="${escapeHtml(descriptor.alternateUrls.ja)}" />\n    <link rel="alternate" hreflang="en" href="${escapeHtml(descriptor.alternateUrls.en)}" />\n    <link rel="alternate" hreflang="x-default" href="${escapeHtml(descriptor.alternateUrls.ja)}" />`
    : '';
  html = html.replace(
    /(<link\s+rel="canonical"\s+href=")[^"]*("[^>]*\/?>)/i,
    (_m, p1, p2) => `${p1}${escapeHtml(descriptor.canonicalUrl)}${p2}${hreflangMarkup}`
  );

  html = html.replace(
    /(<link\b[^>]*rel="alternate"[^>]*type="text\/markdown"[^>]*href=")[^"]*(")/i,
    (_m, p1, p2) => `${p1}${escapeHtml(descriptor.alternateMarkdownUrl)}${p2}`
  );

  html = replaceMetaContent(html, 'property', 'og:type', descriptor.ogType);
  html = replaceMetaContent(html, 'property', 'og:locale', descriptor.ogLocale);
  if (descriptor.ogLocaleAlternate) {
    html = replaceMetaContent(
      html,
      'property',
      'og:locale:alternate',
      descriptor.ogLocaleAlternate
    );
  } else {
    html = html.replace(
      /\s*<meta\b[^>]*\bproperty="og:locale:alternate"[^>]*\/?>/gi,
      ''
    );
  }
  html = replaceMetaContent(html, 'property', 'og:site_name', descriptor.ogSiteName);
  html = replaceMetaContent(html, 'property', 'og:url', descriptor.canonicalUrl);
  html = replaceMetaContent(html, 'property', 'og:title', descriptor.title);
  html = replaceMetaContent(html, 'property', 'og:description', descriptor.description);
  html = replaceMetaContent(html, 'property', 'og:image', descriptor.ogImageUrl);
  html = replaceMetaContent(html, 'property', 'og:image:type', descriptor.ogImageType);
  html = replaceMetaContent(html, 'property', 'og:image:width', String(descriptor.ogImageWidth));
  html = replaceMetaContent(html, 'property', 'og:image:height', String(descriptor.ogImageHeight));
  html = replaceMetaContent(html, 'property', 'og:image:alt', descriptor.ogImageAlt);

  html = replaceMetaContent(html, 'name', 'twitter:card', descriptor.twitterCard);
  html = replaceMetaContent(html, 'name', 'twitter:title', descriptor.title);
  html = replaceMetaContent(html, 'name', 'twitter:description', descriptor.description);
  html = replaceMetaContent(html, 'name', 'twitter:image', descriptor.ogImageUrl);
  html = replaceMetaContent(html, 'name', 'twitter:image:alt', descriptor.ogImageAlt);
  html = replaceMetaContent(html, 'name', 'application-name', descriptor.ogSiteName);
  html = replaceMetaContent(html, 'name', 'apple-mobile-web-app-title', descriptor.ogSiteName);

  const jsonLdEl = extractScriptElements(html).find((el) =>
    /id\s*=\s*["']route-jsonld["']/i.test(el.attrs)
  );
  if (!jsonLdEl) {
    throw new Error('Template index.html is missing <script id="route-jsonld">');
  }
  html =
    html.slice(0, jsonLdEl.start) +
    `<script id="route-jsonld" type="application/ld+json">${escapeJsonForHtmlScript(descriptor.jsonLd)}</script>` +
    html.slice(jsonLdEl.end);

  const rootMarker = '<div id="root"></div>';
  const rootIdx = html.indexOf(rootMarker);
  if (rootIdx === -1) {
    throw new Error('Template index.html is missing <div id="root"></div>');
  }
  const renderedRoot = descriptor.useReactSsr
    ? `<div id="root" data-ssr-path="${escapeHtml(descriptor.path)}">${renderRouteToHtml(descriptor.path)}</div>`
    : `<div id="root">${descriptor.rootHtml}\n    </div>`;
  html = html.slice(0, rootIdx) + renderedRoot + html.slice(rootIdx + rootMarker.length);

  return html;
}

function generateSitemapXml(routes) {
  const entries = routes
    .map((r) => {
      const altLinks = r.alternateUrls
        ? `
    <xhtml:link rel="alternate" hreflang="ja" href="${escapeHtml(r.alternateUrls.ja)}" />
    <xhtml:link rel="alternate" hreflang="en" href="${escapeHtml(r.alternateUrls.en)}" />
    <xhtml:link rel="alternate" hreflang="x-default" href="${escapeHtml(r.alternateUrls.ja)}" />`
        : '';
      const lastmod = r.lastmod || repoLatestDate;
      return `  <url>
    <loc>${escapeHtml(r.canonicalUrl)}</loc>${altLinks}
    <lastmod>${lastmod}</lastmod>
  </url>`;
    })
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">
${entries}
</urlset>
`;
}

function generateRobotsTxt() {
  const botBlocks = AI_CRAWLER_BOTS.map(
    (bot) => `User-agent: ${bot}\nAllow: /\nDisallow: /api/`
  ).join('\n\n');
  return `User-agent: *
Allow: /
Disallow: /api/

${botBlocks}

Sitemap: ${siteUrl}/sitemap.xml
`;
}

function generateUnitMarkdown(locale, unitId, uMeta) {
  const catalog = catalogs[locale];
  const sMeta = catalog.subjects[uMeta.subjectId];
  const faqs = catalog.unitFaqs[unitId] ?? [];
  const isEn = locale === 'en';
  const homeUrl = isEn ? `${siteUrl}/en` : `${siteUrl}/`;
  const refUrl = isEn ? `${siteUrl}/en/reference` : `${siteUrl}/reference`;
  const signConvention = getSignConvention(uMeta.subjectId, 'md', isEn);
  const formulasMd = uMeta.keyFormulas
    .map((f) => `- **${f.name}**: \`${f.formula}\` — ${f.meaning}`)
    .join('\n');
  const objectivesMd = uMeta.learningObjectives.map((o) => `- ${o}`).join('\n');
  const faqsMd = faqs.map((q) => `### ${q.question}\n${q.answer}`).join('\n\n');
  const relatedMd = [
    ...Object.entries(catalog.units)
      .filter(([id, u]) => id !== unitId && u.subjectId === uMeta.subjectId)
      .map(([, u]) => `- [${u.shortTitle}](${siteUrl}${u.path})`),
    `- [${isEn ? 'Formula Cheat Sheet & Unit Converter' : '公式チートシート・単位換算'}](${refUrl})`,
  ].join('\n');

  if (isEn) {
    return `# ${uMeta.h1}

> ${uMeta.lead}

- Site: [${catalog.siteName}](${homeUrl})
- Subject: [${sMeta.name}](${siteUrl}${sMeta.path})
- Interactive Simulator: ${siteUrl}${uMeta.path}
- Level: ${uMeta.educationalLevel} / Est. Time: ${formatDurationLabel(uMeta.timeRequired, true)}
- Sign Convention: ${signConvention}
- Disclaimer: Educational calculation notebook. May contain errors or simplifications; cross-check with textbooks and never use for practical engineering design, construction, or operational decisions.

## Learning Objectives
${objectivesMd}

## Key Formulas & Definitions
${formulasMd}

## Frequently Asked Questions (FAQ)
${faqsMd}

## Related Units & Reference
${relatedMd}
`;
  }

  return `# ${uMeta.h1}

> ${uMeta.lead}

- サイト: [${catalog.siteName}](${homeUrl})
- 科目: [${sMeta.name}（${sMeta.englishName}）](${siteUrl}${sMeta.path})
- インタラクティブ画面: ${siteUrl}${uMeta.path}
- 対象水準: ${uMeta.educationalLevel} / 所要目安: ${formatDurationLabel(uMeta.timeRequired, false)}
- 採用符号規約: ${signConvention}
- 注記: 学習用の計算ノートです。誤りや単純化が含まれる場合があるため教科書・公的基準と照合し、実務設計・施工・意思決定には使用しないでください。

## 学習目標
${objectivesMd}

## 主要公式と定義
${formulasMd}

## よくある質問（FAQ）
${faqsMd}

## 関連単元・リファレンス
${relatedMd}
`;
}

function generateLlmsTxt(locale) {
  const catalog = catalogs[locale];
  const isEn = locale === 'en';
  const subjectLines = Object.values(catalog.subjects)
    .map((s) =>
      isEn
        ? `- [${s.name}](${siteUrl}${s.path}): ${s.description}`
        : `- [${s.name}（${s.englishName}）](${siteUrl}${s.path}): ${s.description}`
    )
    .join('\n');
  const unitLines = Object.values(catalog.units)
    .map((u) => `- [${u.shortTitle}](${siteUrl}${u.path}): ${u.description}`)
    .join('\n');
  const mdLines = Object.values(catalog.units)
    .map((u) =>
      isEn
        ? `- [${u.shortTitle} (Markdown)](${siteUrl}${u.markdownPath}): Key formulas, learning objectives, and FAQ summary`
        : `- [${u.shortTitle} (Markdown)](${siteUrl}${u.markdownPath}): 主要公式・学習目標・FAQの要約`
    )
    .join('\n');

  if (isEn) {
    return `# ${catalog.siteName} (English Edition)

> ${catalog.routes.home.lead} Compliant with Japanese standard civil engineering textbook conventions (Soil Mechanics: compression positive; BMD: tension-side positive). Collects zero personal information (educational calculation notebook; practical design prohibited).

## Japanese Edition
- [土木の学び舎 (日本語版)](${siteUrl}/llms.txt)

## Subjects
${subjectLines}

## Interactive Learning Units
${unitLines}

## Unit Markdown References
${mdLines}

## Full Reference Guide
- [en/llms-full.txt](${siteUrl}/en/llms-full.txt): Consolidated formulas, sign conventions, objectives, and FAQs across all ${Object.keys(catalog.subjects).length} subjects and ${Object.keys(catalog.units).length} units

## Reference & Unit Converter
- [Formula Cheat Sheet & Unit Converter](${siteUrl}/en/reference): ${catalog.routes.reference.description}

## Optional
- [Terms, Disclaimer, Privacy, Engineering Ethics & Accessibility](${siteUrl}/en/legal): Study-aid-only disclaimer, practical design ban, localStorage usage, WCAG 2.2 AA policy, OSS licenses
`;
  }

  return `# ${catalog.siteName}

> ${catalog.routes.home.lead} 日本の標準教科書規約（土質力学：圧縮正、BMD：下側引張正）に準拠し、個人情報は一切収集しません（学習用の計算ノート・実務利用禁止）。

## English Edition
- [Doboku no Manabiya (English)](${siteUrl}/en/llms.txt)

## 収録科目
${subjectLines}

## 学習単元シミュレーター
${unitLines}

## 単元別 Markdown リファレンス
${mdLines}

## 全単元統合ガイド
- [llms-full.txt](${siteUrl}/llms-full.txt): 全${Object.keys(catalog.subjects).length}科目・全${Object.keys(catalog.units).length}単元の主要公式、符号規約、学習目標、FAQ の統合ドキュメント

## リファレンス・単位換算
- [公式チートシート・単位換算ツール](${siteUrl}/reference): ${catalog.routes.reference.description}

## Optional
- [利用規約・免責事項・プライバシーポリシー・技術者倫理・アクセシビリティ方針](${siteUrl}/legal): 学習補助専用注記、実務利用禁止、localStorage利用、WCAG 2.2 AA方針、OSSライセンス
`;
}

function generateLlmsFullTxt(locale) {
  const catalog = catalogs[locale];
  const isEn = locale === 'en';
  const unitSections = Object.entries(catalog.units)
    .map(([id, u]) => generateUnitMarkdown(locale, id, u))
    .join('\n---\n\n');
  const portalFaqMd = catalog.portalFaqs
    .map((q) => `### ${q.question}\n${q.answer}`)
    .join('\n\n');

  if (isEn) {
    return `# ${catalog.siteName} | Complete Reference (en/llms-full.txt)

> ${catalog.routes.home.description}

- URL: ${siteUrl}/en
- Sitemap: ${siteUrl}/sitemap.xml
- Last Modified: ${catalog.lastModified}
- Disclaimer: This site is an educational calculation notebook and may contain errors or simplifications. Cross-check with textbooks and never use for practical engineering design, construction, or operational decisions.

## Portal FAQ
${portalFaqMd}

---

${unitSections}`;
  }

  return `# ${catalog.siteName}｜完全リファレンス（llms-full.txt）

> ${catalog.routes.home.description}

- 公開URL: ${siteUrl}/
- サイトマップ: ${siteUrl}/sitemap.xml
- 最終更新日: ${catalog.lastModified}
- 注意事項: 本サイトは学習用の計算ノートであり、掲載内容・計算結果に誤りやモデルの単純化を含む場合があります。教科書・公的基準と照合し、実務設計・施工・意思決定には使用しないでください。

## ポータル全体 FAQ
${portalFaqMd}

---

${unitSections}`;
}

function writeTrustedRegisterSw() {
  const regSwPath = path.join(distDir, 'registerSW.js');
  if (!fs.existsSync(regSwPath)) {
    return;
  }
  const content =
    "if('serviceWorker'in navigator){window.addEventListener('load',()=>{let u='/sw.js';const t=globalThis.trustedTypes;if(t&&typeof t.createPolicy==='function'){try{const p=t.createPolicy('app-sw',{createScriptURL:(v)=>{if(v!=='/sw.js')throw new TypeError('Disallowed SW URL');return v;}});u=p.createScriptURL('/sw.js');}catch{}}navigator.serviceWorker.register(u,{scope:'/'}).catch(()=>{});});}\n";
  writeUtf8Lf(regSwPath, content);

  const swPath = path.join(distDir, 'sw.js');
  if (fs.existsSync(swPath)) {
    const md5 = crypto.createHash('md5').update(content, 'utf8').digest('hex');
    const swContent = fs.readFileSync(swPath, 'utf8');
    const updated = swContent.replace(
      /(\{url:"registerSW\.js",revision:")[a-f0-9]+("\})/i,
      `$1${md5}$2`
    );
    if (updated !== swContent) {
      writeUtf8Lf(swPath, updated);
      console.log(`[prerender-seo] Updated dist/sw.js registerSW.js precache revision => ${md5}`);
    }
  }
}

function getCspHeaderLine() {
  const headersPath = fs.existsSync(path.join(distDir, '_headers'))
    ? path.join(distDir, '_headers')
    : path.join(publicDir, '_headers');
  const headersText = fs.readFileSync(headersPath, 'utf8');
  const cspMatch = headersText.match(/^\s*Content-Security-Policy:\s*(.+)$/im);
  if (!cspMatch) {
    throw new Error(`Missing Content-Security-Policy in ${headersPath}`);
  }
  return cspMatch[1];
}

function getAllowedInlineScriptSha256Set() {
  const cspValue = getCspHeaderLine();
  const scriptSrcMatch = cspValue.match(/\bscript-src\s+([^;]+)/i);
  if (!scriptSrcMatch) {
    throw new Error('Missing script-src directive in Content-Security-Policy');
  }
  const hashes = new Set();
  for (const m of scriptSrcMatch[1].matchAll(/'(sha256-[A-Za-z0-9+/=]+)'/g)) {
    hashes.add(m[1]);
  }
  return hashes;
}

function walkHtmlFiles(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkHtmlFiles(full));
    else if (entry.name.endsWith('.html')) out.push(full);
  }
  return out;
}

const REQUIRED_DIST_ARTIFACTS = [
  'index.html',
  '404.html',
  '_headers',
  'manifest.webmanifest',
  'sw.js',
  'registerSW.js',
  'robots.txt',
  `${INDEXNOW_KEY}.txt`,
  'sitemap.xml',
  'llms.txt',
  'llms-full.txt',
  'og-image.png',
  'og-image-en.png',
  'favicon.ico',
  'favicon.png',
  'favicon.svg',
  'icon-192.png',
  'icon-512.png',
  'reference/index.html',
  'legal/index.html',
  'en/index.html',
  'en/404.html',
  'en/llms.txt',
  'en/llms-full.txt',
  'en/reference/index.html',
  'en/legal/index.html',
];

function verifyGeneratedOutputs(routes, notFoundDescriptors) {
  for (const relPath of REQUIRED_DIST_ARTIFACTS) {
    const fullPath = path.join(distDir, relPath);
    if (!fs.existsSync(fullPath)) {
      throw new Error(`Missing required artifact: dist/${relPath}`);
    }
  }

  for (const locale of ['ja', 'en']) {
    const catalog = catalogs[locale];
    const prefix = locale === 'en' ? path.join(distDir, 'en') : distDir;
    for (const id of Object.keys(catalog.subjects)) {
      const subjectHtml = path.join(prefix, 'subject', id, 'index.html');
      if (!fs.existsSync(subjectHtml)) {
        throw new Error(`Missing subject artifact: ${subjectHtml}`);
      }
    }
    for (const id of Object.keys(catalog.units)) {
      const unitHtml = path.join(prefix, 'unit', id, 'index.html');
      const unitMd = path.join(prefix, 'unit', `${id}.md`);
      if (!fs.existsSync(unitHtml)) {
        throw new Error(`Missing unit HTML artifact: ${unitHtml}`);
      }
      if (!fs.existsSync(unitMd)) {
        throw new Error(`Missing unit Markdown artifact: ${unitMd}`);
      }
    }
  }

  const cspValue = getCspHeaderLine();
  if (!/\bbase-uri\s+'none'/i.test(cspValue)) {
    throw new Error("Missing base-uri 'none' in Content-Security-Policy");
  }
  if (!/\brequire-trusted-types-for\s+'script'/i.test(cspValue)) {
    throw new Error("Missing require-trusted-types-for 'script' in Content-Security-Policy");
  }
  if (!/\btrusted-types\b[^;]*\bapp-jsonld\b[^;]*\bapp-sw\b[^;]*\bapp-turnstile\b/i.test(cspValue)) {
    throw new Error('Missing trusted-types app-jsonld app-sw app-turnstile in Content-Security-Policy');
  }
  if (!/\bframe-src\b[^;]*https:\/\/challenges\.cloudflare\.com/i.test(cspValue)) {
    throw new Error('Missing frame-src https://challenges.cloudflare.com in Content-Security-Policy');
  }
  if (!/\bscript-src\b[^;]*https:\/\/challenges\.cloudflare\.com/i.test(cspValue)) {
    throw new Error('Missing script-src https://challenges.cloudflare.com in Content-Security-Policy');
  }
  const regSw = fs.readFileSync(path.join(distDir, 'registerSW.js'), 'utf8');
  if (!regSw.includes('app-sw') || !regSw.includes('createScriptURL')) {
    throw new Error('dist/registerSW.js must enforce Trusted Types policy app-sw');
  }
  const swText = fs.readFileSync(path.join(distDir, 'sw.js'), 'utf8');
  if (
    !swText.includes('skipWaiting') ||
    !swText.includes('clientsClaim') ||
    !swText.includes('NetworkFirst') ||
    !swText.includes('html-pages-cache') ||
    !swText.includes('cacheWillUpdate') ||
    !swText.includes('beacon')
  ) {
    throw new Error(
      'dist/sw.js must configure skipWaiting, clientsClaim, NetworkFirst html-pages-cache, and cacheWillUpdate analytics stripping'
    );
  }
  if (
    swText.includes('createHandlerBoundToURL("index.html")') ||
    swText.includes("createHandlerBoundToURL('index.html')")
  ) {
    throw new Error('dist/sw.js must not use Cache-First createHandlerBoundToURL("index.html")');
  }

  const allowedScriptHashes = getAllowedInlineScriptSha256Set();
  const brokenHost = ['dobokunomanabiya', 'workers', 'dev'].join('.');

  // 1. Scan every generated HTML file under dist/ (including 404.html, en/404.html, and verification files)
  const allHtmlFiles = walkHtmlFiles(distDir);
  for (const filePath of allHtmlFiles) {
    const html = fs.readFileSync(filePath, 'utf8');
    const isGscFile = path.basename(filePath) === 'googlee9c930fab0503349.html';
    if (/<link\b[^>]*rel=["']stylesheet["']/i.test(html)) {
      throw new Error(`Render-blocking external stylesheet link remains in ${filePath}`);
    }
    if (!isGscFile && !/<style\b[^>]*id=["']app-styles["']/i.test(html)) {
      throw new Error(`Missing inlined <style id="app-styles"> in ${filePath}`);
    }
    for (const [rawUrl] of html.matchAll(/\bhttps?:\/\/[^\s"'<>]+/gi)) {
      let parsedHost = '';
      try {
        parsedHost = new URL(rawUrl).hostname.toLowerCase();
      } catch {
        continue;
      }
      if (parsedHost === 'fonts.googleapis.com' || parsedHost === 'fonts.gstatic.com') {
        throw new Error(`External Google Fonts reference still present in ${filePath}`);
      }
    }
    const scripts = extractScriptElements(html);
    for (const { attrs, body } of scripts) {
      const hasSrc = /\bsrc\s*=/.test(attrs);
      const isJsonLd = /type\s*=\s*["']application\/ld\+json["']/i.test(attrs);
      if (hasSrc && /registerSW\.js/i.test(attrs) && !/\bdefer\b/i.test(attrs)) {
        throw new Error(`Render-blocking registerSW.js without defer in ${filePath}`);
      }
      if (!hasSrc && !isJsonLd) {
        const digest = `sha256-${crypto.createHash('sha256').update(body, 'utf8').digest('base64')}`;
        if (!allowedScriptHashes.has(digest)) {
          throw new Error(
            `CSP violation (inline script hash ${digest} not in script-src) in ${filePath}: ${attrs}`
          );
        }
      }
      if (isJsonLd) {
        JSON.parse(body);
      }
    }
    if (html.includes(`://${brokenHost}`)) {
      throw new Error(`Broken legacy domain found in ${filePath}`);
    }
  }

  // 2. Route-level SEO/SSR/JSON-LD/Heading invariants (JA + EN)
  const seenTitles = new Set();
  const seenDescriptions = new Set();
  const seenCanonicals = new Set();
  const expectedSitemapUrls = new Set();
  const expectedDateByUrl = new Map();
  const staleHardcodedDate = '2026-12-05';

  for (const r of routes) {
    const html = fs.readFileSync(r.outputFile, 'utf8');
    const catalog = catalogs[r.locale];
    expectedSitemapUrls.add(r.canonicalUrl);
    expectedDateByUrl.set(r.canonicalUrl, r.lastmod);

    if (!html.includes(`<html lang="${r.locale}">`)) {
      throw new Error(`Expected <html lang="${r.locale}"> in ${r.outputFile}`);
    }
    if (
      !html.includes('rel="alternate" hreflang="ja"') ||
      !html.includes('rel="alternate" hreflang="en"') ||
      !html.includes('rel="alternate" hreflang="x-default"')
    ) {
      throw new Error(`Missing hreflang alternate links in ${r.outputFile}`);
    }
    if (r.title.includes('{{') || r.description.includes('{{')) {
      throw new Error(`Uninterpolated count token in title/description for ${r.outputFile}`);
    }

    // Heading outline check: parse heading tags directly while skipping <script>/<style> blocks
    // (avoids regex-based HTML stripping flagged by CodeQL).
    const lowerHtml = html.toLowerCase();
    const bodyStart = lowerHtml.indexOf('<body');
    const bodyOpenEnd = bodyStart === -1 ? -1 : html.indexOf('>', bodyStart);
    const bodyEnd = lowerHtml.lastIndexOf('</body>');
    const scanStart = bodyOpenEnd === -1 ? 0 : bodyOpenEnd + 1;
    const scanEnd = bodyEnd === -1 || bodyEnd < scanStart ? html.length : bodyEnd;
    const headings = [];
    let cursor = scanStart;
    while (cursor < scanEnd) {
      const lt = html.indexOf('<', cursor);
      if (lt === -1 || lt >= scanEnd) break;
      if (html.startsWith('<!--', lt)) {
        const cEnd = html.indexOf('-->', lt + 4);
        cursor = cEnd === -1 ? scanEnd : cEnd + 3;
        continue;
      }
      if (
        lowerHtml.startsWith('<script', lt) &&
        (lowerHtml[lt + 7] === '>' || /\s/.test(lowerHtml[lt + 7] ?? ''))
      ) {
        const closeTag = lowerHtml.indexOf('</script', lt + 7);
        const closeEnd = closeTag === -1 ? -1 : html.indexOf('>', closeTag + 8);
        cursor = closeEnd === -1 ? scanEnd : closeEnd + 1;
        continue;
      }
      if (
        lowerHtml.startsWith('<style', lt) &&
        (lowerHtml[lt + 6] === '>' || /\s/.test(lowerHtml[lt + 6] ?? ''))
      ) {
        const closeTag = lowerHtml.indexOf('</style', lt + 6);
        const closeEnd = closeTag === -1 ? -1 : html.indexOf('>', closeTag + 7);
        cursor = closeEnd === -1 ? scanEnd : closeEnd + 1;
        continue;
      }
      const ch1 = lowerHtml[lt + 1];
      const ch2 = lowerHtml[lt + 2];
      const ch3 = lowerHtml[lt + 3];
      if (ch1 === 'h' && ch2 >= '1' && ch2 <= '6' && (ch3 === '>' || /\s/.test(ch3 ?? ''))) {
        headings.push(Number(ch2));
      }
      cursor = lt + 1;
    }
    const h1Count = headings.filter((lvl) => lvl === 1).length;
    if (h1Count !== 1) {
      throw new Error(`Expected exactly 1 <h1> in ${r.outputFile}, found ${h1Count}`);
    }
    if (headings[0] !== 1) {
      throw new Error(
        `Heading <h${headings[0]}> appears before <h1> in ${r.outputFile} (outline: ${headings.join(',')})`
      );
    }
    for (let i = 1; i < headings.length; i += 1) {
      if (headings[i] > headings[i - 1] + 1) {
        throw new Error(
          `Skipped heading level <h${headings[i - 1]}> -> <h${headings[i]}> in ${r.outputFile}`
        );
      }
    }

    // Metadata length bounds (JA vs EN)
    const isEn = r.locale === 'en';
    const maxTitleLen = isEn ? 65 : 45;
    const minDescLen = isEn ? 115 : 65;
    const maxDescLen = isEn ? 160 : 125;
    if (r.title.length > maxTitleLen) {
      throw new Error(`<title> too long (${r.title.length} > ${maxTitleLen}) in ${r.outputFile}: ${r.title}`);
    }
    if (r.description.length < minDescLen || r.description.length > maxDescLen) {
      throw new Error(
        `<meta description> length out of range (${r.description.length}, expected ${minDescLen}-${maxDescLen}) in ${r.outputFile}: ${r.description}`
      );
    }

    // OGP & Twitter Card completeness (absolute URLs, dimensions, JA/EN image separation)
    const getMeta = (attr, key) => {
      const m = html.match(
        new RegExp(`<meta\\b[^>]*\\b${attr}="${key}"[^>]*\\bcontent="([^"]*)"`, 'i')
      );
      return m ? m[1] : null;
    };
    const expectedOgImage = `${siteUrl}${isEn ? '/og-image-en.png' : '/og-image.png'}`;
    const ogChecks = [
      ['property', 'og:title'],
      ['property', 'og:description'],
      ['property', 'og:url'],
      ['property', 'og:image'],
      ['property', 'og:image:type'],
      ['property', 'og:image:width'],
      ['property', 'og:image:height'],
      ['property', 'og:image:alt'],
      ['property', 'og:locale:alternate'],
      ['name', 'twitter:card'],
      ['name', 'twitter:title'],
      ['name', 'twitter:description'],
      ['name', 'twitter:image'],
      ['name', 'twitter:image:alt'],
    ];
    for (const [attr, key] of ogChecks) {
      const val = getMeta(attr, key);
      if (!val || !val.trim()) {
        throw new Error(`Missing or empty ${key} in ${r.outputFile}`);
      }
      if (isEn && (key.endsWith('title') || key.endsWith('description') || key.endsWith('alt'))) {
        if (/[\u3000-\u303F\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FFF]/.test(val)) {
          throw new Error(`Japanese characters leaked into ${key} in ${r.outputFile}: ${val}`);
        }
      }
    }
    if (!getMeta('property', 'og:url').startsWith('https://')) {
      throw new Error(`og:url must be absolute HTTPS URL in ${r.outputFile}`);
    }
    if (getMeta('property', 'og:image') !== expectedOgImage) {
      throw new Error(`og:image mismatch in ${r.outputFile}: expected ${expectedOgImage}`);
    }
    if (getMeta('name', 'twitter:image') !== expectedOgImage) {
      throw new Error(`twitter:image mismatch in ${r.outputFile}: expected ${expectedOgImage}`);
    }
    if (
      getMeta('property', 'og:image:type') !== 'image/png' ||
      getMeta('property', 'og:image:width') !== '1200' ||
      getMeta('property', 'og:image:height') !== '630'
    ) {
      throw new Error(`Invalid og:image dimensions/type in ${r.outputFile}`);
    }
    if (getMeta('name', 'twitter:card') !== 'summary_large_image') {
      throw new Error(`twitter:card must be summary_large_image in ${r.outputFile}`);
    }

    const isHome = r.path === '/' || r.path === '/en';
    if (isHome) {
      if (!html.includes(`data-ssr-path="${r.path}"`) || !html.includes('app-notice-banner')) {
        throw new Error(`Missing SSR prerender content in ${r.outputFile}`);
      }
      if (
        !html.includes('href="/favicon.png" sizes="96x96" type="image/png"') ||
        !html.includes(`property="og:site_name" content="${catalog.siteName}"`)
      ) {
        throw new Error(`Missing site name or 96x96 favicon signal in ${r.outputFile}`);
      }
    }
    if (r.path.startsWith('/unit/') || r.path.startsWith('/en/unit/')) {
      const mdLinkMatch = html.match(
        /<link\b[^>]*rel="alternate"[^>]*type="text\/markdown"[^>]*href="([^"]+)"/i
      );
      if (!mdLinkMatch || !mdLinkMatch[1].endsWith(`${r.path}.md`)) {
        throw new Error(
          `Unit page ${r.outputFile} must link alternate text/markdown to ${r.path}.md (found ${mdLinkMatch?.[1]})`
        );
      }
    }
    for (const { attrs, body } of extractScriptElements(html)) {
      if (/type\s*=\s*["']application\/ld\+json["']/i.test(attrs)) {
        if (body.includes(staleHardcodedDate)) {
          throw new Error(`Stale hardcoded date ${staleHardcodedDate} in JSON-LD of ${r.outputFile}`);
        }
        const parsedLd = JSON.parse(body);
        const graph = Array.isArray(parsedLd['@graph']) ? parsedLd['@graph'] : [parsedLd];
        const webSiteNodes = graph.filter((node) => node && node['@type'] === 'WebSite');
        const datedNodes = graph.filter((node) => node && typeof node.dateModified === 'string');
        if (datedNodes.length === 0) {
          throw new Error(`Missing dateModified in JSON-LD of ${r.outputFile}`);
        }
        for (const dn of datedNodes) {
          if (dn.dateModified !== r.lastmod) {
            throw new Error(
              `JSON-LD dateModified (${dn.dateModified}) != route lastmod (${r.lastmod}) in ${r.outputFile}`
            );
          }
        }
        if (isHome) {
          if (
            webSiteNodes.length !== 1 ||
            webSiteNodes[0].name !== catalog.siteName ||
            !Array.isArray(webSiteNodes[0].alternateName) ||
            webSiteNodes[0].alternateName.length === 0 ||
            webSiteNodes[0].url !== r.canonicalUrl
          ) {
            throw new Error(`Invalid or missing WebSite JSON-LD on home route ${r.outputFile}`);
          }
          const webApp = graph.find((n) => n && n['@type'] === 'WebApplication');
          if (!webApp || webApp.audience?.['@type'] !== 'EducationalAudience' || !webApp.timeRequired) {
            throw new Error(`Home WebApplication missing EducationalAudience/timeRequired in ${r.outputFile}`);
          }
          if (!graph.some((n) => n && n['@type'] === 'ItemList')) {
            throw new Error(`Home JSON-LD missing ItemList in ${r.outputFile}`);
          }
        } else if (webSiteNodes.length > 0) {
          throw new Error(`Unexpected WebSite JSON-LD on non-home route ${r.outputFile}`);
        } else if (r.path.startsWith('/subject/') || r.path.startsWith('/en/subject/')) {
          if (
            !graph.some((n) => n && n['@type'] === 'CollectionPage') ||
            !graph.some((n) => n && n['@type'] === 'Course') ||
            !graph.some((n) => n && n['@type'] === 'BreadcrumbList')
          ) {
            throw new Error(`Subject JSON-LD missing CollectionPage/Course/BreadcrumbList in ${r.outputFile}`);
          }
        } else if (r.path.startsWith('/unit/') || r.path.startsWith('/en/unit/')) {
          const lr = graph.find(
            (n) => n && Array.isArray(n['@type']) && n['@type'].includes('LearningResource')
          );
          if (
            !lr ||
            lr.audience?.['@type'] !== 'EducationalAudience' ||
            !Array.isArray(lr.about) ||
            !lr.about.some((a) => a && a['@type'] === 'DefinedTerm')
          ) {
            throw new Error(`Unit JSON-LD missing enriched LearningResource/DefinedTerm in ${r.outputFile}`);
          }
          if (!graph.some((n) => n && n['@type'] === 'BreadcrumbList')) {
            throw new Error(`Unit JSON-LD missing BreadcrumbList in ${r.outputFile}`);
          }
          if (!graph.some((n) => n && n['@type'] === 'FAQPage')) {
            throw new Error(`Unit JSON-LD missing FAQPage in ${r.outputFile}`);
          }
        } else if (r.path === '/reference' || r.path === '/en/reference') {
          if (
            !graph.some((n) => n && n['@type'] === 'DefinedTermSet') ||
            !graph.some((n) => n && n['@type'] === 'BreadcrumbList')
          ) {
            throw new Error(`Reference JSON-LD missing DefinedTermSet/BreadcrumbList in ${r.outputFile}`);
          }
        }
      }
    }
    if (seenTitles.has(r.title)) {
      throw new Error(`Duplicate <title> detected: ${r.title}`);
    }
    seenTitles.add(r.title);
    if (seenDescriptions.has(r.description)) {
      throw new Error(`Duplicate <meta name="description"> detected: ${r.description}`);
    }
    seenDescriptions.add(r.description);
    if (seenCanonicals.has(r.canonicalUrl)) {
      throw new Error(`Duplicate canonical URL detected: ${r.canonicalUrl}`);
    }
    seenCanonicals.add(r.canonicalUrl);
  }

  // 3. sitemap.xml invariants (no changefreq/priority, no stale date, exact 1:1 URL & lastmod parity)
  const sitemapText = fs.readFileSync(path.join(distDir, 'sitemap.xml'), 'utf8');
  if (sitemapText.includes('<changefreq>') || sitemapText.includes('<priority>')) {
    throw new Error('dist/sitemap.xml must not include deprecated <changefreq> or <priority> tags');
  }
  if (sitemapText.includes(staleHardcodedDate)) {
    throw new Error(`dist/sitemap.xml must not contain stale hardcoded date ${staleHardcodedDate}`);
  }
  const urlBlocks = [...sitemapText.matchAll(/<url>([\s\S]*?)<\/url>/g)].map((m) => m[1]);
  if (urlBlocks.length !== expectedSitemapUrls.size) {
    throw new Error(
      `dist/sitemap.xml URL count (${urlBlocks.length}) != prerendered routes (${expectedSitemapUrls.size})`
    );
  }
  for (const block of urlBlocks) {
    const loc = block.match(/<loc>([^<]+)<\/loc>/)?.[1];
    const lastmod = block.match(/<lastmod>([^<]+)<\/lastmod>/)?.[1];
    if (!loc || !expectedSitemapUrls.has(loc)) {
      throw new Error(`Unexpected <loc> in dist/sitemap.xml: ${loc}`);
    }
    if (!lastmod || lastmod !== expectedDateByUrl.get(loc)) {
      throw new Error(
        `Mismatched <lastmod> for ${loc}: sitemap=${lastmod}, expected=${expectedDateByUrl.get(loc)}`
      );
    }
  }

  // 4. robots.txt invariants
  const robotsText = fs.readFileSync(path.join(distDir, 'robots.txt'), 'utf8');
  if (!robotsText.includes('Disallow: /api/')) {
    throw new Error('dist/robots.txt must include Disallow: /api/');
  }
  for (const bot of AI_CRAWLER_BOTS) {
    if (!robotsText.includes(`User-agent: ${bot}`)) {
      throw new Error(`dist/robots.txt missing User-agent: ${bot}`);
    }
  }

  // 5. llms.txt & llms-full.txt drift + link resolution invariants
  const expectedUnitCount = Object.keys(catalogs.ja.units).length;
  for (const rel of ['llms.txt', 'llms-full.txt', 'en/llms.txt', 'en/llms-full.txt']) {
    const text = fs.readFileSync(path.join(distDir, rel), 'utf8');
    if (text.includes('{{')) {
      throw new Error(`Uninterpolated count token remains in dist/${rel}`);
    }
    if (/全16単元|計16単元|\b16 units\b/i.test(text)) {
      throw new Error(`Stale 16-unit count detected in dist/${rel}`);
    }
    if (rel === 'llms.txt' && !text.includes(`全${expectedUnitCount}単元`)) {
      throw new Error(`dist/${rel} missing expected unit count 全${expectedUnitCount}単元`);
    }
    if (rel === 'en/llms.txt' && !text.includes(`${expectedUnitCount} units`)) {
      throw new Error(`dist/${rel} missing expected unit count ${expectedUnitCount} units`);
    }
    for (const [, rawHref] of text.matchAll(/\]\((https?:\/\/[^)\s]+)\)/g)) {
      if (!rawHref.startsWith(siteUrl)) continue;
      const pathname = new URL(rawHref).pathname;
      const cleanRel = pathname.replace(/^\/+/, '');
      const candidates = cleanRel
        ? [path.join(distDir, cleanRel), path.join(distDir, cleanRel, 'index.html')]
        : [path.join(distDir, 'index.html')];
      if (!candidates.some((p) => fs.existsSync(p))) {
        throw new Error(`Broken internal link in dist/${rel}: ${rawHref}`);
      }
    }
  }

  // 6. IndexNow verification key file check
  const indexNowBody = fs.readFileSync(path.join(distDir, `${INDEXNOW_KEY}.txt`), 'utf8').trim();
  if (indexNowBody !== INDEXNOW_KEY) {
    throw new Error('dist IndexNow verification file content mismatch');
  }

  // 7. Localized 404 invariants (JA + EN)
  for (const notFoundDesc of notFoundDescriptors) {
    const notFoundHtml = fs.readFileSync(notFoundDesc.outputFile, 'utf8');
    if (!notFoundHtml.includes('content="noindex, nofollow"')) {
      throw new Error(`${notFoundDesc.outputFile} must include meta robots noindex, nofollow`);
    }
    if (!notFoundHtml.includes(`<html lang="${notFoundDesc.locale}">`)) {
      throw new Error(`${notFoundDesc.outputFile} must declare lang="${notFoundDesc.locale}"`);
    }
    if (notFoundHtml.includes('hreflang=')) {
      throw new Error(`${notFoundDesc.outputFile} must not include hreflang alternate links`);
    }
    if (notFoundHtml.includes('property="og:locale:alternate"')) {
      throw new Error(`${notFoundDesc.outputFile} must not include og:locale:alternate`);
    }
    const expected404Img = `${siteUrl}${notFoundDesc.locale === 'en' ? '/og-image-en.png' : '/og-image.png'}`;
    if (!notFoundHtml.includes(`property="og:image" content="${expected404Img}"`)) {
      throw new Error(`${notFoundDesc.outputFile} must use ${expected404Img} as og:image`);
    }
  }

  return allHtmlFiles.length;
}

function buildNotFoundDescriptor(buildRouteSeoData, locale) {
  const isEn = locale === 'en';
  const catalog = catalogs[locale];
  const seo = buildRouteSeoData('not-found', 'all', siteUrl, locale);
  const homeHref = isEn ? '/en' : '/';
  const rootHtml = `
      <header class="site-header border-b border-[var(--border-subtle)] bg-[var(--surface-card)]">
        <div class="mx-auto max-w-7xl px-4 py-3 text-xs app-text-muted">
          <nav aria-label="${isEn ? 'Primary navigation' : '主要ナビゲーション'}"><a href="${homeHref}"><strong>${escapeHtml(catalog.siteName)}</strong></a></nav>
        </div>
      </header>
      <main id="main-content" class="mx-auto max-w-2xl px-4 sm:px-6 py-10 space-y-4">
        <section class="app-surface rounded-2xl p-6 space-y-3">
          <p class="text-xs font-mono-num app-text-muted">404 Not Found</p>
          <h1 class="text-xl sm:text-2xl font-bold">${isEn ? 'Page Not Found' : 'お探しのページが見つかりませんでした'}</h1>
          <p class="text-sm app-text-muted">${escapeHtml(seo.description)}</p>
          <p class="text-sm"><a href="${homeHref}" class="underline font-semibold">${isEn ? 'Return to Portal' : 'ポータル一覧へ戻る'}</a></p>
        </section>
      </main>`;

  return {
    ...seo,
    outputFile: isEn ? path.join(distDir, 'en', '404.html') : path.join(distDir, '404.html'),
    rootHtml,
    useReactSsr: false,
  };
}

// Main execution
const rawTemplateHtml = fs.readFileSync(path.join(distDir, 'index.html'), 'utf8');
const templateHtml = inlineAppStylesheet(rawTemplateHtml);
const routes = buildAllRouteDescriptors(buildRouteSeoData);
const notFoundDescriptors = [
  buildNotFoundDescriptor(buildRouteSeoData, 'ja'),
  buildNotFoundDescriptor(buildRouteSeoData, 'en'),
];

for (const descriptor of routes) {
  const rendered = renderHtmlFromTemplate(templateHtml, descriptor, renderRouteToHtml);
  writeUtf8Lf(descriptor.outputFile, rendered);
}
for (const notFoundDesc of notFoundDescriptors) {
  writeUtf8Lf(
    notFoundDesc.outputFile,
    renderHtmlFromTemplate(templateHtml, notFoundDesc, renderRouteToHtml)
  );
}

writeTrustedRegisterSw();

// Unit Markdown equivalents (JA + EN)
for (const locale of ['ja', 'en']) {
  const catalog = catalogs[locale];
  const mdDir = locale === 'en' ? path.join(distDir, 'en', 'unit') : path.join(distDir, 'unit');
  for (const [unitId, uMeta] of Object.entries(catalog.units)) {
    const md = generateUnitMarkdown(locale, unitId, uMeta);
    writeUtf8Lf(path.join(mdDir, `${unitId}.md`), md);
  }
}

// Crawler & AI agent files in dist/ only (avoid duplicating generated files in public/)
const sitemapXml = generateSitemapXml(routes);
const robotsTxt = generateRobotsTxt();
const llmsTxtJa = generateLlmsTxt('ja');
const llmsFullTxtJa = generateLlmsFullTxt('ja');
const llmsTxtEn = generateLlmsTxt('en');
const llmsFullTxtEn = generateLlmsFullTxt('en');

writeUtf8Lf(path.join(distDir, 'sitemap.xml'), sitemapXml);
writeUtf8Lf(path.join(distDir, 'robots.txt'), robotsTxt);
writeUtf8Lf(path.join(distDir, 'llms.txt'), llmsTxtJa);
writeUtf8Lf(path.join(distDir, 'llms-full.txt'), llmsFullTxtJa);
writeUtf8Lf(path.join(distDir, 'en', 'llms.txt'), llmsTxtEn);
writeUtf8Lf(path.join(distDir, 'en', 'llms-full.txt'), llmsFullTxtEn);

const verifiedHtmlCount = verifyGeneratedOutputs(routes, notFoundDescriptors);
console.log(
  `[prerender-seo] Generated & verified ${routes.length} HTML routes + 2x 404.html (${verifiedHtmlCount} HTML files total, strict CSP & valid JSON-LD), ${Object.keys(catalogs.ja.subjects).length * 2} subjects, ${Object.keys(catalogs.ja.units).length * 2} units + .md guides, sitemap.xml, robots.txt, llms.txt, llms-full.txt, en/llms.txt, en/llms-full.txt for ${siteUrl}`
);

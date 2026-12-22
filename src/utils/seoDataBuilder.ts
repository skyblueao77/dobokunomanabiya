import { getSeoHomeCatalog } from '../data/seoHomeData';
import { getSeoUnitsCatalog } from '../data/seoUnitsData';
import {
  LEARNING_UNITS,
  SUBJECTS,
  getSubjectDescription,
  getSubjectMeta,
  getSubjectName,
  getUnitSubtitle,
  getUnitTags,
  getUnitTitle,
  type SubjectId,
} from '../data/curriculum';
import type { Locale } from './i18n';
import { buildRoutePath, type AppRoute } from './router';
import { buildSeoCatalogCounts, interpolateSeoCounts } from './seoCountTokens';

declare const __APP_LAST_MODIFIED__: string | undefined;

export interface RouteSeoData {
  locale: Locale;
  path: string;
  title: string;
  description: string;
  canonicalUrl: string;
  ogLocale: string;
  ogLocaleAlternate: string;
  ogSiteName: string;
  ogImageUrl: string;
  ogImageAlt: string;
  ogType: 'website' | 'article';
  alternateMarkdownUrl: string;
  alternateUrls: { ja: string; en: string } | null;
  robots: string;
  jsonLd: Record<string, unknown>;
}

const DEFAULT_ROBOTS = 'index, follow, max-image-preview:large, max-snippet:-1';
const SEO_COUNTS = buildSeoCatalogCounts(SUBJECTS, LEARNING_UNITS);

function resolveDefaultLastModified(): string {
  if (
    typeof __APP_LAST_MODIFIED__ === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(__APP_LAST_MODIFIED__)
  ) {
    return __APP_LAST_MODIFIED__;
  }
  return new Date().toISOString().slice(0, 10);
}

function fmt(text: string): string {
  return interpolateSeoCounts(text, SEO_COUNTS);
}

function sumEstimatedMinutes(subject?: SubjectId): number {
  return LEARNING_UNITS.reduce(
    (sum, unit) =>
      !subject || subject === 'all' || unit.subjectId === subject
        ? sum + unit.estimatedMinutes
        : sum,
    0
  );
}

interface FaqItem {
  question: string;
  answer: string;
}

export function getSiteUrl(): string {
  const envSiteUrl = import.meta.env?.VITE_SITE_URL as string | undefined;
  const homeCatalog = getSeoHomeCatalog('ja');
  const base = (envSiteUrl && envSiteUrl.trim()) || homeCatalog.defaultSiteUrl;
  return base.replace(/\/+$/, '');
}

function buildFaqSchema(
  faqId: string,
  faqs: FaqItem[],
  locale: Locale
): Record<string, unknown> {
  return {
    '@type': 'FAQPage',
    '@id': faqId,
    inLanguage: locale,
    mainEntity: faqs.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  };
}

export function buildRouteSeoData(
  route: AppRoute,
  subject: SubjectId,
  siteUrl = getSiteUrl(),
  locale: Locale = 'ja',
  lastModifiedOverride?: string
): RouteSeoData {
  const cleanSiteUrl = siteUrl.replace(/\/+$/, '');
  const resolvedLastModified =
    lastModifiedOverride && /^\d{4}-\d{2}-\d{2}$/.test(lastModifiedOverride)
      ? lastModifiedOverride
      : resolveDefaultLastModified();
  const seoHomeCatalog = getSeoHomeCatalog(locale);
  const seoUnitsCatalog = getSeoUnitsCatalog(locale);
  const ogImageUrl = `${cleanSiteUrl}${seoHomeCatalog.ogImagePath}`;
  const ogLocale = locale === 'en' ? 'en_US' : 'ja_JP';
  const ogLocaleAlternate = locale === 'en' ? 'ja_JP' : 'en_US';
  const ogSiteName = seoHomeCatalog.siteName;
  const ogImageAlt =
    locale === 'en'
      ? 'Doboku no Manabiya — Interactive Civil Engineering & Mathematical Programming Learning Portal'
      : '土木の学び舎 — 土木工学（土質力学・構造力学・水理学）と数理計画のインタラクティブ学習ポータル';
  const homePath = buildRoutePath('home', 'all', '', locale);
  const homeUrl = `${cleanSiteUrl}${homePath}`;
  const homeLabel = locale === 'en' ? 'Home' : 'ホーム';
  const defaultLlmsFullUrl =
    locale === 'en'
      ? `${cleanSiteUrl}/en/llms-full.txt`
      : `${cleanSiteUrl}/llms-full.txt`;

  const providerOrg = {
    '@type': 'Organization',
    '@id': `${cleanSiteUrl}/#organization`,
    name: seoHomeCatalog.siteName,
    url: `${cleanSiteUrl}/`,
    logo: {
      '@type': 'ImageObject',
      url: `${cleanSiteUrl}/icon-512.png`,
    },
    sameAs: [seoHomeCatalog.repositoryUrl],
  };

  if (route === 'not-found') {
    const title =
      locale === 'en'
        ? `Page Not Found (404) | ${seoHomeCatalog.siteName}`
        : `ページが見つかりません（404）｜${seoHomeCatalog.siteName}`;
    const description =
      locale === 'en'
        ? 'The requested page could not be found. Return to the portal to choose a civil engineering or optimization unit.'
        : 'お探しのページが見つかりませんでした。ポータル一覧から学習単元をお選びください。';

    return {
      locale,
      path: locale === 'en' ? '/en/404' : '/404',
      title,
      description,
      canonicalUrl: homeUrl,
      ogLocale,
      ogLocaleAlternate,
      ogSiteName,
      ogImageUrl,
      ogImageAlt,
      ogType: 'website',
      alternateMarkdownUrl: defaultLlmsFullUrl,
      alternateUrls: null,
      robots: 'noindex, nofollow',
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          providerOrg,
          {
            '@type': 'WebPage',
            name: locale === 'en' ? 'Page Not Found (404)' : 'ページが見つかりません（404）',
            inLanguage: locale,
            isPartOf: { '@id': `${cleanSiteUrl}/#website` },
          },
        ],
      },
    };
  }

  const alternateUrls = {
    ja: `${cleanSiteUrl}${buildRoutePath(route, subject, '', 'ja')}`,
    en: `${cleanSiteUrl}${buildRoutePath(route, subject, '', 'en')}`,
  };

  if (route === 'legal' || route === 'reference') {
    const meta = seoUnitsCatalog.routes[route];
    const canonicalUrl = `${cleanSiteUrl}${meta.path}`;
    const crumbName =
      route === 'legal'
        ? locale === 'en'
          ? 'Terms, Disclaimer, Privacy, Ethics & Accessibility'
          : '利用規約・免責事項・プライバシーポリシー・技術者倫理・アクセシビリティ方針'
        : locale === 'en'
          ? 'Formula Cheat Sheet & Unit Converter'
          : '公式チートシート・単位換算';
    const isReference = route === 'reference';
    return {
      locale,
      path: meta.path,
      title: fmt(meta.title),
      description: fmt(meta.description),
      canonicalUrl,
      ogLocale,
      ogLocaleAlternate,
      ogSiteName,
      ogImageUrl,
      ogImageAlt,
      ogType: 'article',
      alternateMarkdownUrl: defaultLlmsFullUrl,
      alternateUrls,
      robots: DEFAULT_ROBOTS,
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          providerOrg,
          {
            '@type': isReference ? ['WebPage', 'LearningResource'] : 'WebPage',
            '@id': canonicalUrl,
            url: canonicalUrl,
            name: meta.h1,
            description: fmt(meta.description),
            inLanguage: locale,
            dateModified: resolvedLastModified,
            isPartOf: { '@id': `${cleanSiteUrl}/#website` },
            keywords: meta.keywords.join(', '),
            ...(isReference
              ? {
                  isAccessibleForFree: true,
                  educationalLevel: meta.educationalLevel,
                  timeRequired: meta.timeRequired,
                  educationalUse: ['self study', 'reference'],
                  audience: {
                    '@type': 'EducationalAudience',
                    educationalRole: 'student',
                  },
                  teaches: meta.learningObjectives,
                  provider: { '@id': `${cleanSiteUrl}/#organization` },
                }
              : {}),
          },
          ...(isReference
            ? [
                {
                  '@type': 'DefinedTermSet',
                  '@id': `${canonicalUrl}#sign-conventions`,
                  name:
                    locale === 'en'
                      ? 'Japanese Civil Engineering Sign Conventions'
                      : '日本の土木工学標準 符号規約集',
                  inLanguage: locale,
                  hasDefinedTerm:
                    locale === 'en'
                      ? [
                          {
                            '@type': 'DefinedTerm',
                            name: 'Soil Mechanics Sign Convention',
                            description: 'Compression positive (+) and tension negative (−), following standard Japanese civil engineering textbooks.',
                          },
                          {
                            '@type': 'DefinedTerm',
                            name: 'Structural Mechanics BMD Convention',
                            description: 'Bending moment diagram (BMD) drawn on the tension side (positive downward); downward vertical deflection is positive.',
                          },
                          {
                            '@type': 'DefinedTerm',
                            name: 'Hydraulics Standard Gravity & Slope',
                            description: 'Standard gravitational acceleration g = 9.80665 m/s² and downward channel bed slope I > 0 positive.',
                          },
                        ]
                      : [
                          {
                            '@type': 'DefinedTerm',
                            name: '土質力学の符号規約（圧縮正）',
                            description: '日本の標準教科書に基づき、圧縮を正（＋）・引張を負（−）と定義します。',
                          },
                          {
                            '@type': 'DefinedTerm',
                            name: '構造力学 BMD の符号規約（下側引張正）',
                            description: '曲げモーメント図 (BMD) は引張側（正値は下側、負値は上側）に描画し、鉛直たわみは下向きを正とします。',
                          },
                          {
                            '@type': 'DefinedTerm',
                            name: '水理学の標準重力加速度・勾配規約',
                            description: '標準重力加速度 g = 9.80665 m/s²、下り勾配 I > 0 を正として計算します。',
                          },
                        ],
                },
              ]
            : []),
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: homeLabel, item: homeUrl },
              {
                '@type': 'ListItem',
                position: 2,
                name: crumbName,
                item: canonicalUrl,
              },
            ],
          },
        ],
      },
    };
  }

  if (route === 'home') {
    if (subject !== 'all') {
      const sKey = subject as Exclude<SubjectId, 'all'>;
      const subjectFallback = getSubjectMeta(sKey);
      const fallbackName = getSubjectName(subjectFallback, locale);
      const fallbackDesc = getSubjectDescription(subjectFallback, locale);
      const catalogSubject = (
        seoHomeCatalog.subjects as Record<
          string,
          | {
              path: string;
              name: string;
              englishName: string;
              title: string;
              description: string;
              h1: string;
              lead: string;
              keywords: string[];
              educationalLevel: string;
              timeRequired: string;
            }
          | undefined
        >
      )[sKey];
      const sMeta = catalogSubject ?? {
        path: buildRoutePath('home', sKey, '', locale),
        name: fallbackName,
        englishName: subjectFallback.englishName,
        title:
          locale === 'en'
            ? `${fallbackName} Units | ${seoHomeCatalog.siteName}`
            : `${fallbackName}の学習単元一覧｜${seoHomeCatalog.siteName}`,
        description:
          locale === 'en'
            ? `Interactive learning units for ${fallbackName}: ${fallbackDesc}`
            : `${subjectFallback.name}（${subjectFallback.englishName}）のインタラクティブ学習単元一覧です。${subjectFallback.description}`,
        h1:
          locale === 'en'
            ? `${fallbackName} | Interactive Learning Units`
            : `${subjectFallback.name}｜インタラクティブ学習単元`,
        lead: fallbackDesc,
        keywords:
          locale === 'en'
            ? [fallbackName, 'Civil Engineering', 'Interactive Simulator']
            : [subjectFallback.name, subjectFallback.englishName, '土木工学'],
        educationalLevel: locale === 'en' ? 'Undergraduate & KOSEN' : '大学・高専',
        timeRequired: 'PT30M',
      };
      const canonicalUrl = `${cleanSiteUrl}${sMeta.path}`;
      const subjectUnits = Object.entries(
        seoUnitsCatalog.units as Record<string, { subjectId: string; shortTitle: string; path: string }>
      ).filter(([, u]) => u.subjectId === sKey);

      return {
        locale,
        path: sMeta.path,
        title: fmt(sMeta.title),
        description: fmt(sMeta.description),
        canonicalUrl,
        ogLocale,
        ogLocaleAlternate,
        ogSiteName,
        ogImageUrl,
        ogImageAlt,
        ogType: 'website',
        alternateMarkdownUrl: defaultLlmsFullUrl,
        alternateUrls,
        robots: DEFAULT_ROBOTS,
        jsonLd: {
          '@context': 'https://schema.org',
          '@graph': [
            providerOrg,
            {
              '@type': 'CollectionPage',
              '@id': canonicalUrl,
              url: canonicalUrl,
              name: sMeta.h1,
              description: fmt(sMeta.description),
              inLanguage: locale,
              dateModified: resolvedLastModified,
              isPartOf: { '@id': `${cleanSiteUrl}/#website` },
              publisher: { '@id': `${cleanSiteUrl}/#organization` },
              keywords: sMeta.keywords.join(', '),
              educationalLevel: sMeta.educationalLevel,
              timeRequired: `PT${sumEstimatedMinutes(sKey)}M`,
              about: {
                '@type': 'Thing',
                name:
                  locale === 'en'
                    ? sMeta.englishName
                    : `${sMeta.name} (${sMeta.englishName})`,
              },
              mainEntity: {
                '@type': 'ItemList',
                itemListElement: subjectUnits.map(([, u], idx) => ({
                  '@type': 'ListItem',
                  position: idx + 1,
                  name: u.shortTitle,
                  url: `${cleanSiteUrl}${u.path}`,
                })),
              },
            },
            {
              '@type': 'Course',
              '@id': `${canonicalUrl}#course`,
              name: locale === 'en' ? sMeta.englishName : `${sMeta.name}（${sMeta.englishName}）`,
              description: fmt(sMeta.description),
              provider: { '@id': `${cleanSiteUrl}/#organization` },
              inLanguage: locale,
              isAccessibleForFree: true,
              educationalLevel: sMeta.educationalLevel,
              timeRequired: `PT${sumEstimatedMinutes(sKey)}M`,
              audience: {
                '@type': 'EducationalAudience',
                educationalRole: 'student',
              },
              hasCourseInstance: {
                '@type': 'CourseInstance',
                courseMode: 'online',
                inLanguage: locale,
              },
            },
            {
              '@type': 'BreadcrumbList',
              itemListElement: [
                { '@type': 'ListItem', position: 1, name: homeLabel, item: homeUrl },
                { '@type': 'ListItem', position: 2, name: sMeta.name, item: canonicalUrl },
              ],
            },
          ],
        },
      };
    }

    const homeMeta = seoHomeCatalog.routes.home;
    const canonicalUrl = homeUrl;
    const allUnits = Object.values(seoUnitsCatalog.units);

    return {
      locale,
      path: homePath,
      title: fmt(homeMeta.title),
      description: fmt(homeMeta.description),
      canonicalUrl,
      ogLocale,
      ogLocaleAlternate,
      ogSiteName,
      ogImageUrl,
      ogImageAlt,
      ogType: 'website',
      alternateMarkdownUrl: defaultLlmsFullUrl,
      alternateUrls,
      robots: DEFAULT_ROBOTS,
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'WebSite',
            '@id': `${cleanSiteUrl}/#website`,
            name: seoHomeCatalog.siteName,
            alternateName: [
              locale === 'en'
                ? `${seoHomeCatalog.siteName} | ${seoHomeCatalog.siteSubtitle}`
                : `${seoHomeCatalog.siteName}｜土木工学・数理計画インタラクティブ学習ポータル`,
            ],
            url: canonicalUrl,
            inLanguage: locale,
            description: fmt(homeMeta.description),
            publisher: { '@id': `${cleanSiteUrl}/#organization` },
          },
          providerOrg,
          {
            '@type': 'WebApplication',
            '@id': `${canonicalUrl}#webapp`,
            name: seoHomeCatalog.siteName,
            url: canonicalUrl,
            image: ogImageUrl,
            description: fmt(homeMeta.description),
            applicationCategory: 'EducationalApplication',
            operatingSystem: 'Web',
            browserRequirements: 'Requires JavaScript',
            inLanguage: locale,
            dateModified: resolvedLastModified,
            timeRequired: `PT${sumEstimatedMinutes()}M`,
            educationalUse: ['self study', 'interactive simulation'],
            audience: {
              '@type': 'EducationalAudience',
              educationalRole: 'student',
            },
            keywords: homeMeta.keywords.join(', '),
            isAccessibleForFree: true,
            publisher: { '@id': `${cleanSiteUrl}/#organization` },
            offers: {
              '@type': 'Offer',
              price: '0',
              priceCurrency: locale === 'en' ? 'USD' : 'JPY',
            },
            about: SUBJECTS.map((s) => ({
              '@type': 'Thing',
              name: locale === 'en' ? s.englishName : `${s.name}（${s.englishName}）`,
            })),
          },
          {
            '@type': 'ItemList',
            '@id': `${canonicalUrl}#unit-list`,
            name:
              locale === 'en'
                ? 'Doboku no Manabiya Learning Units'
                : '土木の学び舎 収録単元一覧',
            numberOfItems: allUnits.length,
            itemListElement: allUnits.map((u, idx) => ({
              '@type': 'ListItem',
              position: idx + 1,
              name: u.shortTitle,
              url: `${cleanSiteUrl}${u.path}`,
            })),
          },
        ],
      },
    };
  }

  // Unit page
  const unitId = route;
  const unitFallback = LEARNING_UNITS.find((u) => u.id === unitId);
  const catalogUnit = (
    seoUnitsCatalog.units as Record<
      string,
      | {
          path: string;
          markdownPath: string;
          subjectId: string;
          title: string;
          shortTitle: string;
          description: string;
          h1: string;
          lead: string;
          keywords: string[];
          educationalLevel: string;
          timeRequired: string;
          learningObjectives: string[];
        }
      | undefined
    >
  )[unitId];
  const fallbackTitle = unitFallback ? getUnitTitle(unitFallback, locale) : unitId;
  const fallbackSubtitle = unitFallback ? getUnitSubtitle(unitFallback, locale) : '';
  const fallbackTags = unitFallback ? [...getUnitTags(unitFallback, locale)] : [];
  const uMeta = catalogUnit ?? {
    path: buildRoutePath(unitId, 'all', '', locale),
    markdownPath: `${locale === 'en' ? '/en' : ''}/unit/${unitId}.md`,
    subjectId: unitFallback?.subjectId ?? 'structural',
    title: `${fallbackTitle} | ${seoHomeCatalog.siteName}`,
    shortTitle: fallbackTitle,
    description: fallbackSubtitle,
    h1: fallbackTitle,
    lead: fallbackSubtitle,
    keywords: fallbackTags,
    educationalLevel: locale === 'en' ? 'Undergraduate & KOSEN' : '大学・高専',
    timeRequired: `PT${unitFallback?.estimatedMinutes ?? 20}M`,
    learningObjectives: [],
  };
  const sMetaFallback = getSubjectMeta(uMeta.subjectId as Exclude<SubjectId, 'all'>);
  const sMeta =
    (
      seoHomeCatalog.subjects as Record<
        string,
        { path: string; name: string; englishName: string } | undefined
      >
    )[uMeta.subjectId] ?? {
      path: buildRoutePath('home', uMeta.subjectId as Exclude<SubjectId, 'all'>, '', locale),
      name: getSubjectName(sMetaFallback, locale),
      englishName: sMetaFallback.englishName,
    };
  const canonicalUrl = `${cleanSiteUrl}${buildRoutePath(unitId, 'all', '', locale)}`;
  const unitFaqs =
    (seoUnitsCatalog.unitFaqs as Record<string, FaqItem[] | undefined>)[unitId] ?? [];

  return {
    locale,
    path: uMeta.path,
    title: fmt(uMeta.title),
    description: fmt(uMeta.description),
    canonicalUrl,
    ogLocale,
    ogLocaleAlternate,
    ogSiteName,
    ogImageUrl,
    ogImageAlt,
    ogType: 'article',
    alternateMarkdownUrl: `${cleanSiteUrl}${uMeta.markdownPath}`,
    alternateUrls,
    robots: DEFAULT_ROBOTS,
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        providerOrg,
        {
          '@type': ['LearningResource', 'Course'],
          '@id': canonicalUrl,
          url: canonicalUrl,
          image: ogImageUrl,
          name: uMeta.shortTitle,
          headline: uMeta.h1,
          description: fmt(uMeta.description),
          inLanguage: locale,
          isAccessibleForFree: true,
          learningResourceType: 'Interactive Simulation',
          educationalLevel: uMeta.educationalLevel,
          educationalUse: ['self study', 'interactive simulation'],
          audience: {
            '@type': 'EducationalAudience',
            educationalRole: 'student',
          },
          timeRequired: uMeta.timeRequired,
          dateModified: resolvedLastModified,
          teaches: uMeta.learningObjectives,
          keywords: uMeta.keywords.join(', '),
          provider: { '@id': `${cleanSiteUrl}/#organization` },
          publisher: { '@id': `${cleanSiteUrl}/#organization` },
          isPartOf: { '@id': `${cleanSiteUrl}/#website` },
          about: [
            {
              '@type': 'Thing',
              name:
                locale === 'en'
                  ? sMeta.englishName
                  : `${sMeta.name} (${sMeta.englishName})`,
            },
            ...uMeta.keywords.slice(0, 5).map((kw) => ({
              '@type': 'DefinedTerm',
              name: kw,
            })),
          ],
          hasCourseInstance: {
            '@type': 'CourseInstance',
            courseMode: 'online',
            inLanguage: locale,
          },
          offers: {
            '@type': 'Offer',
            price: '0',
            priceCurrency: locale === 'en' ? 'USD' : 'JPY',
            category: 'Free',
          },
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: homeLabel, item: homeUrl },
            {
              '@type': 'ListItem',
              position: 2,
              name: sMeta.name,
              item: `${cleanSiteUrl}${sMeta.path}`,
            },
            {
              '@type': 'ListItem',
              position: 3,
              name: uMeta.shortTitle,
              item: canonicalUrl,
            },
          ],
        },
        ...(unitFaqs.length > 0 ? [buildFaqSchema(`${canonicalUrl}#faq`, unitFaqs, locale)] : []),
      ],
    },
  };
}

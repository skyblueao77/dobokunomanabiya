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
import { toTrustedJsonLdScript } from './trustedTypes';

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
  locale: Locale = 'ja'
): RouteSeoData {
  const cleanSiteUrl = siteUrl.replace(/\/+$/, '');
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
      title: meta.title,
      description: meta.description,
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
            description: meta.description,
            inLanguage: locale,
            dateModified: seoHomeCatalog.lastModified,
            isPartOf: { '@id': `${cleanSiteUrl}/#website` },
            keywords: meta.keywords.join(', '),
            ...(isReference
              ? {
                  isAccessibleForFree: true,
                  educationalLevel: meta.educationalLevel,
                  timeRequired: meta.timeRequired,
                  teaches: meta.learningObjectives,
                  provider: { '@id': `${cleanSiteUrl}/#organization` },
                }
              : {}),
          },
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
        title: sMeta.title,
        description: sMeta.description,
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
              description: sMeta.description,
              inLanguage: locale,
              dateModified: seoHomeCatalog.lastModified,
              isPartOf: { '@id': `${cleanSiteUrl}/#website` },
              publisher: { '@id': `${cleanSiteUrl}/#organization` },
              keywords: sMeta.keywords.join(', '),
              educationalLevel: sMeta.educationalLevel,
              timeRequired: sMeta.timeRequired,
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
      title: homeMeta.title,
      description: homeMeta.description,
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
            description: homeMeta.description,
            publisher: { '@id': `${cleanSiteUrl}/#organization` },
          },
          providerOrg,
          {
            '@type': 'WebApplication',
            '@id': `${canonicalUrl}#webapp`,
            name: seoHomeCatalog.siteName,
            url: canonicalUrl,
            image: ogImageUrl,
            description: homeMeta.description,
            applicationCategory: 'EducationalApplication',
            operatingSystem: 'Web',
            browserRequirements: 'Requires JavaScript',
            inLanguage: locale,
            dateModified: seoHomeCatalog.lastModified,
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
          buildFaqSchema(`${canonicalUrl}#faq`, seoHomeCatalog.portalFaqs, locale),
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
    title: uMeta.title,
    description: uMeta.description,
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
          description: uMeta.description,
          inLanguage: locale,
          isAccessibleForFree: true,
          learningResourceType: 'Interactive Simulation',
          educationalLevel: uMeta.educationalLevel,
          timeRequired: uMeta.timeRequired,
          dateModified: seoHomeCatalog.lastModified,
          teaches: uMeta.learningObjectives,
          keywords: uMeta.keywords.join(', '),
          provider: { '@id': `${cleanSiteUrl}/#organization` },
          publisher: { '@id': `${cleanSiteUrl}/#organization` },
          isPartOf: { '@id': `${cleanSiteUrl}/#website` },
          about: {
            '@type': 'Thing',
            name:
              locale === 'en'
                ? sMeta.englishName
                : `${sMeta.name} (${sMeta.englishName})`,
          },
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

function upsertMetaByName(name: string, content: string): void {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[name="${name}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute('name', name);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertMetaByProperty(property: string, content: string): void {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[property="${property}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute('property', property);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertLinkRel(rel: string, href: string, type?: string): void {
  const selector = type
    ? `link[rel="${rel}"][type="${type}"]`
    : `link[rel="${rel}"]:not([type]):not([hreflang])`;
  let el = document.head.querySelector<HTMLLinkElement>(selector);
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', rel);
    if (type) el.setAttribute('type', type);
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

function upsertHreflangLink(hreflang: 'ja' | 'en' | 'x-default', href: string): void {
  const selector = `link[rel="alternate"][hreflang="${hreflang}"]`;
  let el = document.head.querySelector<HTMLLinkElement>(selector);
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', 'alternate');
    el.setAttribute('hreflang', hreflang);
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

function removeHreflangLinks(): void {
  const links = document.head.querySelectorAll('link[rel="alternate"][hreflang]');
  for (const el of links) {
    el.remove();
  }
}

export function applyRouteSeoToDocument(
  route: AppRoute,
  subject: SubjectId,
  locale: Locale = 'ja'
): void {
  if (typeof document === 'undefined') return;
  const seo = buildRouteSeoData(route, subject, getSiteUrl(), locale);

  document.documentElement.lang = locale;
  document.title = seo.title;
  upsertMetaByName('description', seo.description);
  upsertMetaByName('robots', seo.robots);
  upsertMetaByName('application-name', seo.ogSiteName);
  upsertMetaByName('apple-mobile-web-app-title', seo.ogSiteName);
  upsertMetaByProperty('og:type', seo.ogType);
  upsertMetaByProperty('og:locale', seo.ogLocale);
  upsertMetaByProperty('og:locale:alternate', seo.ogLocaleAlternate);
  upsertMetaByProperty('og:site_name', seo.ogSiteName);
  upsertMetaByProperty('og:title', seo.title);
  upsertMetaByProperty('og:description', seo.description);
  upsertMetaByProperty('og:url', seo.canonicalUrl);
  upsertMetaByProperty('og:image', seo.ogImageUrl);
  upsertMetaByProperty('og:image:alt', seo.ogImageAlt);
  upsertMetaByName('twitter:title', seo.title);
  upsertMetaByName('twitter:description', seo.description);
  upsertMetaByName('twitter:image', seo.ogImageUrl);

  upsertLinkRel('canonical', seo.canonicalUrl);
  upsertLinkRel('alternate', seo.alternateMarkdownUrl, 'text/markdown');
  if (seo.alternateUrls) {
    upsertHreflangLink('ja', seo.alternateUrls.ja);
    upsertHreflangLink('en', seo.alternateUrls.en);
    upsertHreflangLink('x-default', seo.alternateUrls.ja);
  } else {
    removeHreflangLinks();
  }

  let ldScript = document.getElementById('route-jsonld') as HTMLScriptElement | null;
  if (!ldScript) {
    ldScript = document.createElement('script');
    ldScript.id = 'route-jsonld';
    ldScript.type = 'application/ld+json';
    document.head.appendChild(ldScript);
  }
  ldScript.textContent = toTrustedJsonLdScript(JSON.stringify(seo.jsonLd));
}

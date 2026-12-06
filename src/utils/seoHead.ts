import seoHomeCatalog from '../data/seoHomeCatalog.json';
import seoUnitsCatalog from '../data/seoUnitsCatalog.json';
import {
  LEARNING_UNITS,
  SUBJECTS,
  getSubjectMeta,
  type SubjectId,
} from '../data/curriculum';
import { buildRoutePath, type AppRoute } from './router';
import { toTrustedJsonLdScript } from './trustedTypes';

export interface RouteSeoData {
  path: string;
  title: string;
  description: string;
  canonicalUrl: string;
  ogImageUrl: string;
  ogType: 'website' | 'article';
  alternateMarkdownUrl: string;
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
  const base = (envSiteUrl && envSiteUrl.trim()) || seoHomeCatalog.defaultSiteUrl;
  return base.replace(/\/+$/, '');
}

function buildFaqSchema(faqId: string, faqs: FaqItem[]): Record<string, unknown> {
  return {
    '@type': 'FAQPage',
    '@id': faqId,
    inLanguage: 'ja',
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
  siteUrl = getSiteUrl()
): RouteSeoData {
  const cleanSiteUrl = siteUrl.replace(/\/+$/, '');
  const ogImageUrl = `${cleanSiteUrl}${seoHomeCatalog.ogImagePath}`;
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
    const canonicalUrl = `${cleanSiteUrl}/`;
    return {
      path: '/404',
      title: `ページが見つかりません（404）｜${seoHomeCatalog.siteName}`,
      description: 'お探しのページが見つかりませんでした。ポータル一覧から学習単元をお選びください。',
      canonicalUrl,
      ogImageUrl,
      ogType: 'website',
      alternateMarkdownUrl: `${cleanSiteUrl}/llms-full.txt`,
      robots: 'noindex, nofollow',
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          providerOrg,
          {
            '@type': 'WebPage',
            name: 'ページが見つかりません（404）',
            inLanguage: 'ja',
            isPartOf: { '@id': `${cleanSiteUrl}/#website` },
          },
        ],
      },
    };
  }

  if (route === 'legal' || route === 'reference') {
    const meta = seoUnitsCatalog.routes[route];
    const canonicalUrl = `${cleanSiteUrl}${meta.path}`;
    const crumbName =
      route === 'legal'
        ? '利用規約・免責事項・プライバシーポリシー・技術者倫理・アクセシビリティ方針'
        : '公式チートシート・単位換算';
    const isReference = route === 'reference';
    return {
      path: meta.path,
      title: meta.title,
      description: meta.description,
      canonicalUrl,
      ogImageUrl,
      ogType: 'article',
      alternateMarkdownUrl: `${cleanSiteUrl}/llms-full.txt`,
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
            inLanguage: 'ja',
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
              { '@type': 'ListItem', position: 1, name: 'ホーム', item: `${cleanSiteUrl}/` },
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
        path: `/subject/${sKey}`,
        name: subjectFallback.name,
        englishName: subjectFallback.englishName,
        title: `${subjectFallback.name}の学習単元一覧｜${seoHomeCatalog.siteName}`,
        description: `${subjectFallback.name}（${subjectFallback.englishName}）のインタラクティブ学習単元一覧です。${subjectFallback.description}`,
        h1: `${subjectFallback.name}｜インタラクティブ学習単元`,
        lead: subjectFallback.description,
        keywords: [subjectFallback.name, subjectFallback.englishName, '土木工学'],
        educationalLevel: '大学・高専',
        timeRequired: 'PT30M',
      };
      const canonicalUrl = `${cleanSiteUrl}${sMeta.path}`;
      const subjectUnits = Object.entries(
        seoUnitsCatalog.units as Record<string, { subjectId: string; shortTitle: string; path: string }>
      ).filter(([, u]) => u.subjectId === sKey);

      return {
        path: sMeta.path,
        title: sMeta.title,
        description: sMeta.description,
        canonicalUrl,
        ogImageUrl,
        ogType: 'website',
        alternateMarkdownUrl: `${cleanSiteUrl}/llms-full.txt`,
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
              inLanguage: 'ja',
              dateModified: seoHomeCatalog.lastModified,
              isPartOf: { '@id': `${cleanSiteUrl}/#website` },
              publisher: { '@id': `${cleanSiteUrl}/#organization` },
              keywords: sMeta.keywords.join(', '),
              educationalLevel: sMeta.educationalLevel,
              timeRequired: sMeta.timeRequired,
              about: { '@type': 'Thing', name: `${sMeta.name} (${sMeta.englishName})` },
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
                { '@type': 'ListItem', position: 1, name: 'ホーム', item: `${cleanSiteUrl}/` },
                { '@type': 'ListItem', position: 2, name: sMeta.name, item: canonicalUrl },
              ],
            },
          ],
        },
      };
    }

    const homeMeta = seoHomeCatalog.routes.home;
    const canonicalUrl = `${cleanSiteUrl}/`;
    const allUnits = Object.values(seoUnitsCatalog.units);

    return {
      path: '/',
      title: homeMeta.title,
      description: homeMeta.description,
      canonicalUrl,
      ogImageUrl,
      ogType: 'website',
      alternateMarkdownUrl: `${cleanSiteUrl}/llms-full.txt`,
      robots: DEFAULT_ROBOTS,
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'WebSite',
            '@id': `${cleanSiteUrl}/#website`,
            name: seoHomeCatalog.siteName,
            alternateName: [`${seoHomeCatalog.siteName}｜土木工学・数理計画インタラクティブ学習ポータル`],
            url: canonicalUrl,
            inLanguage: 'ja',
            description: homeMeta.description,
            publisher: { '@id': `${cleanSiteUrl}/#organization` },
          },
          providerOrg,
          {
            '@type': 'WebApplication',
            '@id': `${cleanSiteUrl}/#webapp`,
            name: seoHomeCatalog.siteName,
            url: canonicalUrl,
            image: ogImageUrl,
            description: homeMeta.description,
            applicationCategory: 'EducationalApplication',
            operatingSystem: 'Web',
            browserRequirements: 'Requires JavaScript',
            inLanguage: 'ja',
            dateModified: seoHomeCatalog.lastModified,
            keywords: homeMeta.keywords.join(', '),
            isAccessibleForFree: true,
            publisher: { '@id': `${cleanSiteUrl}/#organization` },
            offers: {
              '@type': 'Offer',
              price: '0',
              priceCurrency: 'JPY',
            },
            about: SUBJECTS.map((s) => ({
              '@type': 'Thing',
              name: `${s.name}（${s.englishName}）`,
            })),
          },
          {
            '@type': 'ItemList',
            '@id': `${cleanSiteUrl}/#unit-list`,
            name: '土木の学び舎 収録単元一覧',
            numberOfItems: allUnits.length,
            itemListElement: allUnits.map((u, idx) => ({
              '@type': 'ListItem',
              position: idx + 1,
              name: u.shortTitle,
              url: `${cleanSiteUrl}${u.path}`,
            })),
          },
          buildFaqSchema(`${cleanSiteUrl}/#faq`, seoHomeCatalog.portalFaqs),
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
  const uMeta = catalogUnit ?? {
    path: buildRoutePath(unitId),
    markdownPath: `/unit/${unitId}.md`,
    subjectId: unitFallback?.subjectId ?? 'structural',
    title: `${unitFallback?.title ?? unitId}｜${seoHomeCatalog.siteName}`,
    shortTitle: unitFallback?.title ?? unitId,
    description: unitFallback?.subtitle ?? '',
    h1: unitFallback?.title ?? unitId,
    lead: unitFallback?.subtitle ?? '',
    keywords: unitFallback?.tags ?? [],
    educationalLevel: '大学・高専',
    timeRequired: `PT${unitFallback?.estimatedMinutes ?? 20}M`,
    learningObjectives: [],
  };
  const sMetaFallback = getSubjectMeta(uMeta.subjectId as Exclude<SubjectId, 'all'>);
  const sMeta =
    (seoHomeCatalog.subjects as Record<string, { path: string; name: string; englishName: string } | undefined>)[
      uMeta.subjectId
    ] ?? {
      path: `/subject/${uMeta.subjectId}`,
      name: sMetaFallback.name,
      englishName: sMetaFallback.englishName,
    };
  const canonicalUrl = `${cleanSiteUrl}${buildRoutePath(unitId)}`;
  const unitFaqs =
    (seoUnitsCatalog.unitFaqs as Record<string, FaqItem[] | undefined>)[unitId] ?? [];

  return {
    path: uMeta.path,
    title: uMeta.title,
    description: uMeta.description,
    canonicalUrl,
    ogImageUrl,
    ogType: 'article',
    alternateMarkdownUrl: `${cleanSiteUrl}${uMeta.markdownPath}`,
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
          inLanguage: 'ja',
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
            name: `${sMeta.name} (${sMeta.englishName})`,
          },
          hasCourseInstance: {
            '@type': 'CourseInstance',
            courseMode: 'online',
            inLanguage: 'ja',
          },
          offers: {
            '@type': 'Offer',
            price: '0',
            priceCurrency: 'JPY',
            category: 'Free',
          },
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'ホーム', item: `${cleanSiteUrl}/` },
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
        ...(unitFaqs.length > 0 ? [buildFaqSchema(`${canonicalUrl}#faq`, unitFaqs)] : []),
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
    : `link[rel="${rel}"]:not([type])`;
  let el = document.head.querySelector<HTMLLinkElement>(selector);
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', rel);
    if (type) el.setAttribute('type', type);
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

export function applyRouteSeoToDocument(route: AppRoute, subject: SubjectId): void {
  if (typeof document === 'undefined') return;
  const seo = buildRouteSeoData(route, subject);

  document.title = seo.title;
  upsertMetaByName('description', seo.description);
  upsertMetaByName('robots', seo.robots);
  upsertMetaByProperty('og:type', seo.ogType);
  upsertMetaByProperty('og:title', seo.title);
  upsertMetaByProperty('og:description', seo.description);
  upsertMetaByProperty('og:url', seo.canonicalUrl);
  upsertMetaByProperty('og:image', seo.ogImageUrl);
  upsertMetaByName('twitter:title', seo.title);
  upsertMetaByName('twitter:description', seo.description);
  upsertMetaByName('twitter:image', seo.ogImageUrl);

  upsertLinkRel('canonical', seo.canonicalUrl);
  upsertLinkRel('alternate', seo.alternateMarkdownUrl, 'text/markdown');

  let ldScript = document.getElementById('route-jsonld') as HTMLScriptElement | null;
  if (!ldScript) {
    ldScript = document.createElement('script');
    ldScript.id = 'route-jsonld';
    ldScript.type = 'application/ld+json';
    document.head.appendChild(ldScript);
  }
  ldScript.textContent = toTrustedJsonLdScript(JSON.stringify(seo.jsonLd));
}

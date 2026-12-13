import { describe, expect, it } from 'vitest';
import seoHomeCatalog from '../data/seoHomeCatalog.json';
import seoHomeCatalogEn from '../data/seoHomeCatalog.en.json';
import seoUnitsCatalog from '../data/seoUnitsCatalog.json';
import seoUnitsCatalogEn from '../data/seoUnitsCatalog.en.json';
import { LEARNING_UNITS, SUBJECTS, type SubjectId } from '../data/curriculum';
import {
  HISTORY_REPLACE_EVENT,
  buildRoutePath,
  normalizePathname,
  parseLocation,
  replaceHistoryUrl,
  switchLocalePath,
  type AppRoute,
} from './router';
import { buildRouteSeoData } from './seoHead';

describe('HTML5 History API router & legacy hash compatibility', () => {
  it('parses canonical JA and EN History API routes cleanly', () => {
    expect(parseLocation('/', '', '')).toEqual({
      route: 'home',
      subject: 'all',
      search: '',
      locale: 'ja',
      legacyHashRedirectPath: null,
    });

    expect(parseLocation('/en', '', '')).toEqual({
      route: 'home',
      subject: 'all',
      search: '',
      locale: 'en',
      legacyHashRedirectPath: null,
    });

    expect(parseLocation('/en/', '', '')).toEqual({
      route: 'home',
      subject: 'all',
      search: '',
      locale: 'en',
      legacyHashRedirectPath: null,
    });

    expect(parseLocation('/subject/soil', '', '')).toEqual({
      route: 'home',
      subject: 'soil',
      search: '',
      locale: 'ja',
      legacyHashRedirectPath: null,
    });

    expect(parseLocation('/en/subject/soil', '', '')).toEqual({
      route: 'home',
      subject: 'soil',
      search: '',
      locale: 'en',
      legacyHashRedirectPath: null,
    });

    expect(parseLocation('/subject/math-programming/', '', '')).toEqual({
      route: 'home',
      subject: 'math-programming',
      search: '',
      locale: 'ja',
      legacyHashRedirectPath: null,
    });

    expect(parseLocation('/unit/mohr-circle', '?s1=250&eff=1', '')).toEqual({
      route: 'mohr-circle',
      subject: 'soil',
      search: '?s1=250&eff=1',
      locale: 'ja',
      legacyHashRedirectPath: null,
    });

    expect(parseLocation('/en/unit/mohr-circle', '?s1=250&eff=1', '')).toEqual({
      route: 'mohr-circle',
      subject: 'soil',
      search: '?s1=250&eff=1',
      locale: 'en',
      legacyHashRedirectPath: null,
    });

    expect(parseLocation('/legal', '', '')).toEqual({
      route: 'legal',
      subject: 'all',
      search: '',
      locale: 'ja',
      legacyHashRedirectPath: null,
    });

    expect(parseLocation('/en/legal', '', '')).toEqual({
      route: 'legal',
      subject: 'all',
      search: '',
      locale: 'en',
      legacyHashRedirectPath: null,
    });

    expect(parseLocation('/en/reference', '', '')).toEqual({
      route: 'reference',
      subject: 'all',
      search: '',
      locale: 'en',
      legacyHashRedirectPath: null,
    });
  });

  it('redirects legacy #/... and #/en/... hash URLs cleanly to History API paths', () => {
    expect(parseLocation('/', '', '#/unit/mohr-circle?s1=200')).toEqual({
      route: 'mohr-circle',
      subject: 'soil',
      search: '?s1=200',
      locale: 'ja',
      legacyHashRedirectPath: '/unit/mohr-circle?s1=200',
    });

    expect(parseLocation('/', '', '#/en/unit/mohr-circle?s1=200')).toEqual({
      route: 'mohr-circle',
      subject: 'soil',
      search: '?s1=200',
      locale: 'en',
      legacyHashRedirectPath: '/en/unit/mohr-circle?s1=200',
    });

    expect(parseLocation('/', '', '#/subject/math-programming')).toEqual({
      route: 'home',
      subject: 'math-programming',
      search: '',
      locale: 'ja',
      legacyHashRedirectPath: '/subject/math-programming',
    });

    expect(parseLocation('/', '', '#/legal')).toEqual({
      route: 'legal',
      subject: 'all',
      search: '',
      locale: 'ja',
      legacyHashRedirectPath: '/legal',
    });

    expect(parseLocation('/', '', '#/')).toEqual({
      route: 'home',
      subject: 'all',
      search: '',
      locale: 'ja',
      legacyHashRedirectPath: '/',
    });

    expect(parseLocation('/', '', '#/en')).toEqual({
      route: 'home',
      subject: 'all',
      search: '',
      locale: 'en',
      legacyHashRedirectPath: '/en',
    });
  });

  it('preserves active route when clicking in-page anchors such as #main-content or #disclaimer', () => {
    expect(parseLocation('/unit/lp-optimization', '?ch=2', '#main-content')).toEqual({
      route: 'lp-optimization',
      subject: 'math-programming',
      search: '?ch=2',
      locale: 'ja',
      legacyHashRedirectPath: null,
    });

    expect(parseLocation('/en/legal', '', '#disclaimer')).toEqual({
      route: 'legal',
      subject: 'all',
      search: '',
      locale: 'en',
      legacyHashRedirectPath: null,
    });
  });

  it('normalizes pathnames, builds canonical route paths, and switches locale paths cleanly', () => {
    expect(normalizePathname('/unit/beam-sfd-bmd/')).toBe('/unit/beam-sfd-bmd');
    expect(normalizePathname('/en/unit/beam-sfd-bmd/')).toBe('/en/unit/beam-sfd-bmd');
    expect(normalizePathname('//')).toBe('/');

    expect(buildRoutePath('home', 'all')).toBe('/');
    expect(buildRoutePath('home', 'all', '', 'en')).toBe('/en');
    expect(buildRoutePath('home', 'hydraulics')).toBe('/subject/hydraulics');
    expect(buildRoutePath('home', 'hydraulics', '', 'en')).toBe('/en/subject/hydraulics');
    expect(buildRoutePath('lp-optimization', 'all', '?ch=4')).toBe('/unit/lp-optimization?ch=4');
    expect(buildRoutePath('lp-optimization', 'all', '?ch=4', 'en')).toBe(
      '/en/unit/lp-optimization?ch=4'
    );
    expect(buildRoutePath('reference')).toBe('/reference');
    expect(buildRoutePath('reference', 'all', '', 'en')).toBe('/en/reference');
    expect(buildRoutePath('legal')).toBe('/legal');
    expect(buildRoutePath('legal', 'all', '', 'en')).toBe('/en/legal');

    expect(switchLocalePath('home', 'all', '', 'en')).toBe('/en');
    expect(switchLocalePath('home', 'soil', '', 'en')).toBe('/en/subject/soil');
    expect(switchLocalePath('mohr-circle', 'soil', '?s1=240&eff=1', 'en')).toBe(
      '/en/unit/mohr-circle?s1=240&eff=1'
    );
    expect(switchLocalePath('mohr-circle', 'soil', '?s1=240&eff=1', 'ja')).toBe(
      '/unit/mohr-circle?s1=240&eff=1'
    );
    expect(switchLocalePath('not-found', 'all', '', 'en')).toBe('/en');
    expect(switchLocalePath('not-found', 'all', '', 'ja')).toBe('/');

    expect(parseLocation('/reference', '', '')).toEqual({
      route: 'reference',
      subject: 'all',
      search: '',
      locale: 'ja',
      legacyHashRedirectPath: null,
    });
  });

  it('resolves unknown JA and EN paths to not-found with noindex SEO metadata', () => {
    expect(parseLocation('/does-not-exist', '', '')).toEqual({
      route: 'not-found',
      subject: 'all',
      search: '',
      locale: 'ja',
      legacyHashRedirectPath: null,
    });
    expect(parseLocation('/en/does-not-exist', '', '')).toEqual({
      route: 'not-found',
      subject: 'all',
      search: '',
      locale: 'en',
      legacyHashRedirectPath: null,
    });
    expect(parseLocation('/unit/nonexistent-unit', '', '')).toEqual({
      route: 'not-found',
      subject: 'all',
      search: '',
      locale: 'ja',
      legacyHashRedirectPath: null,
    });
    expect(parseLocation('/en/subject/nonexistent-subject', '', '')).toEqual({
      route: 'not-found',
      subject: 'all',
      search: '',
      locale: 'en',
      legacyHashRedirectPath: null,
    });
    const seo404Ja = buildRouteSeoData('not-found', 'all', undefined, 'ja');
    expect(seo404Ja.robots).toBe('noindex, nofollow');
    expect(seo404Ja.title).toContain('404');
    expect(seo404Ja.alternateUrls).toBeNull();

    const seo404En = buildRouteSeoData('not-found', 'all', undefined, 'en');
    expect(seo404En.robots).toBe('noindex, nofollow');
    expect(seo404En.title).toContain('404');
    expect(seo404En.locale).toBe('en');
    expect(seo404En.alternateUrls).toBeNull();
  });

  it('replaceHistoryUrl updates history via replaceState and dispatches CustomEvent without monkey-patching replaceState', () => {
    const prevWindow = (globalThis as { window?: unknown }).window;
    const target = new EventTarget();
    const locationState = { pathname: '/unit/mohr-circle', search: '' };
    const replaceCalls: Array<{ data: unknown; unused: string; url?: string | URL | null }> = [];
    const replaceStateSpy = (data: unknown, unused: string, url?: string | URL | null) => {
      replaceCalls.push({ data, unused, url });
      if (typeof url === 'string') {
        const parsed = new URL(url, 'https://example.com');
        locationState.pathname = parsed.pathname;
        locationState.search = parsed.search;
      }
    };
    const mockWindow = Object.assign(target, {
      location: locationState,
      history: { replaceState: replaceStateSpy },
    });
    Object.defineProperty(globalThis, 'window', {
      value: mockWindow,
      configurable: true,
      writable: true,
    });

    try {
      const events: Array<{ url: string; search: string }> = [];
      mockWindow.addEventListener(HISTORY_REPLACE_EVENT, (ev: Event) => {
        const customEv = ev as CustomEvent<{ url: string; search: string }>;
        events.push(customEv.detail);
      });

      replaceHistoryUrl('/unit/mohr-circle?s1=260&eff=1');

      expect(mockWindow.history.replaceState).toBe(replaceStateSpy);
      expect(replaceCalls).toEqual([
        { data: null, unused: '', url: '/unit/mohr-circle?s1=260&eff=1' },
      ]);
      expect(events).toEqual([
        { url: '/unit/mohr-circle?s1=260&eff=1', search: '?s1=260&eff=1' },
      ]);
    } finally {
      if (prevWindow === undefined) {
        delete (globalThis as { window?: unknown }).window;
      } else {
        Object.defineProperty(globalThis, 'window', {
          value: prevWindow,
          configurable: true,
          writable: true,
        });
      }
    }
  });
});

describe('SEO & AEO metadata / JSON-LD parity (JA & EN)', () => {
  it('generates unique titles, descriptions, valid live canonicals, hreflang, and JSON-LD for all 40 routes', () => {
    const routesPerLocale: Array<{ route: AppRoute; subject: SubjectId }> = [
      { route: 'home', subject: 'all' },
      ...SUBJECTS.map((s) => ({ route: 'home' as const, subject: s.id })),
      ...LEARNING_UNITS.map((u) => ({ route: u.id, subject: u.subjectId })),
      { route: 'reference', subject: 'all' },
      { route: 'legal', subject: 'all' },
    ];

    expect(routesPerLocale).toHaveLength(20);

    const titles = new Set<string>();
    const canonicals = new Set<string>();
    const brokenOrigin = `://${['dobokunomanabiya', 'workers', 'dev'].join('.')}`;

    for (const locale of ['ja', 'en'] as const) {
      for (const item of routesPerLocale) {
        const seo = buildRouteSeoData(item.route, item.subject, undefined, locale);
        expect(seo.locale).toBe(locale);
        expect(seo.title.length).toBeGreaterThan(10);
        expect(seo.description.length).toBeGreaterThan(30);
        expect(seo.canonicalUrl).toMatch(/^https:\/\/dobokunomanabiya\.skyblueao77\.workers\.dev\//);
        expect(seo.canonicalUrl).not.toContain(brokenOrigin);
        expect(seo.alternateUrls).not.toBeNull();
        expect(seo.alternateUrls?.en).toMatch(/\/en(?:\/|$)/);

        titles.add(seo.title);
        canonicals.add(seo.canonicalUrl);

        const graph = seo.jsonLd['@graph'];
        expect(Array.isArray(graph)).toBe(true);
        expect((graph as unknown[]).length).toBeGreaterThanOrEqual(2);
      }
    }

    expect(titles.size).toBe(40);
    expect(canonicals.size).toBe(40);
  });

  it('includes WebSite JSON-LD with alternateName only on the home routes (/ and /en)', () => {
    const homeSeoJa = buildRouteSeoData('home', 'all', undefined, 'ja');
    const homeGraphJa = homeSeoJa.jsonLd['@graph'] as Array<Record<string, unknown>>;
    const homeWebSiteJa = homeGraphJa.find((node) => node['@type'] === 'WebSite');
    expect(homeWebSiteJa).toBeDefined();
    expect(homeWebSiteJa!.name).toBe('土木の学び舎');
    expect(homeWebSiteJa!.alternateName).toEqual([
      '土木の学び舎｜土木工学・数理計画インタラクティブ学習ポータル',
    ]);
    expect(homeWebSiteJa!.url).toBe('https://dobokunomanabiya.skyblueao77.workers.dev/');

    const homeSeoEn = buildRouteSeoData('home', 'all', undefined, 'en');
    const homeGraphEn = homeSeoEn.jsonLd['@graph'] as Array<Record<string, unknown>>;
    const homeWebSiteEn = homeGraphEn.find((node) => node['@type'] === 'WebSite');
    expect(homeWebSiteEn).toBeDefined();
    expect(homeWebSiteEn!.name).toBe('Doboku no Manabiya');
    expect(homeWebSiteEn!.alternateName).toEqual([
      'Doboku no Manabiya | Interactive Civil Engineering & Optimization Portal',
    ]);
    expect(homeWebSiteEn!.url).toBe('https://dobokunomanabiya.skyblueao77.workers.dev/en');

    const subRoutes: Array<{ route: AppRoute; subject: SubjectId }> = [
      ...SUBJECTS.map((s) => ({ route: 'home' as const, subject: s.id })),
      ...LEARNING_UNITS.map((u) => ({ route: u.id, subject: u.subjectId })),
      { route: 'reference', subject: 'all' },
      { route: 'legal', subject: 'all' },
    ];
    for (const locale of ['ja', 'en'] as const) {
      for (const item of subRoutes) {
        const seo = buildRouteSeoData(item.route, item.subject, undefined, locale);
        const graph = seo.jsonLd['@graph'] as Array<Record<string, unknown>>;
        expect(graph.some((node) => node['@type'] === 'WebSite')).toBe(false);
      }
    }
  });

  it('keeps FAQPage JSON-LD 100% identical to visible catalog FAQs in both JA and EN', () => {
    for (const [locale, homeCat, unitsCat] of [
      ['ja', seoHomeCatalog, seoUnitsCatalog],
      ['en', seoHomeCatalogEn, seoUnitsCatalogEn],
    ] as const) {
      const homeSeo = buildRouteSeoData('home', 'all', undefined, locale);
      const homeGraph = homeSeo.jsonLd['@graph'] as Array<Record<string, unknown>>;
      const homeFaq = homeGraph.find((node) => node['@type'] === 'FAQPage');
      expect(homeFaq).toBeDefined();
      const homeQuestions = (homeFaq!.mainEntity as Array<Record<string, unknown>>).map((q) => ({
        question: q.name,
        answer: (q.acceptedAnswer as Record<string, unknown>).text,
      }));
      expect(homeQuestions).toEqual(homeCat.portalFaqs);

      for (const unit of LEARNING_UNITS) {
        const unitSeo = buildRouteSeoData(unit.id, unit.subjectId, undefined, locale);
        const unitGraph = unitSeo.jsonLd['@graph'] as Array<Record<string, unknown>>;
        const faqNode = unitGraph.find((node) => node['@type'] === 'FAQPage');
        expect(faqNode).toBeDefined();
        const unitQuestions = (faqNode!.mainEntity as Array<Record<string, unknown>>).map((q) => ({
          question: q.name,
          answer: (q.acceptedAnswer as Record<string, unknown>).text,
        }));
        expect(unitQuestions).toEqual(unitsCat.unitFaqs[unit.id]);
      }
    }
  });
});

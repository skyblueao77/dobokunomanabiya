import { buildRouteSeoData, getSiteUrl } from './seoDataBuilder';
import type { SubjectId } from '../data/curriculum';
import type { Locale } from './i18n';
import type { AppRoute } from './router';
import { toTrustedJsonLdScript } from './trustedTypes';

export { buildRouteSeoData };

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
  if (seo.ogLocaleAlternate) {
    upsertMetaByProperty('og:locale:alternate', seo.ogLocaleAlternate);
  } else {
    document.head.querySelector('meta[property="og:locale:alternate"]')?.remove();
  }
  upsertMetaByProperty('og:site_name', seo.ogSiteName);
  upsertMetaByProperty('og:title', seo.title);
  upsertMetaByProperty('og:description', seo.description);
  upsertMetaByProperty('og:url', seo.canonicalUrl);
  upsertMetaByProperty('og:image', seo.ogImageUrl);
  upsertMetaByProperty('og:image:type', seo.ogImageType);
  upsertMetaByProperty('og:image:width', String(seo.ogImageWidth));
  upsertMetaByProperty('og:image:height', String(seo.ogImageHeight));
  upsertMetaByProperty('og:image:alt', seo.ogImageAlt);
  upsertMetaByName('twitter:card', seo.twitterCard);
  upsertMetaByName('twitter:title', seo.title);
  upsertMetaByName('twitter:description', seo.description);
  upsertMetaByName('twitter:image', seo.ogImageUrl);
  upsertMetaByName('twitter:image:alt', seo.ogImageAlt);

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

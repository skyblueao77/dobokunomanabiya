import type { Locale } from '../utils/i18n';
import seoHomeCatalogJa from './seoHomeCatalog.json';
import seoHomeCatalogEn from './seoHomeCatalog.en.json';

export type SeoHomeCatalog = typeof seoHomeCatalogJa;

export function getSeoHomeCatalog(locale: Locale): SeoHomeCatalog {
  return (locale === 'en' ? seoHomeCatalogEn : seoHomeCatalogJa) as SeoHomeCatalog;
}

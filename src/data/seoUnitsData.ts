import type { Locale } from '../utils/i18n';
import seoUnitsCatalogJa from './seoUnitsCatalog.json';
import seoUnitsCatalogEn from './seoUnitsCatalog.en.json';

export type SeoUnitsCatalog = typeof seoUnitsCatalogJa;

export function getSeoUnitsCatalog(locale: Locale): SeoUnitsCatalog {
  return (locale === 'en' ? seoUnitsCatalogEn : seoUnitsCatalogJa) as SeoUnitsCatalog;
}

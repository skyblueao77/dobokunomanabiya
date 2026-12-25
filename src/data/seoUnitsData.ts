import type { Locale } from '../utils/i18n';
import seoUnitsCatalogJa from './seoUnitsCatalog.json';
import seoUnitsCatalogEn from './seoUnitsCatalog.en.json';

export type SeoUnitsCatalog = typeof seoUnitsCatalogJa;

export interface SeoKeyFormula {
  name: string;
  formula: string;
  tex?: string;
  meaning: string;
  meaningMath?: string;
}

export function getSeoUnitsCatalog(locale: Locale): SeoUnitsCatalog {
  return (locale === 'en' ? seoUnitsCatalogEn : seoUnitsCatalogJa) as SeoUnitsCatalog;
}

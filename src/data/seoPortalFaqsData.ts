import type { Locale } from '../utils/i18n';
import seoHomeCatalogJa from './seoHomeCatalog.json';
import seoHomeCatalogEn from './seoHomeCatalog.en.json';
import { SUBJECT_CATALOG } from './subjectCatalog';
import { UNIT_METADATA_LIST } from './unitRegistry';
import { buildSeoCatalogCounts } from '../utils/seoCountTokens';
import {
  interpolatePortalFaqs,
  projectPortalFaqs,
  type PortalHomeUiFaq,
} from './seoHomeUiProjection';

const SEO_COUNTS = buildSeoCatalogCounts(SUBJECT_CATALOG, UNIT_METADATA_LIST);

const PORTAL_FAQS_JA: readonly PortalHomeUiFaq[] = interpolatePortalFaqs(
  projectPortalFaqs(seoHomeCatalogJa),
  SEO_COUNTS
);
const PORTAL_FAQS_EN: readonly PortalHomeUiFaq[] = interpolatePortalFaqs(
  projectPortalFaqs(seoHomeCatalogEn),
  SEO_COUNTS
);

/**
 * HelpDialog（遅延ロード）専用の FAQ アクセサ。
 * 本番ビルド時は vite.config.ts の pruneSeoHomeUiPlugin が静的リテラルへ置換し、
 * Entry JS バンドルから FAQ データを分離する。
 */
export function getPortalFaqs(locale: Locale): readonly PortalHomeUiFaq[] {
  return locale === 'en' ? PORTAL_FAQS_EN : PORTAL_FAQS_JA;
}

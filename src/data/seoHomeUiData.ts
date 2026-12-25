import type { Locale } from '../utils/i18n';
import seoHomeCatalogJa from './seoHomeCatalog.json';
import seoHomeCatalogEn from './seoHomeCatalog.en.json';
import { SUBJECT_CATALOG } from './subjectCatalog';
import { UNIT_METADATA_LIST } from './unitRegistry';
import { buildSeoCatalogCounts } from '../utils/seoCountTokens';
import {
  interpolatePortalHomeUi,
  projectPortalHomeUi,
  type PortalHomeUiCatalog,
  type PortalHomeUiSubject,
} from './seoHomeUiProjection';

export type { PortalHomeUiCatalog, PortalHomeUiSubject };

const SEO_COUNTS = buildSeoCatalogCounts(SUBJECT_CATALOG, UNIT_METADATA_LIST);

const PORTAL_HOME_UI_JA: PortalHomeUiCatalog = interpolatePortalHomeUi(
  projectPortalHomeUi(seoHomeCatalogJa),
  SEO_COUNTS
);
const PORTAL_HOME_UI_EN: PortalHomeUiCatalog = interpolatePortalHomeUi(
  projectPortalHomeUi(seoHomeCatalogEn),
  SEO_COUNTS
);

/**
 * PortalHome が描画に使うフィールドだけを返す軽量アクセサ。
 * 本番ビルド時は vite.config.ts の pruneSeoHomeUiPlugin が
 * seoHomeCatalog*.json から不要な SEO メタ・FAQ 等を除去した静的リテラルへ置換する。
 */
export function getPortalHomeUiCatalog(locale: Locale): PortalHomeUiCatalog {
  return locale === 'en' ? PORTAL_HOME_UI_EN : PORTAL_HOME_UI_JA;
}

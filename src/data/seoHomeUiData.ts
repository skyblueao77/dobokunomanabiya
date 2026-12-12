import type { Locale } from '../utils/i18n';
import seoHomeCatalogJa from './seoHomeCatalog.json';
import seoHomeCatalogEn from './seoHomeCatalog.en.json';
import {
  projectPortalHomeUi,
  type PortalHomeUiCatalog,
  type PortalHomeUiFaq,
  type PortalHomeUiFormula,
  type PortalHomeUiSubject,
} from './seoHomeUiProjection';

export type {
  PortalHomeUiCatalog,
  PortalHomeUiFaq,
  PortalHomeUiFormula,
  PortalHomeUiSubject,
};

const PORTAL_HOME_UI_JA: PortalHomeUiCatalog = projectPortalHomeUi(seoHomeCatalogJa);
const PORTAL_HOME_UI_EN: PortalHomeUiCatalog = projectPortalHomeUi(seoHomeCatalogEn);

/**
 * PortalHome が描画に使うフィールドだけを返す軽量アクセサ。
 * 本番ビルド時は vite.config.ts の pruneSeoHomeUiPlugin が
 * seoHomeCatalog*.json から不要な SEO メタ（description/keywords/meaning等）を除去した静的リテラルへ置換する。
 */
export function getPortalHomeUiCatalog(locale: Locale): PortalHomeUiCatalog {
  return locale === 'en' ? PORTAL_HOME_UI_EN : PORTAL_HOME_UI_JA;
}

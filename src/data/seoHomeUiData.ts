import type { Locale } from '../utils/i18n';
import seoHomeCatalogJa from './seoHomeCatalog.json';
import seoHomeCatalogEn from './seoHomeCatalog.en.json';
import { SUBJECT_CATALOG } from './subjectCatalog';
import { UNIT_METADATA_LIST } from './unitRegistry';
import { buildSeoCatalogCounts, interpolateSeoCounts } from '../utils/seoCountTokens';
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

const SEO_COUNTS = buildSeoCatalogCounts(SUBJECT_CATALOG, UNIT_METADATA_LIST);

function resolveUiCounts(ui: PortalHomeUiCatalog): PortalHomeUiCatalog {
  return {
    ...ui,
    home: {
      ...ui.home,
      lead: interpolateSeoCounts(ui.home.lead, SEO_COUNTS),
    },
    subjects: Object.fromEntries(
      Object.entries(ui.subjects).map(([k, v]) => [
        k,
        v ? { ...v, lead: interpolateSeoCounts(v.lead, SEO_COUNTS) } : v,
      ])
    ),
    portalFaqs: ui.portalFaqs.map((faq) => ({
      question: interpolateSeoCounts(faq.question, SEO_COUNTS),
      answer: interpolateSeoCounts(faq.answer, SEO_COUNTS),
    })),
  };
}

const PORTAL_HOME_UI_JA: PortalHomeUiCatalog = resolveUiCounts(
  projectPortalHomeUi(seoHomeCatalogJa)
);
const PORTAL_HOME_UI_EN: PortalHomeUiCatalog = resolveUiCounts(
  projectPortalHomeUi(seoHomeCatalogEn)
);

/**
 * PortalHome が描画に使うフィールドだけを返す軽量アクセサ。
 * 本番ビルド時は vite.config.ts の pruneSeoHomeUiPlugin が
 * seoHomeCatalog*.json から不要な SEO メタ（description/keywords/meaning等）を除去した静的リテラルへ置換する。
 */
export function getPortalHomeUiCatalog(locale: Locale): PortalHomeUiCatalog {
  return locale === 'en' ? PORTAL_HOME_UI_EN : PORTAL_HOME_UI_JA;
}

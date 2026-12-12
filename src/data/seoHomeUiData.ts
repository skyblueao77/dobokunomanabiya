import type { Locale } from '../utils/i18n';
import seoHomeCatalogJa from './seoHomeCatalog.json';
import seoHomeCatalogEn from './seoHomeCatalog.en.json';

export interface PortalHomeUiFormula {
  readonly name: string;
  readonly formula: string;
  readonly tex?: string;
}

export interface PortalHomeUiSubject {
  readonly h1: string;
  readonly lead: string;
  readonly educationalLevel: string;
  readonly keyFormulas: readonly PortalHomeUiFormula[];
}

export interface PortalHomeUiFaq {
  readonly question: string;
  readonly answer: string;
}

export interface PortalHomeUiCatalog {
  readonly siteName: string;
  readonly home: {
    readonly h1: string;
    readonly lead: string;
  };
  readonly subjects: Record<string, PortalHomeUiSubject | undefined>;
  readonly portalFaqs: readonly PortalHomeUiFaq[];
}

function projectPortalHomeUi(raw: typeof seoHomeCatalogJa | typeof seoHomeCatalogEn): PortalHomeUiCatalog {
  const subjects: Record<string, PortalHomeUiSubject> = {};
  for (const [key, subj] of Object.entries(raw.subjects)) {
    subjects[key] = {
      h1: subj.h1,
      lead: subj.lead,
      educationalLevel: subj.educationalLevel,
      keyFormulas: subj.keyFormulas.map((kf) => ({
        name: kf.name,
        formula: kf.formula,
        ...('tex' in kf && typeof kf.tex === 'string' ? { tex: kf.tex } : {}),
      })),
    };
  }

  return {
    siteName: raw.siteName,
    home: {
      h1: raw.routes.home.h1,
      lead: raw.routes.home.lead,
    },
    subjects,
    portalFaqs: raw.portalFaqs.map((faq) => ({
      question: faq.question,
      answer: faq.answer,
    })),
  };
}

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

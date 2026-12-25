import { interpolateSeoCounts, type SeoCatalogCounts } from '../utils/seoCountTokens.ts';

export interface PortalHomeUiSubject {
  readonly h1: string;
  readonly lead: string;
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
}

export interface RawPortalHomeCatalog {
  readonly siteName: string;
  readonly routes: {
    readonly home: {
      readonly h1: string;
      readonly lead: string;
    };
  };
  readonly subjects: Readonly<
    Record<
      string,
      {
        readonly h1: string;
        readonly lead: string;
      }
    >
  >;
  readonly portalFaqs: readonly {
    readonly question: string;
    readonly answer: string;
  }[];
}

export function projectPortalHomeUi(raw: RawPortalHomeCatalog): PortalHomeUiCatalog {
  const subjects: Record<string, PortalHomeUiSubject> = {};
  for (const [key, subj] of Object.entries(raw.subjects)) {
    subjects[key] = {
      h1: subj.h1,
      lead: subj.lead,
    };
  }

  return {
    siteName: raw.siteName,
    home: {
      h1: raw.routes.home.h1,
      lead: raw.routes.home.lead,
    },
    subjects,
  };
}

export function interpolatePortalHomeUi(
  ui: PortalHomeUiCatalog,
  counts: SeoCatalogCounts
): PortalHomeUiCatalog {
  return {
    ...ui,
    home: {
      ...ui.home,
      lead: interpolateSeoCounts(ui.home.lead, counts),
    },
    subjects: Object.fromEntries(
      Object.entries(ui.subjects).map(([k, v]) => [
        k,
        v ? { ...v, lead: interpolateSeoCounts(v.lead, counts) } : v,
      ])
    ),
  };
}

export function projectPortalFaqs(raw: Pick<RawPortalHomeCatalog, 'portalFaqs'>): readonly PortalHomeUiFaq[] {
  return raw.portalFaqs.map((faq) => ({
    question: faq.question,
    answer: faq.answer,
  }));
}

export function interpolatePortalFaqs(
  faqs: readonly PortalHomeUiFaq[],
  counts: SeoCatalogCounts
): readonly PortalHomeUiFaq[] {
  return faqs.map((faq) => ({
    question: interpolateSeoCounts(faq.question, counts),
    answer: interpolateSeoCounts(faq.answer, counts),
  }));
}

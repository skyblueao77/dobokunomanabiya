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
        readonly educationalLevel: string;
        readonly keyFormulas: readonly {
          readonly name: string;
          readonly formula: string;
          readonly tex?: string;
        }[];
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
      educationalLevel: subj.educationalLevel,
      keyFormulas: subj.keyFormulas.map((kf) => ({
        name: kf.name,
        formula: kf.formula,
        ...(typeof kf.tex === 'string' ? { tex: kf.tex } : {}),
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

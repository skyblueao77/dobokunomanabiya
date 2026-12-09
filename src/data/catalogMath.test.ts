import { describe, expect, it } from 'vitest';
import seoHomeCatalog from './seoHomeCatalog.json';
import seoHomeCatalogEn from './seoHomeCatalog.en.json';
import seoUnitsCatalog from './seoUnitsCatalog.json';
import seoUnitsCatalogEn from './seoUnitsCatalog.en.json';
import { splitMathMarkup } from '../utils/mathMarkup';

function collectPlainTextSegments(markup: string): string[] {
  return splitMathMarkup(markup)
    .filter((seg) => seg.type === 'text')
    .map((seg) => seg.value.trim())
    .filter((t) => t.length >= 2);
}

const HAS_JAPANESE_RE = /[\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FFF]/;

describe('catalogMath consistency', () => {
  it('ensures every keyFormula in seoHomeCatalog (JA & EN) has non-empty tex without $ delimiters', () => {
    for (const catalog of [seoHomeCatalog, seoHomeCatalogEn]) {
      for (const kf of catalog.routes.home.keyFormulas) {
        expect(kf.tex?.trim().length).toBeGreaterThan(0);
        expect(kf.tex).not.toContain('$');
      }
      for (const subject of Object.values(catalog.subjects)) {
        for (const kf of subject.keyFormulas) {
          expect(kf.tex?.trim().length).toBeGreaterThan(0);
          expect(kf.tex).not.toContain('$');
          const rich = kf as typeof kf & { meaningMath?: string };
          if (rich.meaningMath) {
            for (const seg of collectPlainTextSegments(rich.meaningMath)) {
              expect(kf.meaning).toContain(seg);
            }
          }
        }
      }
    }
  });

  it('ensures every keyFormula in seoUnitsCatalog (JA & EN) has non-empty tex without $ delimiters', () => {
    for (const catalog of [seoUnitsCatalog, seoUnitsCatalogEn]) {
      for (const unit of Object.values(catalog.units)) {
        for (const kf of unit.keyFormulas) {
          const rich = kf as typeof kf & { tex?: string; meaningMath?: string };
          expect(rich.tex?.trim().length).toBeGreaterThan(0);
          expect(rich.tex).not.toContain('$');
          if (rich.meaningMath) {
            for (const seg of collectPlainTextSegments(rich.meaningMath)) {
              expect(kf.meaning).toContain(seg);
            }
          }
        }
      }
    }
  });

  it('keeps unitFaqsMath text segments aligned with plain unitFaqs (JA & EN)', () => {
    for (const catalog of [seoUnitsCatalog, seoUnitsCatalogEn]) {
      const mathMap = catalog.unitFaqsMath as Record<
        string,
        Array<{ questionMath?: string; answerMath?: string }>
      >;
      for (const [unitId, richList] of Object.entries(mathMap)) {
        const plainList = catalog.unitFaqs[unitId as keyof typeof catalog.unitFaqs];
        expect(plainList).toBeDefined();
        expect(richList).toHaveLength(plainList.length);
        richList.forEach((rich, idx) => {
          if (rich.questionMath) {
            for (const seg of collectPlainTextSegments(rich.questionMath)) {
              expect(plainList[idx].question).toContain(seg);
            }
          }
          if (rich.answerMath) {
            for (const seg of collectPlainTextSegments(rich.answerMath)) {
              expect(plainList[idx].answer).toContain(seg);
            }
          }
        });
      }
    }
  });

  it('maintains 1:1 structural parity between JA and EN SEO catalogs without Japanese text in EN entries', () => {
    expect(Object.keys(seoHomeCatalogEn.routes).sort()).toEqual(
      Object.keys(seoHomeCatalog.routes).sort()
    );
    expect(Object.keys(seoHomeCatalogEn.subjects).sort()).toEqual(
      Object.keys(seoHomeCatalog.subjects).sort()
    );
    expect(seoHomeCatalogEn.routes.home.path).toBe('/en');
    for (const subject of Object.values(seoHomeCatalogEn.subjects)) {
      expect(subject.path.startsWith('/en/subject/')).toBe(true);
      expect(subject.title).not.toMatch(HAS_JAPANESE_RE);
      expect(subject.description).not.toMatch(HAS_JAPANESE_RE);
    }

    expect(Object.keys(seoUnitsCatalogEn.routes).sort()).toEqual(
      Object.keys(seoUnitsCatalog.routes).sort()
    );
    expect(Object.keys(seoUnitsCatalogEn.units).sort()).toEqual(
      Object.keys(seoUnitsCatalog.units).sort()
    );
    expect(Object.keys(seoUnitsCatalogEn.unitFaqs).sort()).toEqual(
      Object.keys(seoUnitsCatalog.unitFaqs).sort()
    );

    for (const [unitId, jaUnit] of Object.entries(seoUnitsCatalog.units)) {
      const enUnit = seoUnitsCatalogEn.units[unitId as keyof typeof seoUnitsCatalogEn.units];
      expect(enUnit.path).toBe(`/en${jaUnit.path}`);
      expect(enUnit.markdownPath).toBe(`/en${jaUnit.markdownPath}`);
      expect(enUnit.subjectId).toBe(jaUnit.subjectId);
      expect(enUnit.keyFormulas).toHaveLength(jaUnit.keyFormulas.length);
      expect(enUnit.learningObjectives).toHaveLength(jaUnit.learningObjectives.length);
      expect(enUnit.title).not.toMatch(HAS_JAPANESE_RE);
      expect(enUnit.description).not.toMatch(HAS_JAPANESE_RE);

      const jaFaqs = seoUnitsCatalog.unitFaqs[unitId as keyof typeof seoUnitsCatalog.unitFaqs];
      const enFaqs = seoUnitsCatalogEn.unitFaqs[unitId as keyof typeof seoUnitsCatalogEn.unitFaqs];
      expect(enFaqs).toHaveLength(jaFaqs.length);
      for (const faq of enFaqs) {
        expect(faq.question).not.toMatch(HAS_JAPANESE_RE);
        expect(faq.answer).not.toMatch(HAS_JAPANESE_RE);
      }
    }
  });
});

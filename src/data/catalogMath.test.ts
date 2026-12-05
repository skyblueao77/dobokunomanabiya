import { describe, expect, it } from 'vitest';
import seoHomeCatalog from './seoHomeCatalog.json';
import seoUnitsCatalog from './seoUnitsCatalog.json';
import { splitMathMarkup } from '../utils/mathMarkup';

function collectPlainTextSegments(markup: string): string[] {
  return splitMathMarkup(markup)
    .filter((seg) => seg.type === 'text')
    .map((seg) => seg.value.trim())
    .filter((t) => t.length >= 2);
}

describe('catalogMath consistency', () => {
  it('ensures every keyFormula in seoHomeCatalog has non-empty tex without $ delimiters', () => {
    for (const kf of seoHomeCatalog.routes.home.keyFormulas) {
      expect(kf.tex?.trim().length).toBeGreaterThan(0);
      expect(kf.tex).not.toContain('$');
    }
    for (const subject of Object.values(seoHomeCatalog.subjects)) {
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
  });

  it('ensures every keyFormula in seoUnitsCatalog has non-empty tex without $ delimiters', () => {
    for (const unit of Object.values(seoUnitsCatalog.units)) {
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
  });

  it('keeps unitFaqsMath text segments aligned with plain unitFaqs', () => {
    const mathMap = seoUnitsCatalog.unitFaqsMath as Record<
      string,
      Array<{ questionMath?: string; answerMath?: string }>
    >;
    for (const [unitId, richList] of Object.entries(mathMap)) {
      const plainList =
        seoUnitsCatalog.unitFaqs[unitId as keyof typeof seoUnitsCatalog.unitFaqs];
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
  });
});

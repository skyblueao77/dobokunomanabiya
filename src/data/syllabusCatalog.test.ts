import { describe, expect, it } from 'vitest';
import { SUBJECT_CATALOG } from './subjectCatalog';
import { UNIT_METADATA_LIST } from './unitRegistry';
import {
  SYLLABUS_ENTRIES,
  getPublishedSyllabusCount,
  numberSyllabusForSubject,
  type SyllabusEntry,
} from './syllabusCatalog';

const JP_RE = /[\u3000-\u303F\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FFF\uFF00-\uFFEF]/;
const LEADING_NUMBER_RE = /^\s*(?:\d+\s*[.．、:]|Step\s*\d+)/i;
const PROHIBITED_SOURCE_RE =
  /大学|学部|工学部|研究室|講義|第\s*\d+\s*回|university|faculty|department\s+of|lecture\s*#?\d+/i;

describe('syllabusCatalog', () => {
  it('matches confirmed 4-subject counts (20 published + 13 planned = 33)', () => {
    expect(SYLLABUS_ENTRIES).toHaveLength(33);
    expect(getPublishedSyllabusCount(SYLLABUS_ENTRIES)).toBe(20);

    const bySubject = Object.fromEntries(
      SUBJECT_CATALOG.map((s) => {
        const items = SYLLABUS_ENTRIES.filter((e) => e.subjectId === s.id);
        return [
          s.id,
          {
            total: items.length,
            published: items.filter((e) => e.status === 'published').length,
            planned: items.filter((e) => e.status === 'planned').length,
          },
        ];
      })
    );

    expect(bySubject).toEqual({
      structural: { total: 9, published: 6, planned: 3 },
      hydraulics: { total: 10, published: 7, planned: 3 },
      soil: { total: 9, published: 5, planned: 4 },
      'math-programming': { total: 5, published: 2, planned: 3 },
    });
  });

  it('keeps published syllabus entries 1-to-1 synchronized with UNIT_METADATA_LIST', () => {
    const publishedEntries = SYLLABUS_ENTRIES.filter((e) => e.status === 'published');
    const publishedUnitIds = publishedEntries.map((e) => e.unitId).sort();
    const registryIds = UNIT_METADATA_LIST.map((u) => u.id).sort();
    expect(publishedUnitIds).toEqual(registryIds);

    for (const entry of SYLLABUS_ENTRIES) {
      if (entry.status === 'planned') {
        expect(entry.unitId).toBeUndefined();
      } else {
        expect(entry.unitId).toBe(entry.id);
      }
    }

    // Course sub-TOC chapter counts match UNIT_METADATA_LIST
    for (const unit of UNIT_METADATA_LIST) {
      const entry = SYLLABUS_ENTRIES.find((e) => e.id === unit.id);
      expect(entry).toBeDefined();
      if (unit.chapterCount > 1) {
        expect(entry!.chapters?.length).toBe(unit.chapterCount);
      }
    }
  });

  it('uses unique semantic IDs and avoids hardcoded chapter numbers or prohibited wording', () => {
    const ids = SYLLABUS_ENTRIES.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);

    for (const entry of SYLLABUS_ENTRIES) {
      expect(entry.id, 'id must be kebab-case without leading numbers').toMatch(/^[a-z][a-z0-9-]*$/);
      expect(entry.id, `id must not start with step/chapter numbers: ${entry.id}`).not.toMatch(
        /^(?:ch|chapter|step)-?\d+/i
      );

      for (const text of [
        entry.titleJa,
        entry.titleEn,
        entry.shortDescJa,
        entry.shortDescEn,
      ]) {
        if (!text) continue;
        expect(LEADING_NUMBER_RE.test(text), `title/desc embeds chapter number: ${text}`).toBe(
          false
        );
        expect(
          PROHIBITED_SOURCE_RE.test(text),
          `prohibited institutional/lecture wording: ${text}`
        ).toBe(false);
      }

      if (entry.status === 'planned') {
        expect(entry.titleJa?.trim().length).toBeGreaterThan(0);
        expect(entry.titleEn?.trim().length).toBeGreaterThan(0);
        expect(entry.shortDescJa?.trim().length).toBeGreaterThan(0);
        expect(entry.shortDescEn?.trim().length).toBeGreaterThan(0);
      }

      for (const enText of [entry.titleEn, entry.shortDescEn]) {
        if (enText) {
          expect(JP_RE.test(enText), `Japanese leaked into EN field: ${enText}`).toBe(false);
        }
      }

      for (const ch of entry.chapters ?? []) {
        expect(LEADING_NUMBER_RE.test(ch.titleJa), `sub-TOC embeds number: ${ch.titleJa}`).toBe(
          false
        );
        expect(LEADING_NUMBER_RE.test(ch.titleEn), `sub-TOC embeds number: ${ch.titleEn}`).toBe(
          false
        );
        expect(JP_RE.test(ch.titleEn), `Japanese leaked into EN sub-TOC: ${ch.titleEn}`).toBe(false);
        expect(PROHIBITED_SOURCE_RE.test(ch.titleJa)).toBe(false);
        expect(PROHIBITED_SOURCE_RE.test(ch.titleEn)).toBe(false);
      }
    }
  });

  it('dynamically renumbers when inserting mid-list or reordering without mutating IDs', () => {
    const base = SYLLABUS_ENTRIES.filter((e) => e.subjectId === 'structural');
    const inserted: SyllabusEntry = {
      id: 'inserted-bridge-topic',
      subjectId: 'structural',
      status: 'planned',
      order: 25,
      titleJa: '合成ばり基礎',
      titleEn: 'Composite Beam Basics',
      shortDescJa: '弾性係数比・換算断面',
      shortDescEn: 'Modular ratio and transformed section',
    };

    const withInserted = [...base, inserted];
    const numbered = numberSyllabusForSubject(withInserted, 'structural');
    expect(numbered.map((item) => item.chapterNumber)).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8, 9, 10,
    ]);
    expect(numbered[2].entry.id).toBe('inserted-bridge-topic');
    expect(numbered[3].entry.id).toBe('section-properties-beam-stress');
    expect(numbered[0].entry.id).toBe('beam-sfd-bmd');
    expect(numbered[1].entry.id).toBe('cantilever-beam');

    // Moving an existing planned item earlier renumbers cleanly while preserving IDs
    const reordered = base.map((e) =>
      e.id === 'column-buckling-stability' ? { ...e, order: 5 } : e
    );
    const numberedReordered = numberSyllabusForSubject(reordered, 'structural');
    expect(numberedReordered[0].entry.id).toBe('column-buckling-stability');
    expect(numberedReordered[0].chapterNumber).toBe(1);
    expect(numberedReordered[1].entry.id).toBe('beam-sfd-bmd');
    expect(numberedReordered[1].chapterNumber).toBe(2);
    expect(numberedReordered.map((n) => n.chapterNumber)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
  });

  it('promotes a planned entry to published cleanly via status switch and unitId', () => {
    const promoted: SyllabusEntry[] = [
      {
        id: 'section-properties-beam-stress',
        subjectId: 'structural',
        status: 'published',
        order: 10,
        unitId: 'beam-sfd-bmd',
      },
    ];
    const items = numberSyllabusForSubject(
      promoted,
      'structural',
      () => ({ title: 'Resolved Unit Title', description: 'Resolved summary' }),
      'en'
    );
    expect(items).toHaveLength(1);
    expect(items[0].isPublished).toBe(true);
    expect(items[0].chapterNumber).toBe(1);
    expect(items[0].title).toBe('Resolved Unit Title');
    expect(items[0].description).toBe('Resolved summary');
  });
});

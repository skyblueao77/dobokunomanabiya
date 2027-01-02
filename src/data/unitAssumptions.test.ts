import { describe, expect, it } from 'vitest';
import { UNIT_METADATA_LIST } from './unitRegistry';
import { UNIT_ASSUMPTIONS } from './unitAssumptions';

// Same Japanese character range checked by e2e/auditHelpers.ts scanPageForJapaneseLeaks
const JP_RE = /[\u3000-\u303F\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FFF\uFF00-\uFFEF]/;
// Forbidden ASCII prime after effective-stress symbols (must use Unicode prime ′)
const ASCII_PRIME_SYMBOL_RE = /[σpcCφτ]'/;
// Forbidden script notation caught by e2e/auditHelpers.ts scanNotationViolations
const UNIT_SUPER_RE = /(?:m|mm|cm|km|s|N|kN|tf|kgf|Pa|kPa|MPa)[²³⁴]/g;
const UNICODE_SCRIPT_RE =
  /[\u2080-\u209C\u1D62-\u1D6A\u2C7C\u2070-\u207F\u00B9\u00B2\u00B3\u1D40]/;
const ASCII_SCRIPT_RE = /[_^]/;
// Prohibited university/faculty/lecture references in JA or EN
const PROHIBITED_SOURCE_RE =
  /大学|学部|工学部|研究室|講義|第\s*\d+\s*回|university|faculty|department\s+of|lecture\s*#?\d+/i;

describe('UNIT_ASSUMPTIONS catalog', () => {
  it('covers all 20 units in UNIT_METADATA_LIST with no missing or extra entries', () => {
    const expectedIds = UNIT_METADATA_LIST.map((u) => u.id).sort();
    const actualIds = Object.keys(UNIT_ASSUMPTIONS).sort();
    expect(actualIds).toEqual(expectedIds);
    expect(actualIds.length).toBe(20);
  });

  it('provides concise, non-empty bilingual assumptions & limitations for every unit', () => {
    for (const meta of UNIT_METADATA_LIST) {
      const spec = UNIT_ASSUMPTIONS[meta.id];
      for (const locale of ['ja', 'en'] as const) {
        const entry = spec[locale];
        expect(entry.convention.trim().length, `${meta.id}.${locale}.convention`).toBeGreaterThan(0);
        expect(
          entry.assumptions.length,
          `${meta.id}.${locale}.assumptions count`
        ).toBeGreaterThanOrEqual(2);
        expect(
          entry.assumptions.length,
          `${meta.id}.${locale}.assumptions count`
        ).toBeLessThanOrEqual(5);
        expect(
          entry.limitations.length,
          `${meta.id}.${locale}.limitations count`
        ).toBeGreaterThanOrEqual(2);
        expect(
          entry.limitations.length,
          `${meta.id}.${locale}.limitations count`
        ).toBeLessThanOrEqual(5);

        const textsToCheck = [
          entry.convention,
          ...entry.assumptions,
          ...entry.limitations,
          ...(entry.pitfallTip ? [entry.pitfallTip] : []),
        ];
        for (const text of textsToCheck) {
          expect(text.trim().length, `${meta.id}.${locale} non-empty`).toBeGreaterThan(0);
          expect(
            ASCII_PRIME_SYMBOL_RE.test(text),
            `${meta.id}.${locale} must use Unicode prime ′ instead of ASCII ': ${text}`
          ).toBe(false);
          expect(
            PROHIBITED_SOURCE_RE.test(text),
            `${meta.id}.${locale} contains prohibited institutional/lecture wording: ${text}`
          ).toBe(false);

          const stripped = text.replace(UNIT_SUPER_RE, '');
          expect(
            UNICODE_SCRIPT_RE.test(stripped) || ASCII_SCRIPT_RE.test(stripped),
            `${meta.id}.${locale} violates DOM notation rules: ${text}`
          ).toBe(false);

          if (locale === 'en') {
            expect(
              JP_RE.test(text),
              `${meta.id}.en contains Japanese characters: ${text}`
            ).toBe(false);
          }
        }
      }
    }
  });

  it('includes bilingual TA-style pitfallTip for all 20 units without CTA boilerplate', () => {
    const countPairs = new Set<string>();
    for (const meta of UNIT_METADATA_LIST) {
      const ja = UNIT_ASSUMPTIONS[meta.id].ja;
      const en = UNIT_ASSUMPTIONS[meta.id].en;
      expect(ja.pitfallTip.trim().length, `${meta.id}.ja.pitfallTip`).toBeGreaterThan(0);
      expect(en.pitfallTip.trim().length, `${meta.id}.en.pitfallTip`).toBeGreaterThan(0);
      expect(ja.pitfallTip, `${meta.id}.ja.pitfallTip should avoid CTA`).not.toMatch(/してみてください|てみてください/);
      countPairs.add(`${ja.assumptions.length}:${ja.limitations.length}`);
    }
    expect(countPairs.size).toBeGreaterThanOrEqual(4);
  });

  it('matches required civil engineering sign and constant conventions', () => {
    for (const id of [
      'mohr-circle',
      'rankine-earth-pressure',
      'soil-strain-shear',
      'geomechanics-continuum',
      'soil-consolidation',
    ] as const) {
      expect(UNIT_ASSUMPTIONS[id].ja.convention).toContain('圧縮正');
      expect(UNIT_ASSUMPTIONS[id].en.convention).toContain('Compression (+)');
    }

    for (const id of [
      'beam-sfd-bmd',
      'cantilever-beam',
      'structural-energy-influence',
      'indeterminate-structures',
    ] as const) {
      expect(UNIT_ASSUMPTIONS[id].ja.convention).toContain('下側引張正');
      expect(UNIT_ASSUMPTIONS[id].en.convention).toContain('Tension-Side (+)');
    }

    for (const id of [
      'bernoulli-momentum',
      'fluid-equations-laminar',
      'turbulence-pipe-loss',
      'open-channel-flow',
      'compound-channel-roughness',
      'specific-energy-jump',
      'gradually-varied-flow',
    ] as const) {
      const jaJoined = [
        UNIT_ASSUMPTIONS[id].ja.convention,
        ...UNIT_ASSUMPTIONS[id].ja.assumptions,
      ].join(' ');
      const enJoined = [
        UNIT_ASSUMPTIONS[id].en.convention,
        ...UNIT_ASSUMPTIONS[id].en.assumptions,
      ].join(' ');
      expect(jaJoined).toContain('9.80665 m/s²');
      expect(enJoined).toContain('9.80665 m/s²');
    }

    for (const id of [
      'open-channel-flow',
      'compound-channel-roughness',
      'gradually-varied-flow',
    ] as const) {
      expect(UNIT_ASSUMPTIONS[id].ja.convention).toContain('I > 0');
      expect(UNIT_ASSUMPTIONS[id].en.convention).toContain('I > 0');
    }
  });
});

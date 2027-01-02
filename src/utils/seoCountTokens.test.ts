import { describe, expect, it } from 'vitest';
import { buildSeoCatalogCounts, interpolateSeoCounts } from './seoCountTokens';

describe('seoCountTokens', () => {
  it('computes subject, unit, and exercise totals from unit registry descriptors', () => {
    const counts = buildSeoCatalogCounts(
      [{ id: 'structural' }, { id: 'hydraulics' }, { id: 'soil' }],
      [
        { subjectId: 'structural', exerciseIds: ['s1', 's2', 's3'] },
        { subjectId: 'structural', exerciseCount: 4 },
        { subjectId: 'hydraulics', exerciseCount: 5 },
      ]
    );
    expect(counts).toEqual({
      subjectCount: 3,
      unitCount: 3,
      exerciseCount: 12,
      subjectUnitCounts: {
        structural: 2,
        hydraulics: 1,
        soil: 0,
      },
    });
  });

  it('interpolates all catalog count placeholders and falls back to 0 for unknown subjects', () => {
    const counts = buildSeoCatalogCounts(
      [{ id: 'structural' }, { id: 'soil' }],
      [
        { subjectId: 'structural', exerciseCount: 8 },
        { subjectId: 'soil', exerciseCount: 12 },
      ]
    );
    const output = interpolateSeoCounts(
      '{{SUBJECT_COUNT}} subjects / {{UNIT_COUNT}} units / {{EXERCISE_COUNT}} ex / S={{SUBJECT_UNITS:structural}} / X={{SUBJECT_UNITS:unknown}}',
      counts
    );
    expect(output).toBe('2 subjects / 2 units / 20 ex / S=1 / X=0');
  });
});

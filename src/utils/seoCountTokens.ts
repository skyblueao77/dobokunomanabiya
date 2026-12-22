export interface SeoCatalogCounts {
  readonly subjectCount: number;
  readonly unitCount: number;
  readonly exerciseCount: number;
  readonly subjectUnitCounts: Readonly<Record<string, number>>;
}

export function buildSeoCatalogCounts(
  subjects: ReadonlyArray<{ readonly id: string }>,
  units: ReadonlyArray<{ readonly subjectId: string; readonly exerciseIds?: readonly string[]; readonly exerciseCount?: number }>
): SeoCatalogCounts {
  const subjectUnitCounts: Record<string, number> = {};
  let exerciseCount = 0;
  for (const subject of subjects) {
    subjectUnitCounts[subject.id] = 0;
  }
  for (const unit of units) {
    subjectUnitCounts[unit.subjectId] = (subjectUnitCounts[unit.subjectId] ?? 0) + 1;
    exerciseCount +=
      typeof unit.exerciseCount === 'number'
        ? unit.exerciseCount
        : (unit.exerciseIds?.length ?? 0);
  }
  return {
    subjectCount: subjects.length,
    unitCount: units.length,
    exerciseCount,
    subjectUnitCounts,
  };
}

export function interpolateSeoCounts(text: string, counts: SeoCatalogCounts): string {
  return text
    .replace(/\{\{UNIT_COUNT\}\}/g, String(counts.unitCount))
    .replace(/\{\{SUBJECT_COUNT\}\}/g, String(counts.subjectCount))
    .replace(/\{\{EXERCISE_COUNT\}\}/g, String(counts.exerciseCount))
    .replace(/\{\{SUBJECT_UNITS:([a-z0-9-]+)\}\}/g, (_match, subjectId: string) =>
      String(counts.subjectUnitCounts[subjectId] ?? 0)
    );
}

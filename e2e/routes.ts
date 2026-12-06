import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const homeCatalog = JSON.parse(
  fs.readFileSync(path.resolve(currentDir, '../src/data/seoHomeCatalog.json'), 'utf8')
) as { subjects: Record<string, { path: string }> };
const unitsCatalog = JSON.parse(
  fs.readFileSync(path.resolve(currentDir, '../src/data/seoUnitsCatalog.json'), 'utf8')
) as { units: Record<string, { path: string }> };

export const SUBJECT_ROUTES = Object.values(homeCatalog.subjects).map((s) => s.path);
export const UNIT_ROUTES = Object.values(unitsCatalog.units).map((u) => u.path);

export const CORE_ROUTES: readonly string[] = [
  '/',
  ...SUBJECT_ROUTES,
  ...UNIT_ROUTES,
  '/reference',
  '/legal',
];

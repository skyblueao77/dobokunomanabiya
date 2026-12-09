import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const homeCatalogJa = JSON.parse(
  fs.readFileSync(path.resolve(currentDir, '../src/data/seoHomeCatalog.json'), 'utf8')
) as { subjects: Record<string, { path: string }> };
const unitsCatalogJa = JSON.parse(
  fs.readFileSync(path.resolve(currentDir, '../src/data/seoUnitsCatalog.json'), 'utf8')
) as { units: Record<string, { path: string }> };

const homeCatalogEn = JSON.parse(
  fs.readFileSync(path.resolve(currentDir, '../src/data/seoHomeCatalog.en.json'), 'utf8')
) as { subjects: Record<string, { path: string }> };
const unitsCatalogEn = JSON.parse(
  fs.readFileSync(path.resolve(currentDir, '../src/data/seoUnitsCatalog.en.json'), 'utf8')
) as { units: Record<string, { path: string }> };

export const SUBJECT_ROUTES = Object.values(homeCatalogJa.subjects).map((s) => s.path);
export const UNIT_ROUTES = Object.values(unitsCatalogJa.units).map((u) => u.path);
export const JA_CORE_ROUTES: readonly string[] = [
  '/',
  ...SUBJECT_ROUTES,
  ...UNIT_ROUTES,
  '/reference',
  '/legal',
];

export const EN_SUBJECT_ROUTES = Object.values(homeCatalogEn.subjects).map((s) => s.path);
export const EN_UNIT_ROUTES = Object.values(unitsCatalogEn.units).map((u) => u.path);
export const EN_CORE_ROUTES: readonly string[] = [
  '/en',
  ...EN_SUBJECT_ROUTES,
  ...EN_UNIT_ROUTES,
  '/en/reference',
  '/en/legal',
];

export const ALL_UNIT_ROUTES: readonly string[] = [...UNIT_ROUTES, ...EN_UNIT_ROUTES];
export const CORE_ROUTES: readonly string[] = [...JA_CORE_ROUTES, ...EN_CORE_ROUTES];

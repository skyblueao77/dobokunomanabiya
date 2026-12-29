import type { Locale } from './i18n';

export type ExerciseDifficulty = 'basic' | 'standard' | 'exam';

export type ExerciseIntentTag =
  | 'definition'
  | 'calculation'
  | 'inverse-design'
  | 'sign-boundary'
  | 'concept'
  | 'combined-application';

export interface Exercise {
  id: string;
  title: string;
  category: string;
  difficulty?: ExerciseDifficulty;
  intentTag?: ExerciseIntentTag;
  isGenerated?: boolean;
  statement: string;
  mathContext?: string;
  kind: 'numeric' | 'choice';
  // kind === 'numeric'
  expectedValue?: number;
  tolerance?: number;
  unit?: string;
  inputHint?: string;
  // kind === 'choice'
  choices?: { id: string; label: string }[];
  correctChoiceId?: string;
  // Common
  hint: string;
  steps: { label: string; math: string }[];
  answerSummary: string;
  onApplyPreset?: () => void;
}

export function formatExerciseDifficulty(
  difficulty: ExerciseDifficulty,
  locale: Locale
): string {
  switch (difficulty) {
    case 'basic':
      return locale === 'en' ? 'Basic' : '基礎';
    case 'standard':
      return locale === 'en' ? 'Standard' : '標準';
    case 'exam':
      return locale === 'en' ? 'Exam' : '試験応用';
  }
}

export function formatExerciseIntentTag(
  tag: ExerciseIntentTag,
  locale: Locale
): string {
  switch (tag) {
    case 'definition':
      return locale === 'en' ? 'Definition' : '定義確認';
    case 'calculation':
      return locale === 'en' ? 'Calculation' : '数値計算';
    case 'inverse-design':
      return locale === 'en' ? 'Inverse Design' : '逆算・設計';
    case 'sign-boundary':
      return locale === 'en' ? 'Sign & Boundary' : '符号・境界';
    case 'concept':
      return locale === 'en' ? 'Concept' : '概念理解';
    case 'combined-application':
      return locale === 'en' ? 'Applied' : '複合応用';
  }
}

/**
 * Normalize full-width digits, full-width / Unicode minus signs, full-width dots,
 * thousands-grouping commas, and leading/trailing whitespace into ASCII numeric syntax.
 */
export function normalizeNumericInput(raw: string): string {
  let s = raw.replace(/^[\s\u3000\u00A0]+|[\s\u3000\u00A0]+$/g, '');
  if (!s) return '';

  s = s
    .replace(/[\uFF10-\uFF19]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xfee0))
    .replace(/[\u2212\u30FC\uFF0D\u2013\u2014\uFF70]/g, '-')
    .replace(/\uFF0B/g, '+')
    .replace(/[\uFF0E\u3002]/g, '.')
    .replace(/[\uFF45\uFF25]/g, 'e')
    .replace(/^([+-])[\s\u3000\u00A0]+/, '$1')
    .replace(/(\d)[,，](?=\d{3}(?:\D|$))/g, '$1');

  return s;
}

const STRICT_NUMERIC_RE = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i;

export function parseNormalizedNumber(raw: string): number | null {
  const normalized = normalizeNumericInput(raw);
  if (!normalized || !STRICT_NUMERIC_RE.test(normalized)) {
    return null;
  }
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : null;
}

const SAFE_EX_ID_RE = /^[a-z0-9-]{1,48}$/;
const SAFE_GEN_ID_RE = /^[a-z0-9-]{1,40}$/;
const SAFE_INT_RE = /^[+-]?\d+$/;

export const MAX_EXERCISE_SEED = 2_147_483_647;

export function parseSafeExerciseIdParam(raw: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  return SAFE_EX_ID_RE.test(trimmed) ? trimmed : null;
}

export function parseSafeSeedParam(raw: string | null): number | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!SAFE_INT_RE.test(trimmed)) return null;
  const parsed = Number(trimmed);
  if (Number.isNaN(parsed)) return null;
  if (!Number.isFinite(parsed)) {
    return trimmed.startsWith('-') ? 1 : MAX_EXERCISE_SEED;
  }
  return Math.max(1, Math.min(MAX_EXERCISE_SEED, Math.trunc(parsed)));
}

export function parseSafeGenIdParam(raw: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  return SAFE_GEN_ID_RE.test(trimmed) ? trimmed : null;
}

function readExistingSearchParams(currentSearch?: string): URLSearchParams {
  if (currentSearch !== undefined) {
    return new URLSearchParams(currentSearch);
  }
  if (typeof window !== 'undefined') {
    return new URLSearchParams(window.location.search);
  }
  return new URLSearchParams();
}

export type SafeUnitTabParam = 'sim' | 'notes' | 'exercise';

export function parseSafeTabParam(raw: string | null): SafeUnitTabParam | null {
  if (!raw) return null;
  const trimmed = raw.trim().toLowerCase();
  if (trimmed === 'sim' || trimmed === 'notes' || trimmed === 'exercise') {
    return trimmed;
  }
  return null;
}

export function buildUrlWithPreservedParams(
  unitPath: string,
  ownParams: URLSearchParams | null,
  currentSearch?: string
): string {
  const merged = new URLSearchParams(ownParams ? ownParams.toString() : '');
  const existing = readExistingSearchParams(currentSearch);

  if (!merged.has('ex')) {
    const ex = parseSafeExerciseIdParam(existing.get('ex'));
    if (ex) merged.set('ex', ex);
  }
  if (!merged.has('gen')) {
    const gen = parseSafeGenIdParam(existing.get('gen'));
    if (gen) merged.set('gen', gen);
  }
  if (!merged.has('seed')) {
    const seed = parseSafeSeedParam(existing.get('seed'));
    if (seed !== null) merged.set('seed', String(seed));
  }
  if (!merged.has('tab')) {
    const tab = parseSafeTabParam(existing.get('tab'));
    if (tab && tab !== 'sim') merged.set('tab', tab);
  }

  const qs = merged.toString();
  return qs ? `${unitPath}?${qs}` : unitPath;
}

export function buildExerciseDeepLink(
  exerciseId: string,
  extraParams?: Record<string, string>,
  baseUrl?: string
): string {
  const target =
    baseUrl ??
    (typeof window !== 'undefined' ? window.location.href : 'https://dobokunomanabiya.skyblueao77.workers.dev/');
  const url = new URL(target);
  const safeId = parseSafeExerciseIdParam(exerciseId);
  url.searchParams.delete('gen');
  url.searchParams.delete('seed');
  if (safeId) {
    url.searchParams.set('ex', safeId);
  } else {
    url.searchParams.delete('ex');
  }
  if (extraParams) {
    for (const [k, v] of Object.entries(extraParams)) {
      if (k === 'ex') {
        const validEx = parseSafeExerciseIdParam(v);
        if (validEx) url.searchParams.set('ex', validEx);
      } else if (k === 'gen') {
        const validGen = parseSafeGenIdParam(v);
        if (validGen) url.searchParams.set('gen', validGen);
      } else if (k === 'seed') {
        const validSeed = parseSafeSeedParam(v);
        if (validSeed !== null) url.searchParams.set('seed', String(validSeed));
      } else if (/^[a-zA-Z0-9_-]{1,24}$/.test(k) && v.length <= 64) {
        url.searchParams.set(k, v);
      }
    }
  }
  return url.toString();
}

export function buildParametricDeepLink(
  genId: string,
  seed: number,
  baseUrl?: string
): string {
  const target =
    baseUrl ??
    (typeof window !== 'undefined' ? window.location.href : 'https://dobokunomanabiya.skyblueao77.workers.dev/');
  const url = new URL(target);
  url.searchParams.delete('ex');
  const safeGen = parseSafeGenIdParam(genId);
  if (safeGen) {
    url.searchParams.set('gen', safeGen);
  }
  const safeSeed = parseSafeSeedParam(String(Math.trunc(seed))) ?? 1;
  url.searchParams.set('seed', String(safeSeed));
  return url.toString();
}

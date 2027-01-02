import type React from 'react';
import { LEARNING_UNITS, SUBJECTS, type SubjectId, type UnitId } from '../data/curriculum';
import type { Locale } from './i18n';

export type AppRoute = 'home' | 'legal' | 'reference' | 'not-found' | UnitId;

export interface ParsedLocation {
  route: AppRoute;
  subject: SubjectId;
  search: string;
  locale: Locale;
  legacyHashRedirectPath: string | null;
}

export function normalizePathname(pathname: string): string {
  if (!pathname) return '/';
  const collapsed = pathname.replace(/\/+/g, '/');
  if (collapsed.length > 1 && collapsed.endsWith('/')) {
    return collapsed.slice(0, -1);
  }
  return collapsed;
}

export function buildRoutePath(
  route: AppRoute,
  subject: SubjectId = 'all',
  search = '',
  locale: Locale = 'ja'
): string {
  const normalizedSearch = search
    ? search.startsWith('?')
      ? search
      : `?${search}`
    : '';
  const prefix = locale === 'en' ? '/en' : '';
  if (route === 'legal') {
    return `${prefix}/legal`;
  }
  if (route === 'reference') {
    return `${prefix}/reference`;
  }
  if (route === 'home' || route === 'not-found') {
    if (route === 'home' && subject !== 'all') {
      return `${prefix}/subject/${subject}`;
    }
    return locale === 'en' ? '/en' : '/';
  }
  return `${prefix}/unit/${route}${normalizedSearch}`;
}

export function switchLocalePath(
  route: AppRoute,
  subject: SubjectId,
  search: string,
  targetLocale: Locale
): string {
  if (route === 'not-found') {
    return buildRoutePath('home', 'all', '', targetLocale);
  }
  if (route === 'home' || route === 'legal' || route === 'reference') {
    return buildRoutePath(route, subject, '', targetLocale);
  }
  return buildRoutePath(route, 'all', search, targetLocale);
}

function parseRawPathAndQuery(
  rawPath: string,
  rawQuery: string
): { route: AppRoute; subject: SubjectId; search: string; locale: Locale } {
  const cleanPath = normalizePathname(rawPath);
  const normalizedSearch = rawQuery
    ? rawQuery.startsWith('?')
      ? rawQuery
      : `?${rawQuery}`
    : '';

  let locale: Locale = 'ja';
  let scopedPath = cleanPath;
  if (cleanPath === '/en' || cleanPath.startsWith('/en/')) {
    locale = 'en';
    scopedPath = cleanPath === '/en' ? '/' : cleanPath.slice('/en'.length);
  }

  if (scopedPath === '/' || scopedPath === '/index.html') {
    return { route: 'home', subject: 'all', search: '', locale };
  }

  if (scopedPath === '/legal') {
    return { route: 'legal', subject: 'all', search: '', locale };
  }

  if (scopedPath === '/reference') {
    return { route: 'reference', subject: 'all', search: '', locale };
  }

  if (scopedPath.startsWith('/subject/')) {
    const rawSubject = scopedPath.slice('/subject/'.length) as Exclude<SubjectId, 'all'>;
    if (SUBJECTS.some((s) => s.id === rawSubject)) {
      return { route: 'home', subject: rawSubject, search: '', locale };
    }
    return { route: 'not-found', subject: 'all', search: '', locale };
  }

  if (scopedPath.startsWith('/unit/')) {
    const rawId = scopedPath.slice('/unit/'.length) as UnitId;
    const matched = LEARNING_UNITS.find((u) => u.id === rawId);
    if (matched) {
      return { route: rawId, subject: matched.subjectId, search: normalizedSearch, locale };
    }
    return { route: 'not-found', subject: 'all', search: '', locale };
  }

  return { route: 'not-found', subject: 'all', search: '', locale };
}

/**
 * URL の pathname / search / hash から現在ルートを解決する。
 * `#/` で始まる旧ハッシュURLのみ後方互換で解析し、正規パスへの置換先を返す。
 * `#main-content` や `#disclaimer` 等のページ内アンカーは無視して現在ルートを保持する。
 */
export function parseLocation(
  pathname: string,
  search: string,
  hash: string
): ParsedLocation {
  if (hash && hash.startsWith('#/')) {
    const withoutPrefix = hash.slice(1); // "/unit/..." or "/en/unit/..." or "/" or "/legal"
    const qIdx = withoutPrefix.indexOf('?');
    const hashPath = qIdx === -1 ? withoutPrefix : withoutPrefix.slice(0, qIdx);
    const hashSearch = qIdx === -1 ? '' : withoutPrefix.slice(qIdx);
    const parsed = parseRawPathAndQuery(hashPath, hashSearch);
    const redirectPath =
      parsed.route === 'not-found'
        ? null
        : buildRoutePath(
            parsed.route,
            parsed.subject,
            parsed.search,
            parsed.locale
          );
    return {
      ...parsed,
      legacyHashRedirectPath: redirectPath,
    };
  }

  const parsed = parseRawPathAndQuery(pathname, search);
  return {
    ...parsed,
    legacyHashRedirectPath: null,
  };
}

export function isPlainLeftClick(e: React.MouseEvent): boolean {
  return (
    !e.defaultPrevented &&
    e.button === 0 &&
    !e.metaKey &&
    !e.ctrlKey &&
    !e.shiftKey &&
    !e.altKey
  );
}

export function handleSpaLinkClick(e: React.MouseEvent, handler: () => void): void {
  if (isPlainLeftClick(e)) {
    e.preventDefault();
    handler();
  }
}

export function getNextTabIndex(
  key: string,
  currentIndex: number,
  length: number
): number | null {
  if (length <= 0) return null;
  if (key === 'ArrowRight' || key === 'ArrowDown') {
    return (currentIndex + 1) % length;
  }
  if (key === 'ArrowLeft' || key === 'ArrowUp') {
    return (currentIndex - 1 + length) % length;
  }
  if (key === 'Home') {
    return 0;
  }
  if (key === 'End') {
    return length - 1;
  }
  return null;
}

/**
 * 現在の URL からクエリパラメータを取得する（History API 優先、旧ハッシュクエリにもフォールバック）。
 */
export function getSearchParamFromLocation(key: string): string | null {
  try {
    const searchParams = new URLSearchParams(window.location.search);
    if (searchParams.has(key)) {
      return searchParams.get(key);
    }
    const hash = window.location.hash;
    if (hash.startsWith('#/')) {
      const qIdx = hash.indexOf('?');
      if (qIdx !== -1) {
        return new URLSearchParams(hash.slice(qIdx + 1)).get(key);
      }
    }
    return null;
  } catch {
    return null;
  }
}

export const HISTORY_REPLACE_EVENT = 'doboku:history-replace';

export function replaceHistoryUrl(url: string): void {
  if (typeof window === 'undefined') return;
  window.history.replaceState(null, '', url);
  window.dispatchEvent(
    new CustomEvent(HISTORY_REPLACE_EVENT, {
      detail: { url, search: window.location.search },
    })
  );
}

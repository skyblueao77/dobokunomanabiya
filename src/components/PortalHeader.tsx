import React, { useEffect, useId, useRef, useState } from 'react';
import {
  ChevronDown,
  Compass,
  Download,
  Globe,
  Menu,
  MessageSquareWarning,
  Monitor,
  Moon,
  RefreshCw,
  SlidersHorizontal,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  SUBJECTS,
  getSubjectName,
  getSubjectNavLabel,
  getUnitLevelLabel,
  getUnitTitle,
  getUnitsBySubject,
  type SubjectId,
} from '../data/curriculum';
import {
  buildRoutePath,
  isPlainLeftClick,
  switchLocalePath,
  type AppRoute,
} from '../utils/router';
import { getAlternateLocale, useI18n, type Locale } from '../utils/i18n';
import { PhraseText } from './PhraseText';
import {
  exportProgressJson,
  validateAndNormalizeProgress,
  type StudyProgress,
  type ThemePreference,
} from '../utils/storage';

const WIDE_HEADER_MEDIA_QUERY = '(min-width: 62rem)';
const MAX_INLINE_HEADER_SUBJECTS = 4;
const INLINE_SUBJECTS = SUBJECTS.slice(0, MAX_INLINE_HEADER_SUBJECTS);
const OVERFLOW_SUBJECTS = SUBJECTS.slice(MAX_INLINE_HEADER_SUBJECTS);
const NAV_GROUP_KEYS: readonly string[] = [
  ...SUBJECTS.map((s) => s.id),
  ...(OVERFLOW_SUBJECTS.length > 0 ? ['__more__'] : []),
];

interface PortalHeaderProps {
  activeRoute: AppRoute;
  activeSubject: SubjectId;
  currentSearch?: string;
  onNavigate: (route: AppRoute, subjectOverride?: SubjectId) => void;
  onSwitchLocale: (nextLocale: Locale) => void;
  themePref: ThemePreference;
  onChangeTheme: (pref: ThemePreference) => void;
  onRefreshApp: () => Promise<{ status: 'reloading' | 'offline' }>;
  progress: StudyProgress;
  onImportProgress: (next: StudyProgress) => void;
  onResetProgress: () => void;
  onOpenFeedback?: () => void;
}

function isPopoverOpen(el: HTMLElement | null): boolean {
  if (!el) return false;
  try {
    return el.matches(':popover-open') || el.classList.contains(':popover-open');
  } catch {
    return el.classList.contains(':popover-open');
  }
}

function showPopoverSafe(el: HTMLElement | null, source?: HTMLElement | null): void {
  if (!el) return;
  const popEl = el as HTMLElement & {
    showPopover?: (options?: { source?: HTMLElement }) => void;
  };
  if (!popEl.showPopover) return;
  try {
    if (source) {
      popEl.showPopover({ source });
    } else {
      popEl.showPopover();
    }
  } catch {
    try {
      popEl.showPopover();
    } catch {
      // Ignore if already open or unsupported
    }
  }
}

function hidePopoverSafe(el: HTMLElement | null): void {
  if (!el) return;
  const popEl = el as HTMLElement & { hidePopover?: () => void };
  if (!popEl.hidePopover) return;
  try {
    popEl.hidePopover();
  } catch {
    // Ignore if not open
  }
}

function positionPopoverFallback(
  popoverEl: HTMLElement,
  triggerEl: HTMLElement,
  alignEnd = false
): void {
  if (typeof CSS !== 'undefined' && CSS.supports?.('position-area', 'block-end')) {
    return;
  }
  const triggerRect = triggerEl.getBoundingClientRect();
  const popRect = popoverEl.getBoundingClientRect();
  const margin = 8;
  let top = triggerRect.bottom + margin;
  if (top + popRect.height > window.innerHeight - margin) {
    top = Math.max(margin, triggerRect.top - popRect.height - margin);
  }
  const rawLeft = alignEnd ? triggerRect.right - popRect.width : triggerRect.left;
  const left = Math.max(
    margin,
    Math.min(rawLeft, window.innerWidth - popRect.width - margin)
  );
  popoverEl.style.top = `${top}px`;
  popoverEl.style.left = `${left}px`;
}

export const PortalHeader: React.FC<PortalHeaderProps> = ({
  activeRoute,
  activeSubject,
  currentSearch = '',
  onNavigate,
  onSwitchLocale,
  themePref,
  onChangeTheme,
  onRefreshApp,
  progress,
  onImportProgress,
  onResetProgress,
  onOpenFeedback,
}) => {
  const { locale, isEn, t } = useI18n();
  const altLocale = getAlternateLocale(locale);
  const altHref = switchLocalePath(activeRoute, activeSubject, currentSearch, altLocale);

  const baseId = useId();
  const menuId = `${baseId}-site-menu`;
  const settingsId = `${baseId}-settings`;
  const overflowSubId = `${baseId}-sub-more-subjects`;
  const resetDialogTitleId = `${baseId}-reset-dialog-title`;

  const [isWide, setIsWide] = useState<boolean>(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [refreshNotice, setRefreshNotice] = useState('');
  const [progressNotice, setProgressNotice] = useState<{ kind: 'ok' | 'err'; text: string } | null>(
    null
  );

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const resetDialogRef = useRef<HTMLDialogElement | null>(null);

  const handleExportProgress = () => {
    try {
      const json = exportProgressJson(progress);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'dobokunomanabiya-progress.json';
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      setProgressNotice({
        kind: 'ok',
        text: t('学習進捗を JSON ファイルとして保存しました。', 'Study progress saved as JSON.'),
      });
    } catch {
      setProgressNotice({
        kind: 'err',
        text: t('進捗の書き出しに失敗しました。', 'Failed to export progress.'),
      });
    }
  };

  const handleImportFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed: unknown = JSON.parse(text);
      const normalized = validateAndNormalizeProgress(parsed);
      if (!normalized) {
        setProgressNotice({
          kind: 'err',
          text: t('進捗データの形式が正しくありません。', 'Invalid progress data format.'),
        });
        return;
      }
      onImportProgress(normalized);
      setProgressNotice({
        kind: 'ok',
        text: t('学習進捗をファイルから復元しました。', 'Study progress restored from file.'),
      });
    } catch {
      setProgressNotice({
        kind: 'err',
        text: t('JSON ファイルの読み込みに失敗しました。', 'Failed to read JSON file.'),
      });
    }
  };

  const handleOpenResetDialog = () => {
    hidePopoverSafe(settingsPopRef.current);
    const dialog = resetDialogRef.current;
    if (dialog && !dialog.open) {
      dialog.returnValue = '';
      dialog.showModal();
    }
  };

  const handleResetDialogClose = () => {
    const dialog = resetDialogRef.current;
    if (!dialog) return;
    const choice = dialog.returnValue;
    dialog.returnValue = '';
    if (choice === 'reset') {
      onResetProgress();
      setProgressNotice({
        kind: 'ok',
        text: t('学習進捗を初期化しました。', 'Study progress has been reset.'),
      });
    }
  };

  const handleRefreshClick = async () => {
    if (isRefreshing) return;
    setIsRefreshing(true);
    setRefreshNotice('');
    try {
      const res = await onRefreshApp();
      if (res.status === 'offline') {
        setRefreshNotice(
          t(
            '現在オフラインのため更新できません。通信環境を確認してください。',
            'Cannot check updates while offline. Check your connection.'
          )
        );
        setIsRefreshing(false);
      }
    } catch {
      setRefreshNotice(
        t(
          '更新の確認に失敗しました。ページを再読み込みしてください。',
          'Update check failed. Please reload the page.'
        )
      );
      setIsRefreshing(false);
    }
  };

  const menuRef = useRef<HTMLUListElement | null>(null);
  const settingsBtnRef = useRef<HTMLButtonElement | null>(null);
  const settingsPopRef = useRef<HTMLDivElement | null>(null);

  const triggerRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const submenuRefs = useRef<Record<string, HTMLUListElement | null>>({});

  const isWideRef = useRef(isWide);
  const hoverPreviewRef = useRef<Set<string>>(new Set());

  const closeAllNavigationPopovers = () => {
    hoverPreviewRef.current.clear();
    if (isWideRef.current) {
      for (const key of NAV_GROUP_KEYS) {
        hidePopoverSafe(submenuRefs.current[key]);
      }
    } else {
      hidePopoverSafe(menuRef.current);
    }
  };

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia(WIDE_HEADER_MEDIA_QUERY);
    const update = (matches: boolean) => {
      isWideRef.current = matches;
      setIsWide(matches);
    };
    update(mq.matches);
    const onChange = (e: MediaQueryListEvent) => update(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    isWideRef.current = isWide;
    hoverPreviewRef.current.clear();

    if (isWide) {
      hidePopoverSafe(menuRef.current);
      for (const key of NAV_GROUP_KEYS) {
        const sub = submenuRefs.current[key];
        const trig = triggerRefs.current[key];
        if (!sub || !trig) continue;
        sub.hidden = false;
        trig.setAttribute('aria-expanded', isPopoverOpen(sub) ? 'true' : 'false');
      }
    } else {
      for (const key of NAV_GROUP_KEYS) {
        const sub = submenuRefs.current[key];
        const trig = triggerRefs.current[key];
        if (!sub || !trig) continue;
        hidePopoverSafe(sub);
        sub.hidden = true;
        trig.setAttribute('aria-expanded', 'false');
      }
    }
  }, [isWide]);

  useEffect(() => {
    const cleanups: (() => void)[] = [];

    for (const key of NAV_GROUP_KEYS) {
      const sub = submenuRefs.current[key];
      const trig = triggerRefs.current[key];
      if (!sub || !trig) continue;

      const onToggle = (e: Event) => {
        const toggleEvent = e as Event & { newState?: string };
        const open = toggleEvent.newState === 'open';
        if (isWideRef.current) {
          trig.setAttribute('aria-expanded', open ? 'true' : 'false');
          if (open) {
            positionPopoverFallback(sub, trig, false);
          } else {
            sub.style.top = '';
            sub.style.left = '';
            hoverPreviewRef.current.delete(key);
          }
        }
      };

      sub.addEventListener('toggle', onToggle);
      cleanups.push(() => sub.removeEventListener('toggle', onToggle));
    }

    const settingsPop = settingsPopRef.current;
    const settingsBtn = settingsBtnRef.current;
    if (settingsPop && settingsBtn) {
      const onSettingsToggle = (e: Event) => {
        const toggleEvent = e as Event & { newState?: string };
        const open = toggleEvent.newState === 'open';
        if (open) {
          positionPopoverFallback(settingsPop, settingsBtn, true);
        } else {
          settingsPop.style.top = '';
          settingsPop.style.left = '';
        }
      };
      settingsPop.addEventListener('toggle', onSettingsToggle);
      cleanups.push(() => settingsPop.removeEventListener('toggle', onSettingsToggle));
    }

    return () => {
      for (const fn of cleanups) fn();
    };
  }, []);

  const handleSubjectPointerEnter = (
    groupKey: string,
    e: React.PointerEvent<HTMLLIElement>
  ) => {
    if (!isWideRef.current) return;
    if (e.pointerType === 'touch') return;
    if (!window.matchMedia?.('(hover: hover)').matches) return;

    const sub = submenuRefs.current[groupKey];
    const trig = triggerRefs.current[groupKey];
    if (!sub || !trig || isPopoverOpen(sub)) return;

    hoverPreviewRef.current.add(groupKey);
    showPopoverSafe(sub, trig);
  };

  const handleSubjectPointerLeave = (groupKey: string) => {
    if (!isWideRef.current) return;
    if (!hoverPreviewRef.current.has(groupKey)) return;

    hoverPreviewRef.current.delete(groupKey);
    hidePopoverSafe(submenuRefs.current[groupKey]);
  };

  const handleSubjectBlur = (
    groupKey: string,
    e: React.FocusEvent<HTMLLIElement>
  ) => {
    if (!isWideRef.current) return;
    const nextFocus = e.relatedTarget;
    if (nextFocus instanceof Node && e.currentTarget.contains(nextFocus)) {
      return;
    }
    hoverPreviewRef.current.delete(groupKey);
    const sub = submenuRefs.current[groupKey];
    if (isPopoverOpen(sub)) {
      hidePopoverSafe(sub);
    }
  };

  const handleTriggerClick = (
    groupKey: string,
    e: React.MouseEvent<HTMLButtonElement>
  ) => {
    const sub = submenuRefs.current[groupKey];
    const trig = triggerRefs.current[groupKey];
    if (!sub || !trig) return;

    if (isWideRef.current) {
      if (hoverPreviewRef.current.has(groupKey)) {
        hoverPreviewRef.current.delete(groupKey);
        e.preventDefault();
      }
      return;
    }

    e.preventDefault();
    const willOpen = sub.hidden;
    sub.hidden = !willOpen;
    trig.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
  };

  const isPortalAllCurrent = activeRoute === 'home' && activeSubject === 'all';
  const homeHref = buildRoutePath('home', 'all', '', locale);

  return (
    <header
      className={`site-header sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--surface-card)]/95 text-[var(--text-primary)] backdrop-blur${
        isWide ? ' is-wide' : ''
      }`}
    >
      <a href="#main-content" className="skip-link visually-hidden">
        {t('メインコンテンツへスキップ', 'Skip to main content')}
      </a>

      <div className="header-inner mx-auto max-w-7xl px-1.5 min-[380px]:px-3 sm:px-6 py-2 flex items-center justify-between gap-1 min-[380px]:gap-2 sm:gap-3">
        <a
          href={homeHref}
          onClick={(e) => {
            if (isPlainLeftClick(e)) {
              e.preventDefault();
              onNavigate('home', 'all');
              closeAllNavigationPopovers();
            }
          }}
          className="site-logo flex items-center gap-1.5 sm:gap-2 rounded-lg px-0.5 min-[380px]:px-1 py-1 shrink-0"
        >
          <span className="flex h-7 w-7 min-[380px]:h-8 min-[380px]:w-8 shrink-0 items-center justify-center rounded-lg bg-blue-700 text-white shadow-sm">
            <Compass className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="flex items-center gap-1.5">
            <span className="text-[11px] min-[360px]:text-xs min-[420px]:text-sm sm:text-base font-bold leading-tight whitespace-nowrap">
              {t('土木の学び舎', 'Doboku no Manabiya')}
            </span>
            <span className="app-notice-badge hidden min-[480px]:inline-flex shrink-0 rounded px-1.5 py-0.5 text-xs font-bold leading-none">
              {t('開発中', 'WIP')}
            </span>
          </span>
        </a>

        <nav className="site-nav" aria-label={t('主要ナビゲーション', 'Primary')}>
          <button
            type="button"
            popoverTarget={menuId}
            popoverTargetAction="toggle"
            aria-controls={menuId}
            aria-label={t('メニュー', 'Menu')}
            className="menu-button interactive-btn app-surface inline-flex items-center gap-1.5 rounded-lg px-2 sm:px-3 py-1.5 text-xs font-semibold cursor-pointer"
          >
            <Menu className="h-4 w-4" aria-hidden="true" />
            <span className="hidden min-[440px]:inline">{t('メニュー', 'Menu')}</span>
          </button>

          <ul
            ref={menuRef}
            id={menuId}
            popover={isWide ? undefined : 'auto'}
            className="site-menu app-surface rounded-xl p-2 shadow-xl"
          >
            <li>
              <a
                href={homeHref}
                aria-current={isPortalAllCurrent ? 'page' : undefined}
                onClick={(e) => {
                  if (isPlainLeftClick(e)) {
                    e.preventDefault();
                    onNavigate('home', 'all');
                    closeAllNavigationPopovers();
                  }
                }}
                className="nav-link-item inline-flex items-center rounded-md px-2.5 py-2 text-xs sm:text-sm font-medium hover:bg-[var(--surface-subtle)] transition-colors"
              >
                {t('ポータル一覧', 'Portal')}
              </a>
            </li>

            {(isWide ? INLINE_SUBJECTS : SUBJECTS).map((subject) => {
              const units = getUnitsBySubject(subject.id);
              const subId = `${baseId}-sub-${subject.id}`;
              const isSubjectActive = activeSubject === subject.id;
              const subjectLabel = isWide
                ? getSubjectNavLabel(subject, locale)
                : getSubjectName(subject, locale);
              const fullSubjectName = getSubjectName(subject, locale);

              return (
                <li
                  key={subject.id}
                  className="nav-dropdown"
                  onPointerEnter={(e) => handleSubjectPointerEnter(subject.id, e)}
                  onPointerLeave={() => handleSubjectPointerLeave(subject.id)}
                  onBlur={(e) => handleSubjectBlur(subject.id, e)}
                >
                  <button
                    ref={(el) => {
                      triggerRefs.current[subject.id] = el;
                    }}
                    type="button"
                    aria-expanded="false"
                    aria-controls={subId}
                    popoverTarget={subId}
                    data-active-subject={isSubjectActive ? 'true' : undefined}
                    onClick={(e) => handleTriggerClick(subject.id, e)}
                    className="dropdown-trigger nav-link-item inline-flex items-center justify-between gap-1 rounded-md px-2.5 py-2 text-xs sm:text-sm font-semibold hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer"
                  >
                    <span>{subjectLabel}</span>
                    <ChevronDown
                      className="chevron-icon h-3.5 w-3.5 shrink-0 transition-transform duration-150"
                      aria-hidden="true"
                    />
                  </button>

                  <ul
                    ref={(el) => {
                      submenuRefs.current[subject.id] = el;
                    }}
                    id={subId}
                    popover={isWide ? 'auto' : undefined}
                    className="dropdown-list app-surface rounded-xl p-1.5 shadow-xl"
                  >
                    {units.map((unit) => {
                      const isUnitCurrent = activeRoute === unit.id;
                      return (
                        <li key={unit.id}>
                          <a
                            href={buildRoutePath(unit.id, 'all', '', locale)}
                            aria-current={isUnitCurrent ? 'page' : undefined}
                            onClick={(e) => {
                              if (isPlainLeftClick(e)) {
                                e.preventDefault();
                                onNavigate(unit.id);
                                closeAllNavigationPopovers();
                              }
                            }}
                            className="dropdown-link flex flex-col items-start text-start gap-0.5 rounded-lg px-3 py-2 text-xs sm:text-sm hover:bg-[var(--surface-subtle)] transition-colors"
                          >
                            <span className="font-semibold leading-snug">
                              <PhraseText text={getUnitTitle(unit, locale)} />
                            </span>
                            <span className="text-xs app-text-muted">
                              {getUnitLevelLabel(unit.level, locale)} ・{' '}
                              {isEn
                                ? `Est. ${unit.estimatedMinutes} min`
                                : `目安 ${unit.estimatedMinutes}分`}
                            </span>
                          </a>
                        </li>
                      );
                    })}
                    <li className="dropdown-divider-item border-t border-[var(--border-subtle)] mt-1 pt-1">
                      <a
                        href={buildRoutePath('home', subject.id, '', locale)}
                        aria-current={
                          activeRoute === 'home' && activeSubject === subject.id
                            ? 'page'
                            : undefined
                        }
                        onClick={(e) => {
                          if (isPlainLeftClick(e)) {
                            e.preventDefault();
                            onNavigate('home', subject.id);
                            closeAllNavigationPopovers();
                          }
                        }}
                        className="dropdown-link flex items-center justify-between rounded-lg px-3 py-2 text-xs font-semibold text-[var(--accent-color)] hover:bg-[var(--surface-subtle)] transition-colors"
                      >
                        <span>
                          {isEn
                            ? `View all ${fullSubjectName} (${units.length} units)`
                            : `${fullSubjectName}の一覧を見る（${units.length}単元）`}
                        </span>
                      </a>
                    </li>
                  </ul>
                </li>
              );
            })}
            {isWide && OVERFLOW_SUBJECTS.length > 0 && (
              <li
                className="nav-dropdown"
                onPointerEnter={(e) => handleSubjectPointerEnter('__more__', e)}
                onPointerLeave={() => handleSubjectPointerLeave('__more__')}
                onBlur={(e) => handleSubjectBlur('__more__', e)}
              >
                <button
                  ref={(el) => {
                    triggerRefs.current.__more__ = el;
                  }}
                  type="button"
                  aria-expanded="false"
                  aria-controls={overflowSubId}
                  popoverTarget={overflowSubId}
                  data-active-subject={
                    OVERFLOW_SUBJECTS.some((s) => s.id === activeSubject) ? 'true' : undefined
                  }
                  onClick={(e) => handleTriggerClick('__more__', e)}
                  className="dropdown-trigger nav-link-item inline-flex items-center justify-between gap-1 rounded-md px-2.5 py-2 text-xs sm:text-sm font-semibold hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer"
                >
                  <span>
                    {isEn
                      ? `More (${OVERFLOW_SUBJECTS.length})`
                      : `他分野 (${OVERFLOW_SUBJECTS.length})`}
                  </span>
                  <ChevronDown
                    className="chevron-icon h-3.5 w-3.5 shrink-0 transition-transform duration-150"
                    aria-hidden="true"
                  />
                </button>
                <ul
                  ref={(el) => {
                    submenuRefs.current.__more__ = el;
                  }}
                  id={overflowSubId}
                  popover="auto"
                  className="dropdown-list app-surface rounded-xl p-1.5 shadow-xl"
                >
                  {OVERFLOW_SUBJECTS.map((subject) => {
                    const units = getUnitsBySubject(subject.id);
                    return (
                      <li key={subject.id}>
                        <a
                          href={buildRoutePath('home', subject.id, '', locale)}
                          aria-current={
                            activeRoute === 'home' && activeSubject === subject.id
                              ? 'page'
                              : undefined
                          }
                          onClick={(e) => {
                            if (isPlainLeftClick(e)) {
                              e.preventDefault();
                              onNavigate('home', subject.id);
                              closeAllNavigationPopovers();
                            }
                          }}
                          className="dropdown-link flex flex-col items-start text-start gap-0.5 rounded-lg px-3 py-2 text-xs sm:text-sm hover:bg-[var(--surface-subtle)] transition-colors"
                        >
                          <span className="font-semibold leading-snug">
                            {getSubjectName(subject, locale)}
                          </span>
                          <span className="text-xs app-text-muted">
                            {isEn
                              ? `${units.length} units`
                              : `${units.length}単元 ・ ${subject.englishName}`}
                          </span>
                        </a>
                      </li>
                    );
                  })}
                </ul>
              </li>
            )}
            <li>
              <a
                href={buildRoutePath('reference', 'all', '', locale)}
                aria-current={activeRoute === 'reference' ? 'page' : undefined}
                onClick={(e) => {
                  if (isPlainLeftClick(e)) {
                    e.preventDefault();
                    onNavigate('reference');
                    closeAllNavigationPopovers();
                  }
                }}
                className="nav-link-item inline-flex items-center gap-1 rounded-lg px-2.5 py-2 text-xs sm:text-sm font-medium hover:bg-[var(--surface-subtle)] transition-colors"
              >
                {t('公式・換算', 'Formulas')}
              </a>
            </li>
          </ul>
        </nav>

        <div className="header-actions flex items-center gap-1 min-[380px]:gap-2 shrink-0">
          <a
            href={altHref}
            hrefLang={altLocale}
            lang={altLocale}
            aria-label={isEn ? '日本語版へ切り替える' : 'EN (Switch to English)'}
            onClick={(e) => {
              if (isPlainLeftClick(e)) {
                e.preventDefault();
                onSwitchLocale(altLocale);
                closeAllNavigationPopovers();
              }
            }}
            className="interactive-btn app-surface inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-semibold cursor-pointer"
          >
            <Globe className="hidden min-[420px]:block h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{isEn ? '日本語' : 'EN'}</span>
          </a>

          <button
            ref={settingsBtnRef}
            type="button"
            popoverTarget={settingsId}
            popoverTargetAction="toggle"
            aria-controls={settingsId}
            aria-label={t('表示設定を開く', 'Open display settings')}
            className="settings-button interactive-btn app-surface inline-flex items-center gap-1.5 rounded-lg px-2 sm:px-2.5 py-1.5 text-xs font-semibold cursor-pointer"
          >
            <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">{t('表示設定', 'Settings')}</span>
          </button>

          <div
            ref={settingsPopRef}
            id={settingsId}
            popover="auto"
            className="popover-panel settings-popover app-surface rounded-xl p-4 shadow-xl w-72 max-w-[calc(100dvw-2rem)]"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2">
                <span className="text-sm font-bold">{t('表示テーマ設定', 'Display & Data')}</span>
                <button
                  type="button"
                  popoverTarget={settingsId}
                  popoverTargetAction="hide"
                  className="text-xs app-text-muted hover:underline px-2 py-1 cursor-pointer"
                >
                  {t('閉じる', 'Close')}
                </button>
              </div>
              <fieldset className="space-y-2">
                <legend className="text-xs app-text-muted mb-1">
                  {t('配色モード（OS設定と連動 / 手動固定）', 'Color theme (OS sync or fixed)')}
                </legend>
                {(
                  [
                    {
                      id: 'system',
                      label: t('システム設定に合わせる', 'Match system'),
                      Icon: Monitor,
                    },
                    { id: 'light', label: t('ライトモード', 'Light mode'), Icon: Sun },
                    { id: 'dark', label: t('ダークモード', 'Dark mode'), Icon: Moon },
                  ] as const
                ).map(({ id, label, Icon }) => (
                  <label
                    key={id}
                    className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium cursor-pointer border ${
                      themePref === id
                        ? 'border-blue-600 dark:border-blue-400 bg-blue-600/10'
                        : 'border-[var(--border-control)]'
                    }`}
                  >
                    <input
                      type="radio"
                      name="color-scheme-pref"
                      value={id}
                      checked={themePref === id}
                      onChange={() => onChangeTheme(id)}
                      className="sr-only"
                    />
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{label}</span>
                  </label>
                ))}
              </fieldset>

              <div className="border-t border-[var(--border-subtle)] pt-3 space-y-2">
                <p className="text-xs font-bold">
                  {t('アプリ更新・キャッシュ管理', 'App Updates & Cache')}
                </p>
                <button
                  type="button"
                  disabled={isRefreshing}
                  onClick={() => void handleRefreshClick()}
                  className="interactive-btn app-surface w-full inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 shrink-0${isRefreshing ? ' animate-spin' : ''}`}
                    aria-hidden="true"
                  />
                  <span>
                    {isRefreshing
                      ? t('確認・更新中…', 'Checking updates…')
                      : t('最新バージョンを確認・キャッシュ更新', 'Check updates & clear cache')}
                  </span>
                </button>
                <p className="text-xs app-text-muted">
                  {t(
                    '学習進捗やテーマ設定は消えません。',
                    'Your study progress and theme settings stay intact.'
                  )}
                </p>
                {refreshNotice && (
                  <p role="status" aria-live="polite" className="text-xs app-notice-accent font-medium">
                    {refreshNotice}
                  </p>
                )}
              </div>

              <div className="border-t border-[var(--border-subtle)] pt-3 space-y-2">
                <p className="text-xs font-bold">
                  {t('学習進捗データの管理（端末内保存）', 'Study Progress (Saved Locally)')}
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={handleExportProgress}
                    className="interactive-btn app-surface inline-flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{t('JSON保存', 'Export JSON')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="interactive-btn app-surface inline-flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold cursor-pointer"
                  >
                    <Upload className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{t('JSON復元', 'Import JSON')}</span>
                  </button>
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json,.json"
                  onChange={(e) => void handleImportFileChange(e)}
                  className="visually-hidden"
                  tabIndex={-1}
                  aria-hidden="true"
                />
                <button
                  type="button"
                  onClick={handleOpenResetDialog}
                  className="interactive-btn w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-red-500/45 bg-red-500/10 text-red-700 dark:text-red-300 px-3 py-2 text-xs font-semibold cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{t('学習進捗をリセット', 'Reset study progress')}</span>
                </button>
                {progressNotice && (
                  <p
                    role="status"
                    aria-live="polite"
                    className={`text-xs font-medium ${
                      progressNotice.kind === 'err'
                        ? 'text-red-700 dark:text-red-400'
                        : 'text-emerald-700 dark:text-emerald-400'
                    }`}
                  >
                    {progressNotice.text}
                  </p>
                )}
              </div>

              {onOpenFeedback && (
                <div className="border-t border-[var(--border-subtle)] pt-3">
                  <button
                    type="button"
                    onClick={() => {
                      hidePopoverSafe(settingsPopRef.current);
                      onOpenFeedback();
                    }}
                    className="interactive-btn app-surface w-full inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold cursor-pointer"
                  >
                    <MessageSquareWarning className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{t('誤りの報告・改善リクエスト', 'Report Error / Feedback')}</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Native modal <dialog> for destructive reset confirmation (no role="dialog"/aria-modal per HTML standard) */}
      <dialog
        ref={resetDialogRef}
        aria-labelledby={resetDialogTitleId}
        onClose={handleResetDialogClose}
        className="rounded-2xl p-6 shadow-2xl w-[min(92dvw,24rem)] space-y-4"
      >
        <h2 id={resetDialogTitleId} className="text-base font-bold">
          {t('学習進捗をリセットしますか？', 'Reset study progress?')}
        </h2>
        <p className="text-xs sm:text-sm app-text-muted leading-relaxed">
          {t(
            '完了済みの単元および全演習問題の記録がこのブラウザから消去されます。必要に応じて先に「JSON保存」でバックアップしてください（配色テーマ設定は保持されます）。',
            'This will clear all completed units and exercise records from this browser. Use "Export JSON" beforehand to back up your data (color theme preference will be kept).'
          )}
        </p>
        <form method="dialog" className="flex flex-wrap justify-end gap-2 pt-2">
          <button
            type="submit"
            value="cancel"
            autoFocus
            className="interactive-btn app-surface rounded-lg px-4 py-2 text-xs sm:text-sm font-semibold cursor-pointer"
          >
            {t('キャンセル', 'Cancel')}
          </button>
          <button
            type="submit"
            value="reset"
            className="interactive-btn rounded-lg bg-red-700 text-white px-4 py-2 text-xs sm:text-sm font-semibold cursor-pointer"
          >
            {t('進捗をリセットする', 'Reset progress')}
          </button>
        </form>
      </dialog>
    </header>
  );
};

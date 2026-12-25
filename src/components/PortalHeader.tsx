import React, { Suspense, lazy, useCallback, useEffect, useId, useRef, useState } from 'react';
import {
  ChevronDown,
  Compass,
  Globe,
  HelpCircle,
  Menu,
  MessageSquareWarning,
  SlidersHorizontal,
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
import { SubjectBadgeIcon } from './SubjectBadgeIcon';
import {
  type StudyProgress,
  type ThemePreference,
} from '../utils/storage';
import type { PortalSettingsPanelProps, ProgressNotice } from './PortalSettingsPanel';

const createLazySettingsPanel = () =>
  lazy<React.ComponentType<PortalSettingsPanelProps>>(
    () => import('./PortalSettingsPanel')
  );

interface SettingsPanelErrorBoundaryProps {
  children: React.ReactNode;
  locale: Locale;
  settingsId: string;
  onRetry: () => void;
  onClose: () => void;
}

class SettingsPanelErrorBoundary extends React.Component<
  SettingsPanelErrorBoundaryProps,
  { hasError: boolean }
> {
  constructor(props: SettingsPanelErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      const isEn = this.props.locale === 'en';
      return (
        <div className="space-y-3">
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2">
            <span className="text-sm font-bold">{isEn ? 'Display & Data' : '表示テーマ設定'}</span>
            <button
              type="button"
              popoverTarget={this.props.settingsId}
              popoverTargetAction="hide"
              onClick={this.props.onClose}
              className="text-xs app-text-muted hover:underline px-2 py-1 cursor-pointer"
            >
              {isEn ? 'Close' : '閉じる'}
            </button>
          </div>
          <div role="alert" className="text-xs app-text-muted leading-relaxed">
            {isEn
              ? 'Failed to load settings panel. Check your connection and retry, or reload the page.'
              : '設定パネルの読み込みに失敗しました。通信環境をご確認のうえ再試行するか、ページを再読み込みしてください。'}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={this.props.onRetry}
              className="interactive-btn rounded-lg bg-blue-700 text-white px-3 py-1.5 text-xs font-semibold cursor-pointer"
            >
              {isEn ? 'Retry' : '再試行'}
            </button>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="interactive-btn app-surface rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer"
            >
              {isEn ? 'Reload' : '再読み込み'}
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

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
  onOpenHelp?: () => void;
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
  onOpenHelp,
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
  const [settingsMounted, setSettingsMounted] = useState(false);
  const [SettingsPanel, setSettingsPanel] = useState(createLazySettingsPanel);
  const [settingsRetryKey, setSettingsRetryKey] = useState(0);
  const [progressNotice, setProgressNotice] = useState<ProgressNotice>(null);

  const [resetDialogOpen, setResetDialogOpen] = useState(false);
  const resetDialogRef = useRef<HTMLDialogElement | null>(null);

  useEffect(() => {
    if (!resetDialogOpen) return;
    const dialog = resetDialogRef.current;
    if (dialog && !dialog.open) {
      dialog.returnValue = '';
      if (typeof dialog.showModal === 'function') {
        dialog.showModal();
      } else {
        dialog.setAttribute('open', '');
      }
    }
  }, [resetDialogOpen]);

  const handleOpenResetDialog = () => {
    hidePopoverSafe(settingsPopRef.current);
    setResetDialogOpen(true);
  };

  const handleResetDialogClose = () => {
    const dialog = resetDialogRef.current;
    const choice = dialog?.returnValue ?? '';
    if (dialog) {
      dialog.returnValue = '';
    }
    setResetDialogOpen(false);
    if (choice === 'reset') {
      onResetProgress();
      setProgressNotice({
        kind: 'ok',
        text: t('学習進捗を初期化しました。', 'Study progress has been reset.'),
      });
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
    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', onChange);
      return () => mq.removeEventListener('change', onChange);
    }
    mq.addListener(onChange);
    return () => mq.removeListener(onChange);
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
          setSettingsMounted(true);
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

  const handleRetrySettingsPanel = () => {
    setSettingsPanel(() => createLazySettingsPanel());
    setSettingsRetryKey((k) => k + 1);
  };

  const handleCloseSettingsPopover = () => {
    hidePopoverSafe(settingsPopRef.current);
    settingsBtnRef.current?.focus();
  };

  const handleSettingsPanelMounted = useCallback(() => {
    const pop = settingsPopRef.current;
    const btn = settingsBtnRef.current;
    if (pop && btn && isPopoverOpen(pop)) {
      positionPopoverFallback(pop, btn, true);
    }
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
    if (willOpen) {
      for (const otherKey of NAV_GROUP_KEYS) {
        if (otherKey === groupKey) continue;
        const otherSub = submenuRefs.current[otherKey];
        const otherTrig = triggerRefs.current[otherKey];
        if (otherSub) otherSub.hidden = true;
        if (otherTrig) otherTrig.setAttribute('aria-expanded', 'false');
      }
    }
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

      <div className="header-inner mx-auto max-w-7xl px-2 sm:px-6 py-1.5 sm:py-2 flex items-center justify-between gap-1.5 sm:gap-3">
        <a
          href={homeHref}
          onClick={(e) => {
            if (isPlainLeftClick(e)) {
              e.preventDefault();
              onNavigate('home', 'all');
              closeAllNavigationPopovers();
            }
          }}
          className="site-logo flex items-center gap-1.5 sm:gap-2 rounded-lg px-1 py-1 min-h-[44px] sm:min-h-0 min-w-0 flex-1 sm:flex-initial"
        >
          <span className="flex h-7 w-7 min-[380px]:h-8 min-[380px]:w-8 shrink-0 items-center justify-center rounded-lg bg-blue-700 text-white shadow-sm">
            <Compass className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="flex items-center gap-1.5 min-w-0">
            <span className="text-xs min-[380px]:text-sm sm:text-base font-bold leading-tight tracking-tight min-[360px]:tracking-normal whitespace-nowrap truncate">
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
            className="menu-button interactive-btn app-surface inline-flex items-center justify-center gap-1.5 rounded-lg px-2 sm:px-3 py-1.5 min-h-[44px] min-w-[44px] text-xs font-semibold cursor-pointer"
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
                className="nav-link-item inline-flex items-center rounded-md px-2.5 py-2 min-h-[44px] sm:min-h-0 text-xs sm:text-sm font-medium hover:bg-[var(--surface-subtle)] transition-colors"
              >
                {t('ポータル一覧', 'Portal')}
              </a>
            </li>

            {(isWide ? INLINE_SUBJECTS : SUBJECTS).map((subject) => {
              const units = getUnitsBySubject(subject.id);
              const completedInSubject = units.filter((u) =>
                progress.completedUnits.includes(u.id)
              ).length;
              const subId = `${baseId}-sub-${subject.id}`;
              const isSubjectActive = activeSubject === subject.id;
              const subjectLabel = isWide
                ? getSubjectNavLabel(subject, locale)
                : getSubjectName(subject, locale);
              const fullSubjectName = getSubjectName(subject, locale);

              return (
                <li
                  key={subject.id}
                  data-subject-theme={subject.themeKey}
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
                    className="dropdown-trigger nav-link-item inline-flex items-center justify-between gap-1.5 rounded-md px-2.5 py-2 min-h-[44px] sm:min-h-0 text-xs sm:text-sm font-semibold hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-2 min-w-0">
                      {!isWide && (
                        <SubjectBadgeIcon
                          iconKey={subject.iconKey}
                          className="h-4 w-4 shrink-0 text-[var(--subj-text,var(--accent-color))]"
                        />
                      )}
                      <span>{subjectLabel}</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5 shrink-0">
                      {!isWide && (
                        <span
                          aria-hidden="true"
                          className="app-surface-subtle rounded-full px-2 py-0.5 text-[11px] font-mono-num app-text-muted"
                        >
                          {completedInSubject}/{units.length}
                        </span>
                      )}
                      <ChevronDown
                        className="chevron-icon h-3.5 w-3.5 shrink-0 transition-transform duration-150"
                        aria-hidden="true"
                      />
                    </span>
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
                            className="dropdown-link flex flex-col items-start text-start gap-0.5 rounded-lg px-3 py-2 min-h-[44px] sm:min-h-0 text-xs sm:text-sm hover:bg-[var(--surface-subtle)] transition-colors"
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
                        className="dropdown-link flex items-center justify-between rounded-lg px-3 py-2 min-h-[44px] sm:min-h-0 text-xs font-semibold text-[var(--accent-color)] hover:bg-[var(--surface-subtle)] transition-colors"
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
                className="nav-link-item inline-flex items-center gap-1 rounded-lg px-2.5 py-2 min-h-[44px] sm:min-h-0 text-xs sm:text-sm font-medium hover:bg-[var(--surface-subtle)] transition-colors"
              >
                {t('公式・換算', 'Formulas')}
              </a>
            </li>
            {!isWide && (onOpenHelp || onOpenFeedback) && (
              <li className="sm:hidden border-t border-[var(--border-subtle)] mt-2 pt-2 space-y-1">
                {onOpenHelp && (
                  <button
                    type="button"
                    aria-haspopup="dialog"
                    onClick={() => {
                      closeAllNavigationPopovers();
                      onOpenHelp();
                    }}
                    className="nav-link-item inline-flex items-center gap-2 rounded-lg px-2.5 py-2 min-h-[44px] w-full text-xs font-semibold hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer"
                  >
                    <HelpCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{t('ヘルプ・FAQ', 'Help & FAQ')}</span>
                  </button>
                )}
                {onOpenFeedback && (
                  <button
                    type="button"
                    aria-haspopup="dialog"
                    onClick={() => {
                      closeAllNavigationPopovers();
                      onOpenFeedback();
                    }}
                    className="nav-link-item inline-flex items-center gap-2 rounded-lg px-2.5 py-2 min-h-[44px] w-full text-xs font-semibold hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer"
                  >
                    <MessageSquareWarning
                      className="h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400"
                      aria-hidden="true"
                    />
                    <span>{t('誤り報告・ご意見', 'Report Error / Feedback')}</span>
                  </button>
                )}
              </li>
            )}
          </ul>
        </nav>

        <div className="header-actions flex items-center gap-1.5 xl:gap-2 shrink-0">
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
            className="interactive-btn app-surface inline-flex items-center justify-center gap-1 rounded-lg px-2 py-1.5 min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 text-xs font-semibold cursor-pointer"
          >
            <Globe className="hidden min-[420px]:block h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {isEn ? (
              <>
                <span className="min-[420px]:hidden">JA</span>
                <span className="hidden min-[420px]:inline">日本語</span>
              </>
            ) : (
              <span>EN</span>
            )}
          </a>

          {onOpenHelp && (
            <button
              type="button"
              aria-haspopup="dialog"
              aria-label={t('ヘルプ・よくある質問を開く', 'Open help and FAQ')}
              title={t('ヘルプ・FAQ', 'Help & FAQ')}
              onClick={() => {
                closeAllNavigationPopovers();
                onOpenHelp();
              }}
              className={`help-button hidden sm:inline-flex interactive-btn app-surface items-center gap-1.5 rounded-lg ${
                isEn ? 'px-2 2xl:px-2.5' : 'px-2 xl:px-2.5'
              } py-1.5 text-xs font-semibold cursor-pointer`}
            >
              <HelpCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className={isEn ? 'hidden 2xl:inline' : 'hidden xl:inline'}>
                {t('ヘルプ', 'Help')}
              </span>
            </button>
          )}

          {onOpenFeedback && (
            <button
              type="button"
              aria-haspopup="dialog"
              aria-label={t('誤り報告・ご意見を開く', 'Open feedback and error report')}
              title={t('誤り報告・ご意見', 'Report Error / Feedback')}
              onClick={() => {
                closeAllNavigationPopovers();
                onOpenFeedback();
              }}
              className="feedback-button hidden sm:inline-flex interactive-btn app-surface items-center gap-1.5 rounded-lg px-2 2xl:px-2.5 py-1.5 text-xs font-semibold cursor-pointer"
            >
              <MessageSquareWarning
                className="h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400"
                aria-hidden="true"
              />
              <span className="hidden 2xl:inline">{t('フィードバック', 'Feedback')}</span>
            </button>
          )}

          <button
            ref={settingsBtnRef}
            type="button"
            popoverTarget={settingsId}
            popoverTargetAction="toggle"
            aria-controls={settingsId}
            aria-label={t('表示設定を開く', 'Open display settings')}
            onClick={() => setSettingsMounted(true)}
            className="settings-button interactive-btn app-surface inline-flex items-center justify-center gap-1.5 rounded-lg px-2 sm:px-2.5 py-1.5 min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 text-xs font-semibold cursor-pointer"
          >
            <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">{t('表示設定', 'Settings')}</span>
          </button>

          <div
            ref={settingsPopRef}
            id={settingsId}
            popover="auto"
            className="popover-panel settings-popover settings-popover-panel app-surface rounded-xl p-4 shadow-xl w-72"
          >
            {settingsMounted && (
              <SettingsPanelErrorBoundary
                key={settingsRetryKey}
                locale={locale}
                settingsId={settingsId}
                onRetry={handleRetrySettingsPanel}
                onClose={handleCloseSettingsPopover}
              >
                <Suspense
                  fallback={
                    <div className="py-4 text-center text-xs app-text-muted">
                      {t('読み込み中…', 'Loading…')}
                    </div>
                  }
                >
                  <SettingsPanel
                    settingsId={settingsId}
                    themePref={themePref}
                    onChangeTheme={onChangeTheme}
                    onRefreshApp={onRefreshApp}
                    progress={progress}
                    onImportProgress={onImportProgress}
                    progressNotice={progressNotice}
                    onProgressNoticeChange={setProgressNotice}
                    onRequestResetDialog={handleOpenResetDialog}
                    onCloseSettings={() => hidePopoverSafe(settingsPopRef.current)}
                    onOpenFeedback={onOpenFeedback}
                    onMounted={handleSettingsPanelMounted}
                  />
                </Suspense>
              </SettingsPanelErrorBoundary>
            )}
          </div>
        </div>
      </div>

      {/* Native modal <dialog> for destructive reset confirmation (mounted only when open so its heading never precedes <h1>) */}
      {resetDialogOpen && (
        <dialog
          ref={resetDialogRef}
          aria-labelledby={resetDialogTitleId}
          onClose={handleResetDialogClose}
          className="dialog-reset rounded-2xl p-6 shadow-2xl space-y-4"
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
      )}
    </header>
  );
};

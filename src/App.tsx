import {
  type ComponentType,
  type LazyExoticComponent,
  Suspense,
  lazy,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { flushSync } from 'react-dom';
import { ExternalLink } from 'lucide-react';
import {
  LEARNING_UNITS,
  getUnitCompletedExerciseIds,
  getUnitTitle,
  type SubjectId,
  type UnitId,
} from './data/curriculum';
import {
  UNIT_REGISTRY,
  type StandardUnitModuleProps,
} from './data/unitRegistry';
import {
  DEFAULT_PROGRESS,
  PROGRESS_KEY_V1,
  PROGRESS_KEY_V2,
  PROGRESS_SYNC_EVENT,
  applyExerciseProgressUpdate,
  applyThemePreference,
  backupCurrentProgressBeforeReplace,
  getThemePreference,
  loadStudyProgress,
  resetStudyProgress,
  saveStudyProgress,
  type StudyProgress,
  type ThemePreference,
} from './utils/storage';
import {
  HISTORY_REPLACE_EVENT,
  buildRoutePath,
  handleSpaLinkClick,
  parseLocation,
  replaceHistoryUrl,
  type AppRoute,
} from './utils/router';
import { LocaleProvider, type Locale } from './utils/i18n';
import type { FeedbackContext } from './utils/feedback';
import { PortalHeader } from './components/PortalHeader';
import { PortalHome } from './components/PortalHome';
import { ErrorBoundary } from './components/ErrorBoundary';
import { WipNoticeBanner } from './components/WipNoticeBanner';
import { UpdateAvailableBanner } from './components/UpdateAvailableBanner';
import { initPwaUpdateWatcher, refreshAppAndClearCaches } from './utils/pwaUpdater';
import { initStickyControls } from './utils/stickyControls';
import { scrollToTopSafe } from './utils/mediaQuery';

const emptySubscribe = () => () => {};

const UnitBreadcrumb = lazy(() =>
  import('./components/UnitBreadcrumb').then((m) => ({ default: m.UnitBreadcrumb }))
);
const UnitFaqSection = lazy(() =>
  import('./components/UnitFaqSection').then((m) => ({ default: m.UnitFaqSection }))
);
const FeedbackDialog = lazy(() => import('./components/FeedbackDialog'));
const HelpDialog = lazy(() => import('./components/HelpDialog'));
const LegalPage = lazy(() => import('./components/LegalPage'));
const ReferencePage = lazy(() => import('./components/ReferencePage'));
const NotFoundPage = lazy(() => import('./components/NotFoundPage'));

const UNIT_LAZY_ENTRIES: ReadonlyArray<{
  id: UnitId;
  Component: LazyExoticComponent<ComponentType<StandardUnitModuleProps>>;
}> = UNIT_REGISTRY.map((entry) => ({
  id: entry.id,
  Component: lazy(entry.loadModule),
}));

export interface AppProps {
  initialLocation?: {
    pathname: string;
    search: string;
    hash: string;
  };
}

type ProgressOverrideState = {
  value: StudyProgress;
  source: 'local' | 'sync' | 'reset';
} | null;

export function App({ initialLocation }: AppProps = {}) {
  const [initialParsed] = useState(() => {
    if (initialLocation) {
      return parseLocation(
        initialLocation.pathname,
        initialLocation.search,
        initialLocation.hash
      );
    }
    if (typeof window !== 'undefined') {
      return parseLocation(
        window.location.pathname,
        window.location.search,
        window.location.hash
      );
    }
    return parseLocation('/', '', '');
  });
  const isHydrated = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const storedProgress = useMemo(
    () => (isHydrated ? loadStudyProgress() : DEFAULT_PROGRESS),
    [isHydrated]
  );
  const storedTheme = useMemo(
    () => (isHydrated ? getThemePreference() : 'light'),
    [isHydrated]
  );
  const [route, setRoute] = useState<AppRoute>(initialParsed.route);
  const [selectedSubject, setSelectedSubject] = useState<SubjectId>(initialParsed.subject);
  const [locale, setLocale] = useState<Locale>(initialParsed.locale);
  const [locationSearchOverride, setLocationSearchOverride] = useState<string | null>(null);
  const [progressState, setProgressState] = useState<ProgressOverrideState>(null);
  const [themeOverride, setThemeOverride] = useState<ThemePreference | null>(null);
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const [feedbackSessionKey, setFeedbackSessionKey] = useState(0);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [helpEverOpened, setHelpEverOpened] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [feedbackContext, setFeedbackContext] = useState<FeedbackContext>({
    targetPath: buildRoutePath('home', 'all', '', initialParsed.locale),
    category: 'formula',
  });

  const progress = progressState?.value ?? storedProgress;
  const themePref = themeOverride ?? storedTheme;
  const hasRedirectedLegacyHashRef = useRef(false);
  const hasMountedSeoRef = useRef(false);
  const hasAppliedFeedbackPrefillRef = useRef(false);
  const mainRef = useRef<HTMLElement | null>(null);
  const pendingFocusRef = useRef(false);

  useEffect(() => initPwaUpdateWatcher(() => setUpdateAvailable(true)), []);

  useEffect(() => {
    const el = mainRef.current;
    if (!el) return;
    return initStickyControls(el);
  }, []);

  useEffect(() => {
    if (typeof document !== 'undefined' && document.documentElement.lang !== locale) {
      document.documentElement.lang = locale;
    }
  }, [locale]);

  useEffect(() => {
    if (progressState?.source === 'local') {
      saveStudyProgress(progressState.value);
    }
  }, [progressState]);

  // Ensure #main-content receives focus even when target route resolves asynchronously via Suspense
  useEffect(() => {
    if (!pendingFocusRef.current) return;

    const focusTarget = (): boolean => {
      const target = document.getElementById('main-content');
      if (!target) return false;
      pendingFocusRef.current = false;
      target.focus({ preventScroll: true });
      return true;
    };

    if (focusTarget()) return;

    const container = mainRef.current ?? document.body;
    const observer = new MutationObserver(() => {
      if (focusTarget()) {
        observer.disconnect();
      }
    });
    observer.observe(container, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [route, selectedSubject, locale]);

  useEffect(() => {
    const syncFromLocation = () => {
      const parsed = parseLocation(
        window.location.pathname,
        window.location.search,
        window.location.hash
      );
      if (parsed.legacyHashRedirectPath) {
        replaceHistoryUrl(parsed.legacyHashRedirectPath);
      }
      setRoute(parsed.route);
      setSelectedSubject(parsed.subject);
      setLocale(parsed.locale);
      setLocationSearchOverride(window.location.search);
    };

    const onHashChange = () => {
      if (window.location.hash.startsWith('#/')) {
        syncFromLocation();
      }
    };

    const onHistoryReplace = () => {
      const nextSearch = window.location.search;
      Promise.resolve().then(() => {
        setLocationSearchOverride((prev) => (prev === nextSearch ? prev : nextSearch));
      });
    };

    window.addEventListener(HISTORY_REPLACE_EVENT, onHistoryReplace);
    window.addEventListener('popstate', syncFromLocation);
    window.addEventListener('hashchange', onHashChange);

    if (initialParsed.legacyHashRedirectPath && !hasRedirectedLegacyHashRef.current) {
      hasRedirectedLegacyHashRef.current = true;
      replaceHistoryUrl(initialParsed.legacyHashRedirectPath);
    }

    return () => {
      window.removeEventListener(HISTORY_REPLACE_EVENT, onHistoryReplace);
      window.removeEventListener('popstate', syncFromLocation);
      window.removeEventListener('hashchange', onHashChange);
    };
  }, [initialParsed.legacyHashRedirectPath]);

  // Dynamic title, canonical, OGP, hreflang and JSON-LD update on route/locale change (skip only when SSR head already matches)
  useEffect(() => {
    if (!hasMountedSeoRef.current) {
      hasMountedSeoRef.current = true;
      const expectedPath = buildRoutePath(route, selectedSubject, '', locale);
      const docLangMatches =
        typeof document !== 'undefined' && document.documentElement.lang === locale;
      const canonicalHref =
        typeof document !== 'undefined'
          ? document.head.querySelector('link[rel="canonical"]')?.getAttribute('href') || ''
          : '';
      let canonicalMatches = false;
      try {
        canonicalMatches = canonicalHref !== '' && new URL(canonicalHref).pathname === expectedPath;
      } catch {
        canonicalMatches = false;
      }
      if (
        route !== 'not-found' &&
        !initialParsed.legacyHashRedirectPath &&
        docLangMatches &&
        canonicalMatches
      ) {
        return;
      }
    }
    void import('./utils/seoHead')
      .then((m) => m.applyRouteSeoToDocument(route, selectedSubject, locale))
      .catch(() => {});
  }, [route, selectedSubject, locale, initialParsed.legacyHashRedirectPath]);

  // Cross-tab & same-tab sync for color-scheme override and study progress
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === 'color-scheme' || e.key === null) {
        const nextTheme = getThemePreference();
        setThemeOverride(nextTheme);
        applyThemePreference(nextTheme);
      }
      if (e.key === PROGRESS_KEY_V2 || e.key === PROGRESS_KEY_V1 || e.key === null) {
        setProgressState({ value: loadStudyProgress(), source: 'sync' });
      }
    };
    const onProgressSync = () => {
      setProgressState({ value: loadStudyProgress(), source: 'sync' });
    };
    window.addEventListener('storage', onStorage);
    window.addEventListener(PROGRESS_SYNC_EVENT, onProgressSync);
    return () => {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener(PROGRESS_SYNC_EVENT, onProgressSync);
    };
  }, []);

  const updateProgress = (updater: (current: StudyProgress) => StudyProgress) => {
    setProgressState((prev) => {
      const current = prev?.value ?? storedProgress;
      const updated = updater(current);
      if (updated === current) {
        return prev;
      }
      return { value: updated, source: 'local' };
    });
  };

  const navigate = (
    nextRoute: AppRoute,
    subjectOverride?: SubjectId,
    search = '',
    localeOverride?: Locale
  ) => {
    const nextLocale = localeOverride ?? locale;
    const applyStateAndUrl = () => {
      pendingFocusRef.current = true;
      setRoute(nextRoute);
      setLocale(nextLocale);
      if (nextRoute === 'not-found') {
        setSelectedSubject('all');
      } else if (nextRoute === 'home') {
        const nextSubject = subjectOverride ?? 'all';
        setSelectedSubject(nextSubject);
        const nextPath = buildRoutePath('home', nextSubject, '', nextLocale);
        if (window.location.pathname + window.location.search !== nextPath) {
          window.history.pushState(null, '', nextPath);
        }
      } else if (nextRoute === 'legal' || nextRoute === 'reference') {
        setSelectedSubject('all');
        const nextPath = buildRoutePath(nextRoute, 'all', '', nextLocale);
        if (window.location.pathname + window.location.search !== nextPath) {
          window.history.pushState(null, '', nextPath);
        }
      } else {
        const matched = LEARNING_UNITS.find((u) => u.id === nextRoute);
        if (matched) {
          setSelectedSubject(matched.subjectId);
        }
        const nextPath = buildRoutePath(nextRoute, 'all', search, nextLocale);
        if (window.location.pathname + window.location.search !== nextPath) {
          window.history.pushState(null, '', nextPath);
        }
        updateProgress((prev) => ({ ...prev, lastVisitedUnit: nextRoute }));
      }
      setLocationSearchOverride(window.location.search);
    };

    const canViewTransition =
      typeof document !== 'undefined' &&
      typeof document.startViewTransition === 'function' &&
      !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (canViewTransition) {
      try {
        document.startViewTransition(() => {
          flushSync(applyStateAndUrl);
        });
      } catch {
        applyStateAndUrl();
      }
    } else {
      applyStateAndUrl();
    }
    scrollToTopSafe();
  };

  const handleSelectSubjectOnHome = (subject: SubjectId) => {
    setSelectedSubject(subject);
    const nextPath = buildRoutePath('home', subject, '', locale);
    if (window.location.pathname + window.location.search !== nextPath) {
      replaceHistoryUrl(nextPath);
    }
  };

  const handleSwitchLocale = (nextLocale: Locale) => {
    const currentSearch =
      typeof window !== 'undefined' &&
      route !== 'home' &&
      route !== 'legal' &&
      route !== 'reference' &&
      route !== 'not-found'
        ? window.location.search
        : '';
    const nextRoute: AppRoute = route === 'not-found' ? 'home' : route;
    const nextSubject: SubjectId = route === 'not-found' ? 'all' : selectedSubject;
    navigate(nextRoute, nextSubject, currentSearch, nextLocale);
  };

  const handleChangeTheme = (pref: ThemePreference) => {
    setThemeOverride(pref);
    applyThemePreference(pref);
  };

  const toggleUnitComplete = (unitId: UnitId) => {
    updateProgress((prev) => {
      const exists = prev.completedUnits.includes(unitId);
      const completedUnits = exists
        ? prev.completedUnits.filter((id) => id !== unitId)
        : [...prev.completedUnits, unitId];
      return { ...prev, completedUnits };
    });
  };

  const handleImportProgress = (next: StudyProgress): boolean => {
    backupCurrentProgressBeforeReplace();
    const saved = saveStudyProgress(next);
    if (!saved) return false;
    setProgressState({ value: next, source: 'sync' });
    return true;
  };

  const handleResetProgress = () => {
    resetStudyProgress();
    setProgressState({ value: DEFAULT_PROGRESS, source: 'reset' });
  };

  const activeUnit =
    route !== 'home' && route !== 'legal' && route !== 'reference' && route !== 'not-found'
      ? LEARNING_UNITS.find((u) => u.id === route)
      : undefined;
  const activeUnitCompletedExerciseIds = useMemo(
    () => (activeUnit ? getUnitCompletedExerciseIds(activeUnit.id, progress) : []),
    [activeUnit, progress]
  );
  const activeUnitTitle = activeUnit ? getUnitTitle(activeUnit, locale) : undefined;
  const currentSearch = isHydrated
    ? (locationSearchOverride ?? (window.location.search || initialParsed.search))
    : '';

  const openFeedback = (override?: Partial<FeedbackContext>) => {
    const defaultHome = buildRoutePath('home', 'all', '', locale);
    const currentPath =
      typeof window !== 'undefined'
        ? `${window.location.pathname}${window.location.search}` || defaultHome
        : defaultHome;
    setFeedbackContext({
      category: override?.category ?? 'formula',
      targetPath: override?.targetPath ?? currentPath,
      unitId: override?.unitId ?? activeUnit?.id ?? null,
      unitTitle: override?.unitTitle ?? activeUnitTitle,
      locationHint: override?.locationHint ?? '',
    });
    setFeedbackSessionKey((k) => k + 1);
    setFeedbackOpen(true);
  };

  useEffect(() => {
    if (hasAppliedFeedbackPrefillRef.current || typeof window === 'undefined') return;
    if (route !== 'home') return;
    const search = window.location.search;
    if (!search || !search.includes('feedback=')) return;
    hasAppliedFeedbackPrefillRef.current = true;
    const currentPath = `${window.location.pathname}${search}`;
    const cleanedPath = buildRoutePath('home', selectedSubject, '', locale);
    let cancelled = false;
    import('./utils/feedback')
      .then(({ parseFeedbackQueryPrefill }) => {
        if (cancelled) return;
        const prefill = parseFeedbackQueryPrefill(search);
        if (!prefill) return;
        replaceHistoryUrl(cleanedPath);
        openFeedback({
          category: prefill.category,
          targetPath: currentPath,
          unitId: null,
          unitTitle: prefill.topic || undefined,
          locationHint: prefill.topic,
        });
      })
      .catch(() => {
        // Non-fatal: ignore failed prefill chunk load
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route, selectedSubject, locale]);

  const isEn = locale === 'en';

  return (
    <LocaleProvider locale={locale}>
      <div className="app-shell flex flex-col">
        <PortalHeader
          activeRoute={route}
          activeSubject={selectedSubject}
          currentSearch={currentSearch}
          onNavigate={(nextRoute, subjectOverride) => navigate(nextRoute, subjectOverride)}
          onSwitchLocale={handleSwitchLocale}
          themePref={themePref}
          onChangeTheme={handleChangeTheme}
          onRefreshApp={refreshAppAndClearCaches}
          progress={progress}
          onImportProgress={handleImportProgress}
          onResetProgress={handleResetProgress}
          onOpenFeedback={() => openFeedback()}
          onOpenHelp={() => {
            setHelpEverOpened(true);
            setHelpOpen(true);
          }}
        />

        <main ref={mainRef} className="app-main flex-1 mx-auto w-full max-w-7xl py-2 sm:py-4">
          {updateAvailable && (
            <UpdateAvailableBanner
              onReload={() => window.location.reload()}
              onDismiss={() => setUpdateAvailable(false)}
            />
          )}
          <WipNoticeBanner
            showDisclaimerLink={route !== 'legal'}
            showFeedbackButton={!activeUnit}
            onOpenDisclaimer={() => navigate('legal')}
            onOpenFeedback={() => openFeedback()}
          />
          {activeUnit && activeUnitTitle && (
            <div className="mb-1.5 sm:mb-2.5 no-print">
              <ErrorBoundary
                resetKey={`${route}:${locale}`}
                autoReloadOnChunkError={false}
                fallback={null}
              >
                <Suspense fallback={null}>
                  <UnitBreadcrumb
                    subjectId={activeUnit.subjectId}
                    unitTitle={activeUnitTitle}
                    onNavigate={(nextRoute, subjectOverride) => navigate(nextRoute, subjectOverride)}
                  />
                </Suspense>
              </ErrorBoundary>
            </div>
          )}
          <ErrorBoundary
            locale={locale}
            resetKey={`${route}:${selectedSubject}:${locale}`}
            onReset={() => navigate('home')}
          >
            <Suspense
              fallback={
                <div
                  aria-busy="true"
                  className="app-surface loading-panel-lg rounded-xl p-6 sm:p-8 flex flex-col justify-center items-center text-center text-sm app-text-muted space-y-4"
                >
                  <progress
                    aria-label={isEn ? 'Loading learning module' : '学習モジュールを読み込み中'}
                    className="w-48"
                  />
                  <p>{isEn ? 'Loading learning module…' : '学習モジュールを読み込んでいます…'}</p>
                  <div className="w-full max-w-3xl space-y-3 pt-2 opacity-50" aria-hidden="true">
                    <div className="h-6 w-2/3 mx-auto rounded bg-[var(--surface-subtle)]" />
                    <div className="h-48 w-full rounded-xl bg-[var(--surface-subtle)]" />
                    <div className="h-32 w-full rounded-xl bg-[var(--surface-subtle)]" />
                  </div>
                </div>
              }
            >
              {route === 'home' && (
                <PortalHome
                  progress={progress}
                  selectedSubject={selectedSubject}
                  onSelectSubject={handleSelectSubjectOnHome}
                  onOpenUnit={(id, search) => navigate(id, undefined, search)}
                  onOpenReference={() => navigate('reference')}
                  onOpenFeedback={(override) => openFeedback(override)}
                />
              )}
              {activeUnit &&
                UNIT_LAZY_ENTRIES.map(({ id, Component }) =>
                  activeUnit.id === id ? (
                    <Component
                      key={`${id}:${locale}`}
                      unitId={activeUnit.id}
                      isCompleted={progress.completedUnits.includes(activeUnit.id)}
                      onToggleUnitComplete={() => toggleUnitComplete(activeUnit.id)}
                      completedExerciseIds={activeUnitCompletedExerciseIds}
                      onToggleExerciseDone={(exId) =>
                        updateProgress((prev) =>
                          applyExerciseProgressUpdate(prev, activeUnit.id, exId, 'toggle')
                        )
                      }
                      onMarkExerciseDone={(exId) =>
                        updateProgress((prev) =>
                          applyExerciseProgressUpdate(prev, activeUnit.id, exId, 'mark')
                        )
                      }
                      onBackToPortal={() => navigate('home')}
                      onNavigateUnit={(targetId, search) => navigate(targetId, undefined, search)}
                      onOpenFeedback={(override) => openFeedback(override)}
                    />
                  ) : null
                )}
              {route === 'reference' && (
                <ReferencePage
                  onOpenUnit={(id) => navigate(id)}
                  onBackToPortal={() => navigate('home')}
                  onOpenFeedback={() => openFeedback({ category: 'formula' })}
                />
              )}
              {route === 'legal' && <LegalPage onBackToPortal={() => navigate('home')} />}
              {route === 'not-found' && (
                <NotFoundPage
                  onNavigate={(nextRoute, subjectOverride) => navigate(nextRoute, subjectOverride)}
                />
              )}
              {activeUnit && (
                <div className="mt-6">
                  <ErrorBoundary
                    resetKey={`${activeUnit.id}:${locale}`}
                    autoReloadOnChunkError={false}
                    fallback={null}
                  >
                    <Suspense fallback={null}>
                      <UnitFaqSection
                        unitId={activeUnit.id}
                        onOpenFeedback={(override) => openFeedback(override)}
                        onNavigateUnit={(targetId) => navigate(targetId)}
                        onOpenReference={() => navigate('reference')}
                      />
                    </Suspense>
                  </ErrorBoundary>
                </div>
              )}
            </Suspense>
          </ErrorBoundary>
        </main>

        {feedbackSessionKey > 0 && (
          <ErrorBoundary
            resetKey={String(feedbackSessionKey)}
            autoReloadOnChunkError={false}
            fallback={null}
          >
            <Suspense fallback={null}>
              <FeedbackDialog
                key={feedbackSessionKey}
                open={feedbackOpen}
                initialContext={feedbackContext}
                onClose={() => setFeedbackOpen(false)}
              />
            </Suspense>
          </ErrorBoundary>
        )}

        {helpEverOpened && (
          <ErrorBoundary
            resetKey={String(helpOpen)}
            autoReloadOnChunkError={false}
            fallback={null}
          >
            <Suspense fallback={null}>
              <HelpDialog
                open={helpOpen}
                onClose={() => setHelpOpen(false)}
                onOpenReference={() => navigate('reference')}
                onOpenLegal={() => navigate('legal')}
                onOpenFeedback={() => openFeedback()}
              />
            </Suspense>
          </ErrorBoundary>
        )}

        <footer className="app-footer border-t border-[var(--border-subtle)] pt-5 text-xs app-text-muted">
          <div className="mx-auto max-w-7xl flex flex-wrap items-center justify-between gap-2">
            <span>
              {isEn
                ? 'Doboku no Manabiya — Civil engineering & optimization learning portal'
                : '土木の学び舎 — 土木工学・数理計画学習ポータル'}
            </span>
            <div className="flex flex-wrap items-center gap-4">
              <span>
                {isEn
                  ? 'Japanese textbook conventions (Soil Mechanics: compression positive)'
                  : '日本の大学・高専 教科書準拠（土質力学：圧縮正）'}
              </span>
              <button
                type="button"
                onClick={() => openFeedback()}
                className="inline-flex items-center min-h-6 py-0.5 underline hover:text-[var(--text-primary)] cursor-pointer no-print"
              >
                {isEn ? 'Report error / feedback' : '誤り報告・ご意見'}
              </button>
              <a
                href="https://github.com/skyblueao77/dobokunomanabiya/releases"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 min-h-6 py-0.5 underline hover:text-[var(--text-primary)] cursor-pointer"
              >
                <span>{isEn ? 'Changelog (GitHub)' : '更新履歴 (GitHub)'}</span>
                <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
              </a>
              <a
                href={buildRoutePath('reference', 'all', '', locale)}
                onClick={(e) => handleSpaLinkClick(e, () => navigate('reference'))}
                className="inline-flex items-center min-h-6 py-0.5 underline hover:text-[var(--text-primary)] cursor-pointer"
              >
                {isEn ? 'Formula cheat sheet & unit converter' : '公式チートシート・単位換算'}
              </a>
              <a
                href={buildRoutePath('legal', 'all', '', locale)}
                onClick={(e) => handleSpaLinkClick(e, () => navigate('legal'))}
                className="inline-flex items-center min-h-6 py-0.5 underline hover:text-[var(--text-primary)] cursor-pointer"
              >
                {isEn
                  ? 'Terms, disclaimer, privacy, ethics & accessibility'
                  : '利用規約・免責事項・プライバシーポリシー・技術者倫理・アクセシビリティ方針'}
              </a>
            </div>
          </div>
        </footer>
      </div>
    </LocaleProvider>
  );
}

export default App;

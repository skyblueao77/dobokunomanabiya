import React, { useEffect, useId, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  MessageSquareWarning,
  Send,
  X,
} from 'lucide-react';
import {
  MAX_FEEDBACK_MESSAGE_LENGTH,
  MAX_LOCATION_HINT_LENGTH,
  MIN_FEEDBACK_MESSAGE_LENGTH,
  buildPrefilledGitHubIssueUrl,
  getFeedbackCategoryLabel,
  getFeedbackCategoryOptions,
  getFeedbackValidationMessage,
  maskPii,
  validateFeedbackPayload,
  type FeedbackCategory,
  type FeedbackContext,
} from '../utils/feedback';
import { buildRoutePath } from '../utils/router';
import { useI18n } from '../utils/i18n';
import { useClipboardCopy } from '../utils/clipboard';
import {
  TURNSTILE_SCRIPT_URL,
  toTrustedTurnstileScriptUrl,
} from '../utils/trustedTypes';
import { closeDialogSafe, useModalDialog } from '../utils/useModalDialog';
import type { UnitId } from '../data/unitRegistry';

const TURNSTILE_SITE_KEY = '0x4AAAAAAHMGpDd2CN6ZQzjK';
const TURNSTILE_ACTION = 'feedback';
const TURNSTILE_SCRIPT_ID = 'cf-turnstile-api-script';

interface TurnstileRenderOptions {
  sitekey: string;
  action: string;
  language?: string;
  theme?: 'auto' | 'light' | 'dark';
  callback?: (token: string) => void;
  'expired-callback'?: () => void;
  'error-callback'?: (errorCode?: string) => boolean | void;
}

interface TurnstileApi {
  render: (container: HTMLElement, options: TurnstileRenderOptions) => string;
  reset: (widgetId?: string) => void;
  remove: (widgetId?: string) => void;
}

let turnstileScriptPromise: Promise<TurnstileApi> | null = null;

function resolveTurnstileTheme(): 'auto' | 'light' | 'dark' {
  const scheme = document.querySelector('meta[name="color-scheme"]')?.getAttribute('content');
  if (scheme === 'dark') return 'dark';
  if (scheme === 'light') return 'light';
  return 'auto';
}

function loadTurnstileApi(): Promise<TurnstileApi> {
  const win = window as Window & { turnstile?: TurnstileApi };
  if (win.turnstile) {
    return Promise.resolve(win.turnstile);
  }
  if (turnstileScriptPromise) {
    return turnstileScriptPromise;
  }

  turnstileScriptPromise = new Promise<TurnstileApi>((resolve, reject) => {
    const existing = document.getElementById(TURNSTILE_SCRIPT_ID) as HTMLScriptElement | null;
    const script = existing ?? document.createElement('script');

    const handleLoad = () => {
      if (win.turnstile) {
        resolve(win.turnstile);
      } else {
        turnstileScriptPromise = null;
        reject(new Error('Turnstile API unavailable after script load'));
      }
    };

    const handleError = () => {
      turnstileScriptPromise = null;
      script.remove();
      reject(new Error('Failed to load Turnstile script'));
    };

    script.addEventListener('load', handleLoad, { once: true });
    script.addEventListener('error', handleError, { once: true });

    if (!existing) {
      script.id = TURNSTILE_SCRIPT_ID;
      script.async = true;
      script.defer = true;
      script.src = toTrustedTurnstileScriptUrl(TURNSTILE_SCRIPT_URL);
      document.head.appendChild(script);
    }
  });

  return turnstileScriptPromise;
}

interface FeedbackDialogProps {
  open: boolean;
  initialContext: FeedbackContext;
  onClose: () => void;
}

export const FeedbackDialog: React.FC<FeedbackDialogProps> = ({
  open,
  initialContext,
  onClose,
}) => {
  const { locale, isEn, t } = useI18n();
  const categoryOptions = getFeedbackCategoryOptions(locale);

  const baseId = useId();
  const titleId = `${baseId}-title`;
  const messageId = `${baseId}-message`;
  const messageHelpId = `${baseId}-message-help`;
  const messageErrId = `${baseId}-message-err`;
  const hintId = `${baseId}-hint`;
  const includeUrlId = `${baseId}-include-url`;

  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const messageRef = useRef<HTMLTextAreaElement | null>(null);
  const turnstileContainerRef = useRef<HTMLDivElement | null>(null);
  const turnstileWidgetIdRef = useRef<string | null>(null);
  const turnstileApiRef = useRef<TurnstileApi | null>(null);

  const [category, setCategory] = useState<FeedbackCategory>(
    initialContext.category ?? 'formula'
  );
  const [locationHint, setLocationHint] = useState(initialContext.locationHint ?? '');
  const [message, setMessage] = useState('');
  const [includeUrl, setIncludeUrl] = useState(true);
  const [website, setWebsite] = useState('');
  const [messageError, setMessageError] = useState('');
  const [turnstileToken, setTurnstileToken] = useState('');
  const [turnstileError, setTurnstileError] = useState('');
  const [submitState, setSubmitState] = useState<
    | { kind: 'idle' }
    | { kind: 'submitting' }
    | { kind: 'success'; reportId: string }
    | { kind: 'error'; detail: string }
  >({ kind: 'idle' });
  const { status: copyReportStatus, copy: copyReport } = useClipboardCopy({ resetMs: 2500 });
  const copiedFallback = copyReportStatus === 'copied';

  const hasDraft = message.trim().length > 0 || locationHint.trim().length > 0;

  useModalDialog({
    dialogRef,
    open,
    onClose,
    allowLightDismiss: !hasDraft,
  });

  const showTurnstile = open && submitState.kind !== 'success';

  useEffect(() => {
    if (!showTurnstile) return;
    const container = turnstileContainerRef.current;
    if (!container) return;

    let cancelled = false;
    setTurnstileError('');

    loadTurnstileApi()
      .then((api) => {
        if (cancelled || !turnstileContainerRef.current) return;
        turnstileApiRef.current = api;
        turnstileWidgetIdRef.current = api.render(turnstileContainerRef.current, {
          sitekey: TURNSTILE_SITE_KEY,
          action: TURNSTILE_ACTION,
          language: isEn ? 'en' : 'ja',
          theme: resolveTurnstileTheme(),
          callback: (token: string) => {
            if (cancelled) return;
            setTurnstileToken(token);
            setTurnstileError('');
          },
          'expired-callback': () => {
            if (cancelled) return;
            setTurnstileToken('');
            setTurnstileError(
              isEn
                ? 'Security check expired. Please verify again before submitting.'
                : 'セキュリティ確認の有効期限が切れました。再度確認を完了してから送信してください。'
            );
          },
          'error-callback': () => {
            if (cancelled) return true;
            setTurnstileToken('');
            setTurnstileError(
              isEn
                ? 'Security check could not be completed. Please retry or use GitHub Issues below.'
                : 'セキュリティ確認を完了できませんでした。再試行するか、下の GitHub Issues をご利用ください。'
            );
            return true;
          },
        });
      })
      .catch(() => {
        if (cancelled) return;
        setTurnstileToken('');
        setTurnstileError(
          isEn
            ? 'Failed to load the security check. Please retry later or use GitHub Issues below.'
            : 'セキュリティ確認を読み込めませんでした。時間をおいて再度お試しいただくか、下の GitHub Issues をご利用ください。'
        );
      });

    return () => {
      cancelled = true;
      setTurnstileToken('');
      if (turnstileApiRef.current && turnstileWidgetIdRef.current !== null) {
        try {
          turnstileApiRef.current.remove(turnstileWidgetIdRef.current);
        } catch {
          // ignore cleanup errors if DOM node was already detached
        }
        turnstileWidgetIdRef.current = null;
      }
    };
  }, [showTurnstile, isEn]);

  const resetTurnstileWidget = () => {
    setTurnstileToken('');
    if (turnstileApiRef.current && turnstileWidgetIdRef.current !== null) {
      try {
        turnstileApiRef.current.reset(turnstileWidgetIdRef.current);
      } catch {
        // ignore reset errors if widget was already removed
      }
    }
  };

  const defaultHomePath = buildRoutePath('home', 'all', '', locale);
  const effectiveTargetPath = includeUrl
    ? initialContext.targetPath || defaultHomePath
    : initialContext.unitId
      ? buildRoutePath(initialContext.unitId as UnitId, 'all', '', locale)
      : defaultHomePath;

  const validateMessageField = (value: string): string => {
    const check = validateFeedbackPayload({
      category,
      message: value,
      locationHint,
      targetPath: effectiveTargetPath,
      unitId: initialContext.unitId ?? undefined,
      website: '',
    });
    if (!check.ok && check.field === 'message') {
      return getFeedbackValidationMessage(check.code, check.error, locale);
    }
    return '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitState.kind === 'submitting') return;

    const payload = {
      category,
      message,
      locationHint,
      targetPath: effectiveTargetPath,
      unitId: initialContext.unitId ?? undefined,
      website,
    };

    const check = validateFeedbackPayload(payload);
    if (!check.ok && !check.spam) {
      const localizedErr = getFeedbackValidationMessage(check.code, check.error, locale);
      if (check.field === 'message') {
        setMessageError(localizedErr);
        messageRef.current?.focus();
      } else {
        setSubmitState({ kind: 'error', detail: localizedErr });
      }
      return;
    }

    if (!turnstileToken) {
      setTurnstileError(
        t(
          'セキュリティ確認の完了をお待ちください。完了しない場合はページを再読み込みするか、下の GitHub Issues をご利用ください。',
          'Please wait for the security check to complete. If it does not load, reload the page or use GitHub Issues below.'
        )
      );
      return;
    }

    setMessageError('');
    setTurnstileError('');
    setSubmitState({ kind: 'submitting' });

    let succeeded = false;
    try {
      const res = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...payload,
          'cf-turnstile-response': turnstileToken,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        field?: string;
        reportId?: string;
        error?: string;
      };
      if (!res.ok || !json.ok) {
        const defaultServerMsg = t(
          'サーバーへの送信に失敗しました。下のボタンから内容をコピーまたは GitHub Issues をご利用ください。',
          'Server submission failed. You can copy your report below or open a prefilled GitHub Issue.'
        );
        const detail = isEn
          ? res.status === 429
            ? 'Submission rate limit reached. Please wait a minute and try again.'
            : res.status === 413
              ? 'Submission payload is too large (max 8 KB).'
              : res.status === 403
                ? json.field === 'turnstile'
                  ? 'Security verification failed. Please complete the check and try again.'
                  : 'Request origin is not permitted.'
                : defaultServerMsg
          : json.error || defaultServerMsg;
        setSubmitState({
          kind: 'error',
          detail,
        });
        return;
      }
      succeeded = true;
      setSubmitState({ kind: 'success', reportId: json.reportId ?? 'accepted' });
      setMessage('');
      setLocationHint('');
      setTurnstileToken('');
    } catch {
      setSubmitState({
        kind: 'error',
        detail: t(
          '通信に失敗しました（オフライン等の可能性）。入力内容は保持されているため、コピーまたは GitHub Issues 経由でお知らせいただけます。',
          'Network error (you may be offline). Your draft is preserved—copy your text below or submit via GitHub Issues.'
        ),
      });
    } finally {
      // Turnstile tokens are single-use; reset after any non-final submission attempt
      if (!succeeded) {
        resetTurnstileWidget();
      }
    }
  };

  const handleCopyReport = async () => {
    const safePath = maskPii(effectiveTargetPath);
    const safeHint = maskPii(locationHint.trim());
    const safeMsg = maskPii(message.trim());
    const summary = isEn
      ? [
          `Category: ${getFeedbackCategoryLabel(category, locale)}`,
          `Target Path: ${safePath}`,
          ...(safeHint ? [`Section: ${safeHint}`] : []),
          `Details:\n${safeMsg}`,
        ].join('\n')
      : [
          `種別: ${getFeedbackCategoryLabel(category, locale)}`,
          `対象パス: ${safePath}`,
          ...(safeHint ? [`該当箇所: ${safeHint}`] : []),
          `詳細:\n${safeMsg}`,
        ].join('\n');
    await copyReport(summary);
  };

  const githubIssueUrl = buildPrefilledGitHubIssueUrl(
    {
      category,
      targetPath: effectiveTargetPath,
      unitTitle: initialContext.unitTitle,
      locationHint,
      message,
    },
    locale
  );

  const dialogClosedBy = hasDraft ? 'closerequest' : 'any';

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      {...({ closedby: dialogClosedBy } as Record<string, string>)}
      onClose={() => {
        if (dialogRef.current) {
          dialogRef.current.returnValue = '';
        }
        onClose();
      }}
      className="dialog-feedback rounded-2xl p-0 shadow-2xl overflow-y-auto"
    >
      <div className="p-5 sm:p-6 space-y-4">
        <div className="flex items-start justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
          <div className="space-y-1">
            <h2 id={titleId} className="text-base sm:text-lg font-bold inline-flex items-center gap-2">
              <MessageSquareWarning
                className="h-5 w-5 text-amber-700 dark:text-amber-400 shrink-0"
                aria-hidden="true"
              />
              <span>{t('誤りの報告・改善リクエスト', 'Report error / feedback')}</span>
            </h2>
            <p className="text-xs app-text-muted leading-relaxed">
              {t(
                'ログイン不要・匿名で送信できます。送信内容はメールアドレス・電話番号の自動マスク処理後に、公開の GitHub Issues（github.com/skyblueao77/dobokunomanabiya/issues）へ自動登録される場合があります。個人情報・学籍番号・機密資料は絶対に入力しないでください。',
                'No login required — submit anonymously. After automated email/phone masking, submissions may be automatically published to public GitHub Issues (github.com/skyblueao77/dobokunomanabiya/issues). Never enter personal info, student IDs, or confidential materials.'
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={() => closeDialogSafe(dialogRef.current, 'close-btn', onClose)}
            aria-label={t('報告ダイアログを閉じる', 'Close feedback dialog')}
            className="interactive-btn app-surface rounded-lg p-2 text-xs font-semibold cursor-pointer shrink-0"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {submitState.kind === 'success' ? (
          <div className="space-y-4 py-2">
            <div
              role="status"
              aria-live="polite"
              className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-4 space-y-2"
            >
              <p className="text-sm font-bold text-emerald-800 dark:text-emerald-300 inline-flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span>{t('送っていただきありがとうございます', 'Thanks for the report')}</span>
              </p>
              <p className="text-xs sm:text-sm leading-relaxed">
                {t(
                  '内容を確認して、符号や計算手順にずれがあれば直します。',
                  'We will review the details and fix any sign, unit, or calculation errors.'
                )}
              </p>
              <p className="text-xs font-mono-num app-text-muted">
                {t('受付ID:', 'Report ID:')} {submitState.reportId.slice(0, 8)}
              </p>
              <p className="text-xs app-text-muted">
                {t('修正状況の確認や追記が必要な場合は ', 'Need to track progress or add details? Visit ')}
                <a
                  href="https://github.com/skyblueao77/dobokunomanabiya/issues"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline hover:text-[var(--text-primary)] inline-flex items-center gap-0.5"
                >
                  <span>GitHub Issues</span>
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
                {isEn ? '.' : ' もご利用いただけます。'}
              </p>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => closeDialogSafe(dialogRef.current, 'done', onClose)}
                className="interactive-btn rounded-lg bg-blue-700 text-white px-4 py-2 text-xs sm:text-sm font-semibold cursor-pointer"
              >
                {t('元の画面に戻る', 'Return to page')}
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={(e) => void handleSubmit(e)} noValidate className="space-y-4">
            {/* ハニーポット（スパム対策・支援技術から非表示） */}
            <input
              type="text"
              name="website"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              tabIndex={-1}
              aria-hidden="true"
              autoComplete="off"
              className="visually-hidden"
            />

            {/* 対象ページコンテキスト表示 & 添付選択 */}
            <div className="app-surface-subtle rounded-xl p-3 space-y-2 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-1">
                <span className="font-bold">
                  {t('対象ページ・再現条件', 'Target Page & Context')}
                </span>
                {initialContext.unitTitle && (
                  <span className="app-text-muted truncate max-w-full">
                    {initialContext.unitTitle}
                  </span>
                )}
              </div>
              <code className="block rounded bg-[var(--surface-card)] border border-[var(--border-subtle)] px-2.5 py-1.5 font-mono-num text-xs break-all">
                {effectiveTargetPath}
              </code>
              <label htmlFor={includeUrlId} className="inline-flex items-center gap-2 cursor-pointer py-0.5">
                <input
                  id={includeUrlId}
                  type="checkbox"
                  checked={includeUrl}
                  onChange={(e) => setIncludeUrl(e.target.checked)}
                  className="h-4 w-4 accent-[var(--accent-color)]"
                />
                <span>
                  {t(
                    '現在のページURL・計算パラメータを一緒に送信する（原因特定に役立ちます）',
                    'Include current page URL and simulator parameters (helps reproduce issues)'
                  )}
                </span>
              </label>
            </div>

            {/* 種別選択（4択ラジオ） */}
            <fieldset className="space-y-2">
              <legend className="text-xs sm:text-sm font-bold mb-1">
                {t('報告・リクエストの種別', 'Feedback Category')}{' '}
                <span className="text-red-700 dark:text-red-400" aria-hidden="true">*</span>
              </legend>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {categoryOptions.map((opt) => {
                  const checked = category === opt.id;
                  return (
                    <label
                      key={opt.id}
                      className={`flex items-start gap-2 rounded-lg p-2.5 text-xs cursor-pointer border-2 transition-colors ${
                        checked
                          ? 'border-blue-600 dark:border-blue-400 bg-blue-600/10'
                          : 'border-[var(--border-subtle)] app-surface-subtle'
                      }`}
                    >
                      <input
                        type="radio"
                        name="feedback-category"
                        value={opt.id}
                        checked={checked}
                        onChange={() => setCategory(opt.id)}
                        className="mt-0.5 shrink-0 accent-[var(--accent-color)]"
                      />
                      <span className="space-y-0.5">
                        <span className="block font-bold">{opt.label}</span>
                        <span className="block app-text-muted leading-snug">{opt.hint}</span>
                      </span>
                    </label>
                  );
                })}
              </div>
            </fieldset>

            {/* 該当箇所（任意） */}
            <div className="space-y-1">
              <label htmlFor={hintId} className="block text-xs sm:text-sm font-bold">
                {t('該当箇所・機能名（任意）', 'Section / Feature (Optional)')}
              </label>
              <input
                id={hintId}
                name="locationHint"
                type="text"
                maxLength={MAX_LOCATION_HINT_LENGTH}
                value={locationHint}
                onChange={(e) => setLocationHint(e.target.value)}
                placeholder={t(
                  '例：第2章 演習問題1、受働土圧の式、スマホのグラフ表示 など',
                  'e.g., Chapter 2 Exercise 1, Passive pressure formula Kp, Mobile chart layout'
                )}
                className="app-surface w-full rounded-lg px-3 py-2 text-[max(1rem,1em)]"
              />
            </div>

            {/* 詳細内容（必須） */}
            <div className="space-y-1">
              <label htmlFor={messageId} className="block text-xs sm:text-sm font-bold">
                {t('詳細内容', 'Details')}{' '}
                <span className="text-red-700 dark:text-red-400" aria-hidden="true">*</span>
              </label>
              <textarea
                ref={messageRef}
                id={messageId}
                name="message"
                rows={4}
                required
                minLength={MIN_FEEDBACK_MESSAGE_LENGTH}
                maxLength={MAX_FEEDBACK_MESSAGE_LENGTH}
                value={message}
                aria-invalid={messageError ? 'true' : undefined}
                aria-describedby={`${messageHelpId}${messageError ? ` ${messageErrId}` : ''}`}
                onChange={(e) => {
                  const next = e.target.value;
                  setMessage(next);
                  if (messageError) {
                    setMessageError(validateMessageField(next));
                  }
                }}
                onBlur={(e) => {
                  if (e.target.value.length > 0) {
                    setMessageError(validateMessageField(e.target.value));
                  }
                }}
                placeholder={
                  isEn
                    ? `Describe the error, expected formula, or suggested improvement (${MIN_FEEDBACK_MESSAGE_LENGTH}–${MAX_FEEDBACK_MESSAGE_LENGTH} chars)`
                    : `気づいた誤りや正しい式の候補、改善してほしい点をご記入ください（${MIN_FEEDBACK_MESSAGE_LENGTH}〜${MAX_FEEDBACK_MESSAGE_LENGTH}文字）`
                }
                className="app-surface w-full rounded-lg px-3 py-2 text-[max(1rem,1em)] leading-relaxed"
              />
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs app-text-muted">
                <span id={messageHelpId}>
                  {t(
                    '氏名・メールアドレス・電話番号などの個人情報は入力しないでください。',
                    'Please do not include personal information such as your name, email, or phone number.'
                  )}
                </span>
                <span className="font-mono-num shrink-0">
                  {message.length} / {MAX_FEEDBACK_MESSAGE_LENGTH}
                </span>
              </div>
              {messageError && (
                <p
                  id={messageErrId}
                  role="alert"
                  className="text-xs font-semibold text-red-700 dark:text-red-400 inline-flex items-center gap-1"
                >
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{messageError}</span>
                </p>
              )}
            </div>

            {/* Cloudflare Turnstile（ボット対策・ダイアログ表示時のみ遅延読み込み） */}
            <div className="space-y-1.5">
              <div ref={turnstileContainerRef} className="min-h-[65px]" />
              {turnstileError && (
                <p
                  role="alert"
                  className="text-xs font-semibold text-red-700 dark:text-red-400 inline-flex items-center gap-1"
                >
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{turnstileError}</span>
                </p>
              )}
            </div>

            {submitState.kind === 'error' && (
              <div
                role="alert"
                className="rounded-xl border border-red-500/45 bg-red-500/10 p-3 space-y-2 text-xs"
              >
                <p className="font-semibold text-red-700 dark:text-red-300">{submitState.detail}</p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => void handleCopyReport()}
                    className="interactive-btn app-surface inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 font-semibold cursor-pointer"
                  >
                    {copiedFallback ? (
                      <Check className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    <span>
                      {copiedFallback
                        ? t('コピーしました', 'Copied')
                        : t('報告内容をコピー', 'Copy Report')}
                    </span>
                  </button>
                  <a
                    href={githubIssueUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="interactive-btn app-surface inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 font-semibold"
                  >
                    <span>{t('GitHub Issues で開く', 'Open GitHub Issue')}</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--border-subtle)]">
              <a
                href={githubIssueUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs app-text-muted underline hover:text-[var(--text-primary)] inline-flex items-center gap-1 py-1"
              >
                <span>{t('自分の GitHub アカウントで起票する', 'Open with your GitHub account')}</span>
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>

              <div className="flex flex-wrap items-center gap-2 ml-auto">
                <button
                  type="button"
                  onClick={() => closeDialogSafe(dialogRef.current, 'cancel', onClose)}
                  className="interactive-btn app-surface rounded-lg px-4 py-2 text-xs sm:text-sm font-semibold cursor-pointer"
                >
                  {t('キャンセル', 'Cancel')}
                </button>
                <button
                  type="submit"
                  disabled={submitState.kind === 'submitting'}
                  className="interactive-btn inline-flex items-center gap-1.5 rounded-lg bg-blue-700 text-white px-4 py-2 text-xs sm:text-sm font-semibold cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  <Send className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {submitState.kind === 'submitting'
                      ? t('送信中…', 'Submitting…')
                      : t('匿名で送信する', 'Submit Anonymously')}
                  </span>
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </dialog>
  );
};

export default FeedbackDialog;

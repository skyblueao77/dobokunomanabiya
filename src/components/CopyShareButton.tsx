import React, { useEffect, useRef, useState } from 'react';
import { Check, Share2, AlertCircle } from 'lucide-react';
import { useI18n } from '../utils/i18n';

interface CopyShareButtonProps {
  getTextToCopy: () => string;
  label?: string;
  ariaLabel?: string;
  compact?: boolean;
}

function legacyCopy(text: string): boolean {
  const previousFocus =
    document.activeElement instanceof HTMLElement ? document.activeElement : null;
  const field = Object.assign(document.createElement('textarea'), { value: text });
  field.setAttribute('readonly', '');
  field.style.cssText = 'position:fixed;inset-block-start:0;opacity:0';
  document.body.append(field);
  field.select();
  try {
    return document.execCommand('copy');
  } finally {
    field.remove();
    previousFocus?.focus({ preventScroll: true });
  }
}

export const CopyShareButton: React.FC<CopyShareButtonProps> = ({
  getTextToCopy,
  label,
  ariaLabel,
  compact = false,
}) => {
  const { t } = useI18n();
  const resolvedLabel = label ?? t('条件リンクをコピー', 'Copy Link');
  const [status, setStatus] = useState<'idle' | 'copied' | 'failed'>('idle');
  const [liveMessage, setLiveMessage] = useState('');
  const timerRef = useRef<number | null>(null);
  const lastAnnouncementRef = useRef('');

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const handleCopy = async () => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    const text = getTextToCopy();
    let ok = false;
    try {
      await navigator.clipboard.writeText(text);
      ok = true;
    } catch {
      ok = legacyCopy(text);
    }

    setStatus(ok ? 'copied' : 'failed');
    let msg = ok
      ? t('URLをコピーしました', 'URL copied')
      : t('コピーに失敗しました', 'Copy failed');
    if (msg === lastAnnouncementRef.current) {
      msg += '\u00A0';
    }
    lastAnnouncementRef.current = msg;
    setLiveMessage(msg);

    timerRef.current = window.setTimeout(() => {
      setStatus('idle');
      setLiveMessage('');
    }, 2200);
  };

  return (
    <span className="inline-flex items-center gap-2">
      <button
        type="button"
        onClick={handleCopy}
        aria-label={status === 'copied' ? undefined : ariaLabel}
        data-copied={status === 'copied' ? '' : undefined}
        data-failed={status === 'failed' ? '' : undefined}
        className={`interactive-btn app-surface inline-flex items-center gap-1.5 rounded-lg text-xs font-semibold cursor-pointer min-h-7 min-w-7 ${
          compact ? 'px-2.5 py-1' : 'px-3 py-1.5'
        }`}
      >
        {status === 'copied' ? (
          <Check className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
        ) : status === 'failed' ? (
          <AlertCircle className="h-3.5 w-3.5 text-red-700 dark:text-red-400" aria-hidden="true" />
        ) : (
          <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
        )}
        <span>{status === 'copied' ? t('コピー完了', 'Copied') : resolvedLabel}</span>
      </button>
      <span
        role="status"
        className={
          compact
            ? 'visually-hidden'
            : `text-xs font-medium ${
                status === 'failed'
                  ? 'text-red-700 dark:text-red-400'
                  : 'text-emerald-700 dark:text-emerald-400'
              }`
        }
      >
        {liveMessage}
      </span>
    </span>
  );
};

import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, Check, Copy } from 'lucide-react';
import { useI18n } from '../utils/i18n';

interface CopyTextButtonProps {
  getTextToCopy: () => string;
  label: string;
  copiedLabel?: string;
  ariaLabel?: string;
  className?: string;
}

function legacyCopyWithFocusRestore(text: string): boolean {
  const previousFocus = document.activeElement as HTMLElement | null;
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

export const CopyTextButton: React.FC<CopyTextButtonProps> = ({
  getTextToCopy,
  label,
  copiedLabel,
  ariaLabel,
  className = '',
}) => {
  const { t } = useI18n();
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
    if (!text) return;

    let ok = false;
    try {
      await navigator.clipboard.writeText(text);
      ok = true;
    } catch {
      ok = legacyCopyWithFocusRestore(text);
    }

    setStatus(ok ? 'copied' : 'failed');
    let msg = ok
      ? (copiedLabel ?? t('コピーしました', 'Copied'))
      : t('コピーに失敗しました', 'Copy failed');
    if (msg === lastAnnouncementRef.current) {
      msg += '\u00A0';
    }
    lastAnnouncementRef.current = msg;
    setLiveMessage(msg);

    timerRef.current = window.setTimeout(() => {
      setStatus('idle');
      setLiveMessage('');
    }, 2000);
  };

  return (
    <span className="inline-flex items-center gap-2">
      <button
        type="button"
        onClick={handleCopy}
        aria-label={ariaLabel}
        data-copied={status === 'copied' ? '' : undefined}
        data-failed={status === 'failed' ? '' : undefined}
        className={`interactive-btn app-surface inline-flex items-center gap-1.5 rounded-lg min-h-6 min-w-6 px-2.5 py-1.5 text-xs font-semibold cursor-pointer ${className}`}
      >
        {status === 'copied' ? (
          <Check className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400 shrink-0" aria-hidden="true" />
        ) : status === 'failed' ? (
          <AlertCircle className="h-3.5 w-3.5 text-red-700 dark:text-red-400 shrink-0" aria-hidden="true" />
        ) : (
          <Copy className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        )}
        <span>{status === 'copied' ? (copiedLabel ?? t('コピー完了', 'Copied')) : label}</span>
      </button>
      <span
        role="status"
        className={`text-xs font-medium ${
          status === 'failed'
            ? 'text-red-700 dark:text-red-400'
            : 'text-emerald-700 dark:text-emerald-400'
        }`}
      >
        {liveMessage}
      </span>
    </span>
  );
};

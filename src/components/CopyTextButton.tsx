import React from 'react';
import { AlertCircle, Check, Copy } from 'lucide-react';
import { useI18n } from '../utils/i18n';
import { useClipboardCopy } from '../utils/clipboard';

interface CopyTextButtonProps {
  getTextToCopy: () => string;
  label: string;
  copiedLabel?: string;
  ariaLabel?: string;
  className?: string;
}

export const CopyTextButton: React.FC<CopyTextButtonProps> = ({
  getTextToCopy,
  label,
  copiedLabel,
  ariaLabel,
  className = '',
}) => {
  const { t } = useI18n();
  const { status, liveMessage, copy } = useClipboardCopy({ resetMs: 2000 });

  const handleCopy = () => {
    const text = getTextToCopy();
    if (!text) return;
    void copy(text, {
      success: copiedLabel ?? t('コピーしました', 'Copied'),
      failure: t('コピーに失敗しました', 'Copy failed'),
    });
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

import React from 'react';
import { Check, Link2, Share2, AlertCircle } from 'lucide-react';
import { useI18n } from '../utils/i18n';
import { useClipboardCopy } from '../utils/clipboard';

interface CopyShareButtonProps {
  getTextToCopy: () => string;
  label?: string;
  ariaLabel?: string;
  compact?: boolean;
  iconOnly?: boolean;
  menuItem?: boolean;
}

export const CopyShareButton: React.FC<CopyShareButtonProps> = ({
  getTextToCopy,
  label,
  ariaLabel,
  compact = false,
  iconOnly = false,
  menuItem = false,
}) => {
  const { t } = useI18n();
  const resolvedLabel = label ?? t('条件リンクをコピー', 'Copy link');
  const { status, liveMessage, copy } = useClipboardCopy({ resetMs: 2200 });

  const handleCopy = () => {
    void copy(getTextToCopy(), {
      success: t('URLをコピーしました', 'URL copied'),
      failure: t('コピーに失敗しました', 'Copy failed'),
    });
  };

  const Icon = iconOnly ? Link2 : Share2;
  const buttonClass = iconOnly
    ? 'interactive-btn inline-flex items-center justify-center rounded-md p-1.5 min-h-[32px] min-w-[32px] app-text-muted hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] border border-transparent hover:border-[var(--border-subtle)] cursor-pointer'
    : menuItem
      ? 'flex w-full items-center gap-2 rounded-sm px-2.5 py-2 text-start text-xs font-medium hover:bg-[var(--surface-subtle)] cursor-pointer min-h-[40px] sm:min-h-[34px]'
      : `interactive-btn app-surface inline-flex items-center gap-1.5 rounded-lg text-xs font-semibold cursor-pointer min-h-7 min-w-7 ${
          compact ? 'px-2.5 py-1' : 'px-3 py-1.5'
        }`;

  return (
    <span className={menuItem ? 'block w-full' : 'inline-flex items-center gap-2'}>
      <button
        type="button"
        onClick={handleCopy}
        aria-label={iconOnly ? (status === 'copied' ? t('コピー完了', 'Copied') : (ariaLabel ?? resolvedLabel)) : status === 'copied' ? undefined : ariaLabel}
        title={iconOnly ? (ariaLabel ?? resolvedLabel) : undefined}
        data-copied={status === 'copied' ? '' : undefined}
        data-failed={status === 'failed' ? '' : undefined}
        className={buttonClass}
      >
        {status === 'copied' ? (
          <Check className="h-3.5 w-3.5 shrink-0 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
        ) : status === 'failed' ? (
          <AlertCircle className="h-3.5 w-3.5 shrink-0 text-red-700 dark:text-red-400" aria-hidden="true" />
        ) : (
          <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        )}
        {!iconOnly && (
          <span>{status === 'copied' ? t('コピー完了', 'Copied') : resolvedLabel}</span>
        )}
      </button>
      <span
        role="status"
        className={
          compact || iconOnly || menuItem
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

import React, { useEffect, useId, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  ChevronDown,
  HelpCircle,
  MessageSquareWarning,
  X,
} from 'lucide-react';
import { getPortalHomeUiCatalog } from '../data/seoHomeUiData';
import { buildRoutePath, isPlainLeftClick } from '../utils/router';
import { useI18n } from '../utils/i18n';

interface HelpDialogProps {
  open: boolean;
  onClose: () => void;
  onOpenReference: () => void;
  onOpenLegal: () => void;
  onOpenFeedback: () => void;
}

export const HelpDialog: React.FC<HelpDialogProps> = ({
  open,
  onClose,
  onOpenReference,
  onOpenLegal,
  onOpenFeedback,
}) => {
  const { locale, t } = useI18n();
  const catalog = getPortalHomeUiCatalog(locale);
  const faqs = catalog.portalFaqs;

  const baseId = useId();
  const titleId = `${baseId}-title`;
  const faqHeadingId = `${baseId}-faq-heading`;

  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const pressedOutsideRef = useRef(false);
  const [openIndices, setOpenIndices] = useState<Set<number>>(() => new Set());

  const allExpanded = faqs.length > 0 && openIndices.size === faqs.length;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open) {
      if (!dialog.open) {
        dialog.returnValue = '';
        if (typeof dialog.showModal === 'function') {
          dialog.showModal();
        } else {
          dialog.setAttribute('open', '');
        }
      }
    } else if (dialog.open) {
      if (typeof dialog.close === 'function') {
        dialog.close();
      } else {
        dialog.removeAttribute('open');
      }
    }
  }, [open]);

  // Safari / pre-Chrome134 fallback for closedby="any" light dismiss
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || !open) return;
    if (typeof HTMLDialogElement !== 'undefined' && 'closedBy' in HTMLDialogElement.prototype) {
      return;
    }

    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };

    const onPointerDown = (e: PointerEvent) => {
      pressedOutsideRef.current = isOutside(e);
    };
    const onPointerUp = (e: PointerEvent) => {
      if (pressedOutsideRef.current && isOutside(e)) {
        if (typeof dialog.close === 'function') {
          dialog.close('backdrop');
        } else {
          dialog.removeAttribute('open');
          onClose();
        }
      }
      pressedOutsideRef.current = false;
    };

    dialog.addEventListener('pointerdown', onPointerDown);
    dialog.addEventListener('pointerup', onPointerUp);
    return () => {
      dialog.removeEventListener('pointerdown', onPointerDown);
      dialog.removeEventListener('pointerup', onPointerUp);
    };
  }, [open, onClose]);

  const handleToggleAll = () => {
    if (allExpanded) {
      setOpenIndices(new Set());
    } else {
      setOpenIndices(new Set(faqs.map((_, idx) => idx)));
    }
  };

  const handleItemToggle = (idx: number, isOpen: boolean) => {
    setOpenIndices((prev) => {
      if (prev.has(idx) === isOpen) return prev;
      const next = new Set(prev);
      if (isOpen) {
        next.add(idx);
      } else {
        next.delete(idx);
      }
      return next;
    });
  };

  const handleDialogClose = () => {
    const dialog = dialogRef.current;
    if (dialog) {
      dialog.returnValue = '';
    }
    onClose();
  };

  const closeAndRun = (action: () => void) => {
    const dialog = dialogRef.current;
    if (dialog?.open) {
      if (typeof dialog.close === 'function') {
        dialog.close('action');
      } else {
        dialog.removeAttribute('open');
        onClose();
      }
    }
    action();
  };

  const referenceHref = buildRoutePath('reference', 'all', '', locale);
  const legalHref = buildRoutePath('legal', 'all', '', locale);

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: 'any' } as Record<string, string>)}
      aria-labelledby={titleId}
      onClose={handleDialogClose}
      className="dialog-help rounded-2xl p-0 shadow-2xl"
    >
      <div className="dialog-help-inner flex flex-col">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-[var(--border-subtle)] shrink-0">
          <div className="space-y-0.5 min-w-0">
            <h1
              id={titleId}
              className="text-base sm:text-lg font-bold inline-flex items-center gap-2"
            >
              <HelpCircle
                className="h-5 w-5 text-blue-700 dark:text-blue-400 shrink-0"
                aria-hidden="true"
              />
              <span>{t('ヘルプ・よくある質問', 'Help & FAQ')}</span>
            </h1>
            <p className="text-xs app-text-muted">
              {t(
                '公式チートシートへの案内・ご利用方法・符号規約・免責事項',
                'Formula reference link, usage guide, sign conventions & disclaimer'
              )}
            </p>
          </div>
          <form method="dialog">
            <button
              type="submit"
              value="close"
              autoFocus
              aria-label={t('ヘルプを閉じる', 'Close help')}
              className="interactive-btn app-surface rounded-lg p-1.5 cursor-pointer shrink-0"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>
        </div>

        {/* Scrollable body */}
        <div className="overflow-y-auto px-5 py-4 space-y-5">
          {/* Single consolidated link to /reference */}
          <a
            href={referenceHref}
            onClick={(e) => {
              if (isPlainLeftClick(e)) {
                e.preventDefault();
                closeAndRun(onOpenReference);
              }
            }}
            className="app-surface-subtle group flex items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] px-4 py-3 hover:border-[var(--accent-color)] transition-colors"
          >
            <div className="flex items-start gap-3 min-w-0">
              <BookOpen
                className="h-5 w-5 text-blue-700 dark:text-blue-400 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div className="space-y-0.5 min-w-0">
                <div className="text-sm font-bold text-[var(--text-primary)]">
                  {t('公式チートシート・単位換算', 'Formula Cheat Sheet & Unit Converter')}
                </div>
                <p className="text-xs app-text-muted leading-relaxed">
                  {t(
                    '全単元の代表公式・日本の教科書符号規約・単位換算ツールを専用ページでまとめて確認できます。',
                    'Browse representative formulas for all units, Japanese sign conventions, and unit converters on the dedicated reference page.'
                  )}
                </p>
              </div>
            </div>
            <ArrowRight
              className="h-4 w-4 text-blue-700 dark:text-blue-400 shrink-0 transition-transform group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </a>

          {/* FAQ accordion using native <details> */}
          <section aria-labelledby={faqHeadingId} className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 id={faqHeadingId} className="text-sm font-bold">
                {t('よくある質問（FAQ）', 'Frequently Asked Questions (FAQ)')}
              </h2>
              <button
                type="button"
                onClick={handleToggleAll}
                aria-expanded={allExpanded}
                className="text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline cursor-pointer min-h-6 px-1"
              >
                {allExpanded
                  ? t('すべて折りたたむ', 'Collapse all')
                  : t('すべて展開', 'Expand all')}
              </button>
            </div>

            <div className="divide-y divide-[var(--border-subtle)] rounded-xl border border-[var(--border-subtle)] overflow-hidden">
              {faqs.map((faq, idx) => (
                <details
                  key={faq.question}
                  open={openIndices.has(idx)}
                  onToggle={(e) => handleItemToggle(idx, e.currentTarget.open)}
                  className="group bg-[var(--surface-card)]"
                >
                  <summary className="portal-summary flex items-start gap-2.5 px-4 py-3 text-xs sm:text-sm font-semibold leading-snug cursor-pointer list-none hover:bg-[var(--surface-subtle)] transition-colors">
                    <ChevronDown
                      className="h-4 w-4 shrink-0 mt-0.5 app-text-muted -rotate-90 transition-transform duration-150 group-open:rotate-0"
                      aria-hidden="true"
                    />
                    <span className="min-w-0">{faq.question}</span>
                  </summary>
                  <p className="px-4 pb-3.5 pl-10 text-xs sm:text-sm app-text-muted leading-relaxed">
                    {faq.answer}
                  </p>
                </details>
              ))}
            </div>
          </section>
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 border-t border-[var(--border-subtle)] bg-[var(--surface-subtle)]/60 shrink-0 text-xs">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => closeAndRun(onOpenFeedback)}
              className="interactive-btn app-surface inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-semibold cursor-pointer"
            >
              <MessageSquareWarning
                className="h-3.5 w-3.5 text-amber-700 dark:text-amber-400 shrink-0"
                aria-hidden="true"
              />
              <span>{t('誤り報告・ご意見', 'Report Error / Feedback')}</span>
            </button>
            <a
              href={legalHref}
              onClick={(e) => {
                if (isPlainLeftClick(e)) {
                  e.preventDefault();
                  closeAndRun(onOpenLegal);
                }
              }}
              className="underline app-text-muted hover:text-[var(--text-primary)] py-1"
            >
              {t('利用規約・免責事項', 'Terms & Disclaimer')}
            </a>
          </div>
          <form method="dialog">
            <button
              type="submit"
              value="close"
              className="interactive-btn app-surface rounded-lg px-3.5 py-1.5 font-semibold cursor-pointer"
            >
              {t('閉じる', 'Close')}
            </button>
          </form>
        </div>
      </div>
    </dialog>
  );
};

export default HelpDialog;

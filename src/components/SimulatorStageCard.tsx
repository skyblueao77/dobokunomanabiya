import React, { useState } from 'react';
import { Pin, PinOff } from 'lucide-react';
import { useI18n } from '../utils/i18n';

interface SimulatorStageCardProps {
  title: React.ReactNode;
  statusBadge?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
}

export const SimulatorStageCard: React.FC<SimulatorStageCardProps> = ({
  title,
  statusBadge,
  children,
  footer,
  className = '',
}) => {
  const { t } = useI18n();
  const [pinned, setPinned] = useState(true);

  return (
    <div
      className={`simulator-stage app-surface rounded-xl overflow-hidden shadow-sm ${
        pinned ? '' : 'is-unpinned'
      } ${className}`.trim()}
    >
      <div className="app-surface-subtle border-x-0 border-t-0 px-3 py-1.5 sm:px-4 sm:py-2.5 flex flex-wrap items-center justify-between gap-1.5 sm:gap-2">
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 min-w-0">
          {title}
        </div>
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {statusBadge}
          <button
            type="button"
            aria-pressed={pinned}
            onClick={() => setPinned((prev) => !prev)}
            className="lg:hidden interactive-btn app-surface inline-flex items-center gap-1 rounded-md px-2 py-1 min-h-[36px] text-[11px] font-semibold cursor-pointer no-print"
            title={
              pinned
                ? t('グラフの上部固定を解除', 'Unpin graph from top')
                : t('グラフを上部に固定', 'Pin graph to top')
            }
          >
            {pinned ? (
              <>
                <Pin className="h-3.5 w-3.5 shrink-0 text-[var(--accent-color)]" aria-hidden="true" />
                <span>{t('固定中', 'Pinned')}</span>
              </>
            ) : (
              <>
                <PinOff className="h-3.5 w-3.5 shrink-0 app-text-muted" aria-hidden="true" />
                <span>{t('固定解除', 'Unpinned')}</span>
              </>
            )}
          </button>
        </div>
      </div>
      <div className="simulator-stage-visual">{children}</div>
      {footer}
    </div>
  );
};

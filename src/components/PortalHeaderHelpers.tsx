import React from 'react';
import type { Locale } from '../utils/i18n';

interface SettingsPanelErrorBoundaryProps {
  children: React.ReactNode;
  locale: Locale;
  settingsId: string;
  onRetry: () => void;
  onClose: () => void;
}

export class SettingsPanelErrorBoundary extends React.Component<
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

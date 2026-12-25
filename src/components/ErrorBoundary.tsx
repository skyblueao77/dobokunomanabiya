import React from 'react';
import { AlertTriangle, RefreshCw, RotateCcw } from 'lucide-react';
import {
  attemptChunkRecoveryReload,
  isChunkLoadError,
  refreshAppAndClearCaches,
} from '../utils/pwaUpdater';
import type { Locale } from '../utils/i18n';

interface ErrorBoundaryProps {
  children: React.ReactNode;
  locale?: Locale;
  resetKey?: string;
  fallback?: React.ReactNode;
  autoReloadOnChunkError?: boolean;
  onReset?: () => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
  isChunkError: boolean;
  prevResetKey?: string;
}

export class ErrorBoundary extends React.Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      message: '',
      isChunkError: false,
      prevResetKey: props.resetKey,
    };
  }

  static getDerivedStateFromProps(
    props: ErrorBoundaryProps,
    state: ErrorBoundaryState
  ): Partial<ErrorBoundaryState> | null {
    if (props.resetKey !== state.prevResetKey) {
      return state.hasError
        ? {
            hasError: false,
            message: '',
            isChunkError: false,
            prevResetKey: props.resetKey,
          }
        : { prevResetKey: props.resetKey };
    }
    return null;
  }

  static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    return {
      hasError: true,
      message: error.message || 'Unexpected rendering error / 予期しない表示エラーが発生しました。',
      isChunkError: isChunkLoadError(error),
    };
  }

  componentDidCatch(error: Error): void {
    if (this.props.autoReloadOnChunkError !== false && isChunkLoadError(error)) {
      attemptChunkRecoveryReload();
    }
  }

  render() {
    const isEn = this.props.locale === 'en';
    if (this.state.hasError) {
      if (this.props.fallback !== undefined) {
        return this.props.fallback;
      }
      const isOffline = typeof navigator !== 'undefined' && navigator.onLine === false;
      const isOfflineChunkError = this.state.isChunkError && isOffline;

      const handleReload = () => {
        if (this.state.isChunkError && !isOffline) {
          void refreshAppAndClearCaches()
            .then((res) => {
              if (res.status === 'offline') {
                window.location.reload();
              }
            })
            .catch(() => {
              window.location.reload();
            });
          return;
        }
        window.location.reload();
      };

      const title = isOfflineChunkError
        ? isEn
          ? 'Unable to load learning module while offline'
          : 'オフラインのため学習モジュールを読み込めませんでした'
        : this.state.isChunkError
          ? isEn
            ? 'A new version of the site is available'
            : 'サイトが新しいバージョンに更新されました'
          : isEn
            ? 'Failed to render learning module'
            : '学習モジュールの表示に失敗しました';

      const description = isOfflineChunkError
        ? isEn
          ? 'Check your connection and retry, or return to the portal to use cached units.'
          : '通信環境をご確認のうえ再試行するか、ポータルに戻ってキャッシュ済みの単元をご利用ください。'
        : this.state.isChunkError
          ? isEn
            ? 'An older version was loaded in this tab. Please reload the page to load the latest files.'
            : '古いバージョンの画面が開いていたため、ページの再読み込みが必要です。'
          : this.state.message;

      return (
        <div
          role="alert"
          className="app-surface rounded-xl p-6 max-w-xl mx-auto my-8 space-y-4"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-6 w-6 text-amber-700 dark:text-amber-400 shrink-0" aria-hidden="true" />
            <div className="space-y-1">
              <h2 className="text-base font-bold">{title}</h2>
              <p className="text-sm app-text-muted">{description}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleReload}
              className="interactive-btn inline-flex items-center gap-2 rounded-lg bg-blue-700 text-white px-4 py-2 text-sm font-semibold cursor-pointer"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              {isEn ? 'Reload page' : 'ページを再読み込みする'}
            </button>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, message: '', isChunkError: false });
                this.props.onReset?.();
              }}
              className="interactive-btn app-surface inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              {isEn ? 'Return to Portal' : 'ポータルに戻る'}
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

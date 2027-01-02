import React, { useEffect, useRef, useState } from 'react';
import {
  Download,
  MessageSquareWarning,
  Monitor,
  Moon,
  RefreshCw,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import { useI18n } from '../utils/i18n';
import {
  exportProgressJson,
  validateAndNormalizeProgress,
  type StudyProgress,
  type ThemePreference,
} from '../utils/storage';

export type ProgressNotice = { kind: 'ok' | 'err'; text: string } | null;

export interface PortalSettingsPanelProps {
  settingsId: string;
  themePref: ThemePreference;
  onChangeTheme: (pref: ThemePreference) => void;
  onRefreshApp: () => Promise<{ status: 'reloading' | 'offline' }>;
  progress: StudyProgress;
  onImportProgress: (next: StudyProgress) => boolean | void;
  progressNotice: ProgressNotice;
  onProgressNoticeChange: (notice: ProgressNotice) => void;
  onRequestResetDialog: () => void;
  onCloseSettings: () => void;
  onOpenFeedback?: () => void;
  onMounted?: () => void;
}

const PortalSettingsPanel: React.FC<PortalSettingsPanelProps> = ({
  settingsId,
  themePref,
  onChangeTheme,
  onRefreshApp,
  progress,
  onImportProgress,
  progressNotice,
  onProgressNoticeChange,
  onRequestResetDialog,
  onCloseSettings,
  onOpenFeedback,
  onMounted,
}) => {
  const { t } = useI18n();
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [refreshNotice, setRefreshNotice] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    onMounted?.();
  }, [onMounted]);

  const handleExportProgress = () => {
    try {
      const json = exportProgressJson(progress);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'dobokunomanabiya-progress.json';
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      onProgressNoticeChange({
        kind: 'ok',
        text: t('学習進捗を JSON ファイルとして保存しました。', 'Study progress saved as JSON.'),
      });
    } catch {
      onProgressNoticeChange({
        kind: 'err',
        text: t('進捗の書き出しに失敗しました。', 'Failed to export progress.'),
      });
    }
  };

  const MAX_IMPORT_FILE_BYTES = 1024 * 1024;

  const handleImportFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > MAX_IMPORT_FILE_BYTES) {
      onProgressNoticeChange({
        kind: 'err',
        text: t(
          'JSON ファイルが大きすぎます（上限 1 MB）。',
          'JSON file is too large (max 1 MB).'
        ),
      });
      return;
    }
    try {
      const text = await file.text();
      const parsed: unknown = JSON.parse(text);
      const normalized = validateAndNormalizeProgress(parsed);
      if (!normalized) {
        onProgressNoticeChange({
          kind: 'err',
          text: t('進捗データの形式が正しくありません。', 'Invalid progress data format.'),
        });
        return;
      }
      const saved = onImportProgress(normalized);
      if (saved === false) {
        onProgressNoticeChange({
          kind: 'err',
          text: t(
            '新しい形式の保存データを保護するため上書きを中止しました。ページを更新してからお試しください。',
            'Import cancelled to protect newer saved data. Reload the page and try again.'
          ),
        });
        return;
      }
      onProgressNoticeChange({
        kind: 'ok',
        text: t('学習進捗をファイルから復元しました。', 'Study progress restored from file.'),
      });
    } catch {
      onProgressNoticeChange({
        kind: 'err',
        text: t('JSON ファイルの読み込みに失敗しました。', 'Failed to read JSON file.'),
      });
    }
  };

  const handleRefreshClick = async () => {
    if (isRefreshing) return;
    setIsRefreshing(true);
    setRefreshNotice('');
    try {
      const res = await onRefreshApp();
      if (res.status === 'offline') {
        setRefreshNotice(
          t(
            '現在オフラインのため更新できません。通信環境を確認してください。',
            'Cannot check updates while offline. Check your connection.'
          )
        );
        setIsRefreshing(false);
      }
    } catch {
      setRefreshNotice(
        t(
          '更新の確認に失敗しました。ページを再読み込みしてください。',
          'Update check failed. Please reload the page.'
        )
      );
      setIsRefreshing(false);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2">
        <span className="text-sm font-bold">{t('表示テーマ設定', 'Display & Data')}</span>
        <button
          type="button"
          popoverTarget={settingsId}
          popoverTargetAction="hide"
          className="text-xs app-text-muted hover:underline px-2 py-1 cursor-pointer"
        >
          {t('閉じる', 'Close')}
        </button>
      </div>
      <fieldset className="space-y-2">
        <legend className="text-xs app-text-muted mb-1">
          {t('配色モード', 'Color theme')}
        </legend>
        {(
          [
            {
              id: 'system',
              label: t('システム設定に合わせる', 'Match system'),
              Icon: Monitor,
            },
            { id: 'light', label: t('ライトモード', 'Light mode'), Icon: Sun },
            { id: 'dark', label: t('ダークモード', 'Dark mode'), Icon: Moon },
          ] as const
        ).map(({ id, label, Icon }) => (
          <label
            key={id}
            className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium cursor-pointer border focus-within:outline-3 focus-within:outline-[CanvasText] focus-within:outline-offset-2 ${
              themePref === id
                ? 'border-blue-600 dark:border-blue-400 bg-blue-600/10'
                : 'border-[var(--border-control)]'
            }`}
          >
            <input
              type="radio"
              name="color-scheme-pref"
              value={id}
              checked={themePref === id}
              onChange={() => onChangeTheme(id)}
              className="sr-only"
            />
            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{label}</span>
            {themePref === id && (
              <span className="ms-auto text-xs font-bold" aria-hidden="true">✓</span>
            )}
          </label>
        ))}
      </fieldset>

      <div className="border-t border-[var(--border-subtle)] pt-3 space-y-2">
        <p className="text-xs font-bold">
          {t('アプリ更新・キャッシュ管理', 'App Updates & Cache')}
        </p>
        <button
          type="button"
          disabled={isRefreshing}
          onClick={() => void handleRefreshClick()}
          className="interactive-btn app-surface w-full inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 shrink-0${isRefreshing ? ' animate-spin motion-reduce:animate-none' : ''}`}
            aria-hidden="true"
          />
          <span>
            {isRefreshing
              ? t('確認・更新中…', 'Checking updates…')
              : t('最新バージョンを確認・キャッシュ更新', 'Check updates & clear cache')}
          </span>
        </button>
        <p className="text-xs app-text-muted">
          {t(
            'キャッシュ更新では通常そのまま維持されますが、仕様変更やブラウザ設定等で消失する場合があります。大切な記録は「JSON保存」で退避してください（データ消失について運営者は責任を負いません）。',
            'Cache updates normally preserve your data, though browser settings or future updates may clear it. Use "Export JSON" to back up records; maintainers are not liable for lost data.'
          )}
        </p>
        {refreshNotice && (
          <p role="status" aria-live="polite" className="text-xs app-notice-accent font-medium">
            {refreshNotice}
          </p>
        )}
      </div>

      <div className="border-t border-[var(--border-subtle)] pt-3 space-y-2">
        <p className="text-xs font-bold">
          {t('学習進捗の管理', 'Study progress')}
        </p>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={handleExportProgress}
            className="interactive-btn app-surface inline-flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold cursor-pointer"
          >
            <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{t('JSON保存', 'Export JSON')}</span>
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="interactive-btn app-surface inline-flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold cursor-pointer"
          >
            <Upload className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{t('JSON復元', 'Import JSON')}</span>
          </button>
        </div>
        <input
          ref={fileInputRef}
          type="file"
          accept="application/json,.json"
          onChange={(e) => void handleImportFileChange(e)}
          className="visually-hidden"
          tabIndex={-1}
          aria-hidden="true"
        />
        <button
          type="button"
          onClick={onRequestResetDialog}
          className="interactive-btn w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-red-500/45 bg-red-500/10 text-red-700 dark:text-red-300 px-3 py-2 text-xs font-semibold cursor-pointer"
        >
          <Trash2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{t('学習進捗をリセット', 'Reset study progress')}</span>
        </button>
        {progressNotice && (
          <p
            role="status"
            aria-live="polite"
            className={`text-xs font-medium ${
              progressNotice.kind === 'err'
                ? 'text-red-700 dark:text-red-400'
                : 'text-emerald-700 dark:text-emerald-400'
            }`}
          >
            {progressNotice.text}
          </p>
        )}
      </div>

      {onOpenFeedback && (
        <div className="border-t border-[var(--border-subtle)] pt-3">
          <button
            type="button"
            onClick={() => {
              onCloseSettings();
              onOpenFeedback();
            }}
            className="interactive-btn app-surface w-full inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold cursor-pointer"
          >
            <MessageSquareWarning className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{t('誤りの報告・改善リクエスト', 'Report error / feedback')}</span>
          </button>
        </div>
      )}
    </div>
  );
};

export default PortalSettingsPanel;

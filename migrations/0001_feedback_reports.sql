-- 土木の学び舎 フィードバック・誤り報告テーブル
-- 適用例: npx wrangler d1 migrations apply dobokunomanabiya-feedback --remote
CREATE TABLE IF NOT EXISTS feedback_reports (
  id TEXT PRIMARY KEY,
  submitted_at TEXT NOT NULL,
  category TEXT NOT NULL,
  target_path TEXT NOT NULL,
  unit_id TEXT,
  location_hint TEXT NOT NULL DEFAULT '',
  message TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_feedback_submitted_at
  ON feedback_reports (submitted_at DESC);

CREATE INDEX IF NOT EXISTS idx_feedback_unit_id
  ON feedback_reports (unit_id);

export const FEEDBACK_CATEGORIES = [
  'formula',
  'calculation',
  'typo',
  'request',
] ;

export const MAX_FEEDBACK_BODY_BYTES = 8192;
export const MIN_FEEDBACK_MESSAGE_LENGTH = 5;
export const MAX_FEEDBACK_MESSAGE_LENGTH = 2000;
export const MAX_LOCATION_HINT_LENGTH = 120;
export const MAX_TARGET_PATH_LENGTH = 300;
export const MAX_UNIT_ID_LENGTH = 64;

const EMAIL_RE = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
const PHONE_RE = /(?<!\d)0\d{1,4}[-\s]?\d{1,4}[-\s]?\d{3,4}(?!\d)/g;

/**
 * 万一入力されたメールアドレスや電話番号風の文字列を匿名マスクする。
 * @param {string} text
 * @returns {string}
 */
export function maskPii(text) {
  return String(text ?? '')
    .replace(EMAIL_RE, '[メール非表示]')
    .replace(PHONE_RE, '[電話番号非表示]');
}

/**
 * @param {unknown} raw
 * @returns {string}
 */
function normalizeTargetPath(raw) {
  if (typeof raw !== 'string') return '/';
  const trimmed = raw.trim();
  if (!trimmed.startsWith('/')) return '/';
  return trimmed.slice(0, MAX_TARGET_PATH_LENGTH);
}

/**
 * フィードバック送信ペイロードを検証・サニタイズする（クライアント／Worker／Vite共用）。
 * @param {unknown} raw
 */
export function validateFeedbackPayload(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {
      ok: false,
      spam: false,
      field: 'form',
      error: '送信データの形式が正しくありません。',
    };
  }

  const obj = /** @type {Record<string, unknown>} */ (raw);

  // ハニーポット（通常ユーザーは空）
  if (typeof obj.website === 'string' && obj.website.trim().length > 0) {
    return {
      ok: false,
      spam: true,
      field: 'website',
      error: 'Spam detected',
    };
  }

  const category = typeof obj.category === 'string' ? obj.category.trim() : '';
  if (!FEEDBACK_CATEGORIES.includes(category)) {
    return {
      ok: false,
      spam: false,
      field: 'category',
      error: '報告種別を選択してください。',
    };
  }

  const rawMessage = typeof obj.message === 'string' ? obj.message.trim() : '';
  if (rawMessage.length < MIN_FEEDBACK_MESSAGE_LENGTH) {
    return {
      ok: false,
      spam: false,
      field: 'message',
      error: `詳細は ${MIN_FEEDBACK_MESSAGE_LENGTH} 文字以上で入力してください。`,
    };
  }
  if (rawMessage.length > MAX_FEEDBACK_MESSAGE_LENGTH) {
    return {
      ok: false,
      spam: false,
      field: 'message',
      error: `詳細は ${MAX_FEEDBACK_MESSAGE_LENGTH} 文字以内で入力してください。`,
    };
  }

  const rawHint = typeof obj.locationHint === 'string' ? obj.locationHint.trim() : '';
  if (rawHint.length > MAX_LOCATION_HINT_LENGTH) {
    return {
      ok: false,
      spam: false,
      field: 'locationHint',
      error: `該当箇所は ${MAX_LOCATION_HINT_LENGTH} 文字以内で入力してください。`,
    };
  }

  const rawUnitId = typeof obj.unitId === 'string' ? obj.unitId.trim() : '';
  const unitId =
    rawUnitId.length > 0 && rawUnitId.length <= MAX_UNIT_ID_LENGTH && /^[a-z0-9-]+$/i.test(rawUnitId)
      ? rawUnitId
      : null;

  return {
    ok: true,
    data: {
      category,
      message: maskPii(rawMessage),
      locationHint: maskPii(rawHint),
      targetPath: normalizeTargetPath(obj.targetPath),
      unitId,
    },
  };
}

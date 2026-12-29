export const FEEDBACK_CATEGORIES = [
  'formula',
  'calculation',
  'typo',
  'request',
];

export const MAX_FEEDBACK_BODY_BYTES = 8192;
export const MIN_FEEDBACK_MESSAGE_LENGTH = 5;
export const MAX_FEEDBACK_MESSAGE_LENGTH = 1000;
export const MAX_LOCATION_HINT_LENGTH = 120;
export const MAX_TARGET_PATH_LENGTH = 300;
export const MAX_UNIT_ID_LENGTH = 64;

const EMAIL_RE = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
const PHONE_RE = /(^|\D)(0\d{1,4}[-\s]?\d{1,4}[-\s]?\d{3,4})(?!\d)/g;

/**
 * 万一入力されたメールアドレスや電話番号風の文字列を匿名マスクする。
 * @param {string} text
 * @returns {string}
 */
export function maskPii(text) {
  return String(text ?? '')
    .replace(EMAIL_RE, '[メール非表示]')
    .replace(PHONE_RE, '$1[電話番号非表示]');
}

/**
 * @param {string} text
 * @returns {number}
 */
function getMaxBacktickRun(text) {
  const matches = text.match(/`+/g);
  if (!matches) return 0;
  let max = 0;
  for (const run of matches) {
    if (run.length > max) max = run.length;
  }
  return max;
}

/**
 * 任意の文字列を Markdown のインラインコードとして安全に整形する（バッククォート脱出を防止）。
 * @param {unknown} value
 * @param {string} [emptyFallback]
 * @returns {string}
 */
export function formatInlineCode(value, emptyFallback = '（未入力）') {
  const singleLine = String(value ?? '').replace(/[\r\n]+/g, ' ').trim();
  const content = singleLine || emptyFallback;
  const fence = '`'.repeat(Math.max(1, getMaxBacktickRun(content) + 1));
  const padded = content.startsWith('`') || content.endsWith('`') ? ` ${content} ` : content;
  return `${fence}${padded}${fence}`;
}

/**
 * 任意の文字列を Markdown のフェンスドコードブロック（text）として安全に整形する。
 * @param {unknown} value
 * @returns {string}
 */
export function formatFencedCodeBlock(value) {
  const text = String(value ?? '');
  const fence = '`'.repeat(Math.max(3, getMaxBacktickRun(text) + 1));
  return `${fence}text\n${text}\n${fence}`;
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
 * 許可されたフィールドのみを抽出し、余分なフィールドは除外する。
 * @param {unknown} raw
 */
export function validateFeedbackPayload(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {
      ok: false,
      spam: false,
      field: 'form',
      code: 'INVALID_FORMAT',
      error: '送信データの形式が正しくありません。',
    };
  }

  const obj = /** @type {Record<string, unknown>} */ (raw);

  if (obj.website !== undefined && typeof obj.website !== 'string') {
    return {
      ok: false,
      spam: false,
      field: 'form',
      code: 'INVALID_FORMAT',
      error: '送信データの形式が正しくありません。',
    };
  }

  // ハニーポット（通常ユーザーは空）
  if (typeof obj.website === 'string' && obj.website.trim().length > 0) {
    return {
      ok: false,
      spam: true,
      field: 'website',
      code: 'SPAM',
      error: 'Spam detected',
    };
  }

  const category = typeof obj.category === 'string' ? obj.category.trim() : '';
  if (!FEEDBACK_CATEGORIES.includes(category)) {
    return {
      ok: false,
      spam: false,
      field: 'category',
      code: 'INVALID_CATEGORY',
      error: '報告種別を選択してください。',
    };
  }

  if (typeof obj.message !== 'string') {
    return {
      ok: false,
      spam: false,
      field: 'message',
      code: 'MESSAGE_TOO_SHORT',
      error: `詳細は ${MIN_FEEDBACK_MESSAGE_LENGTH} 文字以上で入力してください。`,
    };
  }

  const rawMessage = obj.message.trim();
  if (rawMessage.length < MIN_FEEDBACK_MESSAGE_LENGTH) {
    return {
      ok: false,
      spam: false,
      field: 'message',
      code: 'MESSAGE_TOO_SHORT',
      error: `詳細は ${MIN_FEEDBACK_MESSAGE_LENGTH} 文字以上で入力してください。`,
    };
  }
  if (rawMessage.length > MAX_FEEDBACK_MESSAGE_LENGTH) {
    return {
      ok: false,
      spam: false,
      field: 'message',
      code: 'MESSAGE_TOO_LONG',
      error: `詳細は ${MAX_FEEDBACK_MESSAGE_LENGTH} 文字以内で入力してください。`,
    };
  }

  if (obj.locationHint !== undefined && typeof obj.locationHint !== 'string') {
    return {
      ok: false,
      spam: false,
      field: 'locationHint',
      code: 'INVALID_LOCATION_HINT_TYPE',
      error: '該当箇所の形式が正しくありません。',
    };
  }

  const rawHint = typeof obj.locationHint === 'string' ? obj.locationHint.trim() : '';
  if (rawHint.length > MAX_LOCATION_HINT_LENGTH) {
    return {
      ok: false,
      spam: false,
      field: 'locationHint',
      code: 'LOCATION_HINT_TOO_LONG',
      error: `該当箇所は ${MAX_LOCATION_HINT_LENGTH} 文字以内で入力してください。`,
    };
  }

  if (obj.targetPath !== undefined && typeof obj.targetPath !== 'string') {
    return {
      ok: false,
      spam: false,
      field: 'form',
      code: 'INVALID_TARGET_PATH',
      error: '対象パスの形式が正しくありません。',
    };
  }

  if (obj.unitId !== undefined && obj.unitId !== null && typeof obj.unitId !== 'string') {
    return {
      ok: false,
      spam: false,
      field: 'form',
      code: 'INVALID_UNIT_ID',
      error: '単元IDの形式が正しくありません。',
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

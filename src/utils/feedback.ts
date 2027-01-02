import {
  type FeedbackCategory,
  type FeedbackValidationErrorCode,
  type SanitizedFeedbackData,
  MAX_FEEDBACK_MESSAGE_LENGTH,
  MAX_LOCATION_HINT_LENGTH,
  MIN_FEEDBACK_MESSAGE_LENGTH,
  formatFencedCodeBlock,
  formatInlineCode,
  maskPii,
  validateFeedbackPayload,
} from './feedbackCore.js';
import type { Locale } from './i18n';

export type {
  FeedbackCategory,
  FeedbackValidationErrorCode,
  SanitizedFeedbackData,
};
export {
  MAX_FEEDBACK_MESSAGE_LENGTH,
  MAX_LOCATION_HINT_LENGTH,
  MIN_FEEDBACK_MESSAGE_LENGTH,
  maskPii,
  validateFeedbackPayload,
};

export interface FeedbackContext {
  category?: FeedbackCategory;
  targetPath: string;
  unitId?: string | null;
  unitTitle?: string;
  locationHint?: string;
}

const VALID_FEEDBACK_CATEGORIES: readonly FeedbackCategory[] = [
  'formula',
  'calculation',
  'typo',
  'request',
];

/**
 * Parses `?feedback=<category>&topic=<label>` from URL search string so planned
 * syllabus links can prefill the feedback dialog safely.
 */
export function parseFeedbackQueryPrefill(
  search: string
): { category: FeedbackCategory; topic: string } | null {
  try {
    const params = new URLSearchParams(search);
    const rawCat = params.get('feedback');
    if (!rawCat || !VALID_FEEDBACK_CATEGORIES.includes(rawCat as FeedbackCategory)) {
      return null;
    }
    const rawTopic = params.get('topic') ?? '';
    const cleaned = maskPii(rawTopic.trim()).slice(0, MAX_LOCATION_HINT_LENGTH);
    return {
      category: rawCat as FeedbackCategory,
      topic: cleaned,
    };
  } catch {
    return null;
  }
}

export const FEEDBACK_CATEGORY_OPTIONS: ReadonlyArray<{
  id: FeedbackCategory;
  label: string;
  hint: string;
}> = [
  {
    id: 'formula',
    label: '数式・符号・単位の誤り',
    hint: '公式の記号、圧縮正/引張負の符号、単位換算の誤りなど',
  },
  {
    id: 'calculation',
    label: '計算結果・図解の不具合',
    hint: '数値が合わない、グラフやSVG図が見切れる・崩れるなど',
  },
  {
    id: 'typo',
    label: '解説文・演習問題の誤植',
    hint: '誤字脱字、選択肢・途中式の不整合など',
  },
  {
    id: 'request',
    label: '使いやすさ改善・単元リクエスト',
    hint: 'UIの改善要望や新しく追加してほしい土木単元の提案',
  },
];

const FEEDBACK_CATEGORY_OPTIONS_EN: ReadonlyArray<{
  id: FeedbackCategory;
  label: string;
  hint: string;
}> = [
  {
    id: 'formula',
    label: 'Formula, Sign, or Unit Error',
    hint: 'Equation symbols, compression (+)/tension (−) sign conventions, or unit conversion issues',
  },
  {
    id: 'calculation',
    label: 'Calculation or Diagram Bug',
    hint: 'Unexpected numeric output, clipped SVG labels, or chart layout defects',
  },
  {
    id: 'typo',
    label: 'Explanation or Exercise Typo',
    hint: 'Wording slips, mismatched options, or unclear worked steps',
  },
  {
    id: 'request',
    label: 'Usability or New Unit Request',
    hint: 'UI improvements or suggestions for new civil engineering modules',
  },
];

export function getFeedbackCategoryOptions(locale: Locale = 'ja') {
  return locale === 'en' ? FEEDBACK_CATEGORY_OPTIONS_EN : FEEDBACK_CATEGORY_OPTIONS;
}

export const GITHUB_NEW_ISSUE_URL =
  'https://github.com/skyblueao77/dobokunomanabiya/issues/new';

export function getFeedbackCategoryLabel(
  category: FeedbackCategory,
  locale: Locale = 'ja'
): string {
  return getFeedbackCategoryOptions(locale).find((opt) => opt.id === category)?.label ?? category;
}

export function getFeedbackValidationMessage(
  code: FeedbackValidationErrorCode | undefined,
  fallback: string,
  locale: Locale = 'ja'
): string {
  if (locale !== 'en') return fallback;
  switch (code) {
    case 'INVALID_FORMAT':
      return 'Invalid submission format.';
    case 'INVALID_CATEGORY':
      return 'Please select a feedback category.';
    case 'MESSAGE_TOO_SHORT':
      return `Please enter at least ${MIN_FEEDBACK_MESSAGE_LENGTH} characters in Details.`;
    case 'MESSAGE_TOO_LONG':
      return `Details must be ${MAX_FEEDBACK_MESSAGE_LENGTH} characters or fewer.`;
    case 'INVALID_LOCATION_HINT_TYPE':
      return 'Invalid format for location hint.';
    case 'LOCATION_HINT_TOO_LONG':
      return `Location hint must be ${MAX_LOCATION_HINT_LENGTH} characters or fewer.`;
    case 'INVALID_TARGET_PATH':
      return 'Invalid target path.';
    case 'INVALID_UNIT_ID':
      return 'Invalid unit ID.';
    default:
      return fallback;
  }
}

export function buildPrefilledGitHubIssueUrl(
  input: {
    category: FeedbackCategory;
    targetPath: string;
    unitTitle?: string;
    locationHint?: string;
    message: string;
  },
  locale: Locale = 'ja'
): string {
  const catLabel = getFeedbackCategoryLabel(input.category, locale);
  if (locale === 'en') {
    const titleTarget = input.unitTitle ? `[${input.unitTitle}] ` : '[Portal] ';
    const title = `${titleTarget}${catLabel}`;
    const maskedHint = maskPii(input.locationHint?.trim() ?? '');
    const maskedMsg = maskPii(input.message.trim()) || '(Please describe details here)';
    const maskedPath = maskPii(input.targetPath || '/en');
    const bodyLines = [
      '## Category',
      `- ${catLabel}`,
      '',
      '## Page & Context',
      `- Target Path: ${formatInlineCode(maskedPath, '/en')}`,
      ...(maskedHint ? [`- Section: ${formatInlineCode(maskedHint, '(none)')}`] : []),
      '',
      '## Details',
      formatFencedCodeBlock(maskedMsg),
    ];
    const params = new URLSearchParams({
      title,
      body: bodyLines.join('\n'),
    });
    return `${GITHUB_NEW_ISSUE_URL}?${params.toString()}`;
  }

  const titleTarget = input.unitTitle ? `【${input.unitTitle}】` : '【サイト全体】';
  const title = `${titleTarget}${catLabel}`;
  const maskedPath = maskPii(input.targetPath || '/');
  const maskedHint = maskPii(input.locationHint?.trim() ?? '');
  const maskedMsg = maskPii(input.message.trim()) || '（詳細をここにご記入ください）';
  const bodyLines = [
    `## 報告種別`,
    `- ${catLabel}`,
    '',
    `## 対象ページ・再現条件`,
    `- 対象パス: ${formatInlineCode(maskedPath, '/')}`,
    ...(maskedHint ? [`- 該当箇所: ${formatInlineCode(maskedHint)}`] : []),
    '',
    `## 詳細内容`,
    formatFencedCodeBlock(maskedMsg),
  ];

  const params = new URLSearchParams({
    title,
    body: bodyLines.join('\n'),
  });
  return `${GITHUB_NEW_ISSUE_URL}?${params.toString()}`;
}

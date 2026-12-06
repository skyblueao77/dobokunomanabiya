import {
  type FeedbackCategory,
  type SanitizedFeedbackData,
  MAX_FEEDBACK_MESSAGE_LENGTH,
  MAX_LOCATION_HINT_LENGTH,
  MIN_FEEDBACK_MESSAGE_LENGTH,
  maskPii,
  validateFeedbackPayload,
} from './feedbackCore.js';

export type { FeedbackCategory, SanitizedFeedbackData };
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

export const GITHUB_NEW_ISSUE_URL =
  'https://github.com/skyblueao77/dobokunomanabiya/issues/new';

export function getFeedbackCategoryLabel(category: FeedbackCategory): string {
  return FEEDBACK_CATEGORY_OPTIONS.find((opt) => opt.id === category)?.label ?? category;
}

export function buildPrefilledGitHubIssueUrl(input: {
  category: FeedbackCategory;
  targetPath: string;
  unitTitle?: string;
  locationHint?: string;
  message: string;
}): string {
  const catLabel = getFeedbackCategoryLabel(input.category);
  const titleTarget = input.unitTitle ? `【${input.unitTitle}】` : '【サイト全体】';
  const title = `${titleTarget}${catLabel}`;
  const bodyLines = [
    `## 報告種別`,
    `- ${catLabel}`,
    '',
    `## 対象ページ・再現条件`,
    `- 対象パス: \`${input.targetPath || '/'}\``,
    ...(input.locationHint?.trim() ? [`- 該当箇所: ${maskPii(input.locationHint.trim())}`] : []),
    '',
    `## 詳細内容`,
    maskPii(input.message.trim()) || '（詳細をここにご記入ください）',
  ];

  const params = new URLSearchParams({
    title,
    body: bodyLines.join('\n'),
  });
  return `${GITHUB_NEW_ISSUE_URL}?${params.toString()}`;
}

export type FeedbackCategory = 'formula' | 'calculation' | 'typo' | 'request';

export const FEEDBACK_CATEGORIES: readonly FeedbackCategory[];
export const MAX_FEEDBACK_BODY_BYTES: number;
export const MIN_FEEDBACK_MESSAGE_LENGTH: number;
export const MAX_FEEDBACK_MESSAGE_LENGTH: number;
export const MAX_LOCATION_HINT_LENGTH: number;
export const MAX_TARGET_PATH_LENGTH: number;
export const MAX_UNIT_ID_LENGTH: number;

export interface SanitizedFeedbackData {
  category: FeedbackCategory;
  message: string;
  locationHint: string;
  targetPath: string;
  unitId: string | null;
}

export type FeedbackValidationErrorCode =
  | 'INVALID_FORMAT'
  | 'SPAM'
  | 'INVALID_CATEGORY'
  | 'MESSAGE_TOO_SHORT'
  | 'MESSAGE_TOO_LONG'
  | 'INVALID_LOCATION_HINT_TYPE'
  | 'LOCATION_HINT_TOO_LONG'
  | 'INVALID_TARGET_PATH'
  | 'INVALID_UNIT_ID';

export type FeedbackValidationResult =
  | { ok: true; data: SanitizedFeedbackData }
  | {
      ok: false;
      spam: boolean;
      field: 'form' | 'website' | 'category' | 'message' | 'locationHint';
      code?: FeedbackValidationErrorCode;
      error: string;
    };

export function maskPii(text: string): string;
export function formatInlineCode(value: unknown, emptyFallback?: string): string;
export function formatFencedCodeBlock(value: unknown): string;
export function validateFeedbackPayload(raw: unknown): FeedbackValidationResult;

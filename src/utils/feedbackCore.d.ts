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

export type FeedbackValidationResult =
  | { ok: true; data: SanitizedFeedbackData }
  | {
      ok: false;
      spam: boolean;
      field: 'form' | 'website' | 'category' | 'message' | 'locationHint';
      error: string;
    };

export function maskPii(text: string): string;
export function validateFeedbackPayload(raw: unknown): FeedbackValidationResult;

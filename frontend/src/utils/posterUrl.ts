export const MAX_POSTER_URL_LENGTH = 500;

export interface PosterUrlValidationResult {
  valid: boolean;
  value?: string;
  error?: string;
}

/**
 * Validates an optional non-empty poster image URL/path using the exact backend rules.
 * Stub implementation to drive strict TDD.
 */
export function validatePosterImageUrl(_raw: string): PosterUrlValidationResult {
  return { valid: false, error: 'Not implemented' };
}

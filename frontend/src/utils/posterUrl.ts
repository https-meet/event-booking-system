export const MAX_POSTER_URL_LENGTH = 500;

export interface PosterUrlValidationResult {
  valid: boolean;
  value?: string;
  error?: string;
}

const RELATIVE_POSTER_PATH_REGEX = /^\/[^/\\]/;

function hasWhitespaceOrControlChar(value: string): boolean {
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code <= 32 || code === 127 || /\s/.test(value[i])) {
      return true;
    }
  }
  return false;
}

/**
 * Validates and trims a non-empty poster image URL/path, mirroring backend rules exactly:
 * - max 500 characters, no whitespace or control characters
 * - relative paths must match ^/[^/\\] with no backslashes
 * - remote URLs must start with https://, parse via new URL(), have a hostname, and contain no credentials
 */
export function validatePosterImageUrl(raw: string): PosterUrlValidationResult {
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    return { valid: false, error: 'Poster image URL cannot be empty.' };
  }

  if (trimmed.length > MAX_POSTER_URL_LENGTH) {
    return {
      valid: false,
      error: `Poster image URL must be at most ${MAX_POSTER_URL_LENGTH} characters.`,
    };
  }

  if (hasWhitespaceOrControlChar(trimmed)) {
    return {
      valid: false,
      error: 'Poster image URL must not contain spaces or control characters.',
    };
  }

  if (trimmed.startsWith('/')) {
    if (!RELATIVE_POSTER_PATH_REGEX.test(trimmed) || trimmed.includes('\\')) {
      return {
        valid: false,
        error:
          'Relative poster path must start with / followed by a path segment and no backslashes.',
      };
    }
    return { valid: true, value: trimmed };
  }

  if (!trimmed.startsWith('https://')) {
    return {
      valid: false,
      error: 'Poster image URL must start with https:// or /.',
    };
  }

  const authority = trimmed.slice('https://'.length).split(/[/?#]/)[0] ?? '';
  if (authority.includes('@')) {
    return {
      valid: false,
      error: 'Poster image URL must not include embedded credentials.',
    };
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' || !parsed.hostname) {
      return { valid: false, error: 'Poster image URL must be a valid https:// URL.' };
    }
    if (parsed.username || parsed.password) {
      return { valid: false, error: 'Poster image URL must not include embedded credentials.' };
    }
    return { valid: true, value: trimmed };
  } catch {
    return { valid: false, error: 'Poster image URL must be a valid https:// URL.' };
  }
}

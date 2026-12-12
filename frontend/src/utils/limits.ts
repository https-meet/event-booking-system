/**
 * Keep in sync with backend/src/shared/limits.ts.
 * Maximum ticket price or search filter price in minor units (paise): INR 10,00,000.
 */
export const MAX_PRICE_MINOR = 100_000_000;

/**
 * Keep in sync with backend/src/shared/limits.ts.
 * Maximum seat capacity per event and maximum tickets per booking.
 */
export const MAX_SEATS = 1_000_000;

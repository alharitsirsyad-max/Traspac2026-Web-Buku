/**
 * Public ID generation.
 *
 * Uses nanoid with the default URL-safe alphabet (A-Za-z0-9_-)
 * to produce compact, non-sequential, shareable identifiers.
 *
 * Requirements: 6.10
 */
import { nanoid } from 'nanoid'

/**
 * Generates a 10-character URL-safe public ID.
 * Suitable for use as `stories.public_id` and similar surface-facing fields.
 *
 * The default nanoid alphabet is already URL-safe (A-Za-z0-9_-),
 * so no custom alphabet is required.
 */
export function generatePublicId(): string {
  return nanoid(10)
}

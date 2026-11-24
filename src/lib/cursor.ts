/**
 * Cursor encoding / decoding for cursor-based pagination.
 *
 * Cursors are base64url-encoded strings that wrap either an ISO timestamp
 * or a plain string value (e.g. an ID).  Encoding is opaque to the client.
 *
 * Requirements: 7.1, 12.9
 */
import { AppError, ERROR_CODES } from './errors.js'

/**
 * Encodes a pagination cursor value.
 *
 * @param value - A raw string (e.g. an ID) or a Date to be encoded.
 *                Dates are converted to ISO-8601 strings before encoding.
 * @returns A base64url-encoded, opaque cursor string safe for URL use.
 */
export function encodeCursor(value: string | Date): string {
  const raw = value instanceof Date ? value.toISOString() : value
  return Buffer.from(raw, 'utf-8').toString('base64url')
}

/**
 * Decodes and validates a pagination cursor.
 *
 * @param cursor - A base64url-encoded cursor previously produced by `encodeCursor`.
 * @returns The decoded raw string.
 * @throws {AppError} INVALID_INPUT when the decoded value is empty.
 */
export function decodeCursor(cursor: string): string {
  const decoded = Buffer.from(cursor, 'base64url').toString('utf-8')

  if (decoded.length === 0) {
    throw new AppError(ERROR_CODES.INVALID_INPUT)
  }

  return decoded
}

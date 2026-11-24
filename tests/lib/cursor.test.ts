import { describe, it, expect } from 'vitest'
import { encodeCursor, decodeCursor } from '../../src/lib/cursor.js'
import { AppError, ERROR_CODES } from '../../src/lib/errors.js'

describe('encodeCursor', () => {
  it('encodes a plain string to a non-empty base64url string', () => {
    const encoded = encodeCursor('abc123')
    expect(typeof encoded).toBe('string')
    expect(encoded.length).toBeGreaterThan(0)
    // Must not contain base64 padding characters (base64url omits =)
    expect(encoded).not.toContain('=')
    expect(encoded).not.toContain('+')
    expect(encoded).not.toContain('/')
  })

  it('encodes a Date to its ISO string representation', () => {
    const date = new Date('2024-06-15T12:00:00.000Z')
    const encoded = encodeCursor(date)
    const decoded = Buffer.from(encoded, 'base64url').toString('utf-8')
    expect(decoded).toBe(date.toISOString())
  })

  it('produces different cursors for different inputs', () => {
    const a = encodeCursor('page-1')
    const b = encodeCursor('page-2')
    expect(a).not.toBe(b)
  })
})

describe('decodeCursor', () => {
  it('round-trips a string through encode/decode', () => {
    const original = 'some-cursor-value-42'
    expect(decodeCursor(encodeCursor(original))).toBe(original)
  })

  it('round-trips a Date (ISO string) through encode/decode', () => {
    const date = new Date('2025-01-01T00:00:00.000Z')
    const decoded = decodeCursor(encodeCursor(date))
    expect(decoded).toBe(date.toISOString())
  })

  it('round-trips a UUID-like string', () => {
    const uuid = '550e8400-e29b-41d4-a716-446655440000'
    expect(decodeCursor(encodeCursor(uuid))).toBe(uuid)
  })

  it('throws AppError(INVALID_INPUT) when cursor decodes to empty string', () => {
    // base64url of empty string
    const emptyEncoded = Buffer.from('', 'utf-8').toString('base64url')
    expect(() => decodeCursor(emptyEncoded)).toThrow(AppError)

    try {
      decodeCursor(emptyEncoded)
    } catch (err) {
      expect(err).toBeInstanceOf(AppError)
      if (err instanceof AppError) {
        expect(err.code).toBe(ERROR_CODES.INVALID_INPUT.code)
        expect(err.statusCode).toBe(400)
      }
    }
  })

  it('decodes arbitrary non-empty base64url data without throwing', () => {
    // Any non-empty base64url string that decodes to non-empty UTF-8 is valid
    const encoded = Buffer.from('hello world', 'utf-8').toString('base64url')
    expect(decodeCursor(encoded)).toBe('hello world')
  })
})

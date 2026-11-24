import { describe, it, expect } from 'vitest'
import { AppError, ERROR_CODES } from '../../src/lib/errors.js'

describe('AppError', () => {
  it('is an instance of Error', () => {
    const err = new AppError(ERROR_CODES.UNAUTHORIZED)
    expect(err).toBeInstanceOf(Error)
    expect(err).toBeInstanceOf(AppError)
  })

  it('carries the correct code, message, and statusCode', () => {
    const err = new AppError(ERROR_CODES.NOT_FOUND)
    expect(err.code).toBe('NOT_FOUND')
    expect(err.message).toBe(ERROR_CODES.NOT_FOUND.message)
    expect(err.statusCode).toBe(404)
  })

  it('sets name to AppError', () => {
    const err = new AppError(ERROR_CODES.FORBIDDEN)
    expect(err.name).toBe('AppError')
  })

  it('supports instanceof checks after throw/catch', () => {
    let caught: unknown
    try {
      throw new AppError(ERROR_CODES.INTERNAL_ERROR)
    } catch (e) {
      caught = e
    }
    expect(caught).toBeInstanceOf(AppError)
  })
})

describe('ERROR_CODES — structure', () => {
  it('every entry has code, message, and statusCode', () => {
    for (const [key, def] of Object.entries(ERROR_CODES)) {
      expect(typeof def.code).toBe('string')
      expect(typeof def.message).toBe('string')
      expect(typeof def.statusCode).toBe('number')
      // code field should match the key
      expect(def.code).toBe(key)
    }
  })

  it('contains all 21 required error codes', () => {
    const required = [
      'UNAUTHORIZED',
      'FORBIDDEN',
      'NOT_FOUND',
      'INVALID_INPUT',
      'CONFLICT',
      'RATE_LIMIT_EXCEEDED',
      'INTERNAL_ERROR',
      'EMAIL_NOT_VERIFIED',
      'SESSION_EXPIRED',
      'ACCOUNT_BLOCKED',
      'INVALID_FILE_TYPE',
      'INVALID_PDF',
      'UPLOAD_TOKEN_INVALID',
      'UPLOAD_LIMIT_EXCEEDED',
      'SELF_REVIEW',
      'ALREADY_REVIEWED',
      'REVIEW_REQUIRED',
      'SELF_REPORT',
      'DUPLICATE_REPORT',
      'INVALID_STATUS_TRANSITION',
      'SANCTION_EXISTS',
    ] as const

    for (const code of required) {
      expect(ERROR_CODES[code]).toBeDefined()
    }
  })

  it('UNAUTHORIZED has statusCode 401', () => {
    expect(ERROR_CODES.UNAUTHORIZED.statusCode).toBe(401)
  })

  it('EMAIL_NOT_VERIFIED has statusCode 401', () => {
    expect(ERROR_CODES.EMAIL_NOT_VERIFIED.statusCode).toBe(401)
  })

  it('SESSION_EXPIRED has statusCode 401', () => {
    expect(ERROR_CODES.SESSION_EXPIRED.statusCode).toBe(401)
  })

  it('FORBIDDEN has statusCode 403', () => {
    expect(ERROR_CODES.FORBIDDEN.statusCode).toBe(403)
  })

  it('ACCOUNT_BLOCKED has statusCode 403', () => {
    expect(ERROR_CODES.ACCOUNT_BLOCKED.statusCode).toBe(403)
  })

  it('NOT_FOUND has statusCode 404', () => {
    expect(ERROR_CODES.NOT_FOUND.statusCode).toBe(404)
  })

  it('INVALID_INPUT has statusCode 400', () => {
    expect(ERROR_CODES.INVALID_INPUT.statusCode).toBe(400)
  })

  it('CONFLICT has statusCode 409', () => {
    expect(ERROR_CODES.CONFLICT.statusCode).toBe(409)
  })

  it('RATE_LIMIT_EXCEEDED has statusCode 429', () => {
    expect(ERROR_CODES.RATE_LIMIT_EXCEEDED.statusCode).toBe(429)
  })

  it('UPLOAD_LIMIT_EXCEEDED has statusCode 429', () => {
    expect(ERROR_CODES.UPLOAD_LIMIT_EXCEEDED.statusCode).toBe(429)
  })

  it('INTERNAL_ERROR has statusCode 500', () => {
    expect(ERROR_CODES.INTERNAL_ERROR.statusCode).toBe(500)
  })
})

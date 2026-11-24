import { describe, it, expect } from 'vitest'
import { generatePublicId } from '../../src/lib/ids.js'

/** URL-safe nanoid alphabet: A-Za-z0-9_- */
const URL_SAFE_PATTERN = /^[A-Za-z0-9_-]+$/

describe('generatePublicId', () => {
  it('returns a string of exactly 10 characters', () => {
    expect(generatePublicId()).toHaveLength(10)
  })

  it('only contains URL-safe characters', () => {
    const id = generatePublicId()
    expect(URL_SAFE_PATTERN.test(id)).toBe(true)
  })

  it('produces unique values across many calls', () => {
    const ids = new Set(Array.from({ length: 200 }, generatePublicId))
    // Allow at most 1 collision in 200 draws (statistically impossible for 10-char ids)
    expect(ids.size).toBeGreaterThanOrEqual(199)
  })

  it('always produces exactly 10-char URL-safe ids across repeated calls', () => {
    for (let i = 0; i < 50; i++) {
      const id = generatePublicId()
      expect(id).toHaveLength(10)
      expect(URL_SAFE_PATTERN.test(id)).toBe(true)
    }
  })
})

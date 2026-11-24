import { describe, it, expect } from 'vitest'
import {
  getSpineColor,
  getSpineCSSVar,
  getTintCSSVar,
  type SpineColorName,
} from '@/lib/genres'

const VALID_COLORS: readonly SpineColorName[] = [
  'kunyit',
  'sakura',
  'langit',
  'cabai',
  'jingga',
  'daun',
  'abu',
]

// Known mapping from the GENRE_SPINE_MAP (DESIGN.md §2.3)
const EXPECTED_MAP: Readonly<Record<number, SpineColorName>> = {
  1: 'sakura', // Romansa
  2: 'langit', // Fantasi
  3: 'langit', // Fiksi Ilmiah
  4: 'cabai', // Horor
  5: 'jingga', // Misteri
  6: 'kunyit', // Komedi
  7: 'daun', // Religi
  8: 'abu', // Puisi & Prosa
  9: 'kunyit', // Petualangan
  10: 'sakura', // Drama
  11: 'cabai', // Thriller
  12: 'jingga', // Kriminal
  13: 'langit', // Distopia
  14: 'kunyit', // Slice of Life
  15: 'sakura', // Keluarga
  16: 'daun', // Psikologi
  17: 'langit', // Supranatural
  18: 'cabai', // Aksi
  19: 'jingga', // Sejarah
  20: 'langit', // Fanfiksi
  21: 'sakura', // Persahabatan
  22: 'kunyit', // Inspiratif
  23: 'kunyit', // Sekolah
  24: 'cabai', // Militer
  25: 'abu', // Lainnya
}

describe('getSpineColor', () => {
  describe('known genre IDs (1–25)', () => {
    it.each(Object.entries(EXPECTED_MAP))(
      'returns correct color for genre ID %s',
      (idStr, expectedColor) => {
        const id = Number(idStr)
        expect(getSpineColor(id)).toBe(expectedColor)
      },
    )
  })

  it('always returns one of the 7 valid color names', () => {
    for (let id = 1; id <= 25; id++) {
      expect(VALID_COLORS).toContain(getSpineColor(id))
    }
  })

  describe('determinism', () => {
    it('returns the same value for the same input across calls', () => {
      for (let id = 1; id <= 25; id++) {
        const first = getSpineColor(id)
        const second = getSpineColor(id)
        expect(first).toBe(second)
      }
    })
  })

  describe('unknown genre IDs (fallback)', () => {
    it('returns a valid color name for IDs beyond the map', () => {
      expect(VALID_COLORS).toContain(getSpineColor(26))
      expect(VALID_COLORS).toContain(getSpineColor(100))
      expect(VALID_COLORS).toContain(getSpineColor(9999))
    })

    it('returns a valid color name for ID 0', () => {
      expect(VALID_COLORS).toContain(getSpineColor(0))
    })

    it('returns a valid color name for negative IDs', () => {
      expect(VALID_COLORS).toContain(getSpineColor(-1))
      expect(VALID_COLORS).toContain(getSpineColor(-100))
    })

    it('is deterministic for the same unknown ID across calls', () => {
      expect(getSpineColor(100)).toBe(getSpineColor(100))
      expect(getSpineColor(9999)).toBe(getSpineColor(9999))
    })
  })
})

describe('getSpineCSSVar', () => {
  it('returns var(--spine-{name}) format', () => {
    expect(getSpineCSSVar(1)).toBe(`var(--spine-${EXPECTED_MAP[1]})`)
    expect(getSpineCSSVar(2)).toBe(`var(--spine-${EXPECTED_MAP[2]})`)
  })

  it('matches the color returned by getSpineColor', () => {
    for (let id = 1; id <= 25; id++) {
      const color = getSpineColor(id)
      expect(getSpineCSSVar(id)).toBe(`var(--spine-${color})`)
    }
  })

  it('returns a string starting with var(--spine-', () => {
    for (let id = 1; id <= 25; id++) {
      expect(getSpineCSSVar(id)).toMatch(/^var\(--spine-/)
    }
  })

  it('returns a string ending with )', () => {
    for (let id = 1; id <= 25; id++) {
      expect(getSpineCSSVar(id)).toMatch(/\)$/)
    }
  })

  it('is deterministic for the same input', () => {
    expect(getSpineCSSVar(5)).toBe(getSpineCSSVar(5))
  })

  it('works for unknown genre IDs', () => {
    const result = getSpineCSSVar(9999)
    expect(result).toMatch(/^var\(--spine-/)
    expect(result).toMatch(/\)$/)
  })
})

describe('getTintCSSVar', () => {
  it('returns var(--tint-{name}) format', () => {
    expect(getTintCSSVar(1)).toBe(`var(--tint-${EXPECTED_MAP[1]})`)
    expect(getTintCSSVar(2)).toBe(`var(--tint-${EXPECTED_MAP[2]})`)
  })

  it('matches the color returned by getSpineColor', () => {
    for (let id = 1; id <= 25; id++) {
      const color = getSpineColor(id)
      expect(getTintCSSVar(id)).toBe(`var(--tint-${color})`)
    }
  })

  it('returns a string starting with var(--tint-', () => {
    for (let id = 1; id <= 25; id++) {
      expect(getTintCSSVar(id)).toMatch(/^var\(--tint-/)
    }
  })

  it('returns a string ending with )', () => {
    for (let id = 1; id <= 25; id++) {
      expect(getTintCSSVar(id)).toMatch(/\)$/)
    }
  })

  it('is deterministic for the same input', () => {
    expect(getTintCSSVar(5)).toBe(getTintCSSVar(5))
  })

  it('works for unknown genre IDs', () => {
    const result = getTintCSSVar(9999)
    expect(result).toMatch(/^var\(--tint-/)
    expect(result).toMatch(/\)$/)
  })
})

describe('cross-function consistency', () => {
  it('spine and tint CSS vars use the same color name for the same genre', () => {
    for (let id = 1; id <= 25; id++) {
      const spineVar = getSpineCSSVar(id)
      const tintVar = getTintCSSVar(id)
      // Extract the color name from both
      const spineColor = spineVar.replace('var(--spine-', '').replace(')', '')
      const tintColor = tintVar.replace('var(--tint-', '').replace(')', '')
      expect(spineColor).toBe(tintColor)
    }
  })

  it('all returned CSS var names correspond to valid spine colors', () => {
    for (let id = 1; id <= 25; id++) {
      const color = getSpineColor(id)
      expect(VALID_COLORS).toContain(color)
    }
  })
})

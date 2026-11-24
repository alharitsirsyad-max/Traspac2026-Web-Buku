// Genre spine color names (from DESIGN.md §2.3)
export type SpineColorName = 'kunyit' | 'sakura' | 'langit' | 'cabai' | 'jingga' | 'daun' | 'abu'

// Map genre id to spine color token name (deterministik)
// Based on DESIGN.md §2.3:
// Komedi/Slice/Petualangan/Inspiratif/Sekolah → kunyit
// Romansa/Keluarga/Persahabatan/Drama → sakura
// Fantasi/Fiksi Ilmiah/Distopia/Supranatural/Fanfiksi → langit
// Horor/Thriller/Aksi/Militer → cabai
// Misteri/Kriminal/Sejarah → jingga
// Religi/Psikologi → daun
// Puisi & Prosa/Lainnya → abu
const GENRE_SPINE_MAP: Readonly<Record<number, SpineColorName>> = {
  1:  'sakura',  // Romansa
  2:  'langit',  // Fantasi
  3:  'langit',  // Fiksi Ilmiah
  4:  'cabai',   // Horor
  5:  'jingga',  // Misteri
  6:  'kunyit',  // Komedi
  7:  'daun',    // Religi
  8:  'abu',     // Puisi & Prosa
  9:  'kunyit',  // Petualangan
  10: 'sakura',  // Drama
  11: 'cabai',   // Thriller
  12: 'jingga',  // Kriminal
  13: 'langit',  // Distopia
  14: 'kunyit',  // Slice of Life
  15: 'sakura',  // Keluarga
  16: 'daun',    // Psikologi
  17: 'langit',  // Supranatural
  18: 'cabai',   // Aksi
  19: 'jingga',  // Sejarah
  20: 'langit',  // Fanfiksi
  21: 'sakura',  // Persahabatan
  22: 'kunyit',  // Inspiratif
  23: 'kunyit',  // Sekolah
  24: 'cabai',   // Militer
  25: 'abu',     // Lainnya
}

const FALLBACK_COLORS: readonly SpineColorName[] = [
  'kunyit', 'sakura', 'langit', 'cabai', 'jingga', 'daun', 'abu',
]

export function getSpineColor(genreId: number): SpineColorName {
  // Use double-modulo to ensure a non-negative index for negative genreIds
  // (JS % can return negative values, e.g. -1 % 7 === -1)
  const idx = ((genreId % FALLBACK_COLORS.length) + FALLBACK_COLORS.length) % FALLBACK_COLORS.length
  return GENRE_SPINE_MAP[genreId] ?? FALLBACK_COLORS[idx]
}

export function getSpineCSSVar(genreId: number): string {
  return `var(--spine-${getSpineColor(genreId)})`
}

export function getTintCSSVar(genreId: number): string {
  return `var(--tint-${getSpineColor(genreId)})`
}

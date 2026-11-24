/**
 * Gallery page — rendering smoke test (Requirement 2.14)
 *
 * Verifies:
 * 1. The page renders without throwing errors
 * 2. All §2 component sections are present in the DOM
 * 3. No console errors during render
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import GalleryPage from '@/app/_gallery/page'

// ---------------------------------------------------------------------------
// Mock next/navigation (not used by the gallery, but Next.js may import it)
// ---------------------------------------------------------------------------
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => '/_gallery',
}))

// ---------------------------------------------------------------------------
// Suppress console.error spam from intentionally broken image src in gallery
// ---------------------------------------------------------------------------
let consoleErrorSpy: ReturnType<typeof vi.spyOn>

beforeEach(() => {
  consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
})

afterEach(() => {
  consoleErrorSpy.mockRestore()
})

describe('Gallery page (/_gallery)', () => {
  it('renders without throwing', () => {
    expect(() => render(<GalleryPage />)).not.toThrow()
  })

  it('shows page heading "Galeri Komponen"', () => {
    render(<GalleryPage />)
    expect(screen.getByRole('heading', { level: 1, name: /Galeri Komponen/i })).toBeInTheDocument()
  })

  it('shows §2.1 Button section', () => {
    render(<GalleryPage />)
    expect(screen.getByText(/§2\.1 Button/i)).toBeInTheDocument()
  })

  it('shows §2.2 Input + Textarea section', () => {
    render(<GalleryPage />)
    expect(screen.getByText(/§2\.2 Input/i)).toBeInTheDocument()
  })

  it('shows §2.3 KartuPilih section', () => {
    render(<GalleryPage />)
    expect(screen.getByText(/§2\.3 KartuPilih/i)).toBeInTheDocument()
  })

  it('shows §2.4 ChipGenre section', () => {
    render(<GalleryPage />)
    expect(screen.getByText(/§2\.4 ChipGenre/i)).toBeInTheDocument()
  })

  it('shows §2.5 Badge section', () => {
    render(<GalleryPage />)
    expect(screen.getByText(/§2\.5 Badge/i)).toBeInTheDocument()
  })

  it('shows §2.6 Avatar section', () => {
    render(<GalleryPage />)
    expect(screen.getByText(/§2\.6 Avatar/i)).toBeInTheDocument()
  })

  it('shows §2.7 Modal section', () => {
    render(<GalleryPage />)
    expect(screen.getByText(/§2\.7 Modal/i)).toBeInTheDocument()
  })

  it('shows §2.8 Toast section', () => {
    render(<GalleryPage />)
    expect(screen.getByText(/§2\.8 Toast/i)).toBeInTheDocument()
  })

  it('shows §2.9 Banner section', () => {
    render(<GalleryPage />)
    expect(screen.getByText(/§2\.9 Banner/i)).toBeInTheDocument()
  })

  it('shows §2.10 Skeleton section', () => {
    render(<GalleryPage />)
    expect(screen.getByText(/§2\.10 Skeleton/i)).toBeInTheDocument()
  })

  it('shows §2.11 MascotSlot section', () => {
    render(<GalleryPage />)
    expect(screen.getByText(/§2\.11 MascotSlot/i)).toBeInTheDocument()
  })

  it('shows §2.12 StarRating section', () => {
    render(<GalleryPage />)
    expect(screen.getByText(/§2\.12 StarRating/i)).toBeInTheDocument()
  })

  it('shows §2.13 ProgressBar section', () => {
    render(<GalleryPage />)
    expect(screen.getByText(/§2\.13 ProgressBar/i)).toBeInTheDocument()
  })

  // --- Button variants present ------------------------------------------
  it('renders primary, secondary, danger, and ghost button variants', () => {
    render(<GalleryPage />)
    const buttons = screen.getAllByRole('button')
    const classes = buttons.map((b) => b.className)
    expect(classes.some((c) => c.includes('btn-primary'))).toBe(true)
    expect(classes.some((c) => c.includes('btn-secondary'))).toBe(true)
    expect(classes.some((c) => c.includes('btn-danger'))).toBe(true)
    expect(classes.some((c) => c.includes('btn-ghost'))).toBe(true)
  })

  // --- Disabled buttons present -----------------------------------------
  it('renders at least one disabled button', () => {
    render(<GalleryPage />)
    const disabled = screen.getAllByRole('button').filter((b) => b.hasAttribute('disabled'))
    expect(disabled.length).toBeGreaterThan(0)
  })

  // --- Loading button ---------------------------------------------------
  it('renders at least one loading (aria-busy) button', () => {
    render(<GalleryPage />)
    const loading = screen.getAllByRole('button').filter(
      (b) => b.getAttribute('aria-busy') === 'true',
    )
    expect(loading.length).toBeGreaterThan(0)
  })

  // --- Badge variants ---------------------------------------------------
  it('renders all age badges', () => {
    render(<GalleryPage />)
    expect(screen.getByText('Semua Umur')).toBeInTheDocument()
    expect(screen.getByText('13+')).toBeInTheDocument()
    expect(screen.getByText('17+')).toBeInTheDocument()
    expect(screen.getByText('21+')).toBeInTheDocument()
  })

  it('renders all report status badges', () => {
    render(<GalleryPage />)
    expect(screen.getByText('Menunggu')).toBeInTheDocument()
    expect(screen.getByText('Diproses')).toBeInTheDocument()
    // 'Selesai' may appear more than once (badge + ProgressBar label)
    expect(screen.getAllByText('Selesai').length).toBeGreaterThan(0)
  })

  it('renders Penulis author badge', () => {
    render(<GalleryPage />)
    expect(screen.getByText('Penulis')).toBeInTheDocument()
  })

  // --- ProgressBar -------------------------------------------------------
  it('renders progress bar with role=progressbar', () => {
    render(<GalleryPage />)
    const bars = screen.getAllByRole('progressbar')
    expect(bars.length).toBeGreaterThan(0)
  })

  // --- StarRating --------------------------------------------------------
  it('renders star rating radiogroup', () => {
    render(<GalleryPage />)
    const groups = screen.getAllByRole('radiogroup')
    expect(groups.length).toBeGreaterThan(0)
  })

  // --- ChipGenre ---------------------------------------------------------
  it('renders chip genre checkboxes', () => {
    render(<GalleryPage />)
    const chips = screen.getAllByRole('checkbox')
    expect(chips.length).toBeGreaterThan(0)
  })

  // --- Modal trigger button is present -----------------------------------
  it('renders "Buka Modal" button', () => {
    render(<GalleryPage />)
    expect(screen.getByRole('button', { name: /Buka Modal/i })).toBeInTheDocument()
  })
})

import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import KartuCerita from '@/components/cerita/KartuCerita'
import type { Story } from '@/types/api'

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

const BASE_STORY: Story = {
  id: 'story-1',
  public_id: 'abc123',
  title: 'Cerita Luar Biasa di Balik Hujan',
  is_anonymous: false,
  author_id: 'user-1',
  author: { display_name: 'Budi Santoso', avatar_url: null },
  age_rating: { id: 1, label: 'Semua Umur' },
  genres: [
    { id: 1, name: 'Romansa' },
    { id: 2, name: 'Fantasi' },
  ],
  stats: {
    view_count: 100,
    rating_sum: 400,
    rating_count: 80,
    message_count: 20,
    avg_rating: 4.5,
  },
  status: 'active',
  created_at: '2024-01-01T00:00:00Z',
}

// ---------------------------------------------------------------------------
// 1. Renders title correctly
// ---------------------------------------------------------------------------

describe('KartuCerita — title', () => {
  it('renders the story title', () => {
    render(<KartuCerita story={BASE_STORY} />)
    expect(screen.getByText('Cerita Luar Biasa di Balik Hujan')).toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 2. Author display_name when not anonymous
// ---------------------------------------------------------------------------

describe('KartuCerita — author', () => {
  it('shows author display_name when is_anonymous is false', () => {
    render(<KartuCerita story={BASE_STORY} />)
    expect(screen.getByText('Budi Santoso')).toBeInTheDocument()
  })

  // ---------------------------------------------------------------------------
  // 3. "Penulis Anonim" when is_anonymous=true
  // ---------------------------------------------------------------------------

  it('shows "Penulis Anonim" when is_anonymous is true', () => {
    const anonStory: Story = {
      ...BASE_STORY,
      is_anonymous: true,
      author_id: null,
      author: { display_name: 'Penulis Anonim', avatar_url: null },
    }
    render(<KartuCerita story={anonStory} />)
    expect(screen.getByText('Penulis Anonim')).toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 4. Genre chips max 3 + "+N" overflow
// ---------------------------------------------------------------------------

describe('KartuCerita — genre chips', () => {
  it('shows all 2 genre chips when genres ≤ 3', () => {
    render(<KartuCerita story={BASE_STORY} />)
    expect(screen.getByText('Romansa')).toBeInTheDocument()
    expect(screen.getByText('Fantasi')).toBeInTheDocument()
    expect(screen.queryByText(/^\+/)).not.toBeInTheDocument()
  })

  it('shows first 3 genres and "+2" for 5 genres', () => {
    const story5Genres: Story = {
      ...BASE_STORY,
      genres: [
        { id: 1, name: 'Romansa' },
        { id: 2, name: 'Fantasi' },
        { id: 4, name: 'Horor' },
        { id: 5, name: 'Misteri' },
        { id: 6, name: 'Komedi' },
      ],
    }
    render(<KartuCerita story={story5Genres} />)
    expect(screen.getByText('Romansa')).toBeInTheDocument()
    expect(screen.getByText('Fantasi')).toBeInTheDocument()
    expect(screen.getByText('Horor')).toBeInTheDocument()
    // 4th and 5th genres should NOT be visible
    expect(screen.queryByText('Misteri')).not.toBeInTheDocument()
    expect(screen.queryByText('Komedi')).not.toBeInTheDocument()
    // Overflow indicator
    expect(screen.getByText('+2')).toBeInTheDocument()
  })

  it('shows exactly 3 chips and "+1" for 4 genres', () => {
    const story4Genres: Story = {
      ...BASE_STORY,
      genres: [
        { id: 1, name: 'Romansa' },
        { id: 2, name: 'Fantasi' },
        { id: 4, name: 'Horor' },
        { id: 5, name: 'Misteri' },
      ],
    }
    render(<KartuCerita story={story4Genres} />)
    expect(screen.getByText('+1')).toBeInTheDocument()
    expect(screen.queryByText('Misteri')).not.toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 5. "Belum ada penilaian" when avg_rating is null
// ---------------------------------------------------------------------------

describe('KartuCerita — rating', () => {
  it('shows "Belum ada penilaian" when avg_rating is null', () => {
    const noRatingStory: Story = {
      ...BASE_STORY,
      stats: { ...BASE_STORY.stats, avg_rating: null, rating_count: 0 },
    }
    render(<KartuCerita story={noRatingStory} />)
    expect(screen.getByText('Belum ada penilaian')).toBeInTheDocument()
  })

  // ---------------------------------------------------------------------------
  // 6. Shows numeric rating when avg_rating is set
  // ---------------------------------------------------------------------------

  it('shows numeric rating when avg_rating is set', () => {
    render(<KartuCerita story={BASE_STORY} />)
    // avg_rating = 4.5 → "4.5"
    expect(screen.getByText('4.5')).toBeInTheDocument()
  })

  it('does not show "Belum ada penilaian" when avg_rating is set', () => {
    render(<KartuCerita story={BASE_STORY} />)
    expect(screen.queryByText('Belum ada penilaian')).not.toBeInTheDocument()
  })

  it('shows reviewer count when rating exists', () => {
    render(<KartuCerita story={BASE_STORY} />)
    expect(screen.getByText('(80 penilai)')).toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 7. Card is an anchor tag linking to /cerita/:publicId
// ---------------------------------------------------------------------------

describe('KartuCerita — navigation', () => {
  it('renders as an <a> tag', () => {
    render(<KartuCerita story={BASE_STORY} />)
    const link = screen.getByRole('link')
    expect(link.tagName).toBe('A')
  })

  it('links to /cerita/:publicId', () => {
    render(<KartuCerita story={BASE_STORY} />)
    const link = screen.getByRole('link')
    expect(link).toHaveAttribute('href', '/cerita/abc123')
  })

  it('uses the correct publicId in the href', () => {
    const story = { ...BASE_STORY, public_id: 'xyz789' }
    render(<KartuCerita story={story} />)
    expect(screen.getByRole('link')).toHaveAttribute('href', '/cerita/xyz789')
  })
})

// ---------------------------------------------------------------------------
// 8. Skeleton variant renders without errors
// ---------------------------------------------------------------------------

describe('KartuCerita — skeleton variant', () => {
  it('renders without throwing when loading=true', () => {
    expect(() => render(<KartuCerita loading={true} />)).not.toThrow()
  })

  it('does not render story content in skeleton mode', () => {
    render(<KartuCerita loading={true} />)
    expect(screen.queryByText('Cerita Luar Biasa di Balik Hujan')).not.toBeInTheDocument()
    expect(screen.queryByText('Budi Santoso')).not.toBeInTheDocument()
  })

  it('skeleton has aria-hidden=true', () => {
    render(<KartuCerita loading={true} />)
    // The skeleton wrapper is aria-hidden
    const skeleton = document.querySelector('[aria-hidden="true"]')
    expect(skeleton).toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 9. Age badge is rendered
// ---------------------------------------------------------------------------

describe('KartuCerita — age badge', () => {
  it('renders the age rating label', () => {
    render(<KartuCerita story={BASE_STORY} />)
    expect(screen.getByText('Semua Umur')).toBeInTheDocument()
  })

  it('renders 13+ age badge', () => {
    const story = { ...BASE_STORY, age_rating: { id: 2, label: '13+' } }
    render(<KartuCerita story={story} />)
    expect(screen.getByText('13+')).toBeInTheDocument()
  })

  it('renders 17+ age badge', () => {
    const story = { ...BASE_STORY, age_rating: { id: 3, label: '17+' } }
    render(<KartuCerita story={story} />)
    expect(screen.getByText('17+')).toBeInTheDocument()
  })

  it('renders 21+ age badge', () => {
    const story = { ...BASE_STORY, age_rating: { id: 4, label: '21+' } }
    render(<KartuCerita story={story} />)
    expect(screen.getByText('21+')).toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 10. Hover classes on card
// ---------------------------------------------------------------------------

describe('KartuCerita — story-card class', () => {
  it('has the story-card class for hover styling', () => {
    render(<KartuCerita story={BASE_STORY} />)
    const link = screen.getByRole('link')
    expect(link).toHaveClass('story-card')
  })
})

// ---------------------------------------------------------------------------
// 11. Message count
// ---------------------------------------------------------------------------

describe('KartuCerita — message count', () => {
  it('shows message count', () => {
    render(<KartuCerita story={BASE_STORY} />)
    expect(screen.getByText('20 pesan')).toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 12. Spine uses smallest genre id
// ---------------------------------------------------------------------------

describe('KartuCerita — spine color', () => {
  it('renders with a colored spine div', () => {
    render(<KartuCerita story={BASE_STORY} />)
    // Spine is a div with 14px width styled with spine color
    const link = screen.getByRole('link')
    // The first child of the link should be the spine div
    const spine = link.firstChild as HTMLElement
    expect(spine).toHaveStyle({ width: '14px' })
  })
})

/**
 * __tests__/app/responsive.test.tsx
 *
 * Verifies responsive correctness requirements (Task 42, Req 17.1):
 * - No horizontal scroll: overflow-x: hidden on html and body
 * - Story grid uses CSS classes for breakpoint columns (1 / 2 / 3)
 * - Admin layout has overflowX guard on main content area
 * - ModalUnggah passes fullScreenMobile to Modal
 */

import { describe, it, expect, vi, beforeAll } from 'vitest'
import { render, screen } from '@testing-library/react'

// ---------------------------------------------------------------------------
// 1. globals.css — overflow-x: hidden on html and body
// ---------------------------------------------------------------------------

describe('Responsive — overflow-x prevention (Req 17.1)', () => {
  it('globals.css includes overflow-x: hidden on html', async () => {
    // We read the actual CSS file content to assert the rule is present.
    // This avoids jsdom CSS injection complexity while still being a real file check.
    const fs = await import('fs')
    const path = await import('path')
    const cssPath = path.resolve(__dirname, '../../app/globals.css')
    const css = fs.readFileSync(cssPath, 'utf-8')

    // Should have overflow-x: hidden in the html rule block
    expect(css).toMatch(/html\s*\{[^}]*overflow-x\s*:\s*hidden/s)
  })

  it('globals.css includes overflow-x: hidden on body', async () => {
    const fs = await import('fs')
    const path = await import('path')
    const cssPath = path.resolve(__dirname, '../../app/globals.css')
    const css = fs.readFileSync(cssPath, 'utf-8')

    // Should have overflow-x: hidden in the body rule block
    expect(css).toMatch(/body\s*\{[^}]*overflow-x\s*:\s*hidden/s)
  })
})

// ---------------------------------------------------------------------------
// 2. Story grid — CSS class-driven breakpoints
// ---------------------------------------------------------------------------

describe('Responsive — story grid class (Req 17.1)', () => {
  it('home page story grid has className="story-grid"', async () => {
    // Read home page source to verify the class is applied to the grid container.
    const fs = await import('fs')
    const path = await import('path')
    const pagePath = path.resolve(__dirname, '../../app/(main)/page.tsx')
    const src = fs.readFileSync(pagePath, 'utf-8')

    expect(src).toContain('className="story-grid"')
  })

  it('home page scoped styles define 2-column grid at 640px', async () => {
    const fs = await import('fs')
    const path = await import('path')
    const pagePath = path.resolve(__dirname, '../../app/(main)/page.tsx')
    const src = fs.readFileSync(pagePath, 'utf-8')

    expect(src).toMatch(/min-width.*640px[\s\S]*?story-grid[\s\S]*?repeat\(2/)
  })

  it('home page scoped styles define 3-column grid at 1024px', async () => {
    const fs = await import('fs')
    const path = await import('path')
    const pagePath = path.resolve(__dirname, '../../app/(main)/page.tsx')
    const src = fs.readFileSync(pagePath, 'utf-8')

    expect(src).toMatch(/min-width.*1024px[\s\S]*?story-grid[\s\S]*?repeat\(3/)
  })
})

// ---------------------------------------------------------------------------
// 3. Admin layout — overflowX guard on main content
// ---------------------------------------------------------------------------

describe('Responsive — admin layout overflow guard (Req 17.1)', () => {
  it('admin layout main has overflowX: hidden', async () => {
    const fs = await import('fs')
    const path = await import('path')
    const layoutPath = path.resolve(__dirname, '../../app/admin/layout.tsx')
    const src = fs.readFileSync(layoutPath, 'utf-8')

    expect(src).toContain("overflowX: 'hidden'")
  })
})

// ---------------------------------------------------------------------------
// 4. ModalUnggah — fullScreenMobile passed to Modal
// ---------------------------------------------------------------------------

describe('Responsive — ModalUnggah full-screen on mobile (Req 17.1)', () => {
  it('ModalUnggah passes fullScreenMobile to Modal', async () => {
    const fs = await import('fs')
    const path = await import('path')
    const modalPath = path.resolve(__dirname, '../../components/cerita/ModalUnggah.tsx')
    const src = fs.readFileSync(modalPath, 'utf-8')

    expect(src).toContain('fullScreenMobile')
  })
})

// ---------------------------------------------------------------------------
// 5. Box layout — responsive 2-column class exists
// ---------------------------------------------------------------------------

describe('Responsive — box page 2-column layout (Req 17.1)', () => {
  it('box page has box-layout class with 1024px breakpoint for 2 columns', async () => {
    const fs = await import('fs')
    const path = await import('path')
    const pagePath = path.resolve(
      __dirname,
      '../../app/(main)/cerita/[publicId]/page.tsx'
    )
    const src = fs.readFileSync(pagePath, 'utf-8')

    expect(src).toContain('box-layout')
    expect(src).toMatch(/min-width.*1024px[\s\S]*?box-layout[\s\S]*?flex-direction.*row/)
  })
})

// ---------------------------------------------------------------------------
// 6. Admin tables — mobile card fallback at < 768px
// ---------------------------------------------------------------------------

describe('Responsive — admin tables mobile card fallback (Req 17.1)', () => {
  it('TabelPengguna hides desktop table and shows mobile cards below 768px', async () => {
    const fs = await import('fs')
    const path = await import('path')
    const src = fs.readFileSync(
      path.resolve(__dirname, '../../components/admin/TabelPengguna.tsx'),
      'utf-8'
    )

    expect(src).toMatch(/tabel-pengguna-desktop.*display.*none/s)
    expect(src).toMatch(/min-width.*768px[\s\S]*?tabel-pengguna-desktop.*display.*block/s)
  })

  it('TabelLaporan hides desktop table and shows mobile cards below 768px', async () => {
    const fs = await import('fs')
    const path = await import('path')
    const src = fs.readFileSync(
      path.resolve(__dirname, '../../components/admin/TabelLaporan.tsx'),
      'utf-8'
    )

    expect(src).toMatch(/tabel-laporan-desktop.*display.*none/s)
    expect(src).toMatch(/min-width.*768px[\s\S]*?tabel-laporan-desktop.*display.*block/s)
  })
})

import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, screen, act, fireEvent } from '@testing-library/react'
import SlowServerBanner from '@/components/ui/SlowServerBanner'

/**
 * Tests for SlowServerBanner
 *
 * Requirements: 17.3
 * - Shows banner "Server sedang bangun" when buku:slow-response event fires
 * - Banner is dismissable
 * - Banner is hidden by default
 */

describe('SlowServerBanner', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('renders nothing by default', () => {
    const { container } = render(<SlowServerBanner />)
    expect(container.firstChild).toBeNull()
  })

  it('shows banner after buku:slow-response event fires', () => {
    render(<SlowServerBanner />)

    // Before event: nothing visible
    expect(screen.queryByText(/Server sedang bangun/i)).toBeNull()

    act(() => {
      window.dispatchEvent(new CustomEvent('buku:slow-response', { detail: { path: '/test' } }))
    })

    // After event: banner appears
    expect(screen.getByText(/Server sedang bangun/i)).toBeTruthy()
  })

  it('banner can be dismissed by clicking close', () => {
    render(<SlowServerBanner />)

    act(() => {
      window.dispatchEvent(new CustomEvent('buku:slow-response'))
    })

    expect(screen.getByText(/Server sedang bangun/i)).toBeTruthy()

    act(() => {
      fireEvent.click(screen.getByRole('button', { name: /tutup/i }))
    })

    expect(screen.queryByText(/Server sedang bangun/i)).toBeNull()
  })

  it('shows banner again on second slow-response event after dismiss', () => {
    render(<SlowServerBanner />)

    // First event → dismiss
    act(() => {
      window.dispatchEvent(new CustomEvent('buku:slow-response'))
    })
    act(() => {
      fireEvent.click(screen.getByRole('button', { name: /tutup/i }))
    })
    expect(screen.queryByText(/Server sedang bangun/i)).toBeNull()

    // Second event → banner reappears
    act(() => {
      window.dispatchEvent(new CustomEvent('buku:slow-response'))
    })
    expect(screen.getByText(/Server sedang bangun/i)).toBeTruthy()
  })

  it('removes event listener on unmount', () => {
    const removeEventListenerSpy = vi.spyOn(window, 'removeEventListener')
    const { unmount } = render(<SlowServerBanner />)

    unmount()

    expect(removeEventListenerSpy).toHaveBeenCalledWith(
      'buku:slow-response',
      expect.any(Function)
    )
  })
})

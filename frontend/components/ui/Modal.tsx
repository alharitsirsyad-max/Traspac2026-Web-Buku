'use client'

import { useCallback, useEffect, useId, useRef } from 'react'
import { X } from 'lucide-react'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type ModalSize = 'sm' | 'md' | 'lg'

interface ModalProps {
  /** Controls whether the modal is visible. */
  open: boolean
  /** Called when the user requests to close (Esc, overlay click, X button). */
  onClose: () => void
  /** Dialog title shown in the header. */
  title: string
  /** Modal body content. */
  children: React.ReactNode
  /** Optional footer content (typically action buttons). */
  footer?: React.ReactNode
  /** When false, prevents Esc from closing — used during upload. Defaults to true. */
  closeOnEsc?: boolean
  /** Controls max width on desktop. Defaults to 'md'. */
  size?: ModalSize
  /** Extra class names applied to the modal container element. */
  className?: string
  /**
   * When true, the modal takes full screen on mobile instead of bottom-sheet.
   * Use for multi-step flows like upload where step content needs max space.
   */
  fullScreenMobile?: boolean
}

// ---------------------------------------------------------------------------
// Style constants — all visual values from CSS variables
// ---------------------------------------------------------------------------

const OVERLAY_STYLE: React.CSSProperties = {
  position: 'fixed',
  inset: 0,
  zIndex: 50,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  backgroundColor: 'rgba(31, 30, 28, 0.55)',
}

const SIZE_MAX_WIDTH: Readonly<Record<ModalSize, string>> = {
  sm: 'min(calc(100vw - 2 * var(--space-5)), var(--space-9))',
  md: 'min(calc(100vw - 2 * var(--space-5)), 560px)',
  lg: 'min(calc(100vw - 2 * var(--space-5)), 800px)',
}

const HEADER_STYLE: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: 'var(--space-3)',
  padding: 'var(--space-5)',
  borderBottom: '1px solid var(--line)',
  flexShrink: 0,
}

const TITLE_STYLE: React.CSSProperties = {
  fontFamily: 'var(--font-display)',
  fontSize: 'var(--text-2xl)',
  fontWeight: 700,
  color: 'var(--ink)',
  lineHeight: 1.1,
  margin: 0,
}

const CLOSE_BUTTON_STYLE: React.CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  flexShrink: 0,
  width: '40px',
  height: '40px',
  padding: 0,
  background: 'var(--surface)',
  color: 'var(--ink)',
  borderWidth: '2px',
  borderStyle: 'solid',
  borderColor: 'var(--ink)',
  borderRadius: 'var(--radius-sm)',
  boxShadow: 'var(--shadow-sm)',
  cursor: 'pointer',
}

const BODY_STYLE: React.CSSProperties = {
  padding: 'var(--space-5)',
  overflowY: 'auto',
  flex: 1,
  minHeight: 0,
}

const FOOTER_STYLE: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'flex-end',
  gap: 'var(--space-3)',
  padding: 'var(--space-5)',
  borderTop: '1px solid var(--line)',
  flexShrink: 0,
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Selectors for elements that can receive keyboard focus inside the modal. */
const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])'

/**
 * Returns an array of focusable elements within the given container, filtering
 * out elements that are disabled or hidden via aria-hidden.
 */
function getFocusable(container: HTMLElement): HTMLElement[] {
  const candidates = Array.from(
    container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
  )
  return candidates.filter((el) => {
    if (el.hasAttribute('disabled')) return false
    if (el.getAttribute('aria-hidden') === 'true') return false
    if (el.hidden) return false
    return true
  })
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

function Modal({
  open,
  onClose,
  title,
  children,
  footer,
  closeOnEsc = true,
  size = 'md',
  className = '',
  fullScreenMobile = false,
}: ModalProps): React.ReactElement | null {
  const titleId = useId()
  const overlayRef = useRef<HTMLDivElement>(null)
  const modalRef = useRef<HTMLDivElement>(null)
  const previouslyFocused = useRef<HTMLElement | null>(null)

  // --- Esc key handler ------------------------------------------------
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === 'Escape' && closeOnEsc) {
        e.stopPropagation()
        onClose()
        return
      }

      // Focus trap: Tab and Shift+Tab cycle within the modal
      if (e.key === 'Tab' && modalRef.current != null) {
        const focusables = getFocusable(modalRef.current)
        if (focusables.length === 0) {
          e.preventDefault()
          return
        }

        const first = focusables[0]
        const last = focusables[focusables.length - 1]
        const active = document.activeElement as HTMLElement | null

        if (e.shiftKey) {
          if (active === first || active === null || !modalRef.current.contains(active)) {
            e.preventDefault()
            last.focus()
          }
        } else {
          if (active === last) {
            e.preventDefault()
            first.focus()
          }
        }
      }
    },
    [closeOnEsc, onClose],
  )

  // --- Open/close lifecycle: focus management + listeners ------------
  useEffect(() => {
    if (!open) return

    // Capture the element that had focus before the modal opened
    previouslyFocused.current = document.activeElement as HTMLElement | null

    // Focus the first focusable element inside the modal (or the container itself)
    if (modalRef.current != null) {
      const focusables = getFocusable(modalRef.current)
      if (focusables.length > 0) {
        // Defer focus to next tick so children have mounted
        requestAnimationFrame(() => focusables[0].focus())
      } else {
        requestAnimationFrame(() => modalRef.current?.focus())
      }
    }

    document.addEventListener('keydown', handleKeyDown)

    // Prevent body scroll while modal is open
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = prevOverflow

      // Restore focus to the trigger element
      if (previouslyFocused.current != null && typeof previouslyFocused.current.focus === 'function') {
        previouslyFocused.current.focus()
      }
    }
  }, [open, handleKeyDown])

  if (!open) return null

  // --- Event handlers -------------------------------------------------
  const handleOverlayClick = (e: React.MouseEvent) => {
    // Only close when the click target is the overlay itself, not the modal
    if (e.target === overlayRef.current) {
      onClose()
    }
  }

  const handleModalClick = (e: React.MouseEvent) => {
    // Prevent clicks inside the modal from bubbling to the overlay
    e.stopPropagation()
  }

  // --- Render ---------------------------------------------------------
  const modalStyle: React.CSSProperties = {
    display: 'flex',
    flexDirection: 'column',
    width: '100%',
    maxWidth: SIZE_MAX_WIDTH[size],
    maxHeight: '90vh',
    backgroundColor: 'var(--surface)',
    borderWidth: '2px',
    borderStyle: 'solid',
    borderColor: 'var(--ink)',
    borderRadius: 'var(--radius-lg)',
    boxShadow: 'var(--shadow-lg)',
    overflow: 'hidden',
  }

  return (
    <>
      {/* Mobile bottom-sheet styles via a scoped style block */}
      <style>{`
        @media (max-width: 639px) {
          .buku-modal-overlay {
            align-items: flex-end !important;
          }
          .buku-modal-container {
            max-width: 100% !important;
            max-height: 85vh !important;
            border-bottom-left-radius: 0 !important;
            border-bottom-right-radius: 0 !important;
          }
          .buku-modal-fullscreen {
            align-items: stretch !important;
          }
          .buku-modal-fullscreen .buku-modal-container {
            max-height: 100dvh !important;
            height: 100dvh !important;
            border-radius: 0 !important;
          }
        }
      `}</style>
      <div
        ref={overlayRef}
        className={`buku-modal-overlay${fullScreenMobile ? ' buku-modal-fullscreen' : ''}`}
        style={OVERLAY_STYLE}
        onClick={handleOverlayClick}
        onMouseDown={handleOverlayClick}
      >
        <div
          ref={modalRef}
          className={`buku-modal-container ${className}`.trim()}
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          tabIndex={-1}
          style={modalStyle}
          onClick={handleModalClick}
        >
          {/* Header */}
          <div style={HEADER_STYLE}>
            <h2 id={titleId} style={TITLE_STYLE}>
              {title}
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup"
              style={CLOSE_BUTTON_STYLE}
            >
              <X size={20} strokeWidth={2} aria-hidden="true" />
            </button>
          </div>

          {/* Body — scrollable */}
          <div style={BODY_STYLE}>{children}</div>

          {/* Footer — optional */}
          {footer != null && <div style={FOOTER_STYLE}>{footer}</div>}
        </div>
      </div>
    </>
  )
}

export default Modal
export type { ModalProps, ModalSize }

'use client'

import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react'
import type { ToastVariant } from '@/components/ui/Toast'
import Toast from '@/components/ui/Toast'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface ToastItem {
  readonly id: number
  readonly message: string
  readonly variant: ToastVariant
}

interface ToastContextValue {
  /** Show a toast with the given message and optional variant. */
  toast: (message: string, variant?: ToastVariant) => void
}

interface ToastProviderProps {
  children: React.ReactNode
}

// ---------------------------------------------------------------------------
// Context
// ---------------------------------------------------------------------------

const ToastContext = createContext<ToastContextValue | null>(null)

// ---------------------------------------------------------------------------
// Provider
// ---------------------------------------------------------------------------

function ToastProvider({ children }: ToastProviderProps): React.ReactElement {
  const [toasts, setToasts] = useState<readonly ToastItem[]>([])

  // Monotonic id counter — avoids duplicate keys when toasts are added/removed
  // in rapid succession.
  const idCounter = useRef(0)

  // --- Add a new toast ------------------------------------------------
  const toast = useCallback(
    (message: string, variant: ToastVariant = 'info') => {
      const id = ++idCounter.current
      setToasts((prev) => [...prev, { id, message, variant }])
    },
    [],
  )

  // --- Remove a toast by id ------------------------------------------
  const removeToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  // --- Memoized context value ----------------------------------------
  const contextValue = useMemo<ToastContextValue>(
    () => ({ toast }),
    [toast],
  )

  // --- Container styles ----------------------------------------------
  // Desktop: fixed bottom-right. Mobile (<640px): fixed top, full width.
  const containerStyle: React.CSSProperties = {
    position: 'fixed',
    right: 'var(--space-5)',
    bottom: 'var(--space-5)',
    zIndex: 60,
    display: 'flex',
    flexDirection: 'column',
    gap: 'var(--space-3)',
    pointerEvents: 'none',
  }

  // Each toast wrapper re-enables pointer events (the container disables them
  // so empty space doesn't block clicks).
  const toastWrapperStyle: React.CSSProperties = {
    pointerEvents: 'auto',
  }

  return (
    <ToastContext.Provider value={contextValue}>
      {children}
      {/* Mobile top positioning via a scoped style block */}
      <style>{`
        @media (max-width: 639px) {
          .buku-toast-container {
            top: var(--space-5) !important;
            right: var(--space-5) !important;
            left: var(--space-5) !important;
            bottom: auto !important;
          }
        }
      `}</style>
      <div
        className="buku-toast-container"
        style={containerStyle}
        aria-live="polite"
        aria-atomic="false"
        aria-label="Notifikasi"
      >
        {toasts.map((item) => (
          <div key={item.id} style={toastWrapperStyle}>
            <Toast
              message={item.message}
              variant={item.variant}
              onClose={() => removeToast(item.id)}
            />
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

// ---------------------------------------------------------------------------
// useToast hook
// ---------------------------------------------------------------------------

function useToast(): ToastContextValue {
  const context = useContext(ToastContext)
  if (context === null) {
    throw new Error('useToast must be used within a ToastProvider')
  }
  return context
}

export default ToastProvider
export { useToast }
export type { ToastContextValue, ToastProviderProps, ToastItem }

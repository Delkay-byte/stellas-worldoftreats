import { useCallback, useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'

export interface LightboxItem {
  src: string
  alt: string
  name: string
  detail?: string
}

interface ProductLightboxProps {
  item: LightboxItem | null
  onClose: () => void
}

/**
 * Full-size product photo dialog.
 * Keeps the source aspect ratio, shows name + optional detail, traps focus,
 * closes on Escape / backdrop / Close, restores focus to the opener.
 * Ordering controls stay outside the dialog — this never replaces “Add”.
 */
export function ProductLightbox({ item, onClose }: ProductLightboxProps) {
  const closeRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const lastActive = useRef<HTMLElement | null>(null)
  const [failed, setFailed] = useState(false)

  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation()
        onClose()
        return
      }
      if (event.key !== 'Tab' || !panelRef.current) return
      const focusable = panelRef.current.querySelectorAll<HTMLElement>(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
      )
      if (focusable.length === 0) return
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    },
    [onClose],
  )

  useEffect(() => {
    if (!item) return
    lastActive.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    setFailed(false)
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const timer = window.setTimeout(() => closeRef.current?.focus({ preventScroll: true }), 20)
    window.addEventListener('keydown', handleKeyDown, true)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('keydown', handleKeyDown, true)
      document.body.style.overflow = previousOverflow
      lastActive.current?.focus({ preventScroll: true })
    }
  }, [item, handleKeyDown])

  if (!item) return null

  return (
    <div
      className="fixed inset-0 z-[110] grid place-items-center overflow-y-auto bg-ink/70 p-3 backdrop-blur-[2px] sm:p-6"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="lightbox-title"
        className="relative w-full max-w-3xl overflow-hidden rounded-[1.25rem] border border-white/40 bg-canvas shadow-[0_40px_100px_-40px_rgba(0,0,0,0.7)]"
      >
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label="Close image"
          className="absolute right-3 top-3 z-10 grid h-11 w-11 place-items-center rounded-full border border-line bg-canvas/95 text-ink shadow-sm transition-colors hover:bg-white"
        >
          <X className="h-5 w-5" strokeWidth={1.8} aria-hidden />
        </button>

        <div className="relative max-h-[72vh] overflow-hidden bg-shell-deep">
          {failed ? (
            <div className="grid aspect-[4/3] place-items-center px-6 text-center">
              <p className="text-[13px] text-ink-soft">
                Photo unavailable — {item.name} is still on the menu. Order on WhatsApp for the current look.
              </p>
            </div>
          ) : (
            <img
              src={item.src}
              alt={item.alt}
              onError={() => setFailed(true)}
              className="mx-auto max-h-[72vh] w-auto max-w-full object-contain"
              decoding="async"
            />
          )}
        </div>

        <div className="border-t border-line px-4 py-4 sm:px-6 sm:py-5">
          <h2 id="lightbox-title" className="type-display text-[1.35rem] leading-tight text-ink sm:text-[1.55rem]">
            {item.name}
          </h2>
          {item.detail ? (
            <p className="mt-1 text-[13px] leading-relaxed text-ink-soft">{item.detail}</p>
          ) : null}
          <p className="mt-2 text-[11.5px] text-ink-soft/80">
            Use Add on the menu to order — this view is for a closer look only.
          </p>
        </div>
      </div>
    </div>
  )
}

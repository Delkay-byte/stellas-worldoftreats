import { useEffect, useState } from 'react'

export function useFloatingControlClearance(active: boolean, controlName: string) {
  const [clear, setClear] = useState(true)

  useEffect(() => {
    if (!active) return
    let frame = 0

    const update = () => {
      window.cancelAnimationFrame(frame)
      frame = window.requestAnimationFrame(() => {
        const control = document.querySelector<HTMLElement>(`[data-floating-control="${controlName}"]`)
        if (!control) return
        const bounds = control.getBoundingClientRect()
        const targets = document.querySelectorAll<HTMLElement>(
          'a[href], button, input, textarea, select, [role="button"], [tabindex]:not([tabindex="-1"])',
        )
        const obstructed = Array.from(targets).some((target) => {
          if (control.contains(target) || target.closest('[data-floating-control], nav[aria-label="Mobile"]')) {
            return false
          }
          const rect = target.getBoundingClientRect()
          if (
            rect.width === 0 ||
            rect.height === 0 ||
            rect.bottom <= 0 ||
            rect.top >= window.innerHeight
          ) {
            return false
          }
          /* Ignore hairline corner contacts: only a meaningful overlap counts
             as covering a control. */
          const overlapX = Math.min(rect.right, bounds.right) - Math.max(rect.left, bounds.left)
          const overlapY = Math.min(rect.bottom, bounds.bottom) - Math.max(rect.top, bounds.top)
          if (overlapX < 12 || overlapY < 12) return false
          const style = getComputedStyle(target)
          return style.visibility !== 'hidden' && Number(style.opacity) > 0.08
        })
        setClear((previous) => (previous === !obstructed ? previous : !obstructed))
      })
    }

    update()
    /* The promo modal's backdrop can still be in its exit animation when the
       pill mounts, and the hero CTA is still rising in. Re-check after both. */
    const settle = window.setTimeout(update, 380)
    const settleMore = window.setTimeout(update, 1400)
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      window.clearTimeout(settle)
      window.clearTimeout(settleMore)
      window.cancelAnimationFrame(frame)
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [active])

  return clear
}

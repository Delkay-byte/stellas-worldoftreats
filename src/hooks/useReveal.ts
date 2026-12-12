import { useEffect, useRef } from 'react'

/**
 * One shared IntersectionObserver for every `.reveal` element on the page.
 * The callback only flips a class (opacity + transform), so the browser can
 * keep the work on the compositor. Unobserves after first reveal.
 */
export function useRevealObserver() {
  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const els = Array.from(document.querySelectorAll<HTMLElement>('.reveal'))
    if (reduce || !('IntersectionObserver' in window)) {
      els.forEach((el) => el.classList.add('reveal-in'))
      return
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue
          entry.target.classList.add('reveal-in')
          io.unobserve(entry.target)
        }
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.12 },
    )
    els.forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [])
}

/**
 * Tracks which section id is currently in the viewport (for nav + bottom-bar
 * active states). One observer, throttled to a single state update per event.
 */
export function useActiveSection(ids: readonly string[], onChange: (id: string) => void) {
  const handler = useRef(onChange)
  handler.current = onChange

  useEffect(() => {
    if (!('IntersectionObserver' in window)) return
    const sections = ids
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => Boolean(el))
    if (!sections.length) return

    const visible = new Map<string, number>()
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) visible.set(e.target.id, e.isIntersecting ? e.intersectionRatio : 0)
        let best = ''
        let bestRatio = 0
        visible.forEach((ratio, id) => {
          if (ratio > bestRatio) {
            best = id
            bestRatio = ratio
          }
        })
        if (best) handler.current(best)
      },
      { rootMargin: '-35% 0px -50% 0px', threshold: [0, 0.15, 0.4, 0.75] },
    )
    sections.forEach((s) => io.observe(s))
    return () => io.disconnect()
  }, [ids])
}

/** Respects the user's reduced-motion preference at click-time. */
export const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

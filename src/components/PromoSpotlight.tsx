import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from 'framer-motion'
import { ArrowUpRight, Gift, Sparkles, X } from 'lucide-react'
import { BRAND, PROMO, formatGHS, waLink } from '../data/bakeryData'
import { activeCatalogItems, assetUrl } from '../data/storeConfig'
import { useFloatingControlClearance } from '../hooks/useFloatingControlClearance'
import { nextCycleIndex } from '../lib/promoCycle'

const DISMISSED_KEY = 'stellas-christmas-promo-dismissed'
const IMAGE_INDEX_KEY = 'stellas-christmas-promo-image'

/**
 * One promotional product photo per page load, advancing through the pool so
 * a reload always shows a different treat. Falls back to the campaign image.
 */
function usePromoImage(items: { image: string; alt: string }[]): { src: string; alt: string } {
  const pool = useMemo(
    () => (items.length > 0 ? items : [{ image: PROMO.image, alt: PROMO.imageAlt }]),
    [items],
  )
  /* Read once per mount; the write is deferred so render stays side-effect free. */
  const [index] = useState(() => {
    try {
      const stored = Number(window.sessionStorage.getItem(IMAGE_INDEX_KEY))
      return nextCycleIndex(pool.length, Number.isFinite(stored) ? stored : -1)
    } catch {
      return 0
    }
  })
  useEffect(() => {
    try {
      window.sessionStorage.setItem(IMAGE_INDEX_KEY, String(index))
    } catch {
      // Rotation is cosmetic; the first image is still correct.
    }
  }, [index])
  const chosen = pool[index] ?? pool[0]
  return { src: chosen.image, alt: chosen.alt }
}

function SantaSeal() {
  return (
    <div className="flex items-center gap-2 rounded-full border border-[#8f3027]/15 bg-[#fff9f1]/95 px-2.5 py-1.5 shadow-sm backdrop-blur">
      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#8f3027] text-[#fff8ec]">
        <svg aria-hidden viewBox="0 0 24 24" className="h-5 w-5" fill="none">
          <path
            d="M4.5 15.5c.8-4.2 4-6.7 7.7-6.7 3.4 0 6.2 2 7.3 5.4"
            stroke="currentColor"
            strokeLinecap="round"
            strokeWidth="1.5"
          />
          <path d="M4 16.8h16" stroke="currentColor" strokeLinecap="round" strokeWidth="1.5" />
          <path
            d="M12.2 8.8c1.5 0 2.8-1.2 2.8-2.7 0-.7-.3-1.4-.7-1.9 1.7.4 3 1.8 3.2 3.6.3 1.7-.6 3.3-2.2 4.1"
            fill="currentColor"
          />
          <circle cx="17.6" cy="4.2" r="1.4" fill="#f3e7d6" />
        </svg>
      </span>
      <span className="text-[9px] font-semibold uppercase leading-[1.25] tracking-[0.12em] text-[#7b2c25]">
        Santa&apos;s
        <br />
        sweet list
      </span>
    </div>
  )
}

export function PromoSpotlight() {
  const [mode, setMode] = useState<'hidden' | 'modal' | 'pill'>('hidden')
  const reduce = useReducedMotion()
  const closeRef = useRef<HTMLButtonElement>(null)
  const items = useMemo(() => activeCatalogItems().filter((item) => item.isPromo), [])
  const promoImages = useMemo(
    () => items.map((item) => ({ image: assetUrl(item.image.url), alt: item.image.alt })),
    [items],
  )
  const promoImage = usePromoImage(promoImages)
  const dockClear = useFloatingControlClearance(mode === 'pill', 'promo')

  /* The hero owns the first screenful of the viewport; a floating badge there
     would sit on top of the framed photograph and its caption chip. Keep the
     badge parked until the visitor has scrolled past Act 1. */
  const [heroInView, setHeroInView] = useState(true)
  const pillVisible = dockClear && !heroInView

  useEffect(() => {
    const hero = document.getElementById('home')
    if (!hero || typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(
      (entries) => setHeroInView(entries.some((entry) => entry.isIntersecting)),
      { threshold: 0 },
    )
    observer.observe(hero)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (!PROMO.active) return
    let timer: number | undefined
    try {
      if (window.sessionStorage.getItem(DISMISSED_KEY) === 'true') {
        setMode('pill')
        return
      }
    } catch {
      // Session storage is optional; the promo still works for this page view.
    }
    timer = window.setTimeout(() => setMode('modal'), 1200)
    return () => window.clearTimeout(timer)
  }, [])

  useEffect(() => {
    if (mode !== 'modal') return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') dismiss()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [mode])

  /* Keep focus and the page behind the promo predictable, then hand focus back. */
  useEffect(() => {
    if (mode !== 'modal') return
    const previousOverflow = document.body.style.overflow
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
    document.body.style.overflow = 'hidden'
    const timer = window.setTimeout(() => closeRef.current?.focus({ preventScroll: true }), 40)
    return () => {
      document.body.style.overflow = previousOverflow
      window.clearTimeout(timer)
      previousFocus?.focus({ preventScroll: true })
    }
  }, [mode])

  if (!PROMO.active) return null

  const dismiss = () => {
    try {
      window.sessionStorage.setItem(DISMISSED_KEY, 'true')
    } catch {
      // The pill remains available for this page view if storage is unavailable.
    }
    setMode('pill')
  }

  const cupcakeBoxes = items.filter((item) => item.name.toLowerCase().includes('cupcake'))
  const baskets = items.filter((item) => item.name.toLowerCase().includes('basket'))
  const basketPrices = baskets.map((item) => item.promoPriceGhs ?? item.priceGhs)
  const basketRange =
    basketPrices.length > 0
      ? `${formatGHS(Math.min(...basketPrices))}–${formatGHS(Math.max(...basketPrices))}`
      : ''
  const orderMessage = `Hello ${BRAND.name} ${BRAND.sub}! I’d like to order from ${PROMO.headline}. Could you share what’s available?`

  return (
    <LayoutGroup id="christmas-promo">
      <AnimatePresence>
        {mode === 'modal' && (
          <motion.div
            key="promo-overlay"
            className="fixed inset-0 z-[100] grid place-items-center overflow-y-auto p-4 sm:p-8"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
          >
            <button
              type="button"
              onClick={dismiss}
              aria-label="Close Christmas promo"
              className="absolute inset-0 h-full w-full bg-ink/55 backdrop-blur-[3px]"
            />
            <motion.div
              layoutId="promo-card"
              role="dialog"
              aria-modal="true"
              aria-labelledby="promo-title"
              className="relative z-10 my-auto grid w-full max-w-[860px] overflow-hidden rounded-[1.5rem] border border-white/60 bg-canvas shadow-[0_35px_110px_-35px_rgba(27,14,9,0.65)] md:grid-cols-[0.92fr_1.08fr]"
            >
              <button
                ref={closeRef}
                type="button"
                onClick={dismiss}
                aria-label="Close Christmas promo"
                className="absolute right-3 top-3 z-20 grid h-11 w-11 place-items-center rounded-full border border-line bg-canvas/95 text-ink shadow-sm transition-colors hover:bg-white"
              >
                <X className="h-5 w-5" strokeWidth={1.8} />
              </button>

              <div className="relative min-h-[220px] overflow-hidden bg-shell md:min-h-[490px]">
                <img
                  src={promoImage.src}
                  alt={promoImage.alt}
                  className="absolute inset-0 h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-ink/50 via-transparent to-ink/5" />
                <div className="absolute left-4 top-4">
                  <SantaSeal />
                </div>
                <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between gap-3 text-white">
                  <p className="type-eyebrow text-[10px] text-white/90">Festive bakes, made to share</p>
                  <Sparkles className="h-5 w-5 shrink-0" aria-hidden />
                </div>
              </div>

              <div className="flex flex-col p-5 sm:p-8 md:p-9">
                <p className="type-eyebrow flex items-center gap-2 text-caramel">
                  <span className="h-px w-6 bg-caramel/60" aria-hidden />
                  {PROMO.label}
                </p>
                <h2 id="promo-title" className="type-display mt-3 max-w-md text-[2.4rem] leading-[0.98] text-ink sm:text-[3rem]">
                  {PROMO.headline}
                </h2>
                <p className="mt-3 text-[13.5px] leading-relaxed text-ink-soft">{PROMO.blurb}</p>

                <ul className="mt-5 divide-y divide-line border-y border-line">
                  {cupcakeBoxes.map((item) => (
                    <li key={item.id} className="flex min-h-12 items-center justify-between gap-3 text-[13px]">
                      <span className="font-semibold text-ink">{item.name.replace(' (Christmas Promo)', '')}</span>
                      <span className="tnum shrink-0 font-semibold text-ink">{formatGHS(item.promoPriceGhs ?? item.priceGhs)}</span>
                    </li>
                  ))}
                  {basketRange && (
                    <li className="flex min-h-12 items-center justify-between gap-3 text-[13px]">
                      <span className="font-semibold text-ink">Christmas Food Baskets</span>
                      <span className="tnum shrink-0 font-semibold text-ink">{basketRange}</span>
                    </li>
                  )}
                </ul>

                <p className="mt-3 flex items-center gap-2 text-[12px] font-medium text-cocoa">
                  <Gift className="h-4 w-4" aria-hidden />
                  Free delivery within Community 22
                </p>

                <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
                  <a
                    href="#christmas-promos"
                    onClick={dismiss}
                    className="btn btn-ghost flex-1 px-3 text-[12px]"
                  >
                    Explore Christmas Promos
                    <ArrowUpRight className="h-4 w-4" />
                  </a>
                  <a
                    href={waLink(orderMessage)}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={dismiss}
                    className="btn btn-primary flex-1 px-3 text-[12px]"
                  >
                    {PROMO.ctaLabel}
                    <ArrowUpRight className="h-4 w-4" />
                  </a>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {mode === 'pill' && (
        <motion.aside
          data-floating-control="promo"
          aria-hidden={!pillVisible}
          initial={{ opacity: 0, y: 12, scale: 0.96 }}
          animate={{ opacity: pillVisible ? 1 : 0, y: pillVisible ? 0 : 8, scale: pillVisible ? 1 : 0.96 }}
          style={{ pointerEvents: pillVisible ? 'auto' : 'none' }}
          className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] right-3 z-40 md:bottom-6 md:right-6"
        >
          {/* Warm halo — two rings offset by half a cycle, so the badge keeps
              glowing outward instead of blinking on and off. */}
          <span
            aria-hidden
            className="xmas-glow pointer-events-none absolute -inset-1.5 rounded-full border border-[#8f3027]/45 shadow-[0_0_20px_2px_rgba(143,48,39,0.35)]"
          />
          <span
            aria-hidden
            className="xmas-glow pointer-events-none absolute -inset-1.5 rounded-full bg-[#8f3027]/12 blur-[6px]"
            style={{ animationDelay: '1.3s' }}
          />
          <motion.div
            layoutId="promo-card"
            className="relative flex items-center gap-2 overflow-hidden rounded-full border border-[#d6b985] bg-[#fffaf2] p-1.5 pl-3 shadow-[0_14px_38px_-20px_rgba(43,27,20,0.6),0_0_22px_-6px_rgba(143,48,39,0.55)]"
          >
            {!reduce && (
              <motion.span
                aria-hidden
                className="pointer-events-none absolute inset-y-0 left-0 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-white/75 to-transparent"
                animate={{ x: ['-140%', '420%'] }}
                transition={{ duration: 2.6, repeat: Infinity, repeatDelay: 1.6, ease: 'easeInOut' }}
              />
            )}
            <span className="relative grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#8f3027] text-[#fff8ec]">
              {!reduce && (
                <motion.span
                  aria-hidden
                  className="absolute inset-0 rounded-full bg-[#8f3027]/35"
                  animate={{ scale: [1, 1.5], opacity: [0.55, 0] }}
                  transition={{ duration: 2.2, repeat: Infinity, ease: 'easeOut' }}
                />
              )}
              <Sparkles className="relative h-4 w-4" aria-hidden />
            </span>
            <button
              type="button"
              onClick={() => setMode('modal')}
              tabIndex={pillVisible ? 0 : -1}
              className="relative min-h-12 whitespace-nowrap rounded-full px-2.5 text-[12px] font-semibold text-ink transition-colors hover:bg-shell"
            >
              View Xmas Promos
            </button>
          </motion.div>
        </motion.aside>
      )}
    </LayoutGroup>
  )
}

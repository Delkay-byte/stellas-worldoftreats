import { lazy, Suspense, useCallback, useEffect, useState } from 'react'
import { ArrowUp, Check } from 'lucide-react'
import { Navbar } from './components/Navbar'
import { MobileBottomNav } from './components/MobileBottomNav'
import { HeroAct } from './components/HeroAct'
import { CompareAct } from './components/CompareAct'
import { SplitAct } from './components/SplitAct'
import { PacksAct } from './components/PacksAct'
import { MenuCatalog } from './components/MenuCatalog'
import { EventsSection } from './components/EventsSection'
import { InquirySection } from './components/InquirySection'
import { Footer } from './components/Footer'
import { LocationSection } from './components/LocationSection'
import { OrderDrawer } from './components/OrderDrawer'
import { PromoSpotlight } from './components/PromoSpotlight'
import { SeoHead } from './components/SeoHead'
import { StoreProvider, useStore } from './store/StoreContext'
import { useActiveSection, useRevealObserver } from './hooks/useReveal'
import { useFloatingControlClearance } from './hooks/useFloatingControlClearance'

const QRCodePage = lazy(() => import('./components/QRCodePage'))

/**
 * Scroll acts, in the order the reference film plays them:
 *  1 Hero entry (treat arrives on the stand)
 *  2 Side-by-side comparison
 *  3 Split / layered reveal
 *  4 Full menu catalog
 *  5 Boxes & packs (prices + promo)
 *  6 Event orders + inquiry
 *  7 Deep cocoa footer with the oversized wordmark
 */
const SECTION_IDS = ['home', 'compare', 'craft', 'menu', 'packs', 'events', 'inquire', 'location'] as const

function Storefront() {
  const { toast, isOpen } = useStore()
  const [active, setActive] = useState('home')

  useRevealObserver()
  useActiveSection(SECTION_IDS, setActive)

  /* Deep links (/#menu) arrive before React paints the sections. Re-run the
     jump once layout exists, then again after fonts settle, so shared links
     land in the right place. The second pass only corrects real drift. */
  useEffect(() => {
    const id = window.location.hash.slice(1)
    if (!id || !document.getElementById(id)) return
    let cancelled = false
    const align = () => {
      if (cancelled) return
      const el = document.getElementById(id)
      if (!el) return
      const pad = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0
      if (Math.abs(el.getBoundingClientRect().top - pad) <= 8) return
      scrollToId(id, 'auto')
    }
    const t1 = window.setTimeout(align, 150)
    const t2 = window.setTimeout(align, 700)
    document.fonts?.ready.then(align)
    window.addEventListener('load', align, { once: true })
    return () => {
      cancelled = true
      window.clearTimeout(t1)
      window.clearTimeout(t2)
      window.removeEventListener('load', align)
    }
  }, [])

  const goInquire = useCallback(() => scrollToId('inquire'), [])

  return (
    <div className="min-h-dvh overflow-x-clip bg-canvas pb-28 md:pb-0">
      {/* Head tags + Bakery JSON-LD, driven by `seo` in the data JSON */}
      <SeoHead />
      <a
        href="#menu"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-ink focus:px-5 focus:py-3 focus:text-sm focus:text-cream"
      >
        Skip to the menu
      </a>

      <Navbar activeSection={active} />

      <main>
        {/* Acts 1–3: the scroll choreography */}
        <HeroAct />
        <CompareAct />
        <SplitAct />

        {/* The catalog turns the story into a transaction */}
        <MenuCatalog scrollTo={scrollToId} />

        {/* Act 4: boxes, prices, promo */}
        <PacksAct />

        {/* Custom work + the inquiry desk */}
        <EventsSection onInquire={goInquire} />
        <InquirySection />
        <LocationSection />
      </main>

      <Footer />

      <MobileBottomNav activeSection={active} />
      <OrderDrawer />
      <PromoSpotlight />
      <BackToTop />

      {/* Toast */}
      <div
        aria-live="polite"
        aria-atomic="true"
        className={`pointer-events-none fixed inset-x-0 bottom-[calc(84px+env(safe-area-inset-bottom))] z-[80] flex justify-center px-5 transition-[opacity,transform] duration-300 ease-[var(--ease-craft)] md:bottom-8 ${
          toast ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'
        }`}
      >
        {toast && !isOpen && (
          <button
            type="button"
            onClick={() => scrollToId('menu')}
            className="pointer-events-auto flex max-w-[22rem] items-center gap-2 rounded-full bg-ink px-4 py-3 text-[12.5px] font-medium text-cream shadow-xl shadow-ink/25"
          >
            <span className="grid h-5 w-5 place-items-center rounded-full bg-cream/15">
              <Check className="h-3 w-3" strokeWidth={2.5} />
            </span>
            {toast}
          </button>
        )}
      </div>
    </div>
  )
}

function BackToTop() {
  const [visible, setVisible] = useState(false)
  const clear = useFloatingControlClearance(visible, 'back-to-top')

  useEffect(() => {
    const updateVisibility = () => setVisible(window.scrollY > 640)
    updateVisibility()
    window.addEventListener('scroll', updateVisibility, { passive: true })
    return () => window.removeEventListener('scroll', updateVisibility)
  }, [])

  if (!visible) return null

  const scrollTop = () => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' })
    history.replaceState(null, '', '#home')
  }

  return (
    <button
      type="button"
      onClick={scrollTop}
      aria-label="Back to top"
      data-floating-control="back-to-top"
      aria-hidden={!clear}
      style={{ visibility: clear ? 'visible' : 'hidden' }}
      className="fixed bottom-[calc(5.5rem+env(safe-area-inset-bottom))] left-3 z-40 flex min-h-12 items-center gap-2 rounded-full border border-line bg-canvas/95 px-3.5 text-[11px] font-semibold text-ink shadow-lg backdrop-blur transition-colors hover:bg-white md:bottom-6 md:left-6"
    >
      <ArrowUp className="h-4 w-4" strokeWidth={1.8} aria-hidden />
      Back to top
    </button>
  )
}

const scrollTimer = { id: 0 as number }
function scrollToId(id: string, behavior?: ScrollBehavior) {
  const el = document.getElementById(id)
  if (!el) return
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const instant = behavior === 'auto'
  if (instant) {
    /* Deep-link alignment must not inherit the page's smooth scrolling:
       repeated corrections would otherwise restart a scroll mid-flight. */
    const root = document.documentElement
    const previous = root.style.scrollBehavior
    root.style.scrollBehavior = 'auto'
    el.scrollIntoView({ behavior: 'auto', block: 'start' })
    root.style.scrollBehavior = previous
  } else {
    el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })
  }
  window.clearTimeout(scrollTimer.id)
  scrollTimer.id = window.setTimeout(() => {
    history.replaceState(null, '', `#${id}`)
  }, instant || reduce ? 0 : 700)
  const heading = el.querySelector<HTMLElement>('h2, h1')
  if (heading) {
    heading.setAttribute('tabindex', '-1')
    heading.setAttribute('data-scroll-focus', '')
    heading.focus({ preventScroll: true })
  }
}

function isQRCodePage() {
  return /^\/qr\/?$/.test(window.location.pathname) || window.location.hash === '#qr'
}

export default function App() {
  const [qrPage, setQrPage] = useState(isQRCodePage)

  useEffect(() => {
    const syncRoute = () => setQrPage(isQRCodePage())
    window.addEventListener('hashchange', syncRoute)
    window.addEventListener('popstate', syncRoute)
    return () => {
      window.removeEventListener('hashchange', syncRoute)
      window.removeEventListener('popstate', syncRoute)
    }
  }, [])

  if (qrPage) {
    return (
      <Suspense fallback={<div className="grid min-h-dvh place-items-center text-sm text-ink-soft">Opening the QR page…</div>}>
        <QRCodePage />
      </Suspense>
    )
  }

  return (
    <StoreProvider>
      <Storefront />
    </StoreProvider>
  )
}

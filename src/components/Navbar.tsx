import { useEffect, useState } from 'react'
import { CakeSlice, Gift, Menu, Phone, X } from 'lucide-react'
import { BrandMark } from './BrandMark'
import {
  BRAND,
  BUSINESS,
  NAV_LINKS,
  PROMO,
  QUICK_HELLO_MESSAGE,
  validTel,
  waLink,
} from '../data/bakeryData'
import { useStore } from '../store/StoreContext'

interface NavbarProps {
  activeSection: string
}

/**
 * Desktop header (hidden on mobile — the bottom bar owns mobile navigation).
 * Compacts once the page scrolls, using only class swaps of padding/opacity.
 * A slim promo strip sits above it during the Christmas run.
 */
export function Navbar({ activeSection }: NavbarProps) {
  const { totals, openDrawer } = useStore()
  const [scrolled, setScrolled] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <>
      {/* ── Mobile top bar ───────────────────────────────────────────── */}
      <header className="sticky top-0 z-40 border-b border-line/70 bg-canvas/88 backdrop-blur-md md:hidden">
        <div className="flex h-14 items-center justify-between px-4">
          <a href="#home" aria-label="Stella's worldoftreats — home" className="flex items-center gap-2">
            <BrandMark size="sm" />
          </a>
          <div className="flex items-center gap-1">
            {PROMO.active && (
              <a
                href="#christmas-promos"
                aria-label="View Christmas promos"
                className="xmas-shake flex h-11 items-center gap-1.5 rounded-full px-2 text-[10.5px] font-semibold text-caramel transition-colors hover:bg-shell"
              >
                <Gift className="h-4 w-4" aria-hidden />
                Xmas
              </a>
            )}
            <a
              href={validTel(BRAND.telHref)}
              aria-label={`Call Stella's on ${BRAND.phoneDisplay}`}
              className="grid h-11 w-11 place-items-center rounded-full text-ink transition-colors hover:bg-shell"
            >
              <Phone className="h-[18px] w-[18px]" strokeWidth={1.6} />
            </a>
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-expanded={mobileOpen}
              aria-controls="mobile-menu"
              aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
              className="grid h-11 w-11 place-items-center rounded-full text-ink transition-colors hover:bg-shell"
            >
              {mobileOpen ? <X className="h-5 w-5" strokeWidth={1.6} /> : <Menu className="h-5 w-5" strokeWidth={1.6} />}
            </button>
          </div>
        </div>
        {mobileOpen && (
          <nav
            id="mobile-menu"
            aria-label="Site"
            className="border-t border-line/70 bg-canvas px-4 pb-4 pt-2"
            style={{ animation: 'fade-in 240ms var(--ease-craft) both' }}
          >
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="flex min-h-12 items-center justify-between border-b border-line/60 text-[15px] text-ink"
              >
                {item.label}
                <span className="text-ink-soft/60" aria-hidden>
                  ↗
                </span>
              </a>
            ))}
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false)
                openDrawer()
              }}
              className="mt-4 flex min-h-12 w-full items-center justify-between text-[15px] text-ink"
            >
              Your basket
              <span className="tnum text-ink-soft">
                {totals.units} {totals.units === 1 ? 'item' : 'items'}
              </span>
            </button>
          </nav>
        )}
      </header>

      {/* ── Desktop promo strip ───────────────────────────────────────── */}
      {PROMO.active && (
        <div className="xmas-shake hidden bg-ink text-cream md:block">
          <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-6 px-8 py-1.5 lg:px-12">
            <p className="type-eyebrow text-[9px] text-brass">{PROMO.label}</p>
            <p className="flex-1 truncate text-center text-[11.5px] text-cream/75">{PROMO.blurb}</p>
            <p className="text-[11px] text-cream/55">{BUSINESS.freeDeliveryZone}</p>
          </div>
        </div>
      )}

      {/* ── Desktop sticky header ─────────────────────────────────────── */}
      <header
        className={`sticky top-0 z-40 hidden border-b transition-[background-color,border-color,backdrop-filter] duration-300 md:block ${
          scrolled
            ? 'border-line/80 bg-canvas/90 backdrop-blur-md supports-[backdrop-filter]:bg-canvas/74'
            : 'border-transparent bg-transparent'
        }`}
      >
        <div
          className={`mx-auto flex max-w-[1400px] items-center justify-between gap-8 px-8 transition-[height] duration-300 lg:px-12 ${
            scrolled ? 'h-[68px]' : 'h-[84px]'
          }`}
        >
          <a href="#home" aria-label="Stella's worldoftreats — home" className="shrink-0">
            <BrandMark size={scrolled ? 'sm' : 'md'} />
          </a>

          <nav aria-label="Primary" className="hidden items-center gap-8 lg:flex">
            {NAV_LINKS.map((item) => {
              const id = item.href.slice(1)
              const active = activeSection === id
              return (
                <a
                  key={item.href}
                  href={item.href}
                  aria-current={active ? 'location' : undefined}
                  className="group relative py-2 text-[13.5px] font-medium tracking-[0.01em] text-ink/80 transition-colors hover:text-ink"
                >
                  {item.label}
                  <span
                    aria-hidden
                    className={`absolute inset-x-0 -bottom-0.5 h-px origin-left bg-ink transition-transform duration-300 ease-[var(--ease-craft)] ${
                      active ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'
                    }`}
                  />
                </a>
              )
            })}
          </nav>

          <div className="flex items-center gap-2">
            <a
              href={validTel(BRAND.telHref)}
              className="flex h-11 items-center gap-2 rounded-full px-4 text-[13px] font-medium text-ink transition-colors hover:bg-shell"
            >
              <Phone className="h-4 w-4" strokeWidth={1.7} />
              {BRAND.phoneDisplay}
            </a>
            <a
              href={waLink(QUICK_HELLO_MESSAGE)}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-ghost h-11 min-h-12 px-5 text-[13px]"
            >
              <WhatsAppGlyph className="h-4 w-4" />
              WhatsApp
            </a>
            <button
              type="button"
              onClick={() => openDrawer()}
              className="btn btn-primary h-11 min-h-12 px-5 text-[13px]"
            >
              <CakeSlice className="h-4 w-4" strokeWidth={1.7} />
              Order now
              {totals.units > 0 && (
                <span className="tnum ml-1 grid h-5 min-w-5 place-items-center rounded-full bg-cream/15 px-1.5 text-[11px]">
                  {totals.units}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>
    </>
  )
}

/** Minimal WhatsApp glyph (lucide ships no brand icons). */
export function WhatsAppGlyph({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden className={className}>
      <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.46 1.32 4.97L2 22l5.25-1.38a9.9 9.9 0 0 0 4.79 1.22h.01c5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2Zm0 18.15h-.01a8.23 8.23 0 0 1-4.19-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.2 8.2 0 0 1-1.26-4.38c0-4.54 3.7-8.23 8.25-8.23 2.2 0 4.27.86 5.83 2.42a8.19 8.19 0 0 1 2.41 5.82c0 4.54-3.7 8.23-8.24 8.23Zm4.52-6.16c-.25-.12-1.47-.72-1.69-.81-.23-.08-.39-.12-.56.13-.16.25-.64.81-.79.97-.14.17-.29.19-.54.06-.25-.12-1.05-.39-1.99-1.23-.74-.66-1.23-1.47-1.38-1.72-.14-.25-.01-.38.11-.51.11-.11.25-.29.37-.43.13-.14.17-.25.25-.41.08-.17.04-.31-.02-.43-.06-.12-.56-1.34-.76-1.84-.2-.48-.4-.42-.56-.43h-.48c-.17 0-.43.06-.66.31-.22.25-.86.85-.86 2.07 0 1.22.89 2.4 1.01 2.56.12.17 1.75 2.67 4.23 3.74.59.26 1.05.41 1.41.52.59.19 1.13.16 1.56.1.48-.07 1.47-.6 1.67-1.18.21-.58.21-1.07.14-1.18-.06-.1-.22-.16-.47-.28Z" />
    </svg>
  )
}

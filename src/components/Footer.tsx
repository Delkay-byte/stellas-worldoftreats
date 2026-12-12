import { Camera, MapPin, Music2, Phone, QrCode } from 'lucide-react'
import { BrandMark } from './BrandMark'
import { WhatsAppGlyph } from './Navbar'
import {
  BRAND,
  BUSINESS,
  LOCATION,
  NAV_LINKS,
  PROMO,
  QUICK_HELLO_MESSAGE,
  validTel,
  waLink,
} from '../data/bakeryData'
import { safeUrl } from '../lib/security'

/** Vite base: `/` on Cloudflare, `/<repo>/` on GitHub Pages. */
const BASE = import.meta.env.BASE_URL
import { useStore } from '../store/StoreContext'

/**
 * ACT 5 — Deep cocoa footer (≈88%–100% of the page scroll).
 *
 * Mirrors the film's dark transition: espresso canvas, organised link columns,
 * then a full-bleed oversized wordmark that anchors the bottom of the page.
 * The wordmark is fluid (`clamp`) so it fills the measure at every width
 * without ever overflowing horizontally.
 */
export function Footer() {
  const { openDrawer } = useStore()
  const year = new Date().getFullYear()

  const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${LOCATION.latitude},${LOCATION.longitude}`

  return (
    <footer className="relative overflow-hidden bg-ink text-cream">
      <div className="grain pointer-events-none absolute inset-0 opacity-40" aria-hidden />

      <div className="relative mx-auto max-w-[1400px] px-5 pt-16 sm:px-8 md:pt-24 lg:px-12">
        {/* ── Columns ──────────────────────────────────────────────── */}
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-12 lg:gap-8">
          <div className="lg:col-span-5">
            <BrandMark size="lg" onDark />
            <p className="type-display mt-5 text-[1.5rem] italic text-blush">{BRAND.tagline}</p>
            <p className="mt-3 max-w-sm text-[13.5px] leading-relaxed text-cream/60">
              Cakes, cupcakes, small chops, savories and custom bakes — made in small batches and
              finished by hand in Tema.
            </p>
            <div className="mt-6 flex flex-wrap gap-2.5">
              <a
                href={waLink(QUICK_HELLO_MESSAGE)}
                target="_blank"
                rel="noopener noreferrer"
                className="btn min-h-12 border border-cream/20 px-5 text-cream hover:bg-cream/10"
              >
                <WhatsAppGlyph className="h-[18px] w-[18px]" />
                WhatsApp us
              </a>
              <a
                href={validTel(BRAND.telHref)}
                className="btn min-h-12 border border-cream/20 px-5 text-cream hover:bg-cream/10"
              >
                <Phone className="h-4 w-4" strokeWidth={1.7} />
                <span className="tnum">{BRAND.phoneDisplay}</span>
              </a>
            </div>
          </div>

          {/* Explore */}
          <nav aria-label="Footer" className="lg:col-span-2">
            <p className="type-eyebrow text-brass">Explore</p>
            <ul className="mt-4 space-y-1">
              {NAV_LINKS.map((item) => (
                <li key={item.href}>
                  <a
                    href={item.href}
                    className="flex min-h-12 items-center text-[13.5px] text-cream/70 transition-colors hover:text-cream"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
              <li>
                <button
                  type="button"
                  onClick={() => openDrawer()}
                  className="flex min-h-12 items-center text-[13.5px] text-cream/70 transition-colors hover:text-cream"
                >
                  Your basket
                </button>
              </li>
              <li>
                <a
                  href={`${BASE}#qr`}
                  className="flex min-h-12 items-center gap-2 text-[13.5px] text-cream/70 transition-colors hover:text-cream"
                >
                  <QrCode className="h-4 w-4" aria-hidden />
                  Website QR code
                </a>
              </li>
            </ul>
          </nav>

          {/* Delivery & promos */}
          <div className="lg:col-span-3">
            <p className="type-eyebrow text-brass">Delivery & promos</p>
            <ul className="mt-4 space-y-2.5 text-[12.5px] leading-relaxed text-cream/60">
              <li className="rounded-lg border border-cream/15 bg-cream/5 p-2.5">
                <span className="block font-semibold text-cream/90">
                  Free delivery in {BUSINESS.freeDeliveryZone}
                </span>
                <span>
                  Outside {BUSINESS.freeDeliveryZone}: location-based fee, confirmed on WhatsApp.
                </span>
              </li>
              {PROMO.active && (
                <li className="rounded-lg border border-brass/30 bg-brass/10 p-2.5">
                  <span className="block font-semibold text-cream/90">{PROMO.label}</span>
                  <span>{PROMO.blurb}</span>
                </li>
              )}
              {BUSINESS.hours.map((h) => (
                <li key={h.days}>
                  <span className="block text-cream/85">{h.days}</span>
                  <span className="tnum">{h.time}</span>
                </li>
              ))}
              <li>
                <span className="block text-cream/85">Lead times</span>
                {BUSINESS.turnaround.map((t) => (
                  <span key={t.size} className="tnum block">
                    {t.size} · {t.lead}
                  </span>
                ))}
              </li>
            </ul>
          </div>

          {/* Say hello */}
          <div className="lg:col-span-2">
            <p className="type-eyebrow text-brass">Say hello</p>
            <ul className="mt-4 space-y-2 text-[12.5px] leading-relaxed text-cream/60">
              <li>
                <a href={validTel(BRAND.telHref)} className="tnum inline-flex min-h-12 items-center font-medium text-cream/90 hover:text-cream">
                  {BRAND.phoneDisplay}
                </a>
                <span className="mt-0.5 block text-[11px] text-cream/60">Calls & WhatsApp</span>
              </li>
              <li>
                <a
                  href={waLink(QUICK_HELLO_MESSAGE)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-12 items-center gap-1.5 text-cream/90 hover:text-cream"
                >
                  <WhatsAppGlyph className="h-3.5 w-3.5" />
                  Message Stella
                </a>
              </li>
              <li className="flex gap-1.5 pt-1">
                <Camera className="mt-0.5 h-3.5 w-3.5 shrink-0" strokeWidth={1.7} aria-hidden />
                <a
                  href={safeUrl(BRAND.socials.instagram.url).ok ? BRAND.socials.instagram.url : undefined}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-h-12 flex-col justify-center hover:text-cream"
                >
                  <span className="block text-cream/90">Instagram</span>
                  {BRAND.socials.instagram.handle}
                </a>
              </li>
              <li className="flex gap-1.5">
                <Music2 className="mt-0.5 h-3.5 w-3.5 shrink-0" strokeWidth={1.7} aria-hidden />
                <a
                  href={safeUrl(BRAND.socials.tiktok.url).ok ? BRAND.socials.tiktok.url : undefined}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-h-12 flex-col justify-center hover:text-cream"
                >
                  <span className="block text-cream/90">TikTok</span>
                  {BRAND.socials.tiktok.handle}
                </a>
              </li>
              <li className="flex gap-1.5 pt-1">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" strokeWidth={1.7} aria-hidden />
                <a
                  href={directionsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-12 text-cream/90 transition-colors hover:text-cream"
                >
                  {LOCATION.area} · Open directions
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* ── Legal + back to top ──────────────────────────────────── */}
        <div className="mt-12 flex flex-col gap-4 border-t border-cream/10 pt-6 text-[11px] leading-relaxed text-cream/55 md:flex-row md:items-start md:justify-between">
          <p className="max-w-lg">
            © {year} {BRAND.name} {BRAND.sub} · {BRAND.tagline} ·{' '}
            <a href={directionsUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-12 items-center underline underline-offset-4 hover:text-cream">
              {BUSINESS.freeDeliveryZone}
            </a>
          </p>
        </div>
      </div>

      {/* ── Oversized brand lockup ─────────────────────────────────── */}
      <div className="relative mt-10 select-none px-3 pb-6 md:mt-14 md:pb-10" aria-hidden>
        <div className="mx-auto max-w-[1500px]">
          <p className="type-display text-center text-[clamp(3.4rem,15.2vw,15rem)] leading-[0.78] tracking-[-0.045em] text-cream/[0.13]">
            Stella’s
          </p>
          <p className="type-display -mt-[0.1em] text-center text-[clamp(1.5rem,6.4vw,6rem)] leading-[1] tracking-[-0.02em] text-cream/[0.09]">
            worldoftreats
          </p>
        </div>
      </div>
    </footer>
  )
}

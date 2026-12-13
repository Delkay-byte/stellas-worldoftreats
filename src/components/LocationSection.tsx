import { useState } from 'react'
import { ArrowUpRight, Check, Copy, MapPin } from 'lucide-react'
import { LOCATION } from '../data/bakeryData'

const coordinates = `${LOCATION.latitude},${LOCATION.longitude}`
/* Street-level view: the pin, the surrounding streets and the entrance.
   18 keeps usable context; 19+ starts to lose navigation landmarks. */
const MAP_ZOOM = 18
const markerQuery = `${coordinates} (Stella's World of Treats)`
const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${coordinates}&travelmode=driving`
const mapEmbedUrl = `https://maps.google.com/maps?q=${encodeURIComponent(markerQuery)}&z=${MAP_ZOOM}&output=embed`
const openInMapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(LOCATION.plusCode)}`

export function LocationSection() {
  const [copied, setCopied] = useState(false)
  const [copyFailed, setCopyFailed] = useState(false)

  const copyPlusCode = async () => {
    try {
      await navigator.clipboard.writeText(LOCATION.plusCode)
      setCopied(true)
      setCopyFailed(false)
      window.setTimeout(() => setCopied(false), 2200)
    } catch {
      setCopied(false)
      setCopyFailed(true)
      window.setTimeout(() => setCopyFailed(false), 4000)
    }
  }

  return (
    <section id="location" aria-labelledby="location-heading" className="overflow-x-clip bg-canvas">
      <div className="mx-auto max-w-[1400px] px-5 py-16 sm:px-8 md:py-24 lg:px-12">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="type-eyebrow flex items-center gap-3 text-caramel">
              <span className="h-px w-8 bg-caramel/60" aria-hidden />
              Visit &amp; delivery
            </p>
            <h2 id="location-heading" className="type-display mt-3 text-[length:var(--text-display)] leading-[0.96] text-ink">
              Find us in <span className="italic text-cocoa">Tema.</span>
            </h2>
          </div>
          <p className="max-w-md text-[13.5px] leading-relaxed text-ink-soft">
            Visit Stella&apos;s World of Treats in Community 22, Tema. Check your delivery fee before
            placing an order.
          </p>
        </div>

        <div className="grid overflow-hidden rounded-[1.5rem] border border-line bg-shell/65 shadow-[0_28px_70px_-52px_rgba(43,27,20,0.55)] lg:grid-cols-[1.15fr_0.85fr]">
          <div className="relative min-h-[300px] bg-shell-deep sm:min-h-[400px]">
            <iframe
              title={`Google Map centered on Stella's kitchen, ${LOCATION.area}`}
              src={mapEmbedUrl}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              className="absolute inset-0 h-full w-full border-0"
            />
            <div className="absolute bottom-4 left-4 flex items-center gap-2 rounded-full border border-white/70 bg-canvas/95 px-3.5 py-2 text-[12px] font-semibold text-ink shadow-md backdrop-blur">
              <MapPin className="h-4 w-4 text-caramel" aria-hidden />
              {LOCATION.plusCode}
            </div>
          </div>

          <div className="flex flex-col justify-center p-5 sm:p-8 lg:p-10">
            <p className="type-eyebrow text-caramel">Kitchen &amp; delivery</p>
            <p className="type-display mt-3 text-[2rem] leading-tight text-ink">{LOCATION.area}</p>
            <p className="mt-2 text-[13px] text-ink-soft">Plus Code · {LOCATION.plusCode}</p>
            <p className="tnum mt-1 text-[12px] text-ink-soft">{coordinates}</p>

            <div className="mt-6 space-y-3 rounded-[1rem] border border-line bg-canvas/75 p-4">
              <p className="text-[14px] font-semibold leading-relaxed text-ink">
                Based in Community 22, Tema. Enjoy free delivery within Community 22.
              </p>
              <p className="text-[13px] leading-relaxed text-ink-soft">
                A location-based delivery fee applies outside Community 22. Stella confirms the exact fee on WhatsApp.
              </p>
            </div>

            <a
              href={directionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-primary mt-6 w-full sm:w-auto"
            >
              Get Directions
              <ArrowUpRight className="h-4 w-4" strokeWidth={1.8} />
            </a>
            <a
              href={openInMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-ghost mt-2 w-full sm:w-auto"
            >
              Open {LOCATION.plusCode} in Google Maps
              <ArrowUpRight className="h-4 w-4" strokeWidth={1.8} />
            </a>
            <button
              type="button"
              onClick={copyPlusCode}
              className="btn btn-ghost mt-2 w-full sm:w-auto"
            >
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              {copied ? 'Plus Code copied' : copyFailed ? 'Copy failed — select the code above' : `Copy Plus Code (${LOCATION.plusCode})`}
            </button>
            <p role="status" aria-live="polite" className="sr-only">
              {copied ? `${LOCATION.plusCode} copied` : copyFailed ? 'Could not copy the Plus Code' : ''}
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}

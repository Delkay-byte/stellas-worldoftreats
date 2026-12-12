import { useMemo, useState } from 'react'
import { Check, Copy, Phone } from 'lucide-react'
import {
  BRAND,
  BUSINESS,
  DELIVERY,
  INQUIRY_BUDGETS,
  INQUIRY_OCCASIONS,
  INQUIRY_SERVICES,
  LOCATION,
  QUICK_HELLO_MESSAGE,
  buildInquiryMessage,
  validTel,
  waLink,
  type InquiryFormValues,
} from '../data/bakeryData'
import { FIELD_LIMITS, safeUrl } from '../lib/security'
import { SectionHeading } from './SectionHeading'
import { WhatsAppGlyph } from './Navbar'

const EMPTY: InquiryFormValues = {
  name: '',
  occasion: INQUIRY_OCCASIONS[0],
  date: '',
  guests: '',
  budget: '',
  service: '',
  area: '',
  details: '',
}

/**
 * Custom / event inquiry. The form assembles a structured WhatsApp message
 * live; sending opens the chat with the text pre-filled and there is always
 * a one-tap copy fallback.
 */
export function InquirySection() {
  const [values, setValues] = useState<InquiryFormValues>(EMPTY)
  const [copied, setCopied] = useState(false)
  const [copyFailed, setCopyFailed] = useState(false)

  const set = <K extends keyof InquiryFormValues>(key: K, value: InquiryFormValues[K]) =>
    setValues((v) => ({ ...v, [key]: value }))

  const message = useMemo(() => buildInquiryMessage(values), [values])
  /* Built by the shared sanitizer (fixed number, encoded, length-capped) and
     re-validated against the https/wa.me allow-list. */
  const href = waLink(message)
  const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${LOCATION.latitude},${LOCATION.longitude}`

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(message)
      setCopied(true)
      setCopyFailed(false)
      window.setTimeout(() => setCopied(false), 2200)
    } catch {
      setCopied(false)
      setCopyFailed(true)
      window.setTimeout(() => setCopyFailed(false), 5000)
    }
  }

  return (
    <section id="inquire" aria-labelledby="inquire-heading" className="relative overflow-hidden bg-shell">
      <div className="mx-auto grid max-w-[1400px] gap-12 px-5 py-16 sm:px-8 md:gap-16 md:py-24 lg:grid-cols-12 lg:gap-14 lg:px-12">
        {/* Left column: promise + contact */}
        <div className="lg:col-span-5">
          <SectionHeading
            eyebrow="Inquire · quotes in 24 hours"
            title={['Tell us the', 'occasion.']}
            titleId="inquire-heading"
            italicLine={1}
            aside="Share the date, the headcount and any inspiration. Stella replies personally with options, a sketch where it helps, and a clear quote."
          />

          <div className="reveal mt-9 space-y-5">
            <div className="flex items-center gap-3">
              <a
                href={waLink(QUICK_HELLO_MESSAGE)}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-primary"
              >
                <WhatsAppGlyph className="h-[18px] w-[18px]" />
                Chat on WhatsApp
              </a>
              <a href={validTel(BRAND.telHref)} className="btn btn-ghost">
                <Phone className="h-4 w-4" strokeWidth={1.7} />
                Call
              </a>
            </div>

            <dl className="grid gap-4 border-t border-ink/10 pt-5 text-[13px]">
              <div className="flex justify-between gap-6">
                <dt className="text-ink-soft">WhatsApp / calls</dt>
                <dd className="tnum font-medium text-ink">{BRAND.phoneDisplay}</dd>
              </div>
              <div className="flex justify-between gap-6">
                <dt className="text-ink-soft">Community 22, Tema</dt>
                <dd className="text-right font-medium text-ink">
                  <a href={directionsUrl} target="_blank" rel="noopener noreferrer" className="link-underline inline-flex min-h-12 items-center">
                    Open in Google Maps (PX3H+MC8 Tema)
                  </a>
                </dd>
              </div>
              {BUSINESS.hours.map((h) => (
                <div key={h.days} className="flex justify-between gap-6">
                  <dt className="text-ink-soft">{h.days}</dt>
                  <dd className="tnum text-right font-medium text-ink">{h.time}</dd>
                </div>
              ))}
            </dl>

            <div className="rounded-[1rem] border border-dashed border-ink/15 bg-canvas/60 p-4">
              <p className="type-eyebrow text-caramel">Lead times · confirmed on chat</p>
              <ul className="mt-2 space-y-1.5 text-[12.5px] text-ink-soft">
                {BUSINESS.turnaround.map((t) => (
                  <li key={t.size} className="flex justify-between gap-4">
                    <span>{t.size}</span>
                    <span className="font-medium text-ink">{t.lead}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* Right column: the form card */}
        <div className="lg:col-span-7">
          <form
            onSubmit={(e) => {
              e.preventDefault()
              /* Never open a URL that has not passed the allow-list check.
                 `noopener`/`noreferrer` stop the new tab from touching us. */
              const safe = safeUrl(href)
              if (!safe.ok) return
              window.open(safe.href, '_blank', 'noopener,noreferrer')
            }}
            className="reveal rounded-[1.4rem] border border-line bg-canvas p-5 shadow-[0_30px_60px_-48px_rgba(43,27,20,0.5)] sm:p-7 md:p-9"
          >
            <div className="flex items-center justify-between">
              <p className="type-eyebrow text-ink-soft">Inquiry form</p>
              <p className="text-[11.5px] text-ink-soft/80">Only Stella sees this</p>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <FormField label="Your name" className="sm:col-span-1">
                <input
                  type="text"
                  required
                  autoComplete="name"
                  value={values.name}
                  onChange={(e) => set('name', e.target.value)}
                  placeholder="Ama Mensah"
                  maxLength={FIELD_LIMITS.name}
                  className={inputCls}
                />
              </FormField>
              <FormField label="Date needed" className="sm:col-span-1">
                <input
                  type="date"
                  min={new Date().toISOString().slice(0, 10)}
                  value={values.date}
                  onChange={(e) => set('date', e.target.value)}
                  className={inputCls}
                />
              </FormField>

              <FormField label="Occasion / what you need" className="sm:col-span-1">
                <select
                  value={values.occasion}
                  onChange={(e) => set('occasion', e.target.value)}
                  className={inputCls}
                >
                  {INQUIRY_OCCASIONS.map((o) => (
                    <option key={o} value={o}>
                      {o}
                    </option>
                  ))}
                </select>
              </FormField>
              <FormField label="Guests / pieces" className="sm:col-span-1">
                <input
                  type="text"
                  inputMode="numeric"
                  value={values.guests}
                  onChange={(e) => set('guests', e.target.value)}
                  placeholder="e.g. 40 guests"
                  maxLength={FIELD_LIMITS.guests}
                  className={inputCls}
                />
              </FormField>

              <FormField label="Budget" className="sm:col-span-1">
                <select value={values.budget} onChange={(e) => set('budget', e.target.value)} className={inputCls}>
                  <option value="">Choose a range</option>
                  {INQUIRY_BUDGETS.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </FormField>
              <FormField label="Pickup or delivery" className="sm:col-span-1">
                <select value={values.service} onChange={(e) => set('service', e.target.value)} className={inputCls}>
                  <option value="">Choose an option</option>
                  {INQUIRY_SERVICES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </FormField>

              <FormField label="Area (if delivery)" className="sm:col-span-2">
                <input
                  type="text"
                  value={values.area}
                  onChange={(e) => set('area', e.target.value)}
                  placeholder="Community 22, Tema (free) or your area"
                  maxLength={FIELD_LIMITS.area}
                  list="stella-areas"
                />
                <datalist id="stella-areas">
                  {BUSINESS.areas.map((a) => (
                    <option key={a} value={a} />
                  ))}
                </datalist>
              </FormField>
              <p className="sm:col-span-2 -mt-1 text-[11.5px] leading-relaxed text-ink-soft">
                <span className="font-medium text-ink">Free delivery in {BUSINESS.freeDeliveryZone}.</span>{' '}
                {BUSINESS.deliveryNote} {DELIVERY.notes}
              </p>

              <FormField label="Tell us more" className="sm:col-span-2">
                <textarea
                  rows={4}
                  value={values.details}
                  onChange={(e) => set('details', e.target.value)}
                  placeholder="Colours, flavours, design inspiration, allergens, anything else…"
                  maxLength={FIELD_LIMITS.details}
                  className={`${inputCls} h-auto resize-none py-3 leading-relaxed`}
                />
              </FormField>
            </div>

            <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:items-center">
              <button type="submit" className="btn btn-primary flex-1" disabled={!href}>
                <WhatsAppGlyph className="h-[18px] w-[18px]" />
                Send inquiry on WhatsApp
              </button>
              <button type="button" onClick={copy} className="btn btn-ghost">
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                {copied ? 'Copied' : copyFailed ? 'Copy failed — use WhatsApp' : 'Copy message'}
              </button>
            </div>
            <p className="mt-3 text-[11.5px] leading-relaxed text-ink-soft">
              Sends a pre-written message to <span className="tnum">{BRAND.phoneDisplay}</span>. Nothing is charged
              here — Stella confirms availability and payment details in chat.
            </p>
            <p role="status" className="sr-only">
              {copied
                ? 'Inquiry message copied to clipboard'
                : copyFailed
                  ? 'Could not copy. Use the WhatsApp button to send instead.'
                  : ''}
            </p>
          </form>
        </div>
      </div>
    </section>
  )
}

const inputCls =
  'h-11 w-full rounded-xl border border-line bg-white/60 px-3 text-[13.5px] text-ink placeholder:text-ink-soft/60 transition-colors focus:border-ink/40 focus-visible:outline-none'

function FormField({
  label,
  children,
  className = '',
}: {
  label: string
  children: React.ReactNode
  className?: string
}) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1.5 block text-[11.5px] font-medium uppercase tracking-[0.1em] text-ink-soft">{label}</span>
      {children}
    </label>
  )
}

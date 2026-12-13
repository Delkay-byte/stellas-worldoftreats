import { useEffect, useMemo, useRef, useState } from 'react'
import { Check, Copy, Minus, Plus, Trash2, X } from 'lucide-react'
import {
  BRAND,
  BUSINESS,
  DELIVERY,
  buildOrderMessage,
  formatGHS,
  getOrderable,
  waLink,
  type InquiryKind,
  type OrderDetails,
} from '../data/bakeryData'
import { FIELD_LIMITS } from '../lib/security'
import { lineUnitPrice, useStore } from '../store/StoreContext'
import { WhatsAppGlyph } from './Navbar'

const KIND_COPY: Record<InquiryKind, { label: string; hint: string }> = {
  order: { label: 'Place an order', hint: 'Ready to bake — we confirm date & area on WhatsApp.' },
  inquiry: { label: 'Inquiry / custom', hint: 'Ask about sizing, flavours, dates or a bespoke design.' },
}

/**
 * Order / inquiry drawer. Bottom sheet on mobile, right-hand panel on desktop.
 * Contains the kind switch, line editor (qty, add-ons, per-item notes),
 * live summary, delivery/pickup + details, and the WhatsApp send action
 * with a copy-message fallback.
 */
export function OrderDrawer() {
  const {
    isOpen,
    closeDrawer,
    lines,
    totals,
    kind,
    setKind,
    setQty,
    toggleOption,
    setLineNote,
    remove,
    clear,
    focusTarget,
  } = useStore()

  const [details, setDetails] = useState<OrderDetails>({ kind })
  const [copied, setCopied] = useState(false)
  const [copyFailed, setCopyFailed] = useState(false)
  const [confirmClear, setConfirmClear] = useState(false)
  const panelRef = useRef<HTMLDivElement | null>(null)
  const closeRef = useRef<HTMLButtonElement | null>(null)

  /* Sync the message kind with the store switch */
  useEffect(() => {
    setDetails((d) => ({ ...d, kind }))
  }, [kind])

  /* Focus management + scroll to requested line when opened */
  useEffect(() => {
    if (!isOpen) return
    const t = window.setTimeout(() => {
      if (focusTarget) {
        const el = panelRef.current?.querySelector<HTMLElement>(`[data-line="${focusTarget}"]`)
        if (el) {
          el.scrollIntoView({ block: 'nearest' })
          el.focus({ preventScroll: true })
          return
        }
      }
      closeRef.current?.focus({ preventScroll: true })
    }, 60)
    return () => window.clearTimeout(t)
  }, [isOpen, focusTarget])

  /* Lock the page behind the sheet so wheel/touch scroll stays in the dialog */
  useEffect(() => {
    if (!isOpen) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [isOpen])

  /* Focus trap + Escape to close */
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.stopPropagation()
      closeDrawer()
      return
    }
    if (e.key !== 'Tab' || !panelRef.current) return
    const nodes = panelRef.current.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), textarea, input, [tabindex]:not([tabindex="-1"])',
    )
    if (!nodes.length) return
    const first = nodes[0]
    const last = nodes[nodes.length - 1]
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault()
      last.focus()
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault()
      first.focus()
    }
  }

  const delivery = BUSINESS.deliveryFee > 0 ? BUSINESS.deliveryFee : 0
  const estimate = totals.subtotal + delivery
  const message = useMemo(
    () =>
      buildOrderMessage(lines, details, {
        subtotal: totals.subtotal,
        saved: totals.saved,
        deliveryFee: delivery,
        total: estimate,
      }),
    [lines, details, totals, delivery, estimate],
  )
  /* Sanitised + scheme/host-validated; undefined disables the send action. */
  const waHref = waLink(message)

  const copyMessage = async () => {
    try {
      await navigator.clipboard.writeText(message)
      setCopied(true)
      setCopyFailed(false)
      window.setTimeout(() => setCopied(false), 2200)
    } catch {
      /* No clipboard permission: open the preview and select it so one
         manual copy still works. Tell the user rather than fail silently. */
      const el = document.getElementById('wa-preview')
      el?.closest('details')?.setAttribute('open', '')
      if (el) {
        const range = document.createRange()
        range.selectNodeContents(el)
        const sel = window.getSelection()
        sel?.removeAllRanges()
        sel?.addRange(range)
        el.scrollIntoView({ block: 'nearest' })
      }
      setCopied(false)
      setCopyFailed(true)
      window.setTimeout(() => setCopyFailed(false), 5000)
    }
  }

  const empty = lines.length === 0
  /* Disabled when the basket is empty OR the link failed validation. */
  const sendDisabled = empty || !waHref
  const area = (details.area ?? '').trim()
  const freeDelivery = area.toLowerCase().includes('community 22')
  const pickup = /pickup/i.test(area)
  const deliverySummary =
    delivery > 0
      ? formatGHS(delivery)
      : pickup
        ? 'Pickup'
        : freeDelivery
          ? 'Free'
          : area
            ? 'By location'
            : 'Quoted on WhatsApp'

  return (
    <>
      {/* Backdrop */}
      <div
        aria-hidden
        onClick={closeDrawer}
        className={`fixed inset-0 z-[60] bg-ink/45 backdrop-blur-[2px] transition-opacity duration-300 ${
          isOpen ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
        }`}
      />

      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="drawer-title"
        onKeyDown={onKeyDown}
        className={`fixed inset-x-0 bottom-0 z-[70] flex max-h-[92dvh] flex-col rounded-t-[1.6rem] bg-canvas shadow-[0_-24px_60px_-24px_rgba(43,27,20,0.45)] transition-transform duration-[420ms] ease-[var(--ease-out-soft)] md:inset-y-0 md:left-auto md:right-0 md:w-[480px] md:max-h-none md:rounded-none md:rounded-l-[1.6rem] md:border-l md:border-line md:shadow-[-24px_0_60px_-30px_rgba(43,27,20,0.35)] ${
          isOpen
            ? 'pointer-events-auto translate-y-0 md:translate-x-0'
            : 'pointer-events-none translate-y-full md:translate-y-0 md:translate-x-full'
        }`}
        {...(!isOpen ? { inert: true } : {})}
      >
        {/* Grab handle (mobile) */}
        <div className="flex justify-center pt-2.5 md:hidden" aria-hidden>
          <span className="h-1 w-10 rounded-full bg-ink/15" />
        </div>

        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-5 pb-4 pt-3 md:px-7 md:pt-7">
          <div>
            <p className="type-eyebrow text-caramel">Your basket</p>
            <h2 id="drawer-title" className="type-display mt-1 text-[1.7rem] text-ink md:text-[1.9rem]">
              {empty ? 'Begin your order' : `${totals.units} ${totals.units === 1 ? 'item' : 'items'} ready`}
            </h2>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={closeDrawer}
            aria-label="Close basket"
            className="grid h-11 w-11 place-items-center rounded-full border border-line text-ink transition-colors hover:bg-shell"
          >
            <X className="h-4.5 w-4.5" strokeWidth={1.7} />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-6 md:px-7">
          {/* Kind switch */}
          <div
            role="radiogroup"
            aria-label="Order type"
            className="grid grid-cols-2 gap-1 rounded-full bg-shell p-1"
          >
            {(Object.keys(KIND_COPY) as InquiryKind[]).map((k) => (
              <button
                key={k}
                type="button"
                role="radio"
                aria-checked={kind === k}
                onClick={() => setKind(k)}
                className={`flex h-10 items-center justify-center gap-1.5 rounded-full text-[13px] font-medium transition-colors duration-200 ${
                  kind === k ? 'bg-canvas text-ink shadow-sm' : 'text-ink-soft hover:text-ink'
                }`}
              >
                {k === 'order' ? 'Order' : 'Inquiry / Custom'}
              </button>
            ))}
          </div>
          <p className="mt-2 text-[12px] text-ink-soft">{KIND_COPY[kind].hint}</p>

          {/* Lines */}
          {empty ? (
            <div className="mt-6 rounded-[1.1rem] border border-dashed border-line bg-shell/50 p-6 text-center">
              <p className="type-display text-[1.3rem] text-ink">Nothing in the basket yet</p>
              <p className="mt-2 text-[13px] leading-relaxed text-ink-soft">
                Browse the menu and tap <strong className="font-medium text-ink">+</strong> on any bake. You can also
                message Stella directly — questions are always welcome.
              </p>
              <a href="#menu" onClick={closeDrawer} className="btn btn-ghost mt-4 w-full">
                Browse the menu
              </a>
            </div>
          ) : (
            <ul className="mt-5 space-y-3">
              {lines.map((line) => {
                const treat = getOrderable(line.treatId)
                if (!treat) return null
                const unit = lineUnitPrice(line)
                return (
                  <li
                    key={line.treatId}
                    data-line={line.treatId}
                    tabIndex={-1}
                    className="rounded-[1.1rem] border border-line bg-white/40 p-3 outline-none"
                    style={{ animation: 'rise-in 320ms var(--ease-craft) both' }}
                  >
                    <div className="flex gap-3">
                      <img
                        src={treat.image}
                        alt=""
                        width={72}
                        height={72}
                        className="h-[68px] w-[68px] shrink-0 rounded-[0.7rem] object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="truncate text-[13.5px] font-semibold text-ink">{treat.name}</p>
                            <p className="mt-0.5 text-[11.5px] text-ink-soft">{treat.portion}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => remove(line.treatId)}
                            aria-label={`Remove ${treat.name}`}
                            className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-ink-soft transition-colors hover:bg-shell hover:text-ink"
                          >
                            <Trash2 className="h-3.5 w-3.5" strokeWidth={1.7} />
                          </button>
                        </div>

                        <div className="mt-2 flex items-center justify-between">
                          <div className="flex items-center rounded-full border border-line">
                            <button
                              type="button"
                              onClick={() => setQty(line.treatId, line.qty - 1)}
                              aria-label={`Decrease ${treat.name} quantity`}
                              className="grid h-11 w-11 place-items-center rounded-full text-ink transition-colors hover:bg-shell"
                            >
                              <Minus className="h-3.5 w-3.5" strokeWidth={2} />
                            </button>
                            <span className="tnum w-7 text-center text-[13px] font-semibold" aria-live="polite">
                              {line.qty}
                            </span>
                            <button
                              type="button"
                              onClick={() => setQty(line.treatId, line.qty + 1)}
                              aria-label={`Increase ${treat.name} quantity`}
                              className="grid h-11 w-11 place-items-center rounded-full text-ink transition-colors hover:bg-shell"
                            >
                              <Plus className="h-3.5 w-3.5" strokeWidth={2} />
                            </button>
                          </div>
                          <p className="tnum text-[13px] font-medium text-ink">
                            {treat.price === 0 || treat.priceMode === 'from' ? (
                              unit > 0 ? (
                                <span className="text-ink-soft">from {formatGHS(unit)}</span>
                              ) : (
                                <span className="text-ink-soft">Quoted</span>
                              )
                            ) : (
                              formatGHS(unit * line.qty)
                            )}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Boxed items list what's inside instead of add-ons */}
                    {treat.includes && treat.includes.length > 0 && (
                      <ul className="mt-2.5 space-y-1 rounded-lg bg-shell/70 px-3 py-2">
                        {treat.includes.map((inc) => (
                          <li key={inc} className="flex items-start gap-1.5 text-[11.5px] text-ink-soft">
                            <Check className="mt-[2px] h-3 w-3 shrink-0 text-caramel" strokeWidth={2.6} aria-hidden />
                            {inc}
                          </li>
                        ))}
                      </ul>
                    )}

                    {treat.kind === 'treat' && treat.options && treat.options.length > 0 && (
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {treat.options.map((opt) => {
                          const on = line.options?.includes(opt.label) ?? false
                          return (
                            <button
                              key={opt.label}
                              type="button"
                              role="checkbox"
                              aria-checked={on}
                              onClick={() => toggleOption(line.treatId, opt.label)}
                              className={`flex h-8 items-center gap-1 rounded-full border px-2.5 text-[11.5px] transition-colors ${
                                on
                                  ? 'border-ink bg-ink text-cream'
                                  : 'border-line text-ink-soft hover:border-ink/40 hover:text-ink'
                              }`}
                            >
                              {on && <Check className="h-3 w-3" strokeWidth={2.5} />}
                              {opt.label}
                              {opt.priceDelta > 0 && (
                                <span className="tnum opacity-70">+{formatGHS(opt.priceDelta)}</span>
                              )}
                            </button>
                          )
                        })}
                      </div>
                    )}

                    <label className="mt-2.5 block">
                      <span className="sr-only">Note for {treat.name}</span>
                      <input
                        type="text"
                        value={line.note ?? ''}
                        onChange={(e) => setLineNote(line.treatId, e.target.value)}
                        placeholder="Cake message, flavour, colour…"
                        maxLength={FIELD_LIMITS.lineNote}
                        className="h-9 w-full rounded-lg border border-transparent bg-shell/80 px-3 text-[12.5px] text-ink placeholder:text-ink-soft/70 focus:border-ink/30 focus-visible:outline-none"
                      />
                    </label>
                  </li>
                )
              })}
            </ul>
          )}

          {/* Summary */}
          {!empty && (
            <div className="mt-5 rounded-[1.1rem] bg-ink px-4 py-4 text-cream">
              <dl className="space-y-1.5 text-[13px]">
                <div className="flex justify-between">
                  <dt className="text-cream/70">Items</dt>
                  <dd className="tnum">{totals.units}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-cream/70">Subtotal</dt>
                  <dd className="tnum">{formatGHS(totals.subtotal)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-cream/70">Delivery</dt>
                  <dd className="text-cream/90">{deliverySummary}</dd>
                </div>
                <div className="mt-2 flex items-baseline justify-between border-t border-cream/15 pt-2.5">
                  <dt className="type-display text-[15px] not-italic">Estimated total</dt>
                  <dd className="type-display tnum text-[1.5rem]">
                    {formatGHS(estimate)}
                    {totals.estimated && <span className="ml-1 align-top text-[11px] text-cream/60">*</span>}
                  </dd>
                </div>
              </dl>
              {totals.estimated && (
                <p className="mt-2 text-[11px] leading-relaxed text-cream/60">
                  * Items priced “from” or quoted per brief are confirmed by Stella before payment.
                </p>
              )}
              {!freeDelivery && !pickup && (
                <p className="mt-2 text-[11px] leading-relaxed text-cream/60">
                  {area
                    ? 'Delivery fee is location-based and is not included above.'
                    : 'Delivery is quoted on WhatsApp once we have your area.'}
                </p>
              )}
            </div>
          )}

          {/* Details */}
          <div className="mt-5 grid gap-3">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Your name">
                <input
                  type="text"
                  autoComplete="name"
                  value={details.name ?? ''}
                  onChange={(e) => setDetails((d) => ({ ...d, name: e.target.value }))}
                  placeholder="e.g. Ama"
                  maxLength={FIELD_LIMITS.name}
                  className="h-11 w-full rounded-xl border border-line bg-white/50 px-3 text-[13.5px] text-ink placeholder:text-ink-soft/60 focus:border-ink/40 focus-visible:outline-none"
                />
              </Field>
              <Field label="Needed by">
                <input
                  type="date"
                  value={details.date ?? ''}
                  min={new Date().toISOString().slice(0, 10)}
                  onChange={(e) => setDetails((d) => ({ ...d, date: e.target.value }))}
                  className="h-11 w-full rounded-xl border border-line bg-white/50 px-3 text-[13.5px] text-ink focus:border-ink/40 focus-visible:outline-none"
                />
              </Field>
            </div>
            <Field label="Delivery / pickup area">
              <input
                type="text"
                value={details.area ?? ''}
                onChange={(e) => setDetails((d) => ({ ...d, area: e.target.value }))}
                placeholder="Community 22, Tema — or “pickup”"
                maxLength={FIELD_LIMITS.area}
                autoComplete="off"
                className="h-11 w-full rounded-xl border border-line bg-white/50 px-3 text-[13.5px] text-ink placeholder:text-ink-soft/60 focus:border-ink/40 focus-visible:outline-none"
              />
            </Field>
            <p className="-mt-1 text-[11.5px] leading-relaxed text-ink-soft">
              <span className="font-medium text-ink">Free delivery in {DELIVERY.baseLocation}.</span>{' '}
              {DELIVERY.outsideBaseZonePolicy}
            </p>
            <Field label="Notes (optional)">
              <textarea
                rows={2}
                value={details.notes ?? ''}
                onChange={(e) => setDetails((d) => ({ ...d, notes: e.target.value }))}
                placeholder="Flavour, design inspiration, event details…"
                maxLength={FIELD_LIMITS.notes}
                autoComplete="off"
                className="w-full resize-none rounded-xl border border-line bg-white/50 px-3 py-2.5 text-[13.5px] leading-relaxed text-ink placeholder:text-ink-soft/60 focus:border-ink/40 focus-visible:outline-none"
              />
            </Field>
          </div>

          {/* Message preview */}
          <details className="group mt-4 rounded-xl border border-line/80 bg-shell/50">
            <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between px-3.5 text-[12.5px] font-medium text-ink">
              Preview the WhatsApp message
              <span className="text-ink-soft transition-transform group-open:rotate-180" aria-hidden>
                ⌄
              </span>
            </summary>
            <pre
              id="wa-preview"
              className="max-h-52 overflow-auto whitespace-pre-wrap border-t border-line/70 px-3.5 py-3 font-sans text-[12px] leading-relaxed text-ink-soft"
            >
              {message}
            </pre>
          </details>
        </div>

        {/* Footer actions */}
        <div className="border-t border-line bg-canvas px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 md:px-7 md:pb-6">
          <a
            href={sendDisabled ? undefined : waHref}
            target="_blank"
            rel="noopener noreferrer"
            aria-disabled={sendDisabled}
            onClick={(e) => {
              if (sendDisabled) e.preventDefault()
            }}
            className={`btn w-full ${sendDisabled ? 'pointer-events-none bg-shell-deep text-ink-soft/50' : 'btn-primary'}`}
          >
            <WhatsAppGlyph className="h-[18px] w-[18px]" />
            {empty ? 'Add a bake to send' : kind === 'order' ? 'Send order on WhatsApp' : 'Send inquiry on WhatsApp'}
          </a>
          <div className="mt-2 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={copyMessage}
              disabled={empty}
              className="flex h-11 items-center gap-1.5 rounded-full px-2 text-[12.5px] font-medium text-ink-soft transition-colors hover:text-ink disabled:opacity-40"
            >
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? 'Message copied' : copyFailed ? 'Preview opened — copy manually' : 'Copy message instead'}
            </button>
            {!empty && (
              <button
                type="button"
                onClick={() => {
                  if (confirmClear) {
                    clear()
                    setConfirmClear(false)
                  } else {
                    setConfirmClear(true)
                    window.setTimeout(() => setConfirmClear(false), 2600)
                  }
                }}
                className="h-11 rounded-full px-2 text-[12.5px] font-medium text-ink-soft transition-colors hover:text-ink"
              >
                {confirmClear ? 'Tap again to clear' : 'Clear basket'}
              </button>
            )}
          </div>
          <p role="status" className="sr-only">
            {copied ? 'Message copied to clipboard' : copyFailed ? 'Could not copy. Message preview opened for manual copy.' : ''}
          </p>
          <p className="mt-1 text-center text-[11px] text-ink-soft/80">
            Opens WhatsApp to{' '}
            <span className="tnum">{BRAND.phoneDisplay}</span> with your details pre-filled.
          </p>
        </div>
      </div>
    </>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[11.5px] font-medium uppercase tracking-[0.1em] text-ink-soft">{label}</span>
      {children}
    </label>
  )
}

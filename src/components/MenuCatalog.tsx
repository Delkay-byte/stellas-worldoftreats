import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowUpRight, Check, Plus, ZoomIn } from 'lucide-react'
import {
  CATEGORIES,
  MENU_FILTERS,
  PROMO,
  TREATS,
  formatGHS,
  getCategoryLabel,
  priceLabel,
  waLink,
  type CategoryId,
  type Treat,
} from '../data/bakeryData'
import { cakeSizeTiers, cakeStartingPrice } from '../data/storeConfig'
import { useStore } from '../store/StoreContext'
import { SectionHeading } from './SectionHeading'
import { CAKE_SIZE_EVENT, CakeBuilder } from './CakeBuilder'
import { ProductLightbox, type LightboxItem } from './ProductLightbox'

interface MenuCatalogProps {
  scrollTo?: (id: string) => void
}

/**
 * Menu catalog: filter tabs + card grid + editorial price list.
 * Cards animate in on filter change with transform/opacity only.
 */
export function MenuCatalog({ scrollTo }: MenuCatalogProps) {
  const { filter, setFilter, add } = useStore()
  const [visible, setVisible] = useState<'all' | CategoryId>(filter)
  const [leaving, setLeaving] = useState(false)
  const [lightbox, setLightbox] = useState<LightboxItem | null>(null)
  const swapTimer = useRef<number | undefined>(undefined)

  useEffect(() => () => window.clearTimeout(swapTimer.current), [])

  const items = useMemo(
    () => {
      if (visible !== 'all') return TREATS.filter((treat) => treat.category === visible)
      if (!PROMO.active) return TREATS
      const christmasItems = TREATS.filter((treat) => treat.category === 'christmas')
      return [...christmasItems, ...TREATS.filter((treat) => treat.category !== 'christmas')]
    },
    [visible],
  )

  /* Tiny cross-fade on tab change (instant under reduced motion). */
  const changeFilter = (next: 'all' | CategoryId) => {
    if (next === visible) return
    setFilter(next)
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduce) {
      setVisible(next)
      return
    }
    setLeaving(true)
    window.clearTimeout(swapTimer.current)
    swapTimer.current = window.setTimeout(() => {
      setVisible(next)
      setLeaving(false)
    }, 160)
  }

  const activeCategory = CATEGORIES.find((c) => c.id === visible)

  return (
    <section id="menu" aria-labelledby="menu-heading" className="relative bg-canvas">
      <div className="mx-auto max-w-[1400px] px-5 py-16 sm:px-8 md:py-24 lg:px-12">
        <SectionHeading
          eyebrow="The menu · updated weekly"
          title={['Bakes worth', 'clearing the diary for.']}
          titleId="menu-heading"
          italicLine={1}
          aside="Every price below is a real starting price in Ghana cedis. Sizing, flavours and delivery are confirmed on WhatsApp before anything is baked."
        />

        <CakeBuilder />

        {/* ── Filter tabs ───────────────────────────────────────────── */}
        <div className="sticky top-14 z-30 -mx-5 mt-8 border-y border-line/70 bg-canvas/92 px-5 py-2.5 backdrop-blur-md sm:-mx-8 sm:px-8 md:static md:mx-0 md:mt-12 md:border-0 md:bg-transparent md:px-0 md:py-0 md:backdrop-blur-none">
          <div
            role="tablist"
            aria-label="Filter the menu by category"
            className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto"
          >
            {MENU_FILTERS.map((f) => {
              const active = visible === f.id
              const count = f.id === 'all' ? TREATS.length : TREATS.filter((t) => t.category === f.id).length
              return (
                <button
                  key={f.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => changeFilter(f.id)}
                  className={`flex h-10 shrink-0 items-center gap-2 rounded-full border px-4 text-[13px] font-medium transition-colors duration-200 ${
                    active
                      ? 'border-ink bg-ink text-cream'
                      : 'border-line bg-transparent text-ink-soft hover:border-ink/30 hover:text-ink'
                  }`}
                >
                  {f.label}
                  <span
                    className={`tnum text-[11px] ${active ? 'text-cream/60' : 'text-ink-soft/60'}`}
                  >
                    {String(count).padStart(2, '0')}
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        <p
          aria-live="polite"
          className="mt-4 min-h-[1.25rem] text-[13px] text-ink-soft md:mt-6"
        >
          {visible === 'all'
            ? 'Everything, from celebration cakes to party platters.'
            : activeCategory?.blurb}
        </p>

        {PROMO.active && (
          <div id="christmas-promos" className="mt-4 scroll-mt-24 flex flex-col gap-4 rounded-[1.2rem] border border-caramel/25 bg-gradient-to-br from-shell to-blush/40 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5 md:mt-6">
            <div className="flex min-w-0 items-center gap-4">
              <img
                src={PROMO.image}
                alt={PROMO.imageAlt}
                width={160}
                height={128}
                className="h-24 w-24 shrink-0 rounded-xl object-cover sm:h-28 sm:w-32"
                loading="lazy"
                decoding="async"
              />
              <div className="min-w-0">
                <p className="type-eyebrow text-caramel">{PROMO.label}</p>
                <p className="type-display mt-1 text-[1.55rem] leading-tight text-ink sm:text-[1.7rem]">{PROMO.headline}</p>
                <p className="mt-1.5 max-w-xl text-[13px] leading-relaxed text-ink-soft">{PROMO.blurb}</p>
              </div>
            </div>
            <a
              href={waLink(
                `Hello Stella’s worldoftreats! I’d like to order from the ${PROMO.headline}.\nCould you share what’s available?`,
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-primary h-11 shrink-0 px-4 text-[12.5px]"
            >
              {PROMO.ctaLabel}
              <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.8} />
            </a>
          </div>
        )}

        {/* ── Mobile: compact tap-to-add rows ────────────────────────── */}
        <ul
          aria-live="polite"
          className="mt-4 divide-y divide-line/75 border-y border-line/75 md:hidden"
          style={{ opacity: leaving ? 0 : 1 }}
        >
          {items.map((treat, i) => (
            <li
              key={`m-${visible}-${treat.id}`}
              style={{ animation: `rise-in 420ms var(--ease-craft) ${Math.min(i, 8) * 40}ms both` }}
            >
              <MobileTreatRow
                treat={treat}
                onAdd={() => add(treat.id)}
                onZoom={() =>
                  setLightbox({
                    src: treat.image,
                    alt: treat.alt,
                    name: treat.name,
                    detail: `${priceLabel(treat)} · ${treat.portion}`,
                  })
                }
              />
            </li>
          ))}
        </ul>

        {/* ── Desktop: visual cards ─────────────────────────────────── */}
        <ul
          className="mt-6 hidden grid-cols-1 gap-x-6 gap-y-10 transition-opacity duration-200 ease-[var(--ease-craft)] sm:grid-cols-2 md:mt-8 md:grid lg:grid-cols-3 lg:gap-x-7 lg:gap-y-14"
          style={{ opacity: leaving ? 0 : 1 }}
        >
          {items.map((treat, i) => (
            <li
              key={`${visible}-${treat.id}`}
              style={{ animation: `rise-in 460ms var(--ease-craft) ${Math.min(i, 6) * 55}ms both` }}
            >
              <TreatCard
                treat={treat}
                onAdd={() => add(treat.id)}
                onZoom={() =>
                  setLightbox({
                    src: treat.image,
                    alt: treat.alt,
                    name: treat.name,
                    detail: `${priceLabel(treat)} · ${treat.portion}`,
                  })
                }
              />
            </li>
          ))}
        </ul>

        {/* ── Full order sheet, available on every screen size ─────── */}
        <div>
          <PriceList
            items={visible === 'all' ? TREATS : items}
            includeCakeSummary={visible === 'all' || visible === 'cakes'}
            onAdd={(id) => add(id)}
            onCustom={() => (scrollTo ? scrollTo('inquire') : (window.location.hash = '#inquire'))}
            onCustomizeSize={(size) => {
              window.dispatchEvent(new CustomEvent(CAKE_SIZE_EVENT, { detail: size }))
              if (scrollTo) scrollTo('cake-builder')
              else document.getElementById('cake-builder')?.scrollIntoView({ block: 'start' })
            }}
            onZoom={setLightbox}
          />
        </div>
      </div>

      <ProductLightbox item={lightbox} onClose={() => setLightbox(null)} />
    </section>
  )
}

/* ── Mobile row ──────────────────────────────────────────────────────────── */

function MobileTreatRow({ treat, onAdd, onZoom }: { treat: Treat; onAdd: () => void; onZoom: () => void }) {
  const isQuote = treat.price === 0

  return (
    <>
      <div className="flex items-center gap-3 py-3">
        <button
          type="button"
          onClick={onZoom}
          aria-label={`View larger photo of ${treat.name}`}
          className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-shell-deep sm:h-20 sm:w-20"
        >
          <img
            src={treat.image}
            alt={treat.alt}
            width={152}
            height={152}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover"
          />
          <span className="absolute inset-0 grid place-items-center bg-ink/0 transition-colors group-hover:bg-ink/25">
            <ZoomIn className="h-4 w-4 text-cream opacity-0 transition-opacity" aria-hidden />
          </span>
        </button>

        <div className="min-w-0 flex-1">
          <p className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-caramel">
            {getCategoryLabel(treat.category)}
          </p>
          <h3 className="type-display mt-0.5 line-clamp-2 text-[1.15rem] leading-tight text-ink">{treat.name}</h3>
          <p className="mt-0.5 truncate text-[11.5px] text-ink-soft">{treat.portion}</p>
        </div>

        <div className="flex shrink-0 flex-col items-end gap-1.5">
          <span className="tnum text-[12px] font-semibold text-ink">{priceLabel(treat)}</span>
          {isQuote ? (
            <a
              href="#inquire"
              className="flex h-11 min-w-11 items-center justify-center rounded-full border border-ink/20 px-3 text-[11.5px] font-medium text-ink"
            >
              Request
            </a>
          ) : (
            <button
              type="button"
              onClick={onAdd}
              aria-label={`Add ${treat.name} to basket`}
              className="grid h-11 w-11 place-items-center rounded-full border border-ink/20 text-ink transition-[background-color,color,border-color,transform] duration-200 active:scale-95 hover:border-ink hover:bg-ink hover:text-cream"
            >
              <Plus className="h-4 w-4" strokeWidth={2} />
            </button>
          )}
        </div>
      </div>
      {treat.category === 'christmas' && treat.includes?.length ? (
        <details className="pb-3 pl-[76px] text-[11.5px] text-ink-soft sm:pl-[92px]">
          <summary className="min-h-12 cursor-pointer font-semibold text-caramel md:min-h-8">What&apos;s inside</summary>
          <ul className="mt-1 space-y-0.5">
            {treat.includes.map((item) => <li key={item}>{item}</li>)}
          </ul>
        </details>
      ) : null}
    </>
  )
}

/* ── Card ────────────────────────────────────────────────────────────────── */

function TreatCard({ treat, onAdd, onZoom }: { treat: Treat; onAdd: () => void; onZoom: () => void }) {
  const isQuote = treat.price === 0
  const [pulse, setPulse] = useState(0)

  return (
    <article className="group relative flex h-full flex-col">
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[1.1rem] bg-shell-deep">
        <button
          type="button"
          onClick={onZoom}
          aria-label={`View larger photo of ${treat.name}`}
          className="absolute inset-0 z-10 h-full w-full cursor-zoom-in"
        >
          <img
            src={treat.image}
            alt={treat.alt}
            width={1000}
            height={750}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover transition-transform duration-[700ms] ease-[var(--ease-craft)] group-hover:scale-[1.035]"
          />
          <span className="absolute bottom-3 right-3 grid h-9 w-9 place-items-center rounded-full bg-canvas/90 text-ink opacity-0 shadow-sm transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
            <ZoomIn className="h-4 w-4" strokeWidth={1.8} aria-hidden />
          </span>
        </button>
        {treat.tag && (
          <span className="pointer-events-none absolute left-3 top-3 z-20 rounded-full bg-canvas/92 px-2.5 py-1 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-ink backdrop-blur">
            {treat.tag}
          </span>
        )}
        <span className="tnum pointer-events-none absolute right-3 top-3 z-20 rounded-full bg-ink/85 px-2.5 py-1 text-[11.5px] font-medium text-cream backdrop-blur">
          {treat.wasPrice && treat.wasPrice > treat.price ? (
            <>
              <span className="mr-1.5 line-through opacity-65">{formatGHS(treat.wasPrice)}</span>
              {priceLabel(treat)}
            </>
          ) : (
            priceLabel(treat)
          )}
        </span>
      </div>

      <div className="flex flex-1 flex-col pt-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.16em] text-caramel">
              {getCategoryLabel(treat.category)}
            </p>
            <h3 className="type-display mt-1 text-[1.35rem] leading-[1.15] text-ink">{treat.name}</h3>
          </div>
          {isQuote ? (
            <a
              href="#inquire"
              className="mt-1 flex h-10 shrink-0 items-center gap-1 rounded-full border border-ink/20 px-3.5 text-[12.5px] font-medium text-ink transition-colors hover:border-ink hover:bg-ink hover:text-cream"
            >
              Request
              <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.8} />
            </a>
          ) : (
            <button
              type="button"
              onClick={() => {
                onAdd()
                setPulse((p) => p + 1)
              }}
              aria-label={`Add ${treat.name} to basket`}
              className="mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-full border border-ink/20 text-ink transition-[background-color,color,border-color,transform] duration-200 hover:border-ink hover:bg-ink hover:text-cream active:scale-95"
            >
              <Plus key={pulse} className="h-4 w-4" strokeWidth={2} style={pulse ? { animation: 'rise-in 300ms var(--ease-craft) both' } : undefined} />
            </button>
          )}
        </div>
        <p className="mt-2 text-[13.5px] leading-relaxed text-ink-soft">{treat.description}</p>
        {treat.category === 'christmas' && treat.includes?.length ? (
          <ul className="mt-3 space-y-1 border-t border-line/80 pt-3">
            {treat.includes.map((item) => (
              <li key={item} className="flex items-start gap-2 text-[12px] text-ink/80">
                <span className="mt-[0.45rem] h-1 w-1 shrink-0 rounded-full bg-caramel" aria-hidden />
                {item}
              </li>
            ))}
          </ul>
        ) : null}
        <p className="mt-auto pt-3 text-[12px] font-medium text-ink/70">{treat.portion}</p>
      </div>
    </article>
  )
}

/* ── Editorial price list (two-column, menu-board style) ─────────────────── */

/** A "starting from" cake size, photographed and linked to the configurator. */
interface CakeTier {
  size: string
  image: string
  alt: string
  from: number
}

function PriceList({
  items,
  includeCakeSummary,
  onAdd,
  onCustom,
  onCustomizeSize,
  onZoom,
}: {
  items: Treat[]
  includeCakeSummary: boolean
  onAdd: (id: string) => void
  onCustom: () => void
  onCustomizeSize: (size: string) => void
  onZoom: (item: LightboxItem) => void
}) {
  const tiers: CakeTier[] = cakeSizeTiers.map((tier) => ({
    size: tier.size,
    image: tier.image.url,
    alt: tier.image.alt,
    from: cakeStartingPrice(tier.size),
  }))

  const grouped = [
    ...(includeCakeSummary
      ? [
          {
            id: 'cakes',
            label: 'Cakes · starting from',
            tiers,
            sublabel: 'Signature cakes',
            rows: items.filter((t) => t.category === 'cakes'),
          },
        ]
      : []),
    ...CATEGORIES.filter((category) => category.id !== 'cakes').map((category) => ({
      id: category.id,
      label: category.label,
      tiers: [] as CakeTier[],
      sublabel: '',
      rows: items.filter((treat) => treat.category === category.id),
    })),
  ].filter((group) => group.rows.length > 0 || group.tiers.length > 0)

  return (
    <div id="order-sheet" className="reveal mt-12 rounded-[1.4rem] border border-line bg-shell/70 p-4 sm:mt-16 sm:p-7 md:mt-24 md:p-10">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-ink/10 pb-5">
        <div>
          <p className="type-eyebrow text-caramel">Order sheet</p>
          <h3 className="type-display mt-2 text-[1.9rem] text-ink md:text-[2.3rem]">At a glance</h3>
        </div>
        <button type="button" onClick={onCustom} className="link-underline flex items-center gap-1.5 text-[13px] font-medium text-ink">
          Custom quote? Tell us your idea
          <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.8} />
        </button>
      </div>

      <div className="grid gap-x-8 gap-y-8 lg:grid-cols-2 lg:gap-x-12 lg:gap-y-10">
        {grouped.map((group) => (
          <div key={group.id}>
            <h4 className="mt-5 flex items-center gap-2 border-b border-ink/15 pb-2 text-[11.5px] font-bold uppercase tracking-[0.14em] text-ink">
              {group.label}
            </h4>

            {group.tiers.length > 0 && (
              <>
                <ul className="mt-1 divide-y divide-line">
                  {group.tiers.map((tier) => (
                    <CakeTierRow
                      key={tier.size}
                      tier={tier}
                      onCustomize={onCustomizeSize}
                      onZoom={onZoom}
                    />
                  ))}
                </ul>
                <p className="mt-3 rounded-lg border border-line/80 bg-white/60 px-3 py-2 text-[11.5px] leading-relaxed text-ink-soft">
                  Every size × layer × finish price is calculated live in Build your cake above —
                  pick a size to jump straight to it.
                </p>
              </>
            )}

            {group.rows.length > 0 && (
              <>
                {group.sublabel && (
                  <p className="mt-5 border-b border-ink/10 pb-1.5 text-[10.5px] font-bold uppercase tracking-[0.14em] text-caramel">
                    {group.sublabel}
                  </p>
                )}
                <ul className="mt-1 divide-y divide-line">
                  {group.rows.map((treat) => (
                    <OrderSheetRow key={treat.id} treat={treat} onAdd={onAdd} onCustom={onCustom} onZoom={onZoom} />
                  ))}
                </ul>
              </>
            )}
          </div>
        ))}
      </div>

      <p className="mt-6 flex items-center gap-2 text-[12px] text-ink-soft">
        <Plus className="h-3.5 w-3.5" aria-hidden /> Prices are in Ghana cedis. Add a line to start your order.
      </p>
    </div>
  )
}

/**
 * “Starting from” cake size. One photo, one live price, one button that
 * scrolls up to Build your cake with that size already selected.
 */
function CakeTierRow({
  tier,
  onCustomize,
  onZoom,
}: {
  tier: CakeTier
  onCustomize: (size: string) => void
  onZoom: (item: LightboxItem) => void
}) {
  const label = `${tier.size.replace(' Inch', '”')} Cakes`

  return (
    <li>
      <div className="group grid w-full grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3.5 gap-y-2 rounded-xl px-2 py-3 transition-colors hover:bg-white/75 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:gap-x-5 sm:py-4">
        <button
          type="button"
          onClick={() =>
            onZoom({
              src: tier.image,
              alt: tier.alt,
              name: label,
              detail: `From ${formatGHS(tier.from)} · single layer to triple`,
            })
          }
          aria-label={`View larger photo of ${label}`}
          className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-shell-deep sm:h-24 sm:w-24"
        >
          <img
            src={tier.image}
            alt={tier.alt}
            loading="lazy"
            decoding="async"
            width={192}
            height={192}
            className="h-full w-full object-cover"
          />
        </button>
        <button
          type="button"
          onClick={() => onCustomize(tier.size)}
          className="min-w-0 text-left"
          aria-label={`Customise a ${tier.size} cake, starting from ${formatGHS(tier.from)}`}
        >
          <span className="block truncate text-[16px] font-bold leading-snug text-ink transition-colors group-hover:text-caramel sm:text-[17px]">
            {label}
          </span>
          <span className="mt-0.5 block truncate text-[12px] text-ink-soft">
            Single layer to triple · buttercream, whipped cream or fondant
          </span>
        </button>
        <span className="col-start-2 flex items-center justify-between gap-3 sm:col-start-3 sm:flex-col sm:items-end sm:justify-start sm:gap-1.5">
          <span className="tnum whitespace-nowrap text-[16px] font-semibold text-ink sm:text-[17px]">
            from {formatGHS(tier.from)}
          </span>
          <button
            type="button"
            onClick={() => onCustomize(tier.size)}
            className="flex min-h-9 min-w-[76px] items-center justify-center gap-1 rounded-full border border-ink/20 bg-canvas px-2.5 text-[11px] font-semibold text-ink transition-colors group-hover:border-ink group-hover:bg-ink group-hover:text-cream sm:min-w-[92px]"
          >
            Customize
            <ArrowUpRight className="h-3 w-3" strokeWidth={2} />
          </button>
        </span>
      </div>
    </li>
  )
}

function OrderSheetRow({
  treat,
  onAdd,
  onCustom,
  onZoom,
}: {
  treat: Treat
  onAdd: (id: string) => void
  onCustom: () => void
  onZoom: (item: LightboxItem) => void
}) {
  const [added, setAdded] = useState(false)
  const resetTimer = useRef<number | undefined>(undefined)
  const quoteOnly = treat.price === 0

  useEffect(() => () => window.clearTimeout(resetTimer.current), [])

  const handleClick = () => {
    if (quoteOnly) {
      onCustom()
      return
    }
    onAdd(treat.id)
    setAdded(true)
    window.clearTimeout(resetTimer.current)
    resetTimer.current = window.setTimeout(() => setAdded(false), 1800)
  }

  return (
    <li>
      <div className="group grid w-full grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3.5 gap-y-2 rounded-xl px-2 py-3 transition-colors hover:bg-white/75 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:gap-x-5 sm:py-4">
        <button
          type="button"
          onClick={() =>
            onZoom({
              src: treat.image,
              alt: treat.alt,
              name: treat.name,
              detail: `${priceLabel(treat)} · ${treat.portion}`,
            })
          }
          aria-label={`View larger photo of ${treat.name}`}
          className="row-span-2 h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-shell-deep sm:row-span-1 sm:h-24 sm:w-24"
        >
          <img
            src={treat.image}
            alt={treat.alt}
            loading="lazy"
            decoding="async"
            width={192}
            height={192}
            className="h-full w-full object-cover"
          />
        </button>
        <span className="min-w-0">
          <span className="block truncate text-[16px] font-bold leading-snug text-ink transition-colors group-hover:text-caramel sm:text-[17px]">
            {treat.name}
          </span>
          <span className="mt-0.5 block truncate text-[12px] text-ink-soft">{treat.portion}</span>
          <span className="mt-0.5 block truncate text-[12.5px] text-ink-soft/75">{treat.description}</span>
        </span>
        <span className="col-start-2 flex items-center justify-between gap-3 sm:col-start-3 sm:flex-col sm:items-end sm:justify-start sm:gap-1.5">
          <span className="tnum whitespace-nowrap text-[16px] font-semibold text-ink sm:text-[17px]">
            {treat.wasPrice && treat.wasPrice > treat.price ? (
              <>
                <span className="mr-1.5 text-[13px] font-normal text-ink-soft line-through">
                  {formatGHS(treat.wasPrice)}
                </span>
                {priceLabel(treat)}
              </>
            ) : (
              priceLabel(treat)
            )}
          </span>
          <button
            type="button"
            onClick={handleClick}
            aria-live="polite"
            aria-label={quoteOnly ? `Request ${treat.name}` : `Add ${treat.name}, ${priceLabel(treat)}`}
            className={`flex min-h-9 min-w-[76px] items-center justify-center gap-1 rounded-full border px-2.5 text-[11px] font-semibold transition-colors sm:min-w-[82px] ${
              added
                ? 'border-[#6e8060] bg-[#e7eddf] text-[#31462c]'
                : 'border-ink/20 bg-canvas text-ink group-hover:border-ink group-hover:bg-ink group-hover:text-cream'
            }`}
          >
            {added ? (
              <>
                <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
                Added ✓
              </>
            ) : quoteOnly ? (
              <>
                Request
                <ArrowUpRight className="h-3 w-3" />
              </>
            ) : (
              <>
                <Plus className="h-3.5 w-3.5" />
                Add
              </>
            )}
          </button>
        </span>
      </div>
    </li>
  )
}

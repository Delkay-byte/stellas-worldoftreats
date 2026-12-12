import { useRef } from 'react'
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from 'framer-motion'
import { ArrowUpRight, Check, Sparkles } from 'lucide-react'
import { PACKS, PACKS_INTRO, PROMO, formatGHS, waLink, buildOrderMessage } from '../data/bakeryData'
import type { Pack } from '../data/bakeryData'
import { useStore } from '../store/StoreContext'

/**
 * ACT 4 — Boxes & packs (≈70%–88% of the page scroll).
 *
 * The film's pack/carton showcase, translated: three assortment boxes rise
 * into a staggered row, each with what's inside, a GHS price, and an
 * "Add to order" control that writes the line into the WhatsApp summary.
 * The middle box is featured and carries the Christmas promo tag.
 */
export function PacksAct() {
  const ref = useRef<HTMLElement | null>(null)
  const reduce = useReducedMotion()
  const { add, openDrawer } = useStore()

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end start'],
  })
  const p = useSpring(scrollYProgress, { stiffness: 120, damping: 28, mass: 0.4 })

  const headingY = useTransform(p, [0.02, 0.3], reduce ? [0, 0] : [34, 0])
  const headingOpacity = useTransform(p, [0.02, 0.26], reduce ? [1, 1] : [0, 1])

  const promoMessage = buildOrderMessage(
    [{ treatId: 'celebration-box', qty: 1 }],
    { kind: 'order' },
  )

  return (
    <section
      id="packs"
      ref={ref}
      aria-labelledby="packs-heading"
      className="relative bg-canvas"
      style={{ overflowX: 'clip' }}
    >
      {/* Promo rail */}
      {PROMO.active && (
        <div className="border-y border-line bg-shell/80">
          <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-x-6 gap-y-2 px-5 py-3 sm:px-8 lg:px-12">
            <p className="flex items-center gap-2.5 text-[12.5px] text-ink">
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-caramel" strokeWidth={1.8} aria-hidden />
              <span className="font-semibold">{PROMO.headline}</span>
              <span className="hidden text-ink-soft sm:inline">— {PROMO.perk}</span>
            </p>
            <p className="flex items-center gap-2 text-[11.5px] text-ink-soft">
              <span className="h-1.5 w-1.5 rounded-full bg-caramel" aria-hidden />
              {PROMO.perk}
            </p>
          </div>
        </div>
      )}

      <div className="mx-auto max-w-[1400px] px-5 py-16 sm:px-8 md:py-24 lg:px-12">
        <motion.div style={{ y: headingY, opacity: headingOpacity }} className="max-w-2xl">
          <p className="type-eyebrow flex items-center gap-3 text-caramel">
            <span className="h-px w-8 bg-caramel/60" aria-hidden />
            {PACKS_INTRO.eyebrow}
          </p>
          <h2 id="packs-heading" className="type-display mt-4 text-[length:var(--text-display)] leading-[0.94] text-ink">
            <span className="block">{PACKS_INTRO.titleLines[0]}</span>
            <span className="block italic text-cocoa">{PACKS_INTRO.titleLines[1]}</span>
          </h2>
          <p className="mt-5 max-w-lg text-[14.5px] leading-relaxed text-ink-soft">{PACKS_INTRO.blurb}</p>
        </motion.div>

        <div className="mt-10 grid gap-5 md:mt-14 md:grid-cols-2 md:gap-6 xl:grid-cols-3">
          {PACKS.map((pack, i) => (
            <PackCard key={pack.id} pack={pack} progress={p} index={i} reduce={Boolean(reduce)} onAdd={() => add(pack.id, { open: true })} />
          ))}
        </div>

        <div className="mt-8 flex flex-wrap items-center gap-3">
          <button type="button" onClick={() => openDrawer()} className="btn btn-primary">
            Review basket & send to WhatsApp
            <ArrowUpRight className="h-4 w-4" strokeWidth={1.8} />
          </button>
          <a
            href={waLink(promoMessage)}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-ghost"
          >
            Ask about Christmas boxes
          </a>
        </div>
      </div>
    </section>
  )
}

function PackCard({
  pack,
  progress,
  index,
  reduce,
  onAdd,
}: {
  pack: Pack
  progress: ReturnType<typeof useSpring>
  index: number
  reduce: boolean
  onAdd: () => void
}) {
  // Staggered rise: 0, 0.06, 0.12
  const start = 0.03 + index * 0.035
  const y = useTransform(progress, [start, start + 0.14], reduce ? [0, 0] : [48, 0])
  const opacity = useTransform(progress, [start, start + 0.1], reduce ? [1, 1] : [0, 1])

  const discount = pack.wasPrice && pack.wasPrice > pack.price ? pack.wasPrice - pack.price : 0

  return (
    <motion.article
      style={{ y, opacity }}
      className={`relative flex flex-col overflow-hidden rounded-[1.3rem] border bg-shell/60 ${
        pack.featured ? 'border-ink/25 shadow-[0_28px_60px_-46px_rgba(43,27,20,0.55)]' : 'border-line'
      }`}
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-shell-deep">
        <img
          src={pack.image}
          alt={pack.alt}
          width={1200}
          height={900}
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover"
        />
        <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-3">
          {pack.tag && (
            <span className="rounded-full bg-ink px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-cream">
              {pack.tag}
            </span>
          )}
          {discount > 0 && (
            <span className="tnum ml-auto rounded-full bg-caramel px-2.5 py-1 text-[10.5px] font-semibold text-cream">
              Save {formatGHS(discount)}
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <p className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-caramel">{pack.portion}</p>
        <h3 className="type-display mt-1.5 text-[1.45rem] leading-tight text-ink">{pack.name}</h3>
        <p className="mt-1 text-[12.5px] text-ink-soft">{pack.tagline}</p>
        <p className="mt-3 text-[13.5px] leading-relaxed text-ink-soft">{pack.description}</p>

        <ul className="mt-4 space-y-1.5">
          {pack.includes.map((line) => (
            <li key={line} className="flex items-start gap-2 text-[12.5px] text-ink/85">
              <Check className="mt-[2px] h-3.5 w-3.5 shrink-0 text-caramel" strokeWidth={2.4} aria-hidden />
              {line}
            </li>
          ))}
        </ul>

        <div className="mt-auto flex flex-col gap-4 border-t border-line/80 pt-4 xl:flex-row xl:items-end xl:justify-between">
          <div>
            <p className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
              <span className="type-display tnum text-[1.6rem] leading-none text-ink">{formatGHS(pack.price)}</span>
              {pack.wasPrice && (
                <span className="tnum text-[12px] text-ink-soft line-through">{formatGHS(pack.wasPrice)}</span>
              )}
            </p>
            <p className="mt-1 text-[10.5px] uppercase tracking-[0.1em] text-ink-soft">Delivery quoted in chat</p>
          </div>
          <button
            type="button"
            onClick={onAdd}
            aria-label={`Add ${pack.name} to your order`}
            className={`btn h-11 min-h-12 w-full shrink-0 px-4 text-[12.5px] xl:w-auto ${
              pack.featured ? 'btn-primary' : 'btn-ghost'
            }`}
          >
            Add to order
          </button>
        </div>
      </div>
    </motion.article>
  )
}

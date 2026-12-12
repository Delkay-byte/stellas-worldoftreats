import { useRef } from 'react'
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from 'framer-motion'
import { Plus } from 'lucide-react'
import { COMPARE, formatGHS } from '../data/bakeryData'
import { useStore } from '../store/StoreContext'

/**
 * ACT 2 — Side-by-side comparison (≈25%–50% of the page scroll).
 *
 * The reference beat shows two birds side by side on a cream sweep, with
 * annotations appearing as you scroll. Here: two house cake styles sit on a
 * shared cream band and their texture / richness / occasion notes uncover
 * left-to-right as the section moves through the viewport.
 *
 * Each half arrives from its own side; the notes stagger in behind it.
 * Transform + opacity only, and fully static under reduced motion.
 */
export function CompareAct() {
  const ref = useRef<HTMLElement | null>(null)
  const reduce = useReducedMotion()
  const { add } = useStore()
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end start'],
  })
  const p = useSpring(scrollYProgress, { stiffness: 120, damping: 28, mass: 0.4 })

  // Sides converge from the edges as the band enters.
  const leftX = useTransform(p, [0.05, 0.42], reduce ? ['0%', '0%'] : ['-7%', '0%'])
  const rightX = useTransform(p, [0.05, 0.42], reduce ? ['0%', '0%'] : ['7%', '0%'])
  const sidesOpacity = useTransform(p, [0.04, 0.3], reduce ? [1, 1] : [0.25, 1])
  const headingY = useTransform(p, [0.02, 0.3], reduce ? [0, 0] : [30, 0])

  return (
    <section
      id="compare"
      ref={ref}
      aria-labelledby="compare-heading"
      className="relative bg-canvas"
      style={{ overflowX: 'clip' }}
    >
      <div className="mx-auto max-w-[1400px] px-5 py-16 sm:px-8 md:py-24 lg:px-12">
        <motion.div style={{ y: headingY }} className="max-w-3xl">
          <p className="type-eyebrow flex items-center gap-3 text-caramel">
            <span className="h-px w-8 bg-caramel/60" aria-hidden />
            {COMPARE.eyebrow}
          </p>
          <h2 id="compare-heading" className="type-display mt-4 text-[length:var(--text-display)] leading-[0.94] text-ink">
            <span className="block">{COMPARE.titleLines[0]}</span>
            <span className="block italic text-cocoa">{COMPARE.titleLines[1]}</span>
          </h2>
          <p className="mt-5 max-w-xl text-[14.5px] leading-relaxed text-ink-soft">{COMPARE.blurb}</p>
        </motion.div>

        {/* Two plates on a shared sweep */}
        <div className="relative mt-10 md:mt-14">
          {/* Shared ground line, like the cream sweep in the film */}
          <div
            aria-hidden
            className="absolute inset-x-0 top-[38%] hidden h-px bg-gradient-to-r from-transparent via-line to-transparent md:block"
          />

          <div className="grid gap-6 md:grid-cols-2 md:gap-8">
            {COMPARE.sides.map((side, i) => {
              const x = i === 0 ? leftX : rightX
              return (
                <motion.article
                  key={side.id}
                  style={{ x, opacity: sidesOpacity }}
                  className="group relative"
                >
                  <div className="relative overflow-hidden rounded-[1.3rem] bg-shell-deep">
                    <div className="aspect-[4/3] w-full">
                      <img
                        src={side.image}
                        alt={side.alt}
                        width={1200}
                        height={900}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover transition-transform duration-[900ms] ease-[var(--ease-craft)] group-hover:scale-[1.03]"
                      />
                    </div>
                    <span className="absolute left-3.5 top-3.5 rounded-full bg-canvas/92 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-ink backdrop-blur">
                      {side.kicker}
                    </span>
                    <span className="tnum absolute right-3.5 top-3.5 rounded-full bg-ink/85 px-2.5 py-1 text-[11.5px] font-medium text-cream backdrop-blur">
                      {formatGHS(side.price)}
                    </span>
                  </div>

                  <div className="mt-4 flex items-start justify-between gap-3">
                    <div>
                      <h3 className="type-display text-[1.6rem] leading-tight text-ink md:text-[1.9rem]">
                        {side.name}
                      </h3>
                      <p className="mt-1 text-[12.5px] text-ink-soft">Baked to order · {side.kicker.toLowerCase()}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => add(side.treatId, { open: true })}
                      aria-label={`Add ${side.name} to your basket`}
                      className="mt-1 grid h-11 w-11 shrink-0 place-items-center rounded-full border border-ink/20 text-ink transition-colors hover:border-ink hover:bg-ink hover:text-cream"
                    >
                      <Plus className="h-4 w-4" strokeWidth={1.9} />
                    </button>
                  </div>

                  {/* Notes uncover in sequence */}
                  <dl className="mt-4 divide-y divide-line/80 border-y border-line/80">
                    {side.notes.map((note, ni) => (
                      <NoteRow key={note.label} note={note} progress={p} index={ni} reduce={Boolean(reduce)} />
                    ))}
                  </dl>
                </motion.article>
              )
            })}
          </div>

          {/* Centre divider ornament */}
          <div
            aria-hidden
            className="pointer-events-none absolute left-1/2 top-1/2 hidden -translate-x-1/2 -translate-y-1/2 md:block"
          >
            <span className="type-display grid h-14 w-14 place-items-center rounded-full border border-line bg-canvas text-[13px] italic text-ink-soft">
              or
            </span>
          </div>
        </div>
      </div>
    </section>
  )
}

function NoteRow({
  note,
  progress,
  index,
  reduce,
}: {
  note: { label: string; value: string }
  progress: ReturnType<typeof useSpring>
  index: number
  reduce: boolean
}) {
  // Each row uncovers a beat after the one above it.
  const start = 0.24 + index * 0.07
  const opacity = useTransform(progress, [start, start + 0.12], reduce ? [1, 1] : [0, 1])
  const x = useTransform(progress, [start, start + 0.12], reduce ? [0, 0] : [-12, 0])

  return (
    <motion.div style={{ opacity, x }} className="flex items-baseline justify-between gap-4 py-2.5">
      <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-soft/80">{note.label}</dt>
      <dd className="text-right text-[13px] font-medium text-ink">{note.value}</dd>
    </motion.div>
  )
}

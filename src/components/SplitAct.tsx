import { useRef } from 'react'
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from 'framer-motion'
import { SPLIT } from '../data/bakeryData'

/**
 * ACT 3 — Split / layered reveal (≈50%–70% of the page scroll).
 *
 * The film's beat: two halves slide together into one seamless object with a
 * bold line — "different outside, same rich heart". Here the two cake finishes
 * converge into a single cross-section with a hairline seam that draws itself.
 *
 * The halves are absolutely positioned inside a fixed-aspect stage and only
 * ever move on `transform`, so the convergence never reflows the page.
 */
export function SplitAct() {
  const ref = useRef<HTMLElement | null>(null)
  const reduce = useReducedMotion()
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end start'],
  })
  const p = useSpring(scrollYProgress, { stiffness: 110, damping: 26, mass: 0.45 })

  /* Start parted, close to a clean seam, then hold. Each half owns exactly
     half the stage, so x:0 at the end reconstructs the full cross-section. */
  const leftX = useTransform(p, [0.1, 0.4], reduce ? ['0%', '0%'] : ['-12%', '0%'])
  const rightX = useTransform(p, [0.1, 0.4], reduce ? ['0%', '0%'] : ['12%', '0%'])
  const scale = useTransform(p, [0.1, 0.42], reduce ? [1, 1] : [0.96, 1])

  const seamScaleY = useTransform(p, [0.34, 0.5], [0, 1])
  const seamOpacity = useTransform(p, [0.34, 0.46], [0, 0.9])

  const copyY = useTransform(p, [0.12, 0.3], reduce ? [0, 0] : [22, 0])
  const copyOpacity = useTransform(p, [0.12, 0.28], reduce ? [1, 1] : [0, 1])

  return (
    <section
      id="craft"
      ref={ref}
      aria-labelledby="split-heading"
      className="relative bg-shell"
      style={{ overflowX: 'clip' }}
    >
      <div className="mx-auto max-w-[1400px] px-5 py-16 sm:px-8 md:py-24 lg:px-12">
        <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-14">
          {/* ── Converging plate ─────────────────────────────────── */}
          <div className="lg:col-span-7">
            <div className="relative mx-auto w-full max-w-[620px]">
              <div className="relative aspect-square overflow-hidden rounded-[1.5rem] bg-shell-deep ring-1 ring-ink/5">
                {/* Left half: cream & berry */}
                <motion.div
                  style={{ x: leftX, scale }}
                  className="absolute inset-y-0 left-0 z-10 w-1/2 overflow-hidden"
                >
                  <img
                    src={SPLIT.left.image}
                    alt={SPLIT.left.alt}
                    width={900}
                    height={900}
                    loading="lazy"
                    decoding="async"
                    className="absolute inset-y-0 left-0 h-full w-[200%] max-w-none object-cover"
                  />
                  <span className="absolute bottom-3 left-3 rounded-full bg-canvas/90 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-ink backdrop-blur">
                    {SPLIT.left.label}
                  </span>
                </motion.div>

                {/* Right half: cocoa & ganache */}
                <motion.div
                  style={{ x: rightX, scale }}
                  className="absolute inset-y-0 right-0 z-10 w-1/2 overflow-hidden"
                >
                  <img
                    src={SPLIT.right.image}
                    alt={SPLIT.right.alt}
                    width={900}
                    height={900}
                    loading="lazy"
                    decoding="async"
                    className="absolute inset-y-0 right-0 h-full w-[200%] max-w-none object-cover"
                  />
                  <span className="absolute bottom-3 right-3 rounded-full bg-ink/85 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-cream backdrop-blur">
                    {SPLIT.right.label}
                  </span>
                </motion.div>

                {/* Seam draws itself once the halves meet */}
                <motion.div
                  aria-hidden
                  style={{ scaleY: seamScaleY, opacity: seamOpacity }}
                  className="absolute inset-y-0 left-1/2 z-20 w-px origin-center bg-cream/70"
                />
                <motion.span
                  aria-hidden
                  style={{ opacity: seamOpacity }}
                  className="type-eyebrow absolute left-1/2 top-1/2 z-30 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full bg-canvas/95 px-3 py-1.5 text-[9px] text-ink shadow-sm"
                >
                  {SPLIT.seamLabel}
                </motion.span>
              </div>
            </div>
          </div>

          {/* ── Copy ─────────────────────────────────────────────── */}
          <motion.div style={{ y: copyY, opacity: copyOpacity }} className="lg:col-span-5">
            <p className="type-eyebrow flex items-center gap-3 text-caramel">
              <span className="h-px w-8 bg-caramel/60" aria-hidden />
              {SPLIT.eyebrow}
            </p>

            <h2 id="split-heading" className="type-display mt-4 text-[length:var(--text-display)] leading-[0.94] text-ink">
              <span className="block">{SPLIT.titleLines[0]}</span>
              <span className="block italic text-cocoa">{SPLIT.titleLines[1]}</span>
            </h2>

            <p className="mt-5 max-w-md text-[15px] leading-[1.75] text-ink-soft">{SPLIT.blurb}</p>

            <figure className="mt-7 border-l-2 border-caramel/60 pl-5">
              <blockquote className="type-display text-[1.3rem] leading-[1.35] text-ink md:text-[1.45rem]">
                {SPLIT.quote}
              </blockquote>
              <figcaption className="mt-3 flex items-center gap-2 text-[11.5px] uppercase tracking-[0.16em] text-ink-soft">
                <span className="h-px w-6 bg-ink/30" aria-hidden />
                {SPLIT.signature}, founder & head baker
              </figcaption>
            </figure>

          </motion.div>
        </div>
      </div>
    </section>
  )
}

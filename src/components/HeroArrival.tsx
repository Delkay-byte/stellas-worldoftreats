import { useRef } from 'react'
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion'
import { ArrowDown, ArrowUpRight } from 'lucide-react'
import { BRAND, BUSINESS, HERO, formatGHS, getTreat } from '../data/bakeryData'
import { useStore } from '../store/StoreContext'

/**
 * ACT 1 — the cake arrives.
 *
 * Motion contract
 *  • Only `transform` + `opacity`; no layout properties.
 *  • The whole cake travels in from the left/top-left and settles on the stand
 *    as the visitor scrolls, with a small rotational settle after landing.
 *  • The copy lifts and softens as the comparison act approaches.
 *  • `prefers-reduced-motion` → cake already settled, copy fully visible.
 */
export function HeroArrival() {
  const ref = useRef<HTMLElement | null>(null)
  const reduce = useReducedMotion()
  const { add } = useStore()

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start start', 'end end'],
  })

  const progress = useSpring(scrollYProgress, { stiffness: 130, damping: 30, mass: 0.35 })

  const cakeX = useTransform(progress, [0, 0.52], reduce ? ['0vw', '0vw'] : ['-34vw', '0vw'])
  const cakeY = useTransform(progress, [0, 0.52], reduce ? ['0vh', '0vh'] : ['-13vh', '0vh'])
  const cakeRotate = useTransform(
    progress,
    [0, 0.52, 0.78, 1],
    reduce ? [0, 0, 0, 0] : [-11, 0, -1.6, 0],
  )
  const cakeScale = useTransform(
    progress,
    [0, 0.52, 0.78, 1],
    reduce ? [1, 1, 1, 1] : [0.86, 1, 0.985, 1],
  )
  const cakeOpacity = useTransform(progress, [0, 0.14], reduce ? [1, 1] : [0.55, 1])

  const standOpacity = useTransform(progress, [0, 0.45], reduce ? [1, 1] : [0.45, 1])
  const standScaleX = useTransform(progress, [0, 0.52], reduce ? [1, 1] : [0.86, 1])
  const shadowScaleX = useTransform(progress, [0, 0.52], reduce ? [1, 1] : [0.5, 1])
  const shadowOpacity = useTransform(progress, [0, 0.52], reduce ? [0.3, 0.3] : [0.08, 0.32])

  const copyY = useTransform(progress, [0.38, 0.9], reduce ? [0, 0] : [0, -28])
  const copyScale = useTransform(progress, [0.38, 0.9], reduce ? [1, 1] : [1, 0.985])
  const copyOpacity = useTransform(progress, [0.5, 0.92], reduce ? [1, 1] : [1, 0.4])
  const hintOpacity = useTransform(progress, [0.05, 0.22], reduce ? [1, 1] : [1, 0])

  const product = getTreat('chocolate-truffle')
  const stage = HERO.stages[0]
  if (!product || !stage) return null

  const cakeMask =
    'radial-gradient(ellipse 74% 72% at 50% 48%, #000 60%, rgba(0,0,0,0.9) 76%, transparent 100%)'

  return (
    <section
      id="home"
      ref={ref}
      aria-label="Fresh from the oven"
      className={`relative overflow-x-clip bg-canvas ${reduce ? '' : 'min-h-[185svh] md:min-h-[200svh]'}`}
    >
      <div
        className={`relative overflow-x-clip ${
          reduce
            ? 'min-h-[calc(100svh-56px)] md:min-h-[calc(100svh-68px)]'
            : 'sticky top-14 min-h-[calc(100svh-56px)] md:top-[68px] md:min-h-[calc(100svh-68px)]'
        }`}
      >
        <div className="mx-auto grid min-h-[calc(100svh-56px)] max-w-[1400px] grid-cols-1 items-start gap-2 px-5 pb-6 pt-12 sm:px-8 md:min-h-[calc(100svh-68px)] md:grid-cols-12 md:items-center md:gap-6 md:pb-14 md:pt-4 lg:px-12">
          {/* ── Copy column ────────────────────────────────────────── */}
          <motion.div
            style={{ y: copyY, scale: copyScale, opacity: copyOpacity }}
            className="relative z-20 order-2 md:order-1 md:col-span-6 md:pb-8 before:pointer-events-none before:absolute before:-inset-y-8 before:-left-5 before:-right-12 before:-z-10 before:bg-gradient-to-r before:from-canvas before:via-canvas/95 before:to-transparent before:content-['']"
          >
            <p className="type-eyebrow flex items-center gap-3 text-cocoa">
              <span className="h-px w-8 bg-cocoa/50" aria-hidden />
              {HERO.eyebrow}
            </p>

            <h1 className="type-display mt-4 text-[length:var(--text-hero)] leading-[0.88] text-ink sm:mt-5">
              {stage.titleLines.map((line, i) => (
                <span key={line} className="block overflow-hidden pb-[0.06em]">
                  <span
                    className={`block ${i === stage.italicLine ? 'italic text-cocoa' : ''}`}
                    style={
                      reduce
                        ? undefined
                        : { animation: `rise-in 640ms var(--ease-craft) ${100 + i * 90}ms both` }
                    }
                  >
                    {line}
                  </span>
                </span>
              ))}
            </h1>

            <p
              className="mt-4 line-clamp-2 max-w-[29rem] text-[15px] leading-[1.65] text-ink-soft md:mt-5 md:line-clamp-none md:text-[16px]"
              style={reduce ? undefined : { animation: 'rise-in 620ms var(--ease-craft) 300ms both' }}
            >
              {stage.body}
            </p>

            <div
              className="mt-6 flex flex-wrap items-center gap-2.5"
              style={reduce ? undefined : { animation: 'rise-in 620ms var(--ease-craft) 380ms both' }}
            >
              <button
                type="button"
                onClick={() => add(product.id, { open: true })}
                className="btn btn-primary"
              >
                {HERO.primaryCta}
                <ArrowUpRight className="h-4 w-4" strokeWidth={1.8} />
              </button>
              <a href="#menu" className="btn btn-ghost">
                {HERO.secondaryCta}
              </a>
            </div>

            <div
              className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-2 text-[12.5px] text-ink-soft"
              style={reduce ? undefined : { animation: 'rise-in 620ms var(--ease-craft) 450ms both' }}
            >
              <span className="tnum rounded-full border border-line px-2.5 py-1 text-[11px] font-medium tracking-wide text-ink">
                {product.portion}
              </span>
              <span className="tnum font-medium text-ink">{formatGHS(product.price)}</span>
            </div>
            <p className="mt-2 hidden text-[11.5px] leading-relaxed text-ink-soft/85 md:block">
              {HERO.priceNote}
            </p>
          </motion.div>

          {/* ── Cake arrival stage ─────────────────────────────────── */}
          <div className="relative order-1 md:order-2 md:col-span-6">
            <div className="relative mx-auto w-full max-w-[240px] sm:max-w-[420px] md:max-w-none">
              <div className="relative flex min-h-[180px] items-end justify-center pb-6 sm:min-h-[320px] sm:pb-12 md:min-h-[400px]">
                {/* Cake stand / holder */}
                <motion.div
                  aria-hidden
                  style={{ opacity: standOpacity, scaleX: standScaleX }}
                  className="absolute bottom-3 left-1/2 w-[76%] origin-bottom -translate-x-1/2"
                >
                  <div className="mx-auto h-[10px] w-full rounded-[50%] bg-gradient-to-r from-transparent via-brass/80 to-transparent" />
                  <div className="mx-auto -mt-1 h-14 w-[11%] rounded-b-[45%] bg-gradient-to-b from-brass/70 to-caramel/60" />
                  <div className="mx-auto h-[9px] w-[38%] rounded-[50%] bg-gradient-to-r from-transparent via-caramel/50 to-transparent" />
                </motion.div>

                {/* Contact shadow */}
                <motion.span
                  aria-hidden
                  style={{ scaleX: shadowScaleX, opacity: shadowOpacity }}
                  className="absolute bottom-8 h-3 w-[50%] rounded-[50%] bg-ink/30 blur-md"
                />

                {/* The whole cake, edges feathered into the cream canvas */}
                <motion.img
                  src={stage.image.url}
                  alt={stage.image.alt}
                  width={900}
                  height={675}
                  style={{
                    x: cakeX,
                    y: cakeY,
                    rotate: cakeRotate,
                    scale: cakeScale,
                    opacity: cakeOpacity,
                    maskImage: cakeMask,
                    WebkitMaskImage: cakeMask,
                  }}
                  className="relative z-10 w-full max-w-[420px] object-contain drop-shadow-[0_28px_30px_rgba(43,27,20,0.22)] md:max-w-[520px]"
                />
              </div>

              <div className="relative z-20 mt-1 flex items-center justify-between gap-3 border-t border-line/70 pt-3">
                <div className="min-w-0">
                  <p className="type-eyebrow text-[9.5px] text-ink-soft">Signature bake</p>
                  <p className="type-display text-[15px] leading-snug text-ink">{stage.caption}</p>
                </div>
                <p className="hidden shrink-0 text-right text-[11px] leading-snug text-ink-soft sm:block">
                  {stage.note}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* ── Top rail ─────────────────────────────────────────────── */}
        <div className="pointer-events-none absolute inset-x-0 top-0 mx-auto max-w-[1400px] px-5 sm:px-8 lg:px-12">
          <div className="flex items-center justify-between gap-4 border-b border-line/70 py-3">
            <div className="flex min-w-0 items-center gap-2.5 text-ink-soft">
              <span className="relative flex h-2 w-2 shrink-0" aria-hidden>
                <span className="absolute inset-0 animate-ping rounded-full bg-caramel/50" />
                <span className="relative h-2 w-2 rounded-full bg-caramel" />
              </span>
              <p className="type-eyebrow truncate text-[9.5px] text-ink-soft sm:text-[10.5px]">
                {BRAND.established}
                <span className="hidden sm:inline"> · {BRAND.tagline}</span>
              </p>
            </div>
            <p className="type-eyebrow shrink-0 text-[9.5px] text-ink-soft">
              {BUSINESS.freeDeliveryZone}
            </p>
          </div>
        </div>

        {/* ── Scroll hint ──────────────────────────────────────────── */}
        <motion.div
          style={{ opacity: hintOpacity }}
          className="pointer-events-none absolute inset-x-0 bottom-3 hidden justify-center md:flex"
        >
          <span className="type-eyebrow flex items-center gap-2 text-[9px] text-ink-soft/70">
            <ArrowDown className="h-3 w-3" strokeWidth={1.6} aria-hidden />
            {HERO.scrollHint}
          </span>
        </motion.div>
      </div>
    </section>
  )
}

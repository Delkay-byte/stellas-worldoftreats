import { useEffect, useRef, useState } from 'react'
import {
  animate,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type MotionStyle,
  type MotionValue,
} from 'framer-motion'
import { ArrowDown, ArrowUpRight } from 'lucide-react'
import { BRAND, HERO, formatGHS, getTreat } from '../data/bakeryData'
import { useStore } from '../store/StoreContext'

/**
 * ACT 1 — the framed editorial showcase (three scroll-linked beats).
 *
 * The photograph lives in one clean architectural frame — a soft arch on
 * desktop, `rounded-[2rem]` on mobile, warm cream border, zero tilt at rest —
 * instead of floating on a vector pedestal.
 *
 * Motion contract
 *  • One scroll progress value drives three beats:
 *      0%–35%   the signature bake scales and settles,
 *      35%–70%  crossfade + glide into the craft & layers beat,
 *      70%–100% crossfade + glide into the festive box & savories beat.
 *  • Only `transform` (translate / scale) and `opacity` are animated — never
 *    layout properties, so nothing reflows while the page scrolls.
 *  • Panels sit 12% taller than the frame, so the parallax glide never exposes
 *    an edge inside the mask.
 *  • `prefers-reduced-motion` → a static hero: stage one only, no sticky stage,
 *    no scroll-linked values attached.
 */

type StageStyle = { opacity: MotionValue<number>; y?: MotionValue<string> }

export function HeroAct() {
  const ref = useRef<HTMLElement | null>(null)
  const reduce = useReducedMotion()
  const { add } = useStore()

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start start', 'end end'],
  })
  const progress = useSpring(scrollYProgress, { stiffness: 150, damping: 32, mass: 0.35 })

  /* ── Auto-advance ─────────────────────────────────────────────────────────
     One shared state: `auto` is merged into `combined` with max(). Scroll
     always wins, so the auto pass can never fight the scroll-driven beats.
     A single timer walks 0 → 0.5 → 0.85 every 5s, stops for good once the
     visitor scrolls, pauses while the tab is hidden, and is skipped entirely
     under prefers-reduced-motion. */
  const auto = useMotionValue(0)
  const combined = useTransform([progress, auto], ([p, a]) =>
    Math.max(p as number, a as number),
  )

  useEffect(() => {
    if (reduce) return
    const targets = [0.5, 0.85]
    let step = 0
    let timer: ReturnType<typeof setTimeout> | undefined
    let controls: ReturnType<typeof animate> | undefined
    let stopped = false
    const stop = () => {
      stopped = true
      if (timer) clearTimeout(timer)
      controls?.stop()
    }
    const tick = () => {
      if (stopped) return
      if (document.hidden) {
        timer = setTimeout(tick, 5000)
        return
      }
      const to = targets[step]
      step += 1
      controls = animate(auto, to, { duration: 1.4, ease: [0.22, 1, 0.36, 1] })
      const next = HERO.stages[(step + 1) % HERO.stages.length]
      if (next) new Image().src = next.image.url // preload the next beat
      if (step < targets.length) timer = setTimeout(tick, 5000)
    }
    timer = setTimeout(tick, 5000)
    const onScroll = () => {
      if (window.scrollY > 24) stop()
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      stop()
      window.removeEventListener('scroll', onScroll)
    }
  }, [reduce, auto])

  /* ── Copy beats ───────────────────────────────────────────────────────── */
  const copy1: StageStyle = {
    opacity: useTransform(combined, [0.24, 0.34], [1, 0]),
    y: useTransform(combined, [0, 0.34], ['0%', '-7%']),
  }
  const copy2: StageStyle = {
    opacity: useTransform(combined, [0.3, 0.4, 0.6, 0.7], [0, 1, 1, 0]),
    y: useTransform(combined, [0.3, 0.4, 0.6, 0.7], ['7%', '0%', '0%', '-7%']),
  }
  const copy3: StageStyle = {
    opacity: useTransform(combined, [0.66, 0.76], [0, 1]),
    y: useTransform(combined, [0.66, 0.76], ['7%', '0%']),
  }

  /* ── Frame beats: crossfade + vertical glide ──────────────────────────── */
  const panel1: StageStyle = {
    opacity: useTransform(combined, [0.28, 0.38], [1, 0]),
    y: useTransform(combined, [0, 0.38], ['0%', '-3.5%']),
  }
  const panel2: StageStyle = {
    opacity: useTransform(combined, [0.3, 0.4, 0.62, 0.72], [0, 1, 1, 0]),
    y: useTransform(combined, [0.3, 0.4, 0.62, 0.72], ['4%', '0%', '0%', '-4%']),
  }
  const panel3: StageStyle = {
    opacity: useTransform(combined, [0.66, 0.76], [0, 1]),
    y: useTransform(combined, [0.66, 0.76], ['4%', '0%']),
  }

  /* ── Depth: the photograph zooms inside its mask ──────────────────────── */
  const zoom1 = useTransform(combined, [0, 0.35], [1, 1.08])
  const zoom2 = useTransform(combined, [0.34, 0.66], [1.1, 1])
  const zoom3 = useTransform(combined, [0.7, 1], [1.1, 1])

  /* ── Beat rail + scroll hint ─────────────────────────────────────────── */
  const segment = [
    useTransform(combined, [0, 0.34], [1, 0.28]),
    useTransform(combined, [0.3, 0.4, 0.6, 0.7], [0.28, 1, 1, 0.28]),
    useTransform(combined, [0.66, 0.76], [0.28, 1]),
  ]
  const hintOpacity = useTransform(combined, [0.04, 0.18], [1, 0])

  /* Which of the three beats is on screen (drives the 01 / 03 counter). */
  const [beatIndex, setBeatIndex] = useState(0)
  useMotionValueEvent(combined, 'change', (value) => {
    const next = value < 0.35 ? 0 : value < 0.7 ? 1 : 2
    setBeatIndex((prev) => (prev === next ? prev : next))
  })

  const copyBeats: StageStyle[] = [copy1, copy2, copy3]
  const panelBeats: StageStyle[] = [panel1, panel2, panel3]
  const zooms: MotionValue<number>[] = [zoom1, zoom2, zoom3]

  const product = getTreat('chocolate-truffle')
  if (!product) return null

  const stages = reduce ? HERO.stages.slice(0, 1) : HERO.stages
  /** Static opacity under reduced motion; opacity + glide otherwise. */
  const beat = (value: StageStyle | number): MotionStyle => {
    if (typeof value === 'number') return { opacity: value }
    if (reduce) return { opacity: 1 }
    return { opacity: value.opacity, y: value.y }
  }

  return (
    <section
      id="home"
      ref={ref}
      aria-label="Fresh from the oven"
      className="relative isolate overflow-x-clip bg-canvas"
    >
      <div className={`relative overflow-x-clip ${reduce ? '' : 'min-h-[300svh] md:min-h-[340svh]'}`}>
        <div
          className={`overflow-x-clip ${
            reduce
              ? 'relative min-h-[calc(100svh-56px)] md:min-h-[calc(100svh-68px)]'
              : 'sticky top-14 h-[calc(100svh-56px)] md:top-[68px] md:h-[calc(100svh-68px)]'
          }`}
        >
          {/* ── Content ─────────────────────────────────────────────────── */}
          <div className="relative mx-auto flex h-full max-w-[1400px] flex-col px-5 pb-20 pt-14 sm:px-8 sm:pb-24 md:grid md:grid-cols-12 md:gap-8 md:pb-16 md:pt-24 lg:px-12">
            {/* ── Copy column ─────────────────────────────────────────── */}
            <div className="md:col-span-6 md:self-center lg:col-span-5">
              <p className="type-eyebrow flex items-center gap-3 text-cocoa">
                <span className="h-px w-8 bg-cocoa/50" aria-hidden />
                {HERO.eyebrow}
              </p>

              {/* Beat rail */}
              <div className="mt-3.5 flex items-center gap-1.5" aria-hidden>
                {HERO.stages.map((stage, i) => (
                  <motion.span
                    key={stage.id}
                    className="h-[3px] w-8 rounded-full bg-cocoa"
                    style={beat(reduce ? (i === 0 ? 1 : 0.28) : { opacity: segment[i] })}
                  />
                ))}
                <span className="type-eyebrow tnum ml-2 text-[9px] text-ink-soft/70">
                  0{beatIndex + 1} / 0{HERO.stages.length}
                </span>
              </div>

              <div className="relative mt-4 h-[14rem] sm:h-[13rem] md:h-[17rem] lg:h-[19rem]">
                {stages.map((stage, i) => (
                  <motion.div
                    key={stage.id}
                    className="absolute inset-x-0 top-0"
                    style={beat(reduce ? 1 : copyBeats[i])}
                  >
                    <p className="type-eyebrow text-caramel">{stage.eyebrow}</p>
                    {i === 0 ? (
                      <h1 className="type-display mt-2.5 text-[clamp(2.1rem,5vw,4.6rem)] leading-[0.92] text-ink">
                        {stage.titleLines.map((line, j) => (
                          <span key={line} className={`block ${j === stage.italicLine ? 'italic text-cocoa' : ''}`}>
                            {line}
                          </span>
                        ))}
                      </h1>
                    ) : (
                      <h2 className="type-display mt-2.5 text-[clamp(2.1rem,5vw,4.6rem)] leading-[0.92] text-ink">
                        {stage.titleLines.map((line, j) => (
                          <span key={line} className={`block ${j === stage.italicLine ? 'italic text-cocoa' : ''}`}>
                            {line}
                          </span>
                        ))}
                      </h2>
                    )}
                    <p className="mt-3.5 line-clamp-3 max-w-[30rem] text-[14.5px] leading-[1.62] text-ink-soft md:line-clamp-none md:text-[15.5px]">
                      {stage.body}
                    </p>

                    {i === 0 && (
                      <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-2 text-[12.5px] text-ink-soft">
                        <span className="tnum rounded-full border border-line px-2.5 py-1 text-[11px] font-medium tracking-wide text-ink">
                          {product.portion}
                        </span>
                        <span className="tnum font-medium text-ink">{formatGHS(product.price)}</span>
                      </div>
                    )}
                  </motion.div>
                ))}
              </div>

              {/* ── Actions ──────────────────────────────────────────────── */}
              <div
                className="mt-6 flex flex-wrap items-center gap-2.5"
                style={reduce ? undefined : { animation: 'rise-in 640ms var(--ease-craft) 160ms both' }}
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

              <p
                className="mt-5 hidden text-[11.5px] leading-relaxed text-ink-soft/85 md:block"
                style={reduce ? undefined : { animation: 'rise-in 640ms var(--ease-craft) 240ms both' }}
              >
                {HERO.priceNote}
              </p>
            </div>

            {/* ── Editorial frame ──────────────────────────────────────── */}
            <div className="relative min-h-[170px] flex-1 md:col-span-6 md:h-full lg:col-span-7">
              <motion.div
                initial={reduce ? false : { opacity: 0, y: 20, scale: 0.985 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                className="absolute inset-0 overflow-hidden rounded-[2rem] border-[3px] border-cream bg-shell-deep shadow-[0_0_0_1px_rgba(228,217,203,0.9),0_36px_70px_-42px_rgba(43,27,20,0.55)] md:rounded-t-[10rem] md:rounded-b-[2rem]"
              >
                {stages.map((stage, i) => (
                  <motion.div
                    key={stage.id}
                    className="absolute inset-x-0 -bottom-[6%] -top-[6%]"
                    style={beat(reduce ? 1 : panelBeats[i])}
                  >
                    <motion.img
                      src={stage.image.url}
                      alt={stage.image.alt}
                      width={1600}
                      height={1200}
                      loading={i === 0 ? 'eager' : 'lazy'}
                      decoding="async"
                      style={reduce ? undefined : { scale: zooms[i] }}
                      className="h-full w-full object-cover object-center"
                    />

                    {stage.inset && (
                      <div className="absolute bottom-[8%] left-[4%] h-20 w-20 overflow-hidden rounded-2xl border-2 border-cream shadow-[0_18px_40px_-18px_rgba(43,27,20,0.85)] sm:h-28 sm:w-28 md:h-36 md:w-36">
                        <img
                          src={stage.inset.url}
                          alt={stage.inset.alt}
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full object-cover"
                        />
                      </div>
                    )}

                    <div className="absolute bottom-[7%] right-[4%] max-w-[58%] rounded-full border border-ink/10 bg-cream/92 px-3 py-1.5 backdrop-blur-md">
                      <p className="truncate text-[10px] font-semibold uppercase tracking-[0.14em] text-ink sm:text-[10.5px]">
                        {stage.caption}
                      </p>
                      <p className="hidden truncate text-[10.5px] text-ink-soft sm:block">{stage.note}</p>
                    </div>
                  </motion.div>
                ))}
              </motion.div>
            </div>
          </div>

          {/* ── Top rail ───────────────────────────────────────────────── */}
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
            </div>
          </div>

          {/* ── Scroll hint ──────────────────────────────────────────────── */}
          <motion.div
            style={reduce ? undefined : { opacity: hintOpacity }}
            className="pointer-events-none absolute inset-x-0 bottom-6 hidden justify-center md:flex"
          >
            <span className="type-eyebrow flex items-center gap-2 text-[9px] text-ink-soft/70">
              <ArrowDown className="h-3 w-3" strokeWidth={1.6} aria-hidden />
              {HERO.scrollHint}
            </span>
          </motion.div>
        </div>
      </div>
    </section>
  )
}
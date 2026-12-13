import { ArrowUpRight, Sparkles } from 'lucide-react'
import { TREATS, formatGHS } from '../data/bakeryData'
import PHOTOS from '../assets/photos'
import { useStore } from '../store/StoreContext'

/**
 * Custom & event orders — the dark editorial "spread".
 * A tonal inversion (espresso canvas) separates this conversion moment from
 * the cream catalog without competing with it.
 */
export function EventsSection({ onInquire }: { onInquire: () => void }) {
  const { add } = useStore()
  const custom = TREATS.filter((t) => t.category === 'custom')

  return (
    <section id="events" aria-labelledby="events-heading" className="relative overflow-hidden bg-ink text-cream">
      <div className="grain pointer-events-none absolute inset-0 opacity-60" aria-hidden />
      <div className="relative mx-auto max-w-[1400px] px-5 py-16 sm:px-8 md:py-24 lg:px-12">
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-14">
          <div className="lg:col-span-6">
            <div className="reveal">
              <p className="type-eyebrow flex items-center gap-3 text-brass">
                <span className="h-px w-8 bg-brass/60" aria-hidden />
                Custom &amp; event orders
              </p>
              <h2 id="events-heading" className="type-display mt-4 text-[length:var(--text-display)] leading-[0.94] text-cream">
                <span className="block">Sealed to crack,</span>
                <span className="block italic text-blush">styled to remember.</span>
              </h2>
              <p className="mt-5 max-w-md text-[14.5px] leading-relaxed text-cream/65">
                Bridal tables, birthdays, naming ceremonies, corporate hampers. Send the date, the headcount and a
                mood board — we reply with a proposal, sketch and quote within a day.
              </p>
            </div>

            <ul className="reveal mt-8 divide-y divide-cream/10 border-y border-cream/10">
              {custom.map((t) => (
                <li key={t.id} className="flex items-center justify-between gap-3 py-3.5 sm:gap-4">
                  <img
                    src={t.image}
                    alt={t.alt}
                    loading="lazy"
                    decoding="async"
                    width={160}
                    height={160}
                    className="h-16 w-16 shrink-0 rounded-xl object-cover sm:h-20 sm:w-20"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[14px] font-medium text-cream">{t.name}</p>
                    <p className="mt-0.5 truncate text-[12px] text-cream/50">{t.portion}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <span className="tnum mr-2 text-[12.5px] text-cream/70">
                      {t.price > 0 ? `from ${formatGHS(t.price)}` : 'Quoted'}
                    </span>
                    <button
                      type="button"
                      onClick={() => add(t.id, { open: true, qty: 1 })}
                      aria-label={`Add ${t.name} to your inquiry`}
                      className="grid h-10 w-10 place-items-center rounded-full border border-cream/25 text-cream transition-colors hover:border-cream hover:bg-cream hover:text-ink"
                    >
                      <ArrowUpRight className="h-4 w-4" strokeWidth={1.8} />
                    </button>
                  </div>
                </li>
              ))}
            </ul>

            <div className="reveal mt-8 flex flex-wrap gap-3">
              <button type="button" onClick={onInquire} className="btn bg-cream text-ink hover:bg-blush">
                <Sparkles className="h-4 w-4" strokeWidth={1.7} />
                Start a custom request
              </button>
              <a href="#packs" className="btn border border-cream/25 text-cream hover:bg-cream/10">
                See the boxes
              </a>
            </div>
          </div>

          <div className="relative lg:col-span-6">
            <div className="reveal relative aspect-[4/3.6] overflow-hidden rounded-[1.4rem] rounded-tl-[9rem] md:aspect-[4/3.2]">
              <img
                src={PHOTOS.tieredCake}
                alt="Whole carrot celebration cake finished with cream cheese frosting"
                width={1200}
                height={1500}
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-ink/50 via-transparent to-transparent" aria-hidden />
            </div>
            <div className="reveal absolute -bottom-5 left-4 right-4 rounded-2xl border border-cream/15 bg-ink/85 p-4 backdrop-blur-md sm:left-8 sm:right-auto sm:w-[19rem]">
              <p className="type-eyebrow text-brass">How it works</p>
              <ol className="mt-2 space-y-1.5 text-[12.5px] text-cream/75">
                <li>
                  <span className="tnum mr-1.5 text-cream/40">01</span> Share date, headcount &amp; mood
                </li>
                <li>
                  <span className="tnum mr-1.5 text-cream/40">02</span> Stella sends a proposal &amp; quote
                </li>
                <li>
                  <span className="tnum mr-1.5 text-cream/40">03</span> Tasting, sketch, then the bake
                </li>
              </ol>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

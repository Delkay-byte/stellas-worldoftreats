import { useEffect, useState } from 'react'
import { Plus } from 'lucide-react'
import { cakeVariantId, formatGHS } from '../data/bakeryData'
import { STORE, cakeImage, cakePrice } from '../data/storeConfig'
import { useStore } from '../store/StoreContext'

const sizeLabel = (size: string) => size.replace(' Inch', '"')

/**
 * “Customize” rows in the order sheet dispatch this with a size id
 * (e.g. `10 Inch`) so the builder opens with that size pre-selected.
 */
export const CAKE_SIZE_EVENT = 'stella:select-cake-size'

interface Choice {
  id: string
  label: string
}

/** Accessible pill group used for size, layers and finish. */
function ChoiceGroup({
  legend,
  options,
  value,
  onChange,
}: {
  legend: string
  options: Choice[]
  value: string
  onChange: (id: string) => void
}) {
  return (
    <div>
      <p className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-ink-soft">{legend}</p>
      <div role="radiogroup" aria-label={legend} className="mt-2 flex flex-wrap gap-1.5">
        {options.map((option) => {
          const active = option.id === value
          return (
            <button
              key={option.id}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onChange(option.id)}
              className={`flex h-11 items-center rounded-full border px-3.5 text-[12.5px] font-medium transition-colors duration-200 ${
                active
                  ? 'border-ink bg-ink text-cream'
                  : 'border-line bg-canvas/60 text-ink-soft hover:border-ink/40 hover:text-ink'
              }`}
            >
              {option.label}
            </button>
          )
        })}
      </div>
    </div>
  )
}

/**
 * Live cake configurator: 4 sizes × 3 layer counts × 3 finishes.
 * Every combination is a real orderable line priced from the JSON matrix.
 */
export function CakeBuilder() {
  const { add } = useStore()
  const [size, setSize] = useState(STORE.cakes.sizes[1] ?? STORE.cakes.sizes[0] ?? '')
  const [layer, setLayer] = useState(STORE.cakes.layers[0]?.id ?? '')
  const [finish, setFinish] = useState(STORE.cakes.finishes[0]?.id ?? '')

  /* Pre-select a size when the order sheet asks us to. */
  useEffect(() => {
    const onSelectSize = (event: Event) => {
      const next = (event as CustomEvent<string>).detail
      if (STORE.cakes.sizes.includes(next)) setSize(next)
    }
    window.addEventListener(CAKE_SIZE_EVENT, onSelectSize)
    return () => window.removeEventListener(CAKE_SIZE_EVENT, onSelectSize)
  }, [])

  const price = cakePrice(size, layer, finish)
  const photo = cakeImage(finish)
  const layerLabel = STORE.cakes.layers.find((option) => option.id === layer)?.label ?? layer
  const finishLabel = STORE.cakes.finishes.find((option) => option.id === finish)?.label ?? finish

  return (
    <div
      id="cake-builder"
      role="region"
      aria-labelledby="cake-builder-title"
      className="mt-8 rounded-[1.4rem] border border-line bg-shell/70 p-5 md:mt-8 md:p-7"
    >
      <div className="grid gap-6 md:grid-cols-12 lg:gap-8">
        <div className="md:col-span-8">
          <p className="type-eyebrow text-caramel">Build your cake</p>
          <h3
            id="cake-builder-title"
            className="type-display mt-2 text-[1.9rem] leading-[1.05] text-ink md:text-[2.3rem]"
          >
            Size, layers, finish.{' '}
            <span className="italic text-cocoa">One live price.</span>
          </h3>
          <p className="mt-2 max-w-xl text-[13px] leading-relaxed text-ink-soft">
            Pick the exact cake you want. The price updates from Stella&apos;s price list, and the
            full combination lands in your WhatsApp order.
          </p>

          <div className="mt-5 space-y-4">
            <ChoiceGroup
              legend="Cake size"
              options={STORE.cakes.sizes.map((option) => ({ id: option, label: sizeLabel(option) }))}
              value={size}
              onChange={setSize}
            />
            <ChoiceGroup
              legend="Layer count"
              options={STORE.cakes.layers}
              value={layer}
              onChange={setLayer}
            />
            <ChoiceGroup
              legend="Finish / coating"
              options={STORE.cakes.finishes}
              value={finish}
              onChange={setFinish}
            />
          </div>
        </div>

        <aside className="flex min-w-0 flex-col self-start md:col-span-4">
          <div className="relative aspect-[16/9] overflow-hidden rounded-[1rem] bg-shell-deep md:aspect-[16/10]">
            {photo && (
              <img
                src={photo.url}
                alt={photo.alt}
                width={800}
                height={600}
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover"
              />
            )}
            <span className="absolute bottom-3 left-3 rounded-full bg-canvas/92 px-2.5 py-1 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-ink backdrop-blur">
              {finishLabel}
            </span>
          </div>

          <div className="mt-4">
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-ink-soft">
              Your cake
            </p>
            <p
              aria-live="polite"
              className="type-display tnum mt-1 text-[2.1rem] leading-none text-ink"
            >
              {formatGHS(price)}
            </p>
            <p className="mt-1.5 text-[11.5px] text-ink-soft">
              {size} · {layerLabel} · {finishLabel}
            </p>
          </div>

          <button
            type="button"
            onClick={() => add(cakeVariantId(size, layer, finish), { open: true })}
            aria-label={`Add ${size} ${layerLabel} ${finishLabel} cake to order, ${formatGHS(price)}`}
            className="btn btn-primary mt-4 min-h-12 w-full shrink-0"
          >
            <Plus className="h-4 w-4" strokeWidth={2} />
            Add Cake to Order
          </button>
          <p className="mt-2 text-[11px] leading-relaxed text-ink-soft">
            {STORE.cakes.customNotesPlaceholder}
          </p>
        </aside>
      </div>
    </div>
  )
}

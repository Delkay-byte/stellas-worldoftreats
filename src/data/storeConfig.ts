/**
 * Typed access to the storefront's single JSON source of truth.
 *
 * ▸ Edit prices, promos, delivery rules, socials and photo paths in
 *   `stellas-worldoftreats-data.json` — not in the components.
 */
import raw from './stellas-worldoftreats-data.json'

export interface SocialLink {
  handle: string
  url: string
}

export interface BrandConfig {
  nameTop: string
  nameBottom: string
  tagline: string
  websiteUrl: string
  logoImage: string
  whatsappNumber: string
  phoneDisplay: string
  currency: string
  currencySymbol: string
  socials: {
    instagram: SocialLink
    tiktok: SocialLink
  }
}

export interface DeliveryConfig {
  baseLocation: string
  freeDeliveryZones: string[]
  outsideBaseZonePolicy: string
  pickupAvailable: boolean
  notes: string
}

export interface PromoCampaign {
  enabled: boolean
  badge: string
  title: string
  subtitle: string
  ctaLabel: string
  image: string
  imageAlt: string
}

export interface LocationConfig {
  latitude: number
  longitude: number
  plusCode: string
  area: string
}

export interface CakeLayerOption {
  id: string
  label: string
}

export interface CakeFinishOption {
  id: string
  label: string
  shortLabel: string
}

export interface CakeImage {
  url: string
  alt: string
}

export interface CakeConfig {
  sizes: string[]
  layers: CakeLayerOption[]
  finishes: CakeFinishOption[]
  pricingMatrixGhs: Record<string, Record<string, Record<string, number>>>
  finishImages: Record<string, CakeImage>
  /** "Starting from" showcase row for each size in the order sheet. */
  sizeTiers: { size: string; image: CakeImage }[]
  customNotesPlaceholder: string
}

/** One beat of the scroll-choreographed hero showcase. */
export interface HeroStage {
  id: string
  eyebrow: string
  /** Two display lines; the second renders italic in cocoa. */
  titleLines: string[]
  italicLine: number
  body: string
  caption: string
  note: string
  image: CakeImage
  /** Optional editorial inset card layered over the main frame. */
  inset?: CakeImage
}

export interface HeroConfig {
  eyebrow: string
  primaryCta: string
  secondaryCta: string
  priceNote: string
  scrollHint: string
  stages: HeroStage[]
}

export interface CatalogItem {
  id: string
  name: string
  category: string
  active: boolean
  isPromo: boolean
  promoTag: string
  priceGhs: number
  promoPriceGhs: number | null
  priceMode?: string
  unitLabel: string
  description: string
  includes: string[]
  photoKey?: string
  options?: { label: string; priceDelta: number }[]
  image: CakeImage
}

export interface SeoConfig {
  /** Live origin once the domain is bought. Empty pre-launch: no og:url, no canonical. */
  siteUrl: string
  title: string
  shortTitle: string
  description: string
  shareImage: string
  shareImageAlt: string
  locale: string
  keywords: string
  priceRange: string
  domainActivation: string
}

export interface StoreConfig {
  meta: {
    schemaVersion: string
    lastUpdated: string
    notesForMaintainer: string
  }
  seo: SeoConfig
  brand: BrandConfig
  delivery: DeliveryConfig
  activePromoCampaign: PromoCampaign
  location: LocationConfig
  hero: HeroConfig
  cakes: CakeConfig
  catalogItems: CatalogItem[]
}

/** Fully typed view of the JSON config. */
export const STORE: StoreConfig = raw

/**
 * Resolve a public asset (`/images/x.jpg`, `/favicon.svg`) against Vite's
 * `base`, so the same source works at `/` (Cloudflare) and `/<repo>/`
 * (GitHub Pages). Absolute URLs, `blob:`/`data:image/*` previews pass through;
 * any other `data:` URL is dropped (a `data:text/html` src is an XSS vector).
 */
export const assetUrl = (path: string): string => {
  if (!path) return ''
  if (/^https?:\/\//i.test(path)) return path
  if (/^(blob:|data:image\/)/i.test(path)) return path
  if (/^data:/i.test(path)) return ''
  /* `import.meta.env?.` (not `?.BASE_URL`) keeps plain-Node consumers — unit
     tests, scripts — working: outside Vite the env object itself is undefined,
     and root-relative is the honest default. */
  return `${import.meta.env?.BASE_URL ?? '/'}${path.replace(/^\/+/, '')}`
}

/** Exact live price for a cake combination. Returns 0 for an unknown combination. */
export const cakePrice = (size: string, layer: string, finish: string): number =>
  STORE.cakes.pricingMatrixGhs[size]?.[layer]?.[finish] ?? 0

/**
 * Resolve a finish photo against Vite's `base` at the single data exit, so
 * every consumer (builder, variants, order sheet) gets a deploy-safe URL.
 */
export const cakeImage = (finish: string): CakeImage | undefined => {
  const photo = STORE.cakes.finishImages[finish]
  return photo ? { ...photo, url: assetUrl(photo.url) } : undefined
}

/**
 * "Starting from" showcase rows — same base-resolution rule as `cakeImage`.
 * Raw `/images/…` here would 404 on the GitHub Pages subpath.
 */
export const cakeSizeTiers: { size: string; image: CakeImage }[] = STORE.cakes.sizeTiers.map(
  (tier) => ({ ...tier, image: { ...tier.image, url: assetUrl(tier.image.url) } }),
)

/** Cheapest layer × finish combination for a size — the “starting from” price. */
export const cakeStartingPrice = (size: string): number => {
  const byLayer = STORE.cakes.pricingMatrixGhs[size]
  if (!byLayer) return 0
  const prices = Object.values(byLayer).flatMap((byFinish) => Object.values(byFinish))
  return prices.length ? Math.min(...prices) : 0
}

export const getCatalogItem = (id: string): CatalogItem | undefined =>
  STORE.catalogItems.find((item) => item.id === id)

export const activeCatalogItems = (): CatalogItem[] => STORE.catalogItems.filter((item) => item.active)

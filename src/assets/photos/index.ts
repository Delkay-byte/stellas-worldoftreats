/**
 * PHOTO SLOTS — real, licensed photographs (Unsplash and Pexels).
 * ─────────────────────────────────────────────────────────────────────────────
 * Every photograph is served from `public/images/`, so the JSON catalog
 * (`src/data/stellas-worldoftreats-data.json` → `image.url`) and the code-side
 * fallbacks below point at the same file. Nothing here is AI-generated.
 *
 * ▸ HOW TO SWAP IN STELLA'S REAL BAKES (2 minutes):
 *     1. Drop the photo into `public/images/` (4:3 or square, ≥1200px wide).
 *     2. Point the item's `image.url` in the JSON at `/images/your-file.jpg`
 *        (or update the matching constant below for a code-side slot).
 *     3. Update the `alt` text so screen readers and WhatsApp links describe
 *        the real bake — never leave a stale caption on a new photo.
 *
 * Any photo that ships with a visible watermark or brand mark on the product
 * itself must not be used.
 */

/* ── Cakes & slices ─────────────────────────────────────────────────────── */
const chocolateCake = '/images/hero-chocolate-cake.jpg' // unsplash/1578985545062-69928b1d9587
const vanillaBerryCake = '/images/berry-cream-cake.jpg' // pexels photo 7966511
const carrotCake = '/images/carrot-cake-layers.jpg' // pexels photo 5594508
const orangeEntremet = '/images/orange-entremet.jpg' // unsplash/1621303837174-89787a7d4729
const sprinkleCake = '/images/funfetti-rainbow-cake.jpg' // pexels photo 11753327
const berryCelebrationCake = '/images/hero-celebration-cake.jpg' // unsplash/1535141192574-5d4897c12636
const sliceBox = '/images/pexels-slice-box.jpg' // Pexels photo 3298637
const giftSliceBox = '/images/slice-box.jpg' // boxed assorted slices + brownies
const chocolateSlice = '/images/choc-slice-drizzle.jpg' // Pexels photo 24247232
const berryCreamSlice = '/images/berry-cream-slice.jpg' // Pexels photo 96431
const tieredCake = '/images/modern-celebration-cake.jpg' // pexels photo 5121948 — replaces watermarked unsplash/1519225421980
const modernCelebrationCake = '/images/modern-celebration-cake.jpg' // pexels photo 5121948

/* ── Cupcakes ───────────────────────────────────────────────────────────── */
const strawberryCupcakes = '/images/hero-strawberry-cupcakes.jpg' // unsplash/1486427944299-d1955d23e34d
const vanillaCupcakes = '/images/vanilla-cupcakes.jpg' // unsplash/1563729784474-d77dbb933a9e
const berryCupcake = '/images/berry-cupcake.jpg' // unsplash/1519869325930-281384150729
const cupcakeTray = '/images/cupcake-tray.jpg' // pexels photo 11128671

/* ── Small chops ────────────────────────────────────────────────────────── */
const fingerFoodPlatter = '/images/hero-finger-food.jpg' // unsplash/s1oeDawprxI
const friedPlatter = '/images/fried-platter-1.jpg' // Pexels 3993187
const samosa = '/images/hero-samosa.jpg' // unsplash/1601050690597-df0568f70950
const samosaBites = '/images/samosa-bites.jpg' // unsplash/1600628421055-4d30de868b8f
const chickenSkewers = '/images/pexels-chicken-skewers.jpg' // Pexels photo 106343
const puffPuff = '/images/pexels-puff-puff.jpg' // Pexels photo 461198
const miniCakes = '/images/pexels-mini-cakes.jpg' // Pexels photo 3992206
const dessertCups = '/images/pexels-dessert-cups.jpg' // Pexels photo 1126359

/* ── Savories ───────────────────────────────────────────────────────────── */
const croissants = '/images/croissants.jpg' // unsplash/1555507036-ab1f4038808a
const pastryBox = '/images/pexels-pastry-box.jpg' // Pexels photo 2067396
const breadAssortment = '/images/pexels-bread-assortment.jpg' // Pexels photo 1359326
const hamperBakes = '/images/pexels-hamper-bakes.jpg' // Pexels photo 8477533

/* ── Custom / events ────────────────────────────────────────────────────── */
const dessertTable = '/images/pexels-dessert-table.jpg' // Pexels photo 5420705
const handsOnDough = '/images/hands-dough.jpg' // unsplash/2uiZDQYTHBM

import { assetUrl } from '../../data/storeConfig'

const PHOTOS = {
  chocolateCake,
  fingerFoodPlatter,
  friedPlatter,
  vanillaBerryCake,
  carrotCake,
  orangeEntremet,
  strawberryCupcakes,
  berryCelebrationCake,
  sprinkleCake,
  vanillaCupcakes,
  sliceBox,
  giftSliceBox,
  chocolateSlice,
  berryCreamSlice,
  berryCupcake,
  cupcakeTray,
  samosaBites,
  samosa,
  chickenSkewers,
  puffPuff,
  miniCakes,
  dessertCups,
  croissants,
  pastryBox,
  breadAssortment,
  hamperBakes,
  tieredCake,
  modernCelebrationCake,
  dessertTable,
  handsOnDough,
} as const

/* Resolve every slot against Vite's `base` exactly once, so a GitHub Pages
   subpath (`/<repo>/images/…`) and a Cloudflare root (`/images/…`) both work. */
const RESOLVED = Object.fromEntries(
  Object.entries(PHOTOS).map(([key, path]) => [key, assetUrl(path)]),
) as Record<keyof typeof PHOTOS, string>

export default RESOLVED
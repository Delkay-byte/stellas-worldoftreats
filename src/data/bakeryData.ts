/**
 * ─────────────────────────────────────────────────────────────────────────────
 *  STELLA'S WORLDOFTREATS · SINGLE SOURCE OF TRUTH
 * ─────────────────────────────────────────────────────────────────────────────
 *  Everything a monthly menu or promo update touches lives in this file:
 *    • Brand + contact details ................ BRAND
 *    • Store settings + Christmas promo ....... BUSINESS / PROMO
 *    • Menu categories & items ................ CATEGORIES / TREATS
 *    • Assortment boxes & packs (Act 4) ....... PACKS
 *    • Side-by-side comparison (Act 2) ........ COMPARE
 *    • Split / layered reveal (Act 3) ......... SPLIT
 *    • Hero narrative copy (Act 1) ............ HERO
 *    • Business settings ..................... BUSINESS / PROMO (confirm with Stella)
 *
 *  PRODUCT PHOTOGRAPHY (real photos only — no AI-generated imagery)
 *  Photos are licensed Unsplash and Pexels photographs, served locally from
 *  `public/images/` so they stay fast and cannot 404.
 *
 *  ▸ HOW TO SWAP IN STELLA'S REAL BAKES (takes 2 minutes):
 *      1. Drop your photo into `public/images/` (4:3 or square, ≥1200px).
 *      2. Point `image.url` in `stellas-worldoftreats-data.json` (catalog items,
 *         hero stages, cake tiers) at `/images/your-file.jpg`.
 *      3. Keep `alt` descriptive — it feeds screen readers + WhatsApp previews.
 * ─────────────────────────────────────────────────────────────────────────────
 */

// Real licensed photographs (Unsplash and Pexels), stored locally.
import PHOTOS from '../assets/photos'
import {
  FIELD_LIMITS,
  safeUrl,
  sanitizeDate,
  sanitizeField,
  sanitizeText,
  waLink as buildWaLink,
} from '../lib/security'
import { STORE, activeCatalogItems, assetUrl, cakeImage, cakePrice } from './storeConfig'

/** Re-exported so components import asset resolution from one place. */
export { assetUrl }

/* ════════════════════════════════════════════════════════════════════════════
   1 · TYPES
   ════════════════════════════════════════════════════════════════════════════ */

export type CategoryId = 'cakes' | 'cupcakes' | 'christmas' | 'small-chops' | 'savories' | 'custom'

export interface Category {
  id: CategoryId
  /** Tab label */
  label: string
  /** One-line intro used on the catalog header */
  blurb: string
}

export type PriceMode = 'fixed' | 'from'

export interface Treat {
  id: string
  kind: 'treat'
  name: string
  category: CategoryId
  /** Numeric price in GHS — the ONLY place price maths reads from */
  price: number
  /** Optional pre-promo price, shown struck through */
  wasPrice?: number
  priceMode: PriceMode
  /** Portion / pack note, e.g. "6-inch round · serves 6–8" */
  portion: string
  description: string
  /** Display slot for a real photo of Stella's bake */
  image: string
  alt: string
  /** Image source note — provenance only */
  photoCredit?: string
  /** Small badge, e.g. "Bestseller", "Christmas" */
  tag?: string
  /** Marks the item as part of the seasonal promo */
  promo?: boolean
  /** What's inside a boxed item (shown in the order drawer) */
  includes?: string[]
  /** Optional add-ons offered in the order drawer */
  options?: { label: string; priceDelta: number }[]
}

export interface Pack {
  id: string
  kind: 'pack'
  name: string
  /** One-line positioning, e.g. "For the office, the family, the whole table" */
  tagline: string
  price: number
  wasPrice?: number
  priceMode: PriceMode
  portion: string
  description: string
  /** What's inside, one line each */
  includes: string[]
  image: string
  alt: string
  photoCredit?: string
  tag?: string
  promo?: boolean
  /** Highlighted as the recommended middle option */
  featured?: boolean
}

/** Anything that can sit in the basket */
export type Orderable = Treat | Pack

export type InquiryKind = 'order' | 'inquiry'

/* ════════════════════════════════════════════════════════════════════════════
   2 · BRAND & CONTACT
   ════════════════════════════════════════════════════════════════════════════ */

export const BRAND = {
  name: STORE.brand.nameTop,
  sub: STORE.brand.nameBottom,
  tagline: STORE.brand.tagline,
  /** Validated public site URL (https only); empty string if the JSON value
   *  fails the scheme/host check, so it can never become a `javascript:` href
   *  or an image/QR source. */
  websiteUrl: (() => {
    const value = STORE.brand.websiteUrl.trim()
    return /^https:\/\/[a-z0-9.-]+/i.test(value) ? value : ''
  })(),
  established: 'Baked fresh for your celebrations',
  /** Circular brand logo, served from /public */
  logo: assetUrl(STORE.brand.logoImage),
  /** Human-readable number */
  phoneDisplay: STORE.brand.phoneDisplay,
  /** E.164 digits — used for tel: and wa.me links */
  phoneE164: STORE.brand.whatsappNumber,
  telHref: `tel:+${STORE.brand.whatsappNumber}`,
  whatsappNumber: STORE.brand.whatsappNumber,
  socials: STORE.brand.socials,
} as const

/* ════════════════════════════════════════════════════════════════════════════
   3 · STORE SETTINGS + CHRISTMAS PROMO
   ════════════════════════════════════════════════════════════════════════════ */

/** Delivery rules, straight from the JSON config. */
export const DELIVERY = STORE.delivery
export const LOCATION = STORE.location

/** Store settings Stella can confirm or replace at any time. */
export const BUSINESS = {
  /** Flat delivery fee added to the summary. 0 = "quoted on WhatsApp". */
  deliveryFee: 0,
  deliveryNote: DELIVERY.outsideBaseZonePolicy,
  freeDeliveryZone: DELIVERY.baseLocation,
  pickupNote: `Pickup is from our kitchen in ${DELIVERY.baseLocation}${DELIVERY.pickupAvailable ? ' (pickup available)' : ''} — exact address shared on confirmation.`,
  hours: [
    { days: 'Bakes', time: 'Made fresh to order' },
  ],
  /** Areas we serve. Free delivery only inside Community 22. */
  areas: [DELIVERY.baseLocation, 'Tema', 'Greater Accra (delivery fee by location)'],
  /** Lead times by order size — confirm with Stella. */
  turnaround: [
    { size: 'Small chops & savories', lead: '48 hours' },
    { size: 'Signature cakes', lead: '3 days' },
    { size: 'Celebration & event bakes', lead: '7+ days' },
  ],
} as const

/**
 * Seasonal promo banner + pack discounts, driven by `activePromoCampaign`.
 * ▸ Flip `enabled` to false in the JSON to hide every promo tag and rail.
 */
export const PROMO = {
  active: STORE.activePromoCampaign.enabled,
  label: STORE.activePromoCampaign.badge,
  headline: STORE.activePromoCampaign.title,
  blurb: STORE.activePromoCampaign.subtitle,
  perk: `Free delivery within ${DELIVERY.baseLocation.split(',')[0]}.`,
  ctaLabel: STORE.activePromoCampaign.ctaLabel,
  image: assetUrl(STORE.activePromoCampaign.image),
  imageAlt: STORE.activePromoCampaign.imageAlt,
} as const

/* ════════════════════════════════════════════════════════════════════════════
   4 · NARRATIVE COPY (the five acts)
   ════════════════════════════════════════════════════════════════════════════ */

/**
 * Act 1 — hero entry: three scroll-choreographed editorial stages.
 *
 * Stage images are resolved through `assetUrl` here, at the single export
 * point: the JSON stores root-relative paths (`/images/hero-….jpg`) and the
 * components render `stage.image.url` verbatim. Missing this on a GitHub Pages
 * subpath means every hero photo 404s.
 */
export const HERO = {
  ...STORE.hero,
  stages: STORE.hero.stages.map((stage) => ({
    ...stage,
    image: { ...stage.image, url: assetUrl(stage.image.url) },
    ...('inset' in stage && stage.inset
      ? { inset: { ...stage.inset, url: assetUrl((stage.inset as { url: string }).url) } }
      : {}),
  })),
}

/** Act 2 — two bakery options side by side. */
export interface CompareSide {
  id: string
  kicker: string
  name: string
  price: number
  image: string
  alt: string
  notes: { label: string; value: string }[]
  /** Drawer item this side adds */
  treatId: string
}

export const COMPARE = {
  eyebrow: 'Which one is yours',
  titleLines: ['Two cakes.', 'Two moods.'] as [string, string],
  blurb:
    'Scroll and compare the two house styles. Both are baked from the same base recipe — the difference is texture, richness and the occasion they suit.',
  sides: [
    {
      id: 'classic-cocoa',
      kicker: 'Deep & dense',
      name: 'Classic Cocoa',
      price: 350,
      image: PHOTOS.chocolateSlice,
      alt: 'Slice of chocolate layer cake finished with chocolate drizzle',
      notes: [
        { label: 'Texture', value: 'Dense, fudgy crumb' },
        { label: 'Richness', value: 'Dark 70% cocoa' },
        { label: 'Best for', value: 'Birthdays, gifting' },
      ],
      treatId: 'chocolate-truffle',
    },
    {
      id: 'cream-berry',
      kicker: 'Light & floral',
      name: 'Cream & Berry',
      price: 380,
      image: PHOTOS.berryCreamSlice,
      alt: 'Slice of sponge cake layered with cream and fresh strawberries',
      notes: [
        { label: 'Texture', value: 'Soft vanilla sponge' },
        { label: 'Richness', value: 'Mascarpone & cream' },
        { label: 'Best for', value: 'Weddings, showers' },
      ],
      treatId: 'white-chocolate-cake',
    },
  ] satisfies CompareSide[],
}

/** Act 3 — split / cross-section reveal. */
export const SPLIT = {
  eyebrow: 'The same heart',
  titleLines: ['Two styles.', 'One rich bake.'] as [string, string],
  blurb:
    'Slice either cake and you meet the same base: butter creamed slowly, eggs added one at a time, flour folded by hand. Only the finish changes — cocoa and ganache on one side, cream and berries on the other.',
  quote: '“If I would not serve it at my own table, it does not leave my kitchen.”',
  signature: 'Stella',
  /** Left / right halves that converge */
  left: {
    image: PHOTOS.berryCelebrationCake,
    alt: 'Left half of a blush celebration cake with berries',
    label: 'Cream & berry',
  },
  right: {
    image: PHOTOS.chocolateCake,
    alt: 'Right half of a dark chocolate cake with ganache',
    label: 'Cocoa & ganache',
  },
  seamLabel: 'Hand-layered',
}

/** Act 4 — packs and prices. */
export const PACKS_INTRO = {
  eyebrow: 'Boxes & packs',
  titleLines: ['Pick a box.', 'Fill the table.'] as [string, string],
  blurb:
    'Every box is packed the morning of collection so nothing travels tired. Prices are in Ghana cedis; sizing and delivery are confirmed on WhatsApp.',
}

/* ════════════════════════════════════════════════════════════════════════════
   5 · MENU
   ════════════════════════════════════════════════════════════════════════════ */

export const CATEGORIES: Category[] = [
  { id: 'cakes', label: 'Cakes', blurb: 'Whole cakes, cupcakes and boxed slices for every occasion.' },
  { id: 'cupcakes', label: 'Cupcakes', blurb: 'Boxes of six, twelve and twenty-four, frosted to order.' },
  { id: 'christmas', label: 'Christmas Promos', blurb: 'Holiday cupcake boxes and festive baskets — pre-orders welcome.' },
  { id: 'small-chops', label: 'Small Chops', blurb: 'Crisp, packed and party-ready — fried on the morning of collection.' },
  { id: 'savories', label: 'Savories', blurb: 'Buttery bakes and savoury pastries for breakfast, tea and hampers.' },
  { id: 'custom', label: 'Custom / Event Orders', blurb: 'Wedding tiers, dessert tables and bespoke commissions.' },
]

export const MENU_FILTERS: { id: 'all' | CategoryId; label: string }[] = [
  { id: 'all', label: 'Everything' },
  ...CATEGORIES.map((c) => ({ id: c.id, label: c.label })),
]

/** ▸ EDIT HERE: prices are plain numbers in GHS. */
const HOUSE_TREATS: Treat[] = [
  // ── Cakes ────────────────────────────────────────────────────────────────
  {
    id: 'chocolate-truffle',
    kind: 'treat',
    name: 'Chocolate Truffle Layer Cake',
    category: 'cakes',
    price: 350,
    priceMode: 'fixed',
    portion: '8-inch round · serves 16–20',
    description: 'Dark cocoa sponge, whipped truffle ganache and piped chocolate rosettes. The birthday heavyweight.',
    image: PHOTOS.chocolateCake,
    alt: 'Chocolate truffle layer cake with ganache drip and piped chocolate rosettes',
    photoCredit: 'unsplash/photo-1578985545062-69928b1d9587',
    tag: 'Bestseller',
    options: [
      { label: 'Add “Happy Birthday” gold plaque', priceDelta: 25 },
      { label: 'Extra candle set', priceDelta: 10 },
    ],
  },
  {
    id: 'vanilla-berry',
    kind: 'treat',
    name: 'Vanilla Berry Cake',
    category: 'cakes',
    price: 320,
    priceMode: 'fixed',
    portion: '7-inch round · serves 10–12',
    description: 'Vanilla-bean sponge set with cream cheese, dressed with fresh berries and chocolate shards.',
    image: PHOTOS.vanillaBerryCake,
    alt: 'Vanilla berry layer cake on a cake stand',
    photoCredit: 'unsplash/1557925923-cd4648e211a0',
    tag: 'Most photographed',
  },
  {
    id: 'carrot-walnut',
    kind: 'treat',
    name: 'Spiced Carrot Cake',
    category: 'cakes',
    price: 280,
    priceMode: 'fixed',
    portion: '7-inch round · serves 10–12',
    description: 'Cinnamon-spiced carrot, walnut crunch and a generous ridge of mascarpone frosting.',
    image: PHOTOS.carrotCake,
    alt: 'Spiced carrot cake slice with walnut frosting',
    photoCredit: 'unsplash/u5_cfnwi2CY',
  },
  {
    id: 'orange-entremet',
    kind: 'treat',
    name: 'Tangerine Entremet',
    category: 'cakes',
    price: 420,
    priceMode: 'fixed',
    portion: '6-inch · serves 6–8',
    description: 'Silk-set cream, candied citrus and a mirror glaze finished by hand with gold leaf.',
    image: PHOTOS.orangeEntremet,
    alt: 'Orange mirror-glazed entremet with gold leaf',
    photoCredit: 'unsplash/1542826438-bd32f43d626f',
    tag: 'Made to order',
  },
  {
    id: 'cupcakes-half-dozen',
    kind: 'treat',
    name: 'Meringue Buttercream Cupcakes',
    category: 'cakes',
    price: 120,
    priceMode: 'fixed',
    portion: 'Half dozen · 6 pieces',
    description: 'Vanilla-bean sponge, silky meringue frosting and a berry crown. Great for gifting.',
    image: PHOTOS.strawberryCupcakes,
    alt: 'Cupcakes topped with strawberry meringue swirls',
    photoCredit: 'unsplash/1519869325930-281384150729',
    options: [{ label: 'Boxed with ribbon + note card', priceDelta: 15 }],
  },
  {
    id: 'white-chocolate-cake',
    kind: 'treat',
    name: 'White Chocolate & Berry Cake',
    category: 'cakes',
    price: 380,
    priceMode: 'fixed',
    portion: '8-inch round · serves 16–20',
    description: 'Blush-pink buttercream, seasonal berries and a dusting of edible sparkle.',
    image: PHOTOS.berryCelebrationCake,
    alt: 'White celebration cake with fresh berries',
    photoCredit: 'unsplash/1535141192574-5d4897c12636',
  },
  {
    id: 'funfetti-sprinkle',
    kind: 'treat',
    name: 'Funfetti Sprinkle Cake',
    category: 'cakes',
    price: 230,
    priceMode: 'fixed',
    portion: '6-inch round · serves 8–10',
    description: 'Rainbow-speckled vanilla sponge, vanilla buttercream drip and a colour explosion of sprinkles.',
    image: PHOTOS.sprinkleCake,
    alt: 'Pink funfetti cake with sprinkles',
    photoCredit: 'unsplash/RXFo8ipUZfg',
  },
  {
    id: 'cupcake-box-twelve',
    kind: 'treat',
    name: 'Classic Vanilla Cupcakes',
    category: 'cakes',
    price: 200,
    priceMode: 'fixed',
    portion: 'Dozen · 12 pieces',
    description: 'Butter sponge in pastel wrappers, finished with a single swirl of vanilla buttercream.',
    image: PHOTOS.vanillaCupcakes,
    alt: 'Twelve vanilla cupcakes with pastel frosting',
    photoCredit: 'unsplash/1486427944299-d1955d23e34d',
  },
  {
    id: 'slice-box',
    kind: 'treat',
    name: 'Layered Slice Box',
    category: 'cakes',
    price: 90,
    priceMode: 'fixed',
    portion: '4 assorted slices',
    description: 'Four cake-shop slices — cream, cocoa and sponge — boxed for tea, desks and slow Sundays.',
    image: PHOTOS.sliceBox,
    alt: 'Chocolate cake slices packed in a takeaway box',
    photoCredit: 'Pexels, local licensed photograph',
  },

  // ── Small Chops ──────────────────────────────────────────────────────────
  {
    id: 'party-platter',
    kind: 'treat',
    name: 'The Party Platter',
    category: 'small-chops',
    price: 450,
    priceMode: 'from',
    portion: 'From 25 pieces · serves 8–10',
    description: 'Samosa, spring rolls, peppered gizzard and puff-puff, arranged on a wrap-around platter.',
    image: PHOTOS.fingerFoodPlatter,
    alt: 'Platter of assorted fried small chops and dates',
    photoCredit: 'unsplash/s1oeDawprxI',
    tag: 'Bestseller',
    options: [
      { label: 'Vegetable filling only', priceDelta: 0 },
      { label: 'Add extra peppered chicken (25 pcs)', priceDelta: 120 },
    ],
  },
  {
    id: 'samosa',
    kind: 'treat',
    name: 'Savoury Samosa',
    category: 'small-chops',
    price: 150,
    priceMode: 'fixed',
    portion: '25 pieces',
    description: 'Hand-folded pastry packed with spiced potato and peas. Shipped crisp and warm.',
    image: PHOTOS.samosa,
    alt: 'Crisp savoury samosa with green chili garnish',
    photoCredit: 'unsplash/1601050690597-df0568f70950',
  },
  {
    id: 'peppered-chicken',
    kind: 'treat',
    name: 'Peppered Chicken Skewers',
    category: 'small-chops',
    price: 220,
    priceMode: 'fixed',
    portion: '12 skewers',
    description: 'Charred chicken thighs brushed with suya-style pepper — smoky, juicy and never dry.',
    image: PHOTOS.chickenSkewers,
    alt: 'Grilled chicken skewers arranged on a white plate',
    photoCredit: 'Pexels, local licensed photograph',
    options: [{ label: 'Mild heat', priceDelta: 0 }, { label: 'Extra hot suya dust', priceDelta: 0 }],
  },
  {
    id: 'puff-puff-tray',
    kind: 'treat',
    name: 'Puff-Puff Tray',
    category: 'small-chops',
    price: 120,
    priceMode: 'fixed',
    portion: '40 pieces',
    description: 'Cloud-soft, golden puff-puff rolled to order. The quiet hero of every Ghanaian party.',
    image: PHOTOS.puffPuff,
    alt: 'Golden puff-puff piled in a white bowl',
    photoCredit: 'Pexels, local licensed photograph',
  },
  {
    id: 'mini-cake-box',
    kind: 'treat',
    name: 'Mini Cake Boxes',
    category: 'small-chops',
    price: 260,
    priceMode: 'fixed',
    portion: '12 mini cakes',
    description: 'Twelve bite-sized butter cakes — vanilla, cocoa and red velvet — ideal for dessert tables.',
    image: PHOTOS.miniCakes,
    alt: 'Mini pink sponge cakes topped with buttercream on a dessert stand',
    photoCredit: 'Pexels, local licensed photograph',
  },
  {
    id: 'sweet-favours',
    kind: 'treat',
    name: 'Sweet Table Plates',
    category: 'small-chops',
    price: 300,
    priceMode: 'from',
    portion: 'From 20 portions · 4 styles',
    description: 'Panna cotta, shortcakes and fruit cups plated for dessert tables and office parties.',
    image: PHOTOS.dessertCups,
    alt: 'Pink dessert cups arranged on a serving tray',
    photoCredit: 'Pexels, local licensed photograph',
  },

  // ── Savories ─────────────────────────────────────────────────────────────
  {
    id: 'butter-croissants',
    kind: 'treat',
    name: 'Butter Croissants',
    category: 'savories',
    price: 180,
    priceMode: 'fixed',
    portion: 'Box of 8',
    description: 'Laminated over two days with European butter — shatter-crisp outside, honeycomb inside.',
    image: PHOTOS.croissants,
    alt: 'Golden butter croissants piled on a board',
    photoCredit: 'unsplash/ikkTOvSkdEg',
  },
  {
    id: 'pastry-box',
    kind: 'treat',
    name: 'Pastry Box',
    category: 'savories',
    price: 250,
    priceMode: 'fixed',
    portion: '12 assorted pastries',
    description: 'A mixed dozen — croissants, palmiers, danishes and a few sweet surprises.',
    image: PHOTOS.pastryBox,
    alt: 'Assorted golden pastries arranged on a wooden board',
    photoCredit: 'Pexels, local licensed photograph',
  },
  {
    id: 'savoury-breads',
    kind: 'treat',
    name: 'Savoury Rise Breads',
    category: 'savories',
    price: 160,
    priceMode: 'fixed',
    portion: '6 loaves · mix of 3',
    description: 'Cocoa rye, seeded sourdough and soft milk buns, baked every morning.',
    image: PHOTOS.breadAssortment,
    alt: 'Assorted artisan bread loaves displayed on a table',
    photoCredit: 'Pexels, local licensed photograph',
  },
  {
    id: 'charcuterie-bake',
    kind: 'treat',
    name: 'Hamper Bakes',
    category: 'savories',
    price: 340,
    priceMode: 'from',
    portion: 'From 10 pieces',
    description: 'Savoury tarts, cheese straws and seeded crackers, boxed for gifting and hampers.',
    image: PHOTOS.hamperBakes,
    alt: 'Golden savory pastries arranged on a wooden board',
    photoCredit: 'Pexels, local licensed photograph',
  },

  // ── Custom / Event Orders ────────────────────────────────────────────────
  {
    id: 'wedding-tier',
    kind: 'treat',
    name: 'Wedding & Celebration Tiers',
    category: 'custom',
    price: 1800,
    priceMode: 'from',
    portion: '2–4 tiers · serves 60+',
    description: 'Blush buttercream, fresh florals and a tasting session before we bake. Quoted by design.',
    image: PHOTOS.tieredCake,
    alt: 'Three-tier white wedding cake with greenery and roses',
    photoCredit: 'unsplash/UDRFLKSCY-c',
    tag: 'Made to order',
  },
  {
    id: 'dessert-wall',
    kind: 'treat',
    name: 'Dessert Table & Walls',
    category: 'custom',
    price: 1200,
    priceMode: 'from',
    portion: 'From 80 pieces',
    description: 'A styled table of cakes, cupcakes and cups — backdrop, props and setup included.',
    image: PHOTOS.dessertTable,
    alt: 'Dessert table with macarons, petit fours, and pastries on display',
    photoCredit: 'Pexels, local licensed photograph',
  },
  {
    id: 'logo-cakes',
    kind: 'treat',
    name: 'Corporate & Logo Cakes',
    category: 'custom',
    price: 650,
    priceMode: 'from',
    portion: '8–10 inch · logo printed',
    description: 'Edible-print logos, brand colours and gift notes for launch days and staff milestones.',
    image: PHOTOS.sprinkleCake,
    alt: 'Custom celebration cake finished with sprinkles',
    photoCredit: 'unsplash/RXFo8ipUZfg',
  },
  {
    id: 'bespoke-commission',
    kind: 'treat',
    name: 'Bespoke Commission',
    category: 'custom',
    price: 0,
    priceMode: 'from',
    portion: 'Quoted per brief',
    description: 'Have a design, an inspiration board or just a feeling? Let’s build it from the ground up.',
    image: PHOTOS.berryCupcake,
    alt: 'A single berry-topped cupcake on a stand',
    photoCredit: 'unsplash/coodx5jF2f0',
    tag: 'No price set',
  },
]

/* ── JSON-driven catalog ────────────────────────────────────────────────── */
const CATALOG_PHOTOS: Record<string, string> = {
  chocolateCake: PHOTOS.chocolateCake,
  vanillaBerryCake: PHOTOS.vanillaBerryCake,
  carrotCake: PHOTOS.carrotCake,
  orangeEntremet: PHOTOS.orangeEntremet,
  berryCelebrationCake: PHOTOS.berryCelebrationCake,
  sprinkleCake: PHOTOS.sprinkleCake,
  sliceBox: PHOTOS.sliceBox,
  fingerFoodPlatter: PHOTOS.fingerFoodPlatter,
  samosa: PHOTOS.samosa,
  chickenSkewers: PHOTOS.chickenSkewers,
  puffPuff: PHOTOS.puffPuff,
  miniCakes: PHOTOS.miniCakes,
  dessertCups: PHOTOS.dessertCups,
  croissants: PHOTOS.croissants,
  pastryBox: PHOTOS.pastryBox,
  breadAssortment: PHOTOS.breadAssortment,
  hamperBakes: PHOTOS.hamperBakes,
  tieredCake: PHOTOS.tieredCake,
  dessertTable: PHOTOS.dessertTable,
  berryCupcake: PHOTOS.berryCupcake,
  cupcakeTray: PHOTOS.cupcakeTray,
  handsOnDough: PHOTOS.handsOnDough,
  modernCelebrationCake: PHOTOS.modernCelebrationCake,
}

const CATALOG_CATEGORIES: Record<string, CategoryId> = {
  cakes: 'cakes',
  cupcakes: 'cupcakes',
  'christmas-promo': 'christmas',
  'small-chops': 'small-chops',
  savories: 'savories',
  custom: 'custom',
}

const catalogPriceMode = (priceMode: string | undefined): PriceMode => {
  if (priceMode === undefined || priceMode === 'fixed') return 'fixed'
  if (priceMode === 'from') return 'from'
  throw new Error(`Unknown catalog price mode "${priceMode}"`)
}

const CATALOG_TREATS: Treat[] = activeCatalogItems().map((item) => ({
  id: item.id,
  kind: 'treat',
  name: item.name,
  category: CATALOG_CATEGORIES[item.category] ?? 'custom',
  price: item.promoPriceGhs ?? item.priceGhs,
  wasPrice: item.promoPriceGhs != null ? item.priceGhs : undefined,
  priceMode: catalogPriceMode(item.priceMode),
  portion: item.unitLabel,
  description: item.description,
  image: assetUrl(item.image.url) || CATALOG_PHOTOS[item.photoKey ?? ''] || PHOTOS.berryCupcake,
  alt: item.image.alt,
  tag: item.promoTag || undefined,
  promo: item.isPromo,
  includes: item.includes.length ? item.includes : undefined,
  options: item.options,
}))

/** Catalog ids from the JSON replace older house entries with the same id. */
const CONFIGURED_IDS = new Set(STORE.catalogItems.map((item) => item.id))
/** Retired duplicate cupcake entries now priced by the JSON catalog. */
const RETIRED_IDS = new Set(['cupcake-box-twelve'])

export const TREATS: Treat[] = [
  ...HOUSE_TREATS.filter((treat) => !CONFIGURED_IDS.has(treat.id) && !RETIRED_IDS.has(treat.id)),
  ...CATALOG_TREATS,
]

/* ════════════════════════════════════════════════════════════════════════════
   6 · PACKS (Act 4)
   ════════════════════════════════════════════════════════════════════════════ */

/** ▸ EDIT HERE: box prices in GHS. Set `promo: true` during the Christmas run. */
export const PACKS: Pack[] = [
  {
    id: 'signature-box',
    kind: 'pack',
    name: 'The Signature Box',
    tagline: 'For gifting, thank-yous and small tables',
    price: 320,
    priceMode: 'fixed',
    portion: 'Serves 6–8',
    description: 'A taster of the cake shop: four cake slices, a half-dozen cupcakes and a tray of puff-puff.',
    includes: ['4 assorted cake slices', '6 vanilla cupcakes', '12 puff-puff', 'Ribbon + note card'],
    image: PHOTOS.giftSliceBox,
    alt: 'Chocolate cake slices packed in a takeaway box',
    photoCredit: 'Pexels, local licensed photograph',
  },
  {
    id: 'celebration-box',
    kind: 'pack',
    name: 'The Celebration Box',
    tagline: 'For birthdays, naming ceremonies and the whole family',
    price: 680,
    wasPrice: 780,
    priceMode: 'fixed',
    portion: 'Serves 16–20',
    description: 'Our most-ordered box. One whole celebration cake, a dozen cupcakes and small chops on the side.',
    includes: [
      '1 × 7-inch celebration cake',
      '12 cupcakes',
      '25 mixed small chops',
      'Candles, ribbon + note card',
    ],
    image: PHOTOS.berryCelebrationCake,
    alt: 'White celebration cake with berries and buttercream',
    photoCredit: 'unsplash/1535141192574-5d4897c12636',
    tag: 'Christmas',
    promo: true,
    featured: true,
  },
  {
    id: 'party-box',
    kind: 'pack',
    name: 'The Party Chops Box',
    tagline: 'For offices, watch parties and last-minute hosting',
    price: 450,
    priceMode: 'fixed',
    portion: 'Serves 10–12',
    description: 'Everything fried fresh that morning — samosa, spring rolls, peppered chicken and puff-puff.',
    includes: [
      '25 samosa',
      '20 spring rolls',
      '12 peppered chicken skewers',
      '30 puff-puff',
    ],
    image: PHOTOS.friedPlatter,
    alt: 'Platter of assorted fried small chops with dipping sauces',
    photoCredit: 'unsplash/s1oeDawprxI',
    tag: 'Christmas',
    promo: true,
  },
]

/* ── Cake builder variants (size × layers × finish) ─────────────────────── */

export const cakeVariantId = (size: string, layer: string, finish: string): string =>
  `cake-${size.split(' ')[0]}-${layer}-${finish}`

const FINISH_FALLBACK: Record<string, string> = {
  buttercream: PHOTOS.chocolateCake,
  'whipped-cream': PHOTOS.berryCelebrationCake,
  fondant: PHOTOS.tieredCake,
}

/** Every price-matrix combination as an orderable line (kept out of the menu grid). */
export const CAKE_VARIANTS: Treat[] = STORE.cakes.sizes.flatMap((size) =>
  STORE.cakes.layers.flatMap((layer) =>
    STORE.cakes.finishes.map((finish) => {
      const photo = cakeImage(finish.id)
      return {
        id: cakeVariantId(size, layer.id, finish.id),
        kind: 'treat',
        name: `${size.replace(' Inch', '"')} Cake · ${layer.label} · ${finish.label}`,
        category: 'cakes',
        price: cakePrice(size, layer.id, finish.id),
        priceMode: 'fixed',
        portion: `${size} · ${layer.label} · ${finish.label}`,
        description: `Made to order: ${size.toLowerCase()} cake, ${layer.label.toLowerCase()}, finished in ${finish.label.toLowerCase()}. Sponge flavour and message confirmed on WhatsApp.`,
        image: photo?.url || FINISH_FALLBACK[finish.id] || PHOTOS.chocolateCake,
        alt: photo?.alt || `${finish.label} cake`,
        tag: 'Build your cake',
      } satisfies Treat
    }),
  ),
)

/* ════════════════════════════════════════════════════════════════════════════
   7 · INQUIRY FORM OPTIONS
   ════════════════════════════════════════════════════════════════════════════ */

export const INQUIRY_OCCASIONS = [
  'Celebration cake',
  'Small chops / party pack',
  'Christmas box / hamper',
  'Savory bake box',
  'Wedding / event order',
  'Dessert table',
  'Corporate gifting',
  'Something else',
]

export const INQUIRY_BUDGETS = [
  'Under GHS 300',
  'GHS 300 – 600',
  'GHS 600 – 1,200',
  'GHS 1,200 – 2,500',
  'GHS 2,500+',
  'Not sure yet',
]

export const INQUIRY_SERVICES = ['Pickup', 'Delivery', 'Catering / setup', 'Not decided']

/* ════════════════════════════════════════════════════════════════════════════
   8 · NAV
   ════════════════════════════════════════════════════════════════════════════ */

export const NAV_LINKS = [
  { label: 'Menu', href: '#menu' },
  { label: 'Boxes', href: '#packs' },
  { label: 'Event orders', href: '#events' },
  { label: 'Inquire', href: '#inquire' },
]

/* ════════════════════════════════════════════════════════════════════════════
   9 · HELPERS
   ════════════════════════════════════════════════════════════════════════════ */

/** GHS 350 / GHS 1,200 — tabular, no decimals unless present. */
export const formatGHS = (amount: number): string =>
  `${STORE.brand.currency} ${amount.toLocaleString('en-GH', { maximumFractionDigits: 0 })}`

export const priceLabel = (item: Pick<Orderable, 'price' | 'priceMode'>): string => {
  if (item.price === 0) return 'Quoted per brief'
  return item.priceMode === 'from' ? `from ${formatGHS(item.price)}` : formatGHS(item.price)
}

export const getTreat = (id: string): Treat | undefined => TREATS.find((t) => t.id === id)

export const getPack = (id: string): Pack | undefined => PACKS.find((p) => p.id === id)

/** Resolve any basket line — a menu item, an assortment box or a built cake. */
export const getOrderable = (id: string): Orderable | undefined =>
  getTreat(id) ?? getPack(id) ?? CAKE_VARIANTS.find((cake) => cake.id === id)

export const getCategoryLabel = (id: CategoryId): string =>
  CATEGORIES.find((c) => c.id === id)?.label ?? id

/**
 * Build a clean wa.me URL with encoded, pre-filled text.
 *
 * SECURITY: the number comes from the JSON config (E.164 digits) and the text
 * is sanitised + length-capped + `encodeURIComponent`-ed by `lib/security`, so
 * customer input can never inject extra URL parameters or exceed the URL cap.
 * Returns `undefined` when the resultant link fails the scheme/host allow-list,
 * so a caller can disable the action instead of rendering an unsafe href.
 */
export const waLink = (message: string): string | undefined => {
  let href: string
  try {
    href = buildWaLink(BRAND.whatsappNumber, message, FIELD_LIMITS.message)
  } catch {
    return undefined
  }
  return safeUrl(href).ok ? href : undefined
}

/**
 * Validated `tel:` href (canonicalised to what the browser dials), or
 * `undefined` if the configured number is not a well-formed telephone URL.
 */
/** Copy of Vite's `base` ("/" locally & on Cloudflare, "/<repo>/" on GitHub Pages). */
export const BASE = import.meta.env?.BASE_URL ?? '/'

export const validTel = (raw: unknown): string | undefined => {
  const result = safeUrl(raw)
  return result.ok ? result.href : undefined
}

/**
 * Home URL that survives a subpath deploy. Use instead of `href="/"`, which on
 * GitHub Pages would jump out of `/<repo>/` to the user-site root.
 * `new URL('.', base)` → `/` on Cloudflare, `/<repo>/` on GitHub Pages.
 */
export const homeUrl = (): string => {
  if (typeof window === 'undefined') return '/'
  try {
    return new URL('.', `${window.location.origin}${import.meta.env.BASE_URL}`).pathname
  } catch {
    return '/'
  }
}

/* ── Message builders ───────────────────────────────────────────────────── */

export interface OrderLine {
  treatId: string
  qty: number
  /** Chosen add-on labels */
  options?: string[]
  /** Per-line note (flavour, message on cake, etc.) */
  note?: string
}

export interface OrderDetails {
  kind: InquiryKind
  name?: string
  area?: string
  date?: string
  notes?: string
}

export interface OrderSummary {
  /** Priced subtotal, exactly as the website order summary shows it. */
  subtotal: number
  /** Promo saving already reflected in the prices. */
  saved?: number
  /** Delivery charge, only when the site has calculated one. */
  deliveryFee?: number
  /** Final estimated total shown on the website. */
  total?: number
}

/** Salutation used in customer-facing WhatsApp messages. */
const ORDER_GREETING_NAME = "Stella's World of Treats"

/** Cake variants carry size · layers · finish in `portion`; label each part. */
function cakeDetailLines(id: string, portion: string): string[] {
  if (!id.startsWith('cake-')) return []
  const [size, layers, finish] = portion.split(' · ')
  return [
    size ? `   Size: ${size}` : '',
    layers ? `   Layers: ${layers}` : '',
    finish ? `   Finish: ${finish}` : '',
  ].filter(Boolean)
}

export function buildOrderMessage(
  rawLines: OrderLine[],
  rawDetails: OrderDetails,
  summary?: OrderSummary,
): string {
  /* Customer-entered values are normalised here, not at the input, so every
     caller (and any future one) gets the same guarantees. */
  const details = {
    ...rawDetails,
    name: sanitizeField('name', rawDetails.name),
    area: sanitizeField('area', rawDetails.area),
    notes: sanitizeField('notes', rawDetails.notes),
    date: sanitizeDate(rawDetails.date),
  }
  const lines = rawLines.map((line) => ({
    ...line,
    qty: Number.isFinite(line.qty) ? Math.max(1, Math.min(99, Math.trunc(line.qty))) : 1,
    note: line.note === undefined ? undefined : sanitizeField('lineNote', line.note),
    options: (line.options ?? []).map((label) => sanitizeText(label, 60)).filter(Boolean),
  }))
  const isOrder = details.kind === 'order'
  const blocks: string[] = []
  let computedSubtotal = 0
  let hasQuote = false
  let itemNo = 0

  for (const line of lines) {
    const item = getOrderable(line.treatId)
    if (!item) continue
    const unit =
      item.price +
      (line.options ?? []).reduce((sum, label) => {
        const opt = 'options' in item ? item.options?.find((o) => o.label === label) : undefined
        return sum + (opt?.priceDelta ?? 0)
      }, 0)
    const lineTotal = unit * line.qty
    if (item.price === 0 || item.priceMode === 'from') hasQuote = true
    computedSubtotal += lineTotal
    itemNo += 1
    blocks.push(
      [
        `${itemNo}. ${item.name}`,
        `   Quantity: ${line.qty}`,
        ...cakeDetailLines(item.id, item.portion),
        line.options?.length ? `   Options: ${line.options.join(', ')}` : '',
        line.note ? `   Note: ${line.note}` : '',
        `   Subtotal: ${formatGHS(lineTotal)}`,
      ]
        .filter(Boolean)
        .join('\n'),
    )
  }

  const subtotal = summary?.subtotal ?? computedSubtotal
  const saved = summary?.saved ?? 0
  const deliveryFee = summary?.deliveryFee ?? 0
  const total = summary?.total ?? subtotal + deliveryFee
  const hasItems = blocks.length > 0

  const parts: string[] = [
    `Hello ${ORDER_GREETING_NAME}! 👋`,
    '',
    isOrder
      ? "I'd like to place an order. Please find my order details below."
      : "I'd like to make an inquiry. Please find my details below.",
  ]

  if (hasItems) {
    parts.push('', isOrder ? '🧁 MY ORDER' : '🧁 MY REQUEST', '', blocks.join('\n\n'))
  }

  if (hasItems) {
    parts.push(
      '',
      '💰 ORDER SUMMARY',
      '',
      `Subtotal: ${formatGHS(subtotal)}`,
      saved > 0 ? `Discount: -${formatGHS(saved)}` : '',
      deliveryFee > 0 ? `Delivery: ${formatGHS(deliveryFee)}` : '',
      `Estimated Total: ${formatGHS(total)}`,
      hasQuote ? 'Some items are quoted on sizing or design — please confirm their final price.' : '',
    )
  }

  if (PROMO.active) {
    parts.push(
      '',
      '🎄 PROMOTION',
      '',
      PROMO.label,
      saved > 0
        ? 'The promotion has been applied to the prices above.'
        : "Please confirm the promotion's availability and eligibility for this order.",
    )
  }

  const customer = [details.name ? `Name: ${details.name}` : ''].filter(Boolean)
  if (customer.length) parts.push('', '👤 CUSTOMER DETAILS', '', ...customer)

  const isPickup = /pickup|collection/i.test(details.area ?? '')
  const deliveryLines = [
    details.area ? `${isPickup ? 'Collection point' : 'Delivery location'}: ${details.area}` : '',
    details.date ? `Preferred date: ${details.date}` : '',
  ].filter(Boolean)
  if (deliveryLines.length) {
    parts.push('', isPickup ? '🏪 COLLECTION DETAILS' : '🚚 DELIVERY DETAILS', '', ...deliveryLines)
  }

  if (details.notes) parts.push('', `Notes: ${details.notes}`)

  parts.push(
    '',
    'Kindly confirm product availability, the final order amount and the next steps for completing my order.',
    '',
    'Thank you! 😊',
  )

  return parts
    .filter((l) => l !== null && l !== '')
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

export interface InquiryFormValues {
  name: string
  occasion: string
  date: string
  guests: string
  budget: string
  service: string
  area: string
  details: string
}

export function buildInquiryMessage(raw: InquiryFormValues): string {
  /* Free text is normalised + length-capped; the date is validated; select
     values are re-checked against their allow-lists so a tampered DOM value
     cannot smuggle arbitrary text into the handoff. */
  const v: InquiryFormValues = {
    name: sanitizeField('name', raw.name),
    occasion: INQUIRY_OCCASIONS.includes(raw.occasion) ? raw.occasion : '',
    date: sanitizeDate(raw.date),
    guests: sanitizeField('guests', raw.guests),
    budget: INQUIRY_BUDGETS.includes(raw.budget) ? raw.budget : '',
    service: INQUIRY_SERVICES.includes(raw.service) ? raw.service : '',
    area: sanitizeField('area', raw.area),
    details: sanitizeField('details', raw.details),
  }
  return [
    `Hello Stella’s worldoftreats!`,
    `I have an enquiry about a custom order.`,
    '',
    v.name ? `Name: ${v.name}` : null,
    v.occasion ? `Occasion / item: ${v.occasion}` : null,
    v.date ? `Preferred date: ${v.date}` : null,
    v.guests ? `Estimated guests / pieces: ${v.guests}` : null,
    v.budget ? `Budget: ${v.budget}` : null,
    v.service ? `Pickup or delivery: ${v.service}` : null,
    v.area ? `Area: ${v.area}` : null,
    v.details ? `Details: ${v.details}` : null,
    '',
    PROMO.active ? `(I'd like to check what's available for ${PROMO.label}.)` : '',
    'Kindly share the options, timing and next steps.',
    '',
    'Thank you! 😊',
  ]
    .filter((l) => l !== null && l !== '')
    .join('\n')
}

/** The always-available "just say hello" message used by header/footer CTAs. */
export const QUICK_HELLO_MESSAGE = [
  `Hello Stella’s worldoftreats!`,
  `I’d love to ask about your cakes, small chops and savories.`,
  `Could you share what’s available this week?`,
  `Thank you!`,
].join('\n')

/** Promo-aware hero/CTA message. */
export const ORDER_NOW_MESSAGE = PROMO.active
  ? [
      `Hello Stella’s worldoftreats!`,
      `I'd like to order from the ${PROMO.label} menu.`,
      `Could you share what's still available?`,
      `Thank you!`,
    ].join('\n')
  : QUICK_HELLO_MESSAGE


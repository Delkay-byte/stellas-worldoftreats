import { useEffect } from 'react'
import { STORE } from '../data/storeConfig'
/**
 * Technical SEO head + local structured data.
 *
 * `index.html` carries a static copy of these tags so crawlers that do not
 * execute JavaScript still see them. This component re-applies the same
 * values at runtime straight from `seo` in
 * `src/data/stellas-worldoftreats-data.json`, which keeps the JSON the single
 * source of truth: edit the JSON, reload, and title, description, Open Graph
 * cards and the `Bakery` JSON-LD all follow.
 *
 * Pre-domain rules honoured here:
 *  • `seo.siteUrl` empty → no `og:url`, no `<link rel="canonical">` (an
 *    unpurchased domain is never guessed).
 *  • `og:image` / `twitter:image` are rewritten to absolute URLs against
 *    `window.location.origin`, so WhatsApp / Telegram crawlers fetch the
 *    share card over HTTPS on any preview host.
 *  • `sameAs` only lists profile URLs that are actually populated.
 */
const SEO = STORE.seo

/**
 * Root-relative → absolute; already-absolute URLs pass through untouched.
 *
 * The base MUST be resolved against `location.origin + BASE_URL`, not the bare
 * origin: on GitHub Pages the share card lives at
 * `https://<user>.github.io/<repo>/images/…`, and resolving against the origin
 * alone would emit `…/images/…` and 404 every WhatsApp / Telegram preview.
 */
function absolute(path: string): string {
  if (!path) return ''
  if (/^https?:\/\//i.test(path)) return path
  try {
    return new URL(path.replace(/^\/+/, ''), new URL(import.meta.env.BASE_URL, window.location.origin).href).href
  } catch {
    return path
  }
}

function upsertMeta(attr: 'name' | 'property', key: string, content: string): void {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`)
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attr, key)
    document.head.appendChild(el)
  }
  el.setAttribute('content', content)
}

function dropMeta(attr: 'name' | 'property', key: string): void {
  document.head.querySelector(`meta[${attr}="${key}"]`)?.remove()
}

function upsertLink(rel: string, href: string): void {
  let el = document.head.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`)
  if (!el) {
    el = document.createElement('link')
    el.setAttribute('rel', rel)
    document.head.appendChild(el)
  }
  el.setAttribute('href', href)
}

function dropLink(rel: string): void {
  document.head.querySelector(`link[rel="${rel}"]`)?.remove()
}

/**
 * Schema.org `Bakery` (a `FoodEstablishment` / `LocalBusiness` subtype) built
 * from the JSON: location, geo, currency, delivery area and social profiles.
 */
function buildBakeryJsonLd(): Record<string, unknown> {
  const { brand, location, delivery, seo } = STORE
  const siteUrl = seo.siteUrl.trim()

  const sameAs = Object.values(brand.socials)
    .map((profile) => profile?.url?.trim() ?? '')
    .filter(Boolean)

  const areaServed = [
    ...new Set([...delivery.freeDeliveryZones, `${location.area}`, 'Tema, Greater Accra, Ghana', 'Ghana']),
  ]

  const bakery: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Bakery',
    name: seo.shortTitle,
    slogan: brand.tagline,
    description: seo.description,
    telephone: brand.phoneDisplay,
    priceRange: seo.priceRange,
    currenciesAccepted: brand.currency,
    image: absolute(seo.shareImage),
    logo: absolute(brand.logoImage),
    address: {
      '@type': 'PostalAddress',
      streetAddress: 'Community 22, Tema',
      addressLocality: 'Tema',
      addressRegion: 'Greater Accra',
      addressCountry: 'GH',
    },
    geo: {
      '@type': 'GeoCoordinates',
      latitude: location.latitude,
      longitude: location.longitude,
    },
    hasMap: `https://www.google.com/maps/search/?api=1&query=${location.latitude},${location.longitude}`,
    areaServed,
  }

  if (sameAs.length > 0) bakery.sameAs = sameAs
  /* Only emit identity URLs once a real domain exists — never guess one. */
  if (siteUrl) bakery.url = siteUrl

  return bakery
}

export function SeoHead() {
  useEffect(() => {
    document.title = SEO.title
    document.documentElement.lang = SEO.locale.replace('_', '-')

    upsertMeta('name', 'description', SEO.description)
    upsertMeta('name', 'keywords', SEO.keywords)
    upsertMeta('name', 'robots', 'index, follow')

    const image = absolute(SEO.shareImage)
    upsertMeta('property', 'og:type', 'website')
    upsertMeta('property', 'og:site_name', SEO.shortTitle)
    upsertMeta('property', 'og:locale', SEO.locale)
    upsertMeta('property', 'og:title', SEO.title)
    upsertMeta('property', 'og:description', SEO.description)
    upsertMeta('property', 'og:image', image)
    upsertMeta('property', 'og:image:width', '1200')
    upsertMeta('property', 'og:image:height', '630')
    upsertMeta('property', 'og:image:alt', SEO.shareImageAlt)

    upsertMeta('name', 'twitter:card', 'summary_large_image')
    upsertMeta('name', 'twitter:title', SEO.title)
    upsertMeta('name', 'twitter:description', SEO.description)
    upsertMeta('name', 'twitter:image', image)
    upsertMeta('name', 'twitter:image:alt', SEO.shareImageAlt)

    /* Domain switch: canonical + og:url appear only when `seo.siteUrl` is set. */
    const siteUrl = SEO.siteUrl.trim()
    if (siteUrl) {
      upsertMeta('property', 'og:url', siteUrl)
      upsertLink('canonical', siteUrl)
    } else {
      dropMeta('property', 'og:url')
      dropLink('canonical')
    }

    const script = document.createElement('script')
    script.type = 'application/ld+json'
    script.dataset.source = 'stellas-seo-head'
    script.textContent = JSON.stringify(buildBakeryJsonLd(), null, 2)
    document.head.appendChild(script)

    return () => {
      script.remove()
    }
  }, [])

  return null
}
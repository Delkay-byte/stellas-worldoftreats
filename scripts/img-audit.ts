/**
 * Image-duplication guard.
 *
 * Lists every image slot that carries its own photo in the storefront data
 * (treats, packs, hero beats and insets, cake size tiers, finish swatches,
 * compare sides, promo) and groups slots that point at the same file.
 *
 * Scope: this compares DATA slots, not DOM instances. One photo legitimately
 * rendered by several components (mobile list + desktop grid + order sheet +
 * drawer) is a single slot here and is not flagged. A photo repeated across
 * two different products is a real duplicate and is flagged.
 *
 * It groups by filename only. The same photo saved under two names will not
 * be grouped; compare pixels with a perceptual hash before trusting a swap.
 *
 * Component-local images that bypass the data files (for example the events
 * section) are not covered.
 *
 * Run: npx tsx scripts/img-audit.ts
 */
import { readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { TREATS, PACKS, HERO, COMPARE, PROMO } from '../src/data/bakeryData'
import { cakeSizeTiers, STORE } from '../src/data/storeConfig'

type Row = { label: string; id: string; img: string; alt: string }
const rows: Row[] = []
const push = (label: string, id: string, img: string, alt = '') => {
  if (img) rows.push({ label, id, img, alt })
}

for (const t of TREATS) push('TREAT', t.id, t.image, t.alt)
for (const p of PACKS) push('PACK', p.id, p.image, p.alt ?? '')
HERO.stages.forEach((s, i) => {
  push(`HERO${i}`, s.id, s.image.url, s.image.alt)
  if (s.inset) push(`HERO${i}i`, s.id, s.inset.url, s.inset.alt)
})
for (const tier of cakeSizeTiers) push('TIER', tier.size, tier.image.url, tier.image.alt)
for (const [k, v] of Object.entries(STORE.cakes.finishImages)) push('FINISH', k, v.url, v.alt)
COMPARE.sides?.forEach((s: { id: string; image: string; alt: string }) => push('COMPARE', s.id, s.image, s.alt))
if (PROMO.active) push('PROMO', 'promo', PROMO.image, PROMO.imageAlt ?? '')

console.log(`TOTAL SLOTS: ${rows.length}`)
console.log('---')
for (const r of rows) console.log(`${r.label}\t${r.id}\t${r.img.replace(/^https?:\/\/[^/]+/, '')}`)

const byImg = new Map<string, Row[]>()
for (const r of rows) {
  const k = r.img.replace(/^https?:\/\/[^/]+/, '')
  if (!byImg.has(k)) byImg.set(k, [])
  byImg.get(k)!.push(r)
}

const renderedFiles = new Set([...byImg.keys()].map((k) => k.split('/').pop()!))
const imgDir = fileURLToPath(new URL('../public/images/', import.meta.url))
const allFiles = readdirSync(imgDir).filter((f) => /\.(jpe?g|png|webp)$/i.test(f))
const available = allFiles.filter((f) => !renderedFiles.has(f))
console.log(`\n=== NOT RENDERED (available to use): ${available.length} ===`)
console.log(available.sort().join('\n'))

console.log('\n=== DUPLICATE IMAGES (same photo, multiple slots) ===')
let dupCount = 0
for (const [img, list] of byImg) {
  if (list.length > 1) {
    dupCount++
    console.log(`\n${img}  (x${list.length})`)
    for (const r of list) console.log(`   ${r.label}:${r.id}  "${r.alt.slice(0, 60)}"`)
  }
}
console.log(`\nDUP GROUPS: ${dupCount} / DISTINCT PHOTOS: ${byImg.size}`)
console.log('Scope: data slots only. One photo used by several components for the same product is not a duplicate.')

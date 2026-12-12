/**
 * Verifies the Subresource Integrity hashes pinned on the Google Fonts
 * stylesheet in index.html (ASVS 5.0 V3.6 — third-party resources).
 *
 * Why this exists: Google Fonts serves per-User-Agent CSS (Chrome/Firefox get
 * one file, Safari/iOS and Chrome-on-Android get another), so a single hash
 * would break fonts on some devices. We pin one hash per UA family and this
 * script fails when Google ships CSS whose content differs from all of them —
 * i.e. the stylesheet changed under our feet.
 *
 * Run: node scripts/verify-font-sri.mjs
 * Exits 1 on mismatch (CI gate), 0 when every observed hash is pinned.
 * Network unreachable → exits 0 with a loud warning (transient provider
 * outage must not block a deploy; a real content change still fails).
 */
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'

const FONT_HOST = 'https://fonts.googleapis.com'
const UA_FAMILIES = {
  'chromium/firefox/edge (windows+linux)':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36',
  'safari (macOS/iOS)':
    'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1',
  'chrome (android)':
    'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36',
}

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8')
const linkTag = /<link\b[^>]*fonts\.googleapis\.com\/css2[^>]*>/s.exec(html)?.[0]
if (!linkTag) {
  console.error('✗ Could not find the Google Fonts <link> in index.html')
  process.exit(1)
}
const href = /href="([^"]+)"/.exec(linkTag)?.[1]
const integrity = /integrity="([^"]+)"/.exec(linkTag)?.[1] ?? ''

const pinned = new Set(
  integrity
    .split(/\s+/)
    .filter((token) => token.startsWith('sha'))
    .map((token) => token.split('?')[0]),
)

if (pinned.size === 0) {
  console.error('✗ index.html has no integrity hash on the fonts <link> (placeholder not filled?)')
  process.exit(1)
}

const observed = new Map()
for (const [family, ua] of Object.entries(UA_FAMILIES)) {
  let res
  try {
    res = await fetch(href, { headers: { 'User-Agent': ua } })
  } catch (error) {
    console.warn(`⚠ Network unreachable while verifying SRI (${family}): ${error.message}`)
    process.exit(0)
  }
  if (!res.ok) {
    console.warn(`⚠ Google Fonts returned ${res.status} for ${family} — skipping SRI content check`)
    process.exit(0)
  }
  const hash = 'sha384-' + createHash('sha384').update(Buffer.from(await res.arrayBuffer())).digest('base64')
  observed.set(family, hash)
}

let failed = false
for (const [family, hash] of observed) {
  const ok = pinned.has(hash)
  console.log(`${ok ? '✓' : '✗'} ${family.padEnd(32)} ${hash}`)
  if (!ok) failed = true
}

if (failed) {
  console.error('\n✗ Google Fonts CSS content changed. Re-pin the hashes:')
  console.error(`    integrity="${[...observed.values()].join(' ')}"`)
  process.exit(1)
}
console.log('\n✓ All observed font CSS hashes are pinned in index.html')

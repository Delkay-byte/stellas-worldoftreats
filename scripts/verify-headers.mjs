/**
 * Asserts the security headers we control are actually present.
 *
 * Two sources, both checked because GitHub Pages ignores one of them:
 *   1. public/_headers       — Cloudflare Pages response headers (real headers)
 *   2. index.html <meta> CSP — the only mechanism GitHub Pages honours
 *
 * BloomCore BC-SEC-STD-001 §7 · ASVS 5.0 V3.4 / V14.4.
 */
import { readFileSync } from 'node:fs'

const root = new URL('../', import.meta.url)
const failures = []

/** ── public/_headers ──────────────────────────────────────────────────────── */
const headers = readFileSync(new URL('public/_headers', root), 'utf8')

const REQUIRED_HEADERS = [
  'Content-Security-Policy',
  'Strict-Transport-Security',
  'X-Frame-Options',
  'X-Content-Type-Options',
  'Referrer-Policy',
  'Permissions-Policy',
  'Cross-Origin-Opener-Policy',
  'Cross-Origin-Resource-Policy',
]

for (const header of REQUIRED_HEADERS) {
  if (!new RegExp(`^\\s*${header}:`, 'm').test(headers)) failures.push(`public/_headers: missing ${header}`)
}

/* One value per header line; an indented line that is NOT a header is a
   CONTINUATION in Cloudflare and gets comma-joined, which silently corrupts a
   value. Indented header lines are correct and expected — skip those. */
for (const line of headers.split('\n')) {
  if (!/^\s+\S/.test(line)) continue
  if (/^\s*#/.test(line)) continue
  if (/^\s+[A-Za-z][A-Za-z0-9-]*:/.test(line)) continue /* indented header = fine */
  failures.push(`public/_headers: continuation line will be comma-merged → "${line.trim()}"`)
}

const cspLine = headers.split('\n').find((line) => /^\s*Content-Security-Policy:/.test(line)) ?? ''
for (const directive of [
  "default-src 'self'",
  'object-src \'none\'',
  "base-uri 'self'",
  "frame-ancestors 'none'",
  "form-action 'self' https://wa.me",
  "script-src 'self'",
]) {
  if (!cspLine.includes(directive)) failures.push(`public/_headers CSP missing: ${directive}`)
}
for (const forbidden of ['unsafe-eval', 'unsafe-inline;', "script-src 'unsafe-inline'"]) {
  if (cspLine.includes(forbidden)) failures.push(`public/_headers CSP contains forbidden ${forbidden}`)
}
if (cspLine.includes('script-src') && cspLine.includes("'unsafe-inline'")) {
  /* 'unsafe-inline' is tolerated for styles only, never for scripts. */
  const scriptSrc = /script-src ([^;]*)/.exec(cspLine)?.[1] ?? ''
  if (scriptSrc.includes("'unsafe-inline'")) failures.push('public/_headers CSP allows unsafe-inline scripts')
}

/** ── index.html meta CSP ─────────────────────────────────────────────────── */
const html = readFileSync(new URL('index.html', root), 'utf8')
const metaCsp = /http-equiv="Content-Security-Policy"[^>]*content="([^"]+)"/.exec(html)?.[1]
if (!metaCsp) {
  failures.push('index.html: missing <meta http-equiv="Content-Security-Policy">')
} else {
  for (const directive of ["default-src 'self'", "object-src 'none'", "base-uri 'self'", "script-src 'self'"]) {
    if (!metaCsp.includes(directive)) failures.push(`index.html meta CSP missing: ${directive}`)
  }
  /* Browsers ignore frame-ancestors in <meta>; shipping it there is a no-op lie. */
  if (metaCsp.includes('frame-ancestors')) {
    failures.push('index.html meta CSP has frame-ancestors — ignored in <meta>; keep it in public/_headers')
  }
  if (/script-src[^;]*'unsafe-inline'/.test(metaCsp)) {
    failures.push("index.html meta CSP allows 'unsafe-inline' scripts (inline XSS sink)")
  }
}
if (!/name="referrer" content="strict-origin-when-cross-origin"/.test(html)) {
  failures.push('index.html: missing <meta name="referrer" content="strict-origin-when-cross-origin">')
}

/** No inline <script> with code — the strict CSP would block it anyway. */
// nosemgrep: javascript.lang.security.audit.unknown-value-with-script-tag — builds no HTML, only counts matches
const inlineScripts = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)].filter(
  (match) => match[1].trim().length > 0,
)
if (inlineScripts.length) failures.push(`index.html: ${inlineScripts.length} inline <script> block(s) — CSP forbids`)

if (failures.length) {
  console.error(`✗ ${failures.length} security-header problem(s):`)
  for (const failure of failures) console.error('   ' + failure)
  process.exit(1)
}
console.log(`✓ ${REQUIRED_HEADERS.length} response headers + meta CSP/referrer policy verified`)

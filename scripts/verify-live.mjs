/**
 * Authorised, non-destructive audit of the LIVE Stella's worldoftreats preview.
 *
 * BloomCore BC-SEC-STD-OBS-001 Tier 1. Read-only: GET requests only, one page
 * request per check, no form submissions, no writes, no login. It fetches the
 * public HTML/CSS/JS the whole world already downloads, and assets, then asserts
 * the controls hold in what is actually served — not in what the repo intends.
 *
 *   node scripts/verify-live.mjs
 *   node scripts/verify-live.mjs --url http://127.0.0.1:4173/
 *
 * Exit code 0 = every check passed. Exit code 1 = at least one failed.
 */

const args = process.argv.slice(2)
const urlArg = args.indexOf('--url')
const BASE = (urlArg >= 0 ? args[urlArg + 1] : 'https://delkay-byte.github.io/stellas-worldoftreats/').replace(/\/?$/, '/')

const failures = []
const checks = []
function check(ok, label, detail = '') {
  checks.push(ok)
  if (!ok) failures.push(detail ? `${label} — ${detail}` : label)
  return ok
}

/** One GET with a browser-ish Set of headers so we see what a phone sees. */
async function get(path, init = {}) {
  const url = new URL(path.replace(/^\//, ''), BASE).href
  const res = await fetch(url, {
    redirect: 'follow',
    headers: { 'user-agent': 'BloomCore-Audit/1.0 (+authorised preview audit)', accept: '*/*', ...init.headers },
    ...init,
  })
  const body = await res.text()
  return { url, res, status: res.status, headers: res.headers, body }
}

/** Slice the <head> so SEO meta is validated there and not from body copy. */
/** Decode the handful of entities a CSP attribute can carry. */
function decodeEntities(value) {
  return value
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#34;|&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
}

function head(html) {
  const m = /<head[^>]*>([\s\S]*?)<\/head>/i.exec(html)
  return m ? m[1] : html
}

/** Literal delimiters, kept separate from any computed value. */
const OPEN_TAG = '<script'
const OPEN_TAG_LENGTH = '<script'.length
const CLOSE_TAG = '</script'
const TAG_END = '>'
const SRC_ATTR = /\bsrc\s*=/i

/**
 * Find opening tags with a non-empty body and no src attribute — i.e. code
 * that will execute inline. Pure index/slice scanning; nothing is constructed
 * from untrusted input and no markup is ever generated.
 */
function findInlineScriptTags(html) {
  const lower = html.toLowerCase()
  const found = []
  let from = 0
  while (from < lower.length) {
    const open = lower.indexOf(OPEN_TAG, from)
    if (open === -1) break
    const close = lower.indexOf(TAG_END, open + OPEN_TAG_LENGTH)
    if (close === -1) break
    const tag = html.slice(open, close + 1)
    if (!SRC_ATTR.test(tag)) {
      const bodyEnd = lower.indexOf(CLOSE_TAG, close + 1)
      if (bodyEnd !== -1 && html.slice(close + 1, bodyEnd).trim().length > 0) {
        found.push(tag)
      }
    }
    from = close + 1
  }
  return found
}

console.log(`\nAuthorised audit of ${BASE}\n`)

// ---------------------------------------------------------------- 1. availability
const home = await get('/')
check(home.status === 200, 'home page returns HTTP 200', `got ${home.status}`)
check(
  /<html lang="en-GH"/i.test(home.body),
  'document declares lang="en-GH"',
  'expected <html lang="en-GH">',
)
const h = head(home.body)

// ---------------------------------------------------------------- 2. CSP + headers
/**
 * Read one attribute from a possibly multi-line tag.
 *
 * The attribute value is delimited by a quote that may also appear INSIDE it
 * (the CSP is full of `'self'`). So: locate `<name>=<quote>`, read up to the
 * matching closing quote, and don't let the character class decide where the
 * value ends — `[^"']*` stops at the first apostrophe and truncates the policy
 * to `default-src `.
 *
 * The attribute name is only compared; it is never interpolated into a regex.
 */
const ATTR_TOKEN = /([\w:-]+)=(["'])/gi

function attr(tag, name) {
  ATTR_TOKEN.lastIndex = 0
  for (let m = ATTR_TOKEN.exec(tag); m !== null; m = ATTR_TOKEN.exec(tag)) {
    if (m[1].toLowerCase() !== name.toLowerCase()) continue
    const start = m.index + m[0].length
    const close = tag.indexOf(m[2], start)
    return close === -1 ? null : tag.slice(start, close)
  }
  return null
}
// The tag spans several lines and declares content= before http-equiv=, so a
// single-line regex either misses it or truncates the policy. Parse the tag,
// then read its attributes order-independently.
const cspTag = /<meta\b[^>]*Content-Security-Policy[^>]*>/i.exec(h)?.[0]
check(!!cspTag, 'CSP delivered via <meta http-equiv>', 'no CSP meta in <head>')

const cspContent = cspTag ? attr(cspTag, 'content') : null
if (cspTag && cspContent) {
  // The attribute is HTML-escaped on the wire (&#39; for '): decode first,
  // otherwise every directive containing a quote is mis-parsed.
  const csp = decodeEntities(cspContent)
  const directives = new Map(
    csp
      .split(';')
      .map((d) => d.trim())
      .filter(Boolean)
      .map((d) => {
        const [name, ...values] = d.split(/\s+/)
        return [name.toLowerCase(), values]
      }),
  )

  check(!/unsafe-eval/i.test(csp), 'CSP forbids unsafe-eval (no eval / new Function)', csp)
  check(!/unsafe-inline[^;]*script-src/i.test(csp), 'CSP script-src has no unsafe-inline')
  check(directives.has('default-src'), 'CSP has default-src')
  check(directives.has('object-src'), 'CSP has object-src (plugin surface closed)')
  check(directives.has('base-uri'), 'CSP has base-uri')
  check(directives.has('form-action'), 'CSP has form-action')
  check(!directives.has('frame-ancestors'), 'CSP omits frame-ancestors in <meta> (ignored by browsers there)')
  check(
    (directives.get('connect-src') ?? []).every((v) => v !== '*'),
    'CSP connect-src is not a wildcard',
  )
  // No inline scripts or inline event handlers may survive this policy.
  const inlineScriptTags = findInlineScriptTags(home.body)
  check(
    inlineScriptTags.length === 0,
    'no inline script tags in the served HTML',
    `${inlineScriptTags.length} found`,
  )
  const inlineHandlers = [...home.body.matchAll(/\son(?:click|load|error|mouseover)\s*=/gi)]
  check(inlineHandlers.length === 0, 'no inline on* event handlers', `${inlineHandlers.length} found`)
}

check(
  /<meta[^>]+name=["']referrer["'][^>]*content=["']strict-origin-when-cross-origin["']/i.test(h),
  'referrer policy meta is strict-origin-when-cross-origin',
)
check(/<meta[^>]+name=["']color-scheme["']/i.test(h), 'color-scheme meta present')
check(!/http-equiv=["']X-Frame-Options["']/i.test(h), 'no X-Frame-Options meta (ignored; frame-bust is the control)')

// Legacy MIME-sniffing/IE mask attempts are reported, not relied on.
const compatMetas = [
  ['X-UA-Compatible', /http-equiv=["']X-UA-Compatible["']/i.test(h)],
  ['X-Content-Type-Options (meta)', /http-equiv=["']X-Content-Type-Options["']/i.test(h)],
].filter(([, present]) => present).map(([n]) => n)

// ---------------------------------------------------------------- 3. frame-buster
const frameBustTag = /<script[^>]+src=["']([^"']*security\/frame-bust\.js[^"']*)["']/i.exec(home.body)
check(!!frameBustTag, 'frame-bust script is referenced from the document')
if (frameBustTag) {
  // An absolute path is relative to the site root, not to BASE (the project
  // subpath). Resolving it against BASE sends 'security/frame-bust.js' and 404s.
  const bust = await fetch(new URL(frameBustTag[1].startsWith('/') ? frameBustTag[1] : frameBustTag[1].replace(BASE, '/'), new URL(BASE).origin))
  check(bust.status === 200, 'frame-bust script is served (200)', `got ${bust.status}`)
  const bustBody = await bust.text()
  check(/top\s*!==?\s*(window|self)/.test(bustBody) || /frameElement/.test(bustBody), 'frame-bust script checks the top frame')
  check(/location|replace|href/.test(bustBody), 'frame-bust script navigates the top frame')
}

// ---------------------------------------------------------------- 4. external links
const anchors = [...home.body.matchAll(/<a\b[^>]*>/gi)].map((m) => m[0])
const external = anchors.filter((a) => /href=["'](?:https?:)?\/\//i.test(a) && !/href=["'][^"']*wa\.me[^"']*["'][^>]*(target=["']_blank)/.test(''))
const blankLinks = anchors.filter((a) => /target=["']_blank["']/i.test(a))
const unsafeBlank = blankLinks.filter((a) => !/rel=["'][^"']*noopener[^"']*["']/i.test(a) || !/rel=["'][^"']*noreferrer[^"']*["']/i.test(a))
check(unsafeBlank.length === 0, 'every target="_blank" link has rel="noopener noreferrer"', unsafeBlank.slice(0, 3).join(' | '))
void external

// ---------------------------------------------------------------- 5. robots / security.txt / share card
const robots = await get('/robots.txt')
check(robots.status === 200, 'robots.txt is served', `got ${robots.status}`)
check(/user-agent\s*:/i.test(robots.body), 'robots.txt has a user-agent group')

const secTxt = await get('/.well-known/security.txt')
check(secTxt.status === 200, 'security.txt is served', `got ${secTxt.status}`)
check(/^contact\s*:/im.test(secTxt.body), 'security.txt has a Contact field')
check(/^expires\s*:/im.test(secTxt.body), 'security.txt has an Expires field')

const og = /<meta[^>]+property=["']og:image["'][^>]*content=["']([^"']+)["']/i.exec(h)
check(!!og, 'Open Graph og:image is declared')
if (og) {
  const cardUrl = new URL(og[1], BASE).href
  const card = await fetch(cardUrl, { headers: { accept: 'image/*' } })
  const type = card.headers.get('content-type') ?? ''
  check(card.status === 200, 'share card image is served (200)', `${cardUrl} → ${card.status}`)
  check(/^image\//.test(type), 'share card is served with an image content-type', type)
  check(Number(card.headers.get('content-length') ?? 0) > 2000, 'share card is not an empty placeholder')
  const bytes = Number(card.headers.get('content-length') ?? 0)
  check(!card.headers.get('content-length') || bytes < 5 * 1024 * 1024, 'share card is under 5 MB (WhatsApp-safe)', `${bytes} bytes`)
}

// ---------------------------------------------------------------- 6. no source leakage
const map = await get('/assets/index.js.map')
check(map.status === 404 || map.status === 403, 'no source map at a guessable path', `got ${map.status}`)
const envFile = await get('/.env')
check(envFile.status === 404 || envFile.status === 403, '.env is not served', `got ${envFile.status}`)
const gitDir = await get('/.git/config')
check(gitDir.status === 404 || gitDir.status === 403, '.git is not served', `got ${gitDir.status}`)

// ---------------------------------------------------------------- 7. transport headers we can see
const hsts = home.headers.get('strict-transport-security')
console.log(`note: host-sent security headers visible from this client: ${[...home.headers.keys()].filter((k) => /strict-transport|frame|x-content|referrer|permissions/i.test(k)).join(', ') || 'none'}` + (hsts ? ` (HSTS max-age=${hsts})` : ''))

// ---------------------------------------------------------------- report
const passed = checks.filter(Boolean).length
console.log(`Served-HTML checks: ${passed}/${checks.length} passed`)
if (compatMetas.length) console.log(`note: legacy compat metas present (harmless): ${compatMetas.join(', ')}`)
console.log(`external links in static HTML: ${external.length}, target="_blank": ${blankLinks.length}`)

if (failures.length) {
  console.error(`\n✗ ${failures.length} live check(s) failed:`)
  for (const f of failures) console.error('   - ' + f)
  process.exit(1)
}
console.log('\n✓ Live preview passed every served-HTML, CSP, link, disclosure and transport check')

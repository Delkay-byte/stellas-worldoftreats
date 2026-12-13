/**
 * Client-side security helpers — the single place that decides what may be
 * rendered, linked or handed to an external app.
 *
 * This is a static storefront, so the browser is untrusted by design and these
 * helpers are defence-in-depth (BloomCore BC-SEC-STD-001 §8, ASVS 5.0 V1.2/V2.x):
 *
 *  • `safeUrl`     — scheme allow-list + host allow-list for every outbound link.
 *  • `sanitizeText`— strips control/bidi/invisible characters, collapses
 *                    whitespace, caps length; normalises free text into a form
 *                    that is inert in WhatsApp or any other consumer.
 *  • `sanitizeAttribute` — same, never returns a value that could break out of a
 *                    `tabindex`/`id`-style DOM attribute or CSS selector.
 *  • `waLink`      — builds `https://wa.me/<digits>?text=…` with a fixed,
 *                    allow-listed phone number and `encodeURIComponent`.
 *
 * Pure functions, no DOM, no React — unit-tested in `src/lib/security.test.ts`.
 */

/** Schemes the storefront is ever allowed to link to (bare, no colon). */
export const ALLOWED_SCHEMES = ['https', 'tel', 'mailto'] as const

/** Third-party hosts the storefront is allowed to open. Anything else is dropped. */
export const ALLOWED_EXTERNAL_HOSTS = [
  'wa.me',
  'api.whatsapp.com',
  'www.instagram.com',
  'instagram.com',
  'www.tiktok.com',
  'tiktok.com',
  'www.google.com',
  'maps.google.com',
  'maps.app.goo.gl',
  'www.facebook.com', // Facebook sharer / developer tools in docs only
  /* The bakery's own origins: the live GitHub Pages review site and the
     domain reserved for launch. Centralised here so a future domain only
     needs editing in the JSON brand config plus this list. */
  'delkay-byte.github.io',
  'stellasworldoftreats.com',
  'www.stellasworldoftreats.com',
] as const

/** Character budgets for every customer-entered field (see `FIELD_LIMITS`). */
export const FIELD_LIMITS = {
  name: 60,
  area: 80,
  guests: 40,
  date: 10,
  /** Per-line note in the order drawer (cake message, flavour…) */
  lineNote: 140,
  /** One selected option label (e.g. "1.5 kg — Chocolate") */
  option: 40,
  /** Order-drawer general notes */
  notes: 400,
  /** Inquiry "Tell us more" */
  details: 1000,
  /** Prompt / quick hello text assembled from constants */
  message: 2000,
} as const

export type FieldName = keyof typeof FIELD_LIMITS

/**
 * C0/C1 controls (minus nothing), zero-width characters and bidi overrides —
 * the classic ingredients of spoofed text, homoglyph/RTLO display tricks and
 * "invisible" payloads. Unicode property escapes are supported in every
 * evergreen browser and in Node ≥ 16.
 */
// eslint-disable-next-line no-control-regex
const UNSAFE_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F\u200B-\u200F\u202A-\u202E\u2060-\u2064\u2066-\u206F\uFEFF]/g

/** `hello\u0007world` → `helloworld`; line breaks survive as `\n`. */
export function stripControlChars(value: string): string {
  return value.replace(UNSAFE_CHARS, '')
}

/**
 * Normalise one customer-entered value.
 *
 *  • strips control / bidi / zero-width characters
 *  • collapses every whitespace run (including newlines) to a single space
 *  • trims
 *  • hard-caps at `limit` code points (never splits a surrogate pair)
 *
 * Returned text is always inert: it is only ever rendered through React's
 * text nodes or `encodeURIComponent`, never as HTML.
 */
export function sanitizeText(value: unknown, limit: number): string {
  if (typeof value !== 'string') return ''
  const clean = stripControlChars(value).replace(/\s+/g, ' ').trim()
  if (!Number.isFinite(limit) || limit <= 0) return ''
  // Array.from splits by code point, so emoji are never cut in half.
  return Array.from(clean).slice(0, Math.floor(limit)).join('').trim()
}

/** Sanitise a structured field by name. Unknown names are dropped. */
export function sanitizeField<K extends FieldName>(field: K, value: unknown): string {
  return sanitizeText(value, FIELD_LIMITS[field])
}

/**
 * Sanitise a date (`<input type="date">` yields `YYYY-MM-DD`, or `''`).
 * Anything else is discarded rather than passed through to the message.
 */
export function sanitizeDate(value: unknown): string {
  if (typeof value !== 'string') return ''
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim())
  if (!match) return ''
  const [, y, m, d] = match
  const date = new Date(Date.UTC(Number(y), Number(m) - 1, Number(d)))
  const real =
    date.getUTCFullYear() === Number(y) &&
    date.getUTCMonth() === Number(m) - 1 &&
    date.getUTCDate() === Number(d)
  return real ? `${y}-${m}-${d}` : ''
}

/**
 * Value that is safe to put inside a DOM attribute or CSS selector
 * (`[data-line="…"]`). Same normalisation as `sanitizeText`, plus quotes and
 * brackets are stripped so no injected id can escape its attribute.
 */
export function sanitizeAttribute(value: unknown, limit = 64): string {
  return sanitizeText(value, limit).replace(/["'\\[\]()<>{}$`]/g, '')
}

/**
 * Normalise a multi-line outbound message (WhatsApp text).
 *
 * Same character strip as `sanitizeText`, but line breaks are the point of an
 * order slip, so LF survives: CR/CRLF become LF, other controls and bidi
 * overrides are removed, blank runs collapse to one empty line, each line is
 * trimmed, and the whole message is capped. The result is still inert: it only
 * ever reaches WhatsApp via `encodeURIComponent`.
 */
export function sanitizeMessageText(value: unknown, limit: number): string {
  if (typeof value !== 'string') return ''
  const clean = stripControlChars(value.replace(/\r\n?/g, '\n'))
    .split('\n')
    .map((line) => line.replace(/[ \t]+/g, ' ').trim())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
  if (!Number.isFinite(limit) || limit <= 0) return ''
  return Array.from(clean).slice(0, Math.floor(limit)).join('').trim()
}

export type SafeUrlResult = { ok: true; href: string } | { ok: false; reason: string }

/** True for `https://…` URLs whose host is on the allow-list. */
export function isAllowedHttpsUrl(value: string): boolean {
  if (typeof value !== 'string' || value.length > 2048) return false
  let url: URL
  try {
    url = new URL(value)
  } catch {
    return false
  }
  if (url.protocol !== 'https:') return false
  if (url.username || url.password) return false
  return (ALLOWED_EXTERNAL_HOSTS as readonly string[]).includes(url.hostname.toLowerCase())
}

/** Canonical form of a `tel:` link. Browsers (per WHATWG "telephone" URL
 *  parsing) silently strip non-`+`/digit characters, so validating the raw
 *  string is not enough — we normalise first and validate what the browser will
 *  actually dial. */
function canonicalTel(value: string): string | null {
  const body = value.slice(4)
  if (!/^[+0-9 ().-]+$/.test(body)) return null
  const hasPlus = body.startsWith('+')
  const digits = body.replace(/[^0-9]/g, '')
  if (digits.length < 5 || digits.length > 15) return null
  return `tel:${hasPlus ? '+' : ''}${digits}`
}

/**
 * Validate an outbound link before it reaches an `<a href>` or `window.open`.
 *
 *  • `https:` → must be allow-listed (returns the **parsed** `href`, so the
 *    browser sees exactly the URL that was validated)
 *  • `tel:` / `mailto:` → strict shape check, no allow-list needed
 *  • anything else (`javascript:`, `data:`, `vbscript:`, `http:`, relative
 *    junk, `%0a` tricks) → rejected
 *  • protocol-relative `//evil.com` and whitespace/control-prefixed values are
 *    rejected before parsing, because browsers strip them in surprising ways.
 */
export function safeUrl(raw: unknown): SafeUrlResult {
  if (typeof raw !== 'string') return { ok: false, reason: 'not-a-string' }
  const value = raw.trim()
  if (!value) return { ok: false, reason: 'empty' }
  if (value.length > 2048) return { ok: false, reason: 'too-long' }
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u001F\u007F-\u009F]/.test(value)) return { ok: false, reason: 'control-chars' }
  if (value.startsWith('//') || value.startsWith('\\\\')) return { ok: false, reason: 'protocol-relative' }

  const scheme = /^([a-z][a-z0-9+.-]*):/i.exec(value)?.[1]?.toLowerCase()
  if (!scheme) return { ok: false, reason: 'no-scheme' }
  if (!(ALLOWED_SCHEMES as readonly string[]).includes(scheme)) {
    return { ok: false, reason: `scheme-not-allowed:${scheme}` }
  }

  if (scheme === 'tel' || scheme === 'mailto') {
    if (scheme === 'tel') {
      const tel = canonicalTel(value)
      return tel ? { ok: true, href: tel } : { ok: false, reason: 'bad-tel' }
    }
    const address = value.slice('mailto:'.length).split('?')[0]
    return /^[^\s@]+@[^\s@]+\.[a-z0-9-]{2,}$/i.test(address)
      ? { ok: true, href: value }
      : { ok: false, reason: 'bad-mailto' }
  }

  if (!isAllowedHttpsUrl(value)) return { ok: false, reason: 'host-not-allowed' }
  return { ok: true, href: new URL(value).href }
}

/** `safeUrl` for call sites that just want "is this link safe to render?". */
export function isSafeHref(value: unknown): boolean {
  return safeUrl(value).ok
}

/**
 * Build a WhatsApp deep link with a fixed, allow-listed number.
 *
 * The number must be E.164 digits (optionally `+`); the text is sanitised and
 * length-capped before `encodeURIComponent`, so a customer cannot break out of
 * the `text` parameter or exceed WhatsApp's practical URL length.
 */
export function waLink(phoneDigits: string, message: string, limit: number = FIELD_LIMITS.message): string {
  const phone = String(phoneDigits).replace(/[^\d]/g, '')
  if (!/^\d{8,15}$/.test(phone)) throw new Error('waLink: phone number is not valid E.164 digits')
  const text = sanitizeMessageText(message, limit)
  return `https://wa.me/${phone}${text ? `?text=${encodeURIComponent(text)}` : ''}`
}

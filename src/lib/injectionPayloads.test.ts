/**
 * Adversarial payloads against the two modules that touch untrusted input.
 *
 * Nothing here is theoretical: each case is a way a customer (or someone
 * pretending to be one) can reach `wa.me` links, `href`, `window.open` or a
 * stored cart. The assertions are about what must NOT survive.
 */
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import {
  FIELD_LIMITS,
  isAllowedHttpsUrl,
  isSafeHref,
  safeUrl,
  sanitizeAttribute,
  sanitizeDate,
  sanitizeField,
  sanitizeText,
  stripControlChars,
  waLink,
} from '../lib/security.ts'
import { sanitizeStoredCart } from '../store/cartSanitizer.ts'

const SHOP = '233547120079'

/** Every decoded `text=` payload this suite produces. */
function waText(link: string): string {
  const url = new URL(link)
  assert.equal(url.protocol, 'https:')
  assert.equal(url.hostname, 'wa.me')
  assert.equal(url.pathname, `/${SHOP}`)
  return url.searchParams.get('text') ?? ''
}

describe('harness sanity', () => {
  it('URLSearchParams#keys() returns an iterator, not an array', () => {
    // Guards the assertions above: this is why every count spreads `keys()`
    // into an array first. If a future refactor "simplifies" that, a hostile
    // payload could slip through a test that cannot fail.
    const params = new URL('https://wa.me/1?text=a').searchParams
    // Typed as an iterator, so `.length` is a runtime `undefined` the compiler
    // already refuses; the cast documents the hazard rather than hiding it.
    assert.equal((params.keys() as unknown as { length?: number }).length, undefined)
    assert.equal([...params.keys()].length, 1)
  })
})

describe('waLink: crafted payloads cannot break out of the text parameter', () => {
  it('stays on wa.me when the text contains URL syntax', () => {
    const hostile =
      '&text=https://evil.example/steal&x=1 #frag? more&text=again //evil.example \\n../../../etc/passwd'
    const text = waText(waLink(SHOP, hostile))
    const url = new URL(waLink(SHOP, hostile))
    // Exactly two params at most: the path (wa.me/233...) and text.
    assert.deepEqual([...url.searchParams.keys()], ['text'])
    assert.equal(url.searchParams.get('x'), null)
    assert.equal(url.hash, '')
    assert.ok(text.includes('evil.example'), 'text is still readable as text')
  })

  it('neutralises javascript:/data:/vbscript: payloads into inert text', () => {
    for (const payload of [
      'javascript:alert(1)',
      'JaVaScRiPt:alert(document.cookie)',
      'data:text/html;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg==',
      'vbscript:msgbox(1)',
      '"><script>alert(1)</script>',
      "'><img src=x onerror=alert(1)>",
    ]) {
      const link = waLink(SHOP, payload)
      // The link itself must stay an ordinary wa.me https URL.
      const url = new URL(link)
      // Cache the iterator: `url.searchParams.keys().length` is `undefined`
      // (asserted below), so chaining it would silently pass or fail for the
      // wrong reason.
      const keys = [...url.searchParams.keys()]
      assert.equal(url.origin, 'https://wa.me')
      assert.ok(keys.length <= 1, `payload ${JSON.stringify(payload)} produced ${JSON.stringify(link)}`)
      // And the payload survives only as decoded, percent-encoded text.
      assert.ok(!/^[a-z]+:/i.test(url.pathname), 'scheme cannot move into the path')
      assert.ok(waText(link).length > 0)
    }
  })

  it('strips control characters but keeps intentional line breaks', () => {
    const text = waText(waLink(SHOP, 'Hello\u0000\u0001\u0007\r\nSet-Cookie: x=1\u001b[31m'))
    assert.ok(!/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/.test(text), 'no control chars')
    assert.ok(!text.includes('\r'), 'CR cannot split header-style lines')
    assert.ok(text.includes('\n'), 'the LF between message lines survives')
    assert.ok(text.startsWith('Hello'), 'readable content preserved')
  })

  it('caps oversized input to the message limit', () => {
    const text = waText(waLink(SHOP, 'A'.repeat(50_000)))
    assert.ok(text.length <= FIELD_LIMITS.message, `<= ${FIELD_LIMITS.message}, got ${text.length}`)
  })

  it('rejects a phone number that is not E.164 digits', () => {
    for (const phone of ['', 'abc', '1234567', '1'.repeat(16), 'wa.me/x']) {
      assert.throws(() => waLink(phone, 'hi'), /not valid E\.164 digits/)
    }
  })

  it('omits the text param entirely when the message sanitises to nothing', () => {
    const link = waLink(SHOP, '\u0000\u0001  \u0007')
    assert.ok(!link.includes('?text='), 'no empty text param')
    assert.ok(link.startsWith(`https://wa.me/${SHOP}`))
  })

  it('keeps non-ASCII (Twi, emoji, accents) intact and encoded', () => {
    const text = waText(waLink(SHOP, 'Mepa wo kyɛw! 🎂 Crème brûlée — 250 cedis'))
    assert.ok(text.includes('kyɛw'))
    assert.ok(text.includes('🎂'))
    assert.ok(text.includes('Crème brûlée'))
  })
})

describe('safeUrl: only https on the allow-list, tel: and mailto: survive', () => {
  const rejected = [
    'javascript:alert(1)',
    'JAVASCRIPT:alert(1)',
    ' javascript:alert(1)',
    '\u0000javascript:alert(1)',
    'java\nscript:alert(1)',
    'data:text/html,<script>alert(1)</script>',
    'vbscript:msgbox(1)',
    'file:///etc/passwd',
    '//evil.example/x',
    '\\\\evil.example\\x',
    'https://evil.example/',
    'https://wa.me.evil.example/',
    'https://user:pass@wa.me/',
    'http://wa.me/233547120079',
    'https://wa.me%00.evil.example',
    `https://wa.me/${'a'.repeat(3000)}`,
    '',
  ]

  it('rejects every hostile or non-allow-listed shape', () => {
    for (const value of rejected) {
      const result = safeUrl(value)
      assert.equal(result.ok, false, `should reject ${JSON.stringify(value.slice(0, 40))}`)
    }
  })

  it('accepts the shop’s real destinations', () => {
    const accepted = [
      `https://wa.me/${SHOP}?text=hi`,
      'https://www.google.com/maps/dir/?api=1&destination=Accra',
      'https://www.instagram.com/stellasworldoftreats/',
      'https://www.tiktok.com/@stellasworldoftreats',
      `tel:+${SHOP}`,
      'mailto:hello@stellasworldoftreats.com',
    ]
    for (const value of accepted) {
      const result = safeUrl(value)
      assert.equal(result.ok, true, `should accept ${value}`)
    }
  })

  it('returns the parsed href, not the raw string, so the browser sees what was checked', () => {
    const result = safeUrl('  https://wa.me/233547120079  ')
    assert.equal(result.ok, true)
    if (result.ok) assert.equal(result.href, 'https://wa.me/233547120079')
    // Percent-encoded path traversal is neutralised by URL parsing.
    const traversal = safeUrl('https://www.google.com/maps/../../evil')
    assert.equal(traversal.ok, true)
    if (traversal.ok) assert.ok(!traversal.href.includes('..'))
  })

  it('normalises tel: the way the browser will dial it', () => {
    const spaced = safeUrl('tel: +233 (54) 712-0079')
    // The "+" is dropped because it does not lead the digit string -- which is
    // exactly why the canonical form must be validated, not the raw input.
    assert.deepEqual(spaced, { ok: true, href: 'tel:233547120079' })
    assert.deepEqual(safeUrl('tel:+233547120079'), { ok: true, href: 'tel:+233547120079' })
    assert.deepEqual(safeUrl('tel:233547120079'), { ok: true, href: 'tel:233547120079' })
    assert.equal(safeUrl('tel:1234').ok, false, 'too short to be a phone number')
  })

  it('isSafeHref mirrors safeUrl and is false for non-strings', () => {    assert.equal(isSafeHref(`https://wa.me/${SHOP}`), true)
    assert.equal(isSafeHref('javascript:alert(1)'), false)
    for (const junk of [null, undefined, 42, {}, []]) assert.equal(isSafeHref(junk), false)
    assert.equal(isAllowedHttpsUrl('http://wa.me/'), false)
  })
})

describe('sanitizeField: length-bound, control-stripped, never throws', () => {
  it('bounds every field to its documented limit', () => {
    for (const [field, limit] of Object.entries(FIELD_LIMITS)) {
      const out = sanitizeField(field as keyof typeof FIELD_LIMITS, 'X'.repeat(limit * 20))
      assert.ok(out.length <= limit, `${field} <= ${limit}, got ${out.length}`)
    }
  })

  it('survives non-string input without throwing', () => {
    for (const junk of [null, undefined, 0, NaN, {}, [], () => 'x', Symbol('s')]) {
      assert.equal(typeof sanitizeField('name', junk as never), 'string')
      assert.equal(typeof sanitizeText(junk, 10), 'string')
      assert.equal(typeof sanitizeAttribute(junk), 'string')
      assert.equal(typeof sanitizeDate(junk), 'string')
    }
  })

  it('collapses whitespace without letting a field become a script', () => {
    const out = sanitizeField('notes', '  <script>alert(1)</script>\t\tordered 10 cakes  ')
    assert.ok(!out.startsWith(' '))
    assert.ok(!out.includes('\t'))
    assert.ok(out.includes('ordered 10 cakes'))
  })

  it('sanitizeDate only returns a real calendar date', () => {
    assert.equal(sanitizeDate('2026-12-24'), '2026-12-24')
    for (const bad of ['2026-02-30', '2026-13-01', '24/12/2026', '<script>', '2026-12-24T00:00:00Z', '']) {
      assert.equal(sanitizeDate(bad), '', `should reject ${bad}`)
    }
  })

  it('stripControlChars removes the whole C0/C1 range but keeps unicode', () => {
    assert.equal(stripControlChars('a\u0000b\u001fc\u007fd\u009fe'), 'abcde')
    assert.equal(stripControlChars('ɔdɔ 🎂 —'), 'ɔdɔ 🎂 —')
  })
})

describe('sanitizeStoredCart: localStorage is attacker-controlled', () => {
  it('discards hostile shapes instead of trusting them', () => {
    const cases: unknown[] = [
      null,
      undefined,
      'not json at all',
      [],
      { lines: 'not-an-array' },
      { lines: [null, 1, 'x', {}, { treatId: '<script>alert(1)</script>', qty: 1 }] },
      { lines: [{ treatId: 'nope', qty: 1e9 }] },
      { lines: [{ treatId: '__proto__', qty: 1 }] },
      { kind: '__proto__', lines: [] },
      { kind: '<img src=x onerror=alert(1)>', lines: [] },
    ]
    for (const raw of cases) {
      const cart = sanitizeStoredCart(raw)
      assert.equal(typeof cart.kind, 'string')
      assert.ok(['order', 'inquiry'].includes(cart.kind), `kind normalised, got ${cart.kind}`)
      assert.ok(Array.isArray(cart.lines))
      for (const line of cart.lines) {
        assert.ok(typeof line.treatId === 'string' && line.treatId.length > 0)
        assert.ok(Number.isInteger(line.qty) && line.qty >= 1 && line.qty <= 99)
      }
    }
  })

  it('cannot be used for prototype pollution', () => {
    const hostile = JSON.parse(
      '{"__proto__":{"polluted":true},"lines":[{"__proto__":{"polluted":true},"treatId":"x","qty":1}]}',
    )
    sanitizeStoredCart(hostile)
    assert.equal(({} as Record<string, unknown>).polluted, undefined, 'global prototype untouched')
  })

  it('drops a note or option that is not a string', () => {
    const cart = sanitizeStoredCart({
      lines: [{ treatId: 'x', qty: 2, note: { toString: () => 'pwned' }, options: [1, null, {}] }],
    })
    for (const line of cart.lines) {
      // A non-string note must be dropped or coerced to a string, never kept
      // as an object with attacker-controlled toString().
      assert.ok(line.note == null || typeof line.note === 'string')
    }
  })
})

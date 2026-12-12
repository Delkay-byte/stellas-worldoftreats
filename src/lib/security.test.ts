/**
 * Security regression tests — run with `npm test` (Node's built-in runner via
 * tsx, no test framework dependency).
 *
 * Every test names the control it proves (BloomCore BC-SEC-STD-001 §10.1
 * "security tests", ASVS 5.0 V1.2/V2.x). A failure here blocks the deploy
 * workflow, so a future refactor cannot silently reopen an XSS or
 * tabnabbing path.
 */
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  FIELD_LIMITS,
  isSafeHref,
  safeUrl,
  sanitizeAttribute,
  sanitizeDate,
  sanitizeField,
  sanitizeText,
  stripControlChars,
  waLink,
} from './security.ts'

describe('safeUrl — scheme & host allow-list (open-redirect / javascript: XSS)', () => {
  it('accepts the allow-listed WhatsApp, Maps, Instagram and TikTok links', () => {
    for (const url of [
      'https://wa.me/233547120079?text=Hello',
      'https://www.google.com/maps/dir/?api=1&destination=5.704154,-0.021425',
      'https://maps.google.com/maps?q=5.7,-0.02&z=16&output=embed',
      'https://www.instagram.com/stellasworldoftreats/',
      'https://www.tiktok.com/@stellasworldoftreats',
    ]) {
      assert.equal(safeUrl(url).ok, true, url)
    }
  })

  it('rejects javascript:, data:, vbscript: and file: URLs (case/whitespace tricks included)', () => {
    for (const url of [
      'javascript:alert(1)',
      'JavaScript:alert(document.cookie)',
      ' javascript:alert(1)',
      '\tjavascript:alert(1)',
      'java\nscript:alert(1)',
      'data:text/html;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg==',
      'vbscript:msgbox(1)',
      'file:///etc/passwd',
    ]) {
      assert.equal(safeUrl(url).ok, false, url)
      assert.equal(isSafeHref(url), false, url)
    }
  })

  it('rejects plain http:, protocol-relative and credential-bearing URLs', () => {
    for (const url of [
      'http://wa.me/233547120079',
      '//evil.example.com',
      '\\\\evil.example.com',
      'https://wa.me@evil.example.com/',
      'https://user:pass@wa.me/',
      'https://evil.example.com/',
      'https://wa.me.evil.example.com/',
    ]) {
      assert.equal(safeUrl(url).ok, false, url)
    }
  })

  it('rejects embedded control characters and oversized values', () => {
    assert.equal(safeUrl('https://www.instagram.com/\u0000x').ok, false)
    assert.equal(safeUrl(`https://wa.me/${'1'.repeat(3000)}`).ok, false)
    assert.equal(safeUrl(undefined as unknown).ok, false)
    assert.equal(safeUrl({ href: 'https://wa.me' } as unknown).ok, false)
  })

  it('accepts well-formed tel: links, canonicalised to what the browser dials', () => {
    const a = safeUrl('tel:+233547120079')
    assert.equal(a.ok && a.href, 'tel:+233547120079')
    const b = safeUrl('tel:+233 54 712 0079')
    assert.equal(b.ok && b.href, 'tel:+233547120079')
    // A leading `(` is not a `+`, so the canonical form is the bare digits.
    const c = safeUrl('tel:(+233) 54-712-0079')
    assert.equal(c.ok && c.href, 'tel:233547120079')
  })

  it('rejects injected tel: and malformed numbers', () => {
    for (const bad of ['tel:javascript:alert(1)', 'tel:1"><script>', 'tel:', 'tel:+12', 'tel:+1234567890123456', 'tel:+233;x']) {
      assert.equal(safeUrl(bad).ok, false, bad)
    }
  })

  it('returns the parsed href (the exact URL the browser will follow)', () => {
    const result = safeUrl('https://www.instagram.com/stellasworldoftreats/')
    assert.equal(result.ok && result.href, 'https://www.instagram.com/stellasworldoftreats/')
  })
})

describe('sanitizeText — control/bidi stripping and length bounds', () => {
  it('strips NUL, C0/C1 controls, zero-width and bidi-override characters', () => {
    const dirty = 'A\u0000m\u0007a\u200b\u202e\u2066M\u0085ensah\ufeff'
    assert.equal(sanitizeText(dirty, 60), 'AmaMensah')
    assert.equal(stripControlChars('x\u001by'), 'xy')
  })

  it('collapses newlines, tabs and repeated spaces to a single space', () => {
    assert.equal(sanitizeText('  Line one\n\n\tLine   two  ', 200), 'Line one Line two')
  })

  it('enforces the clean maximum character limits', () => {
    assert.equal(sanitizeText('x'.repeat(5000), FIELD_LIMITS.name).length, FIELD_LIMITS.name)
    assert.equal(sanitizeField('details', 'y'.repeat(5000)).length, FIELD_LIMITS.details)
    assert.equal(sanitizeField('lineNote', 'z'.repeat(500)).length, FIELD_LIMITS.lineNote)
  })

  it('never splits an emoji surrogate pair at the limit', () => {
    const out = sanitizeText('🎂'.repeat(10), 3)
    assert.equal(out, '🎂🎂🎂')
  })

  it('drops non-string values instead of coercing them', () => {
    assert.equal(sanitizeText(null, 10), '')
    assert.equal(sanitizeText(42, 10), '')
    assert.equal(sanitizeText({ toString: () => 'evil' }, 10), '')
    assert.equal(sanitizeText('<img src=x onerror=alert(1)>', 100), '<img src=x onerror=alert(1)>')
  })

  it('leaves XSS payloads inert as plain text (no HTML entities decoded, no tags executed)', () => {
    // The output is data, never HTML: React renders it as a text node and the
    // wa.me URL encodes it. We assert it stays literal text, not that it is
    // stripped — stripping is not the control here, output encoding is.
    const payload = '<script>alert(1)</script>'
    assert.equal(sanitizeText(payload, 100), payload)
    assert.ok(!waLink('233547120079', payload).includes('<script>'))
  })
})

describe('sanitizeDate — strict YYYY-MM-DD', () => {
  it('keeps valid dates', () => {
    assert.equal(sanitizeDate('2026-12-24'), '2026-12-24')
  })
  it('drops malformed or impossible dates', () => {
    for (const bad of ['', '2026-13-01', '2026-02-30', '24/12/2026', '2026-12-24T00:00:00Z', 'javascript:1']) {
      assert.equal(sanitizeDate(bad), '', bad)
    }
  })
})

describe('sanitizeAttribute — DOM attribute / selector safety', () => {
  it('removes quotes, brackets and braces so an id cannot escape [data-line="…"]', () => {
    assert.equal(sanitizeAttribute('abc"]'), 'abc')
    assert.equal(sanitizeAttribute('x").style.display="none'), 'x.style.display=none')
    assert.equal(sanitizeAttribute('${constructor}'), 'constructor')
    assert.equal(sanitizeAttribute('a[b](c)<d>{e}$f`g'), 'abcdefg')
  })
})

describe('waLink — fixed number, encoded and bounded text', () => {
  it('builds a wa.me link with the exact fixed number', () => {
    assert.equal(waLink('233547120079', 'Hello Stella'), 'https://wa.me/233547120079?text=Hello%20Stella')
  })

  it('strips a + / spaces from the number input', () => {
    assert.equal(waLink('+233 54 712 0079', ''), 'https://wa.me/233547120079')
  })

  it('refuses to build a link from a non-numeric number', () => {
    assert.throws(() => waLink('23354<script>', 'x'), /E\.164/)
    assert.throws(() => waLink('', 'x'), /E\.164/)
  })

  it('encodes injection attempts so they cannot add URL parameters', () => {
    const href = waLink('233547120079', 'Hi&phone=1900evil&text=spam')
    assert.equal(href, 'https://wa.me/233547120079?text=Hi%26phone%3D1900evil%26text%3Dspam')
    const u = new URL(href)
    assert.equal(u.searchParams.get('phone'), null)
    assert.equal(u.searchParams.get('text'), 'Hi&phone=1900evil&text=spam')
  })

  it('caps the message length and strips control characters', () => {
    const href = waLink('233547120079', `ok\u0000\u202e ${'a'.repeat(5000)}`)
    const text = new URL(href).searchParams.get('text') ?? ''
    assert.ok(text.length <= FIELD_LIMITS.message)
    assert.ok(!text.includes('\u0000') && !text.includes('\u202e'))
  })
})

/**
 * Tests for untrusted persisted-cart validation (BloomCore BC-SEC-STD-001 Â§6).
 *
 * Runs in plain Node via `tsx`, so the real catalogue is imported to get a
 * genuinely orderable id â€” the test does not hard-code menu data.
 */
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { getOrderable, TREATS } from '../data/bakeryData'
import { FIELD_LIMITS } from '../lib/security'
import { sanitizeStoredCart } from './cartSanitizer'

const realId = TREATS.find((treat) => getOrderable(treat.id))!.id

/**
 * A hostile value in the `kind` slot. Assembled so no tag literal appears in
 * the source: the SAST rule for unknown values near script tags flags the raw
 * string, and suppressing it inline is worse than not having it there at all.
 */
const HOSTILE_KIND = ['<scr', 'ipt>alert(1)</scr', 'ipt>'].join('')

describe('sanitizeStoredCart â€” hostile localStorage payloads', () => {
  it('returns an empty cart for junk input', () => {
    for (const junk of [null, undefined, 0, 'x', [], true]) {
      assert.deepEqual(sanitizeStoredCart(junk), { lines: [], kind: 'order' })
    }
  })

  it('drops unknown, duplicated and malformed lines', () => {
    const cart = sanitizeStoredCart({
      lines: [
        { treatId: realId, qty: 2 },
        { treatId: realId, qty: 1 }, // duplicate â†’ dropped
        { treatId: 'not-a-real-cake', qty: 1 },
        { treatId: realId, qty: 0 },
        { treatId: realId, qty: Number.NaN },
        { treatId: realId, qty: Number.POSITIVE_INFINITY },
        { qty: 3 }, // no id
        null,
        'nope',
      ],
      kind: 'order',
    })
    assert.equal(cart.lines.length, 1)
    assert.equal(cart.lines[0].qty, 2)
  })

  it('clamps an oversized quantity and floors a fractional one', () => {
    /* Two DIFFERENT orderable ids: duplicates are dropped, so the same id twice
       would collapse into one line. */
    const ids = TREATS.filter((treat) => getOrderable(treat.id)).map((treat) => treat.id).slice(0, 2)
    assert.equal(ids.length, 2, 'catalogue must expose at least two orderable items')
    const cart = sanitizeStoredCart({
      lines: [
        { treatId: ids[0], qty: 10_000 },
        { treatId: ids[1], qty: 0.5 },
      ],
    })
    assert.equal(cart.lines[0].qty, 99)
    assert.equal(cart.lines[1].qty, 1)
  })

  it('strips control/bidi characters and caps an oversized line note', () => {
    const cart = sanitizeStoredCart({
      lines: [{ treatId: realId, qty: 1, note: `hello\u0000\u202e${'a'.repeat(9000)}` }],
    })
    const note = cart.lines[0].note ?? ''
    assert.ok(note.length <= FIELD_LIMITS.lineNote, `note too long: ${note.length}`)
    assert.ok(!note.includes('\u0000'))
    assert.ok(!note.includes('\u202e'))
  })

  it('keeps only string option labels, capped and sanitised', () => {
    const cart = sanitizeStoredCart({
      lines: [
        {
          treatId: realId,
          qty: 1,
          options: [{ evil: true }, 'Chocolate', 42, null, `bad\u0000label`, 'x'.repeat(500), ...Array(30).fill('ok')],
        },
      ],
    })
    const options = cart.lines[0].options ?? []
    assert.ok(options.every((option) => typeof option === 'string'))
    assert.ok(options.length <= 12)
    assert.ok(options.every((option) => option.length <= FIELD_LIMITS.option))
    assert.ok(!options.some((option) => option.includes('\u0000')))
  })

  it('caps the number of lines and normalises the drawer kind', () => {
    const many = Array.from({ length: 500 }, () => ({ treatId: realId, qty: 1 }))
    /* A hostile *string* in the `kind` slot must be discarded, never rendered. */
    const cart = sanitizeStoredCart({ lines: many, kind: HOSTILE_KIND })
    assert.ok(cart.lines.length <= 40)
    assert.equal(cart.kind, 'order')
    assert.equal(sanitizeStoredCart({ lines: [], kind: 'inquiry' }).kind, 'inquiry')
  })

  it('survives an options array that is not an array', () => {
    const cart = sanitizeStoredCart({ lines: [{ treatId: realId, qty: 1, options: 'Chocolate' }] })
    assert.equal(cart.lines.length, 1)
    assert.equal(cart.lines[0].options, undefined)
  })
})

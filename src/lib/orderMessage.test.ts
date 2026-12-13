import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { buildOrderMessage, cakeVariantId, formatGHS } from '../data/bakeryData'

describe('buildOrderMessage - professional WhatsApp order slip', () => {
  it('formats a single product with quantity and line subtotal', () => {
    const msg = buildOrderMessage([{ treatId: 'chocolate-truffle', qty: 2 }], { kind: 'order' })
    assert.match(msg, /^Hello Stella's World of Treats! 👋/)
    assert.ok(msg.includes('🧁 MY ORDER'))
    assert.ok(msg.includes('1. Chocolate Truffle Layer Cake'))
    assert.ok(msg.includes('Quantity: 2'))
    assert.ok(msg.includes(`Subtotal: ${formatGHS(700)}`))
    assert.ok(msg.includes('💰 ORDER SUMMARY'))
    assert.ok(msg.includes(`Estimated Total: ${formatGHS(700)}`))
    assert.ok(msg.includes('Thank you! 😊'))
    assert.ok(!msg.includes('Sent from your website.'))
  })

  it('lists several products and sums the subtotal', () => {
    const msg = buildOrderMessage(
      [
        { treatId: 'chocolate-truffle', qty: 2 },
        { treatId: 'vanilla-berry', qty: 1 },
      ],
      { kind: 'order' },
    )
    assert.ok(msg.includes('1. Chocolate Truffle Layer Cake'))
    assert.ok(msg.includes('2. Vanilla Berry Cake'))
    assert.ok(msg.includes(`Subtotal: ${formatGHS(1020)}`))
    assert.ok(msg.includes(`Estimated Total: ${formatGHS(1020)}`))
  })

  it('labels size, layers and finish for a customised cake', () => {
    const id = cakeVariantId('10 Inch', 'triple', 'buttercream')
    const msg = buildOrderMessage([{ treatId: id, qty: 1 }], { kind: 'order' })
    assert.ok(msg.includes('Size: 10 Inch'))
    assert.ok(msg.includes('Layers: Triple Layer'))
    assert.ok(msg.includes('Finish: Buttercream (BC)'))
  })

  it('uses the website summary for discount, delivery and total', () => {
    const msg = buildOrderMessage([{ treatId: 'celebration-box', qty: 1 }], { kind: 'order' }, {
      subtotal: 680,
      saved: 100,
      deliveryFee: 50,
      total: 630,
    })
    assert.ok(msg.includes(`Subtotal: ${formatGHS(680)}`))
    assert.ok(msg.includes(`Discount: -${formatGHS(100)}`))
    assert.ok(msg.includes(`Delivery: ${formatGHS(50)}`))
    assert.ok(msg.includes(`Estimated Total: ${formatGHS(630)}`))
  })

  it('never repeats the promotion name and only claims it applied when a saving exists', () => {
    const withoutSaving = buildOrderMessage([{ treatId: 'chocolate-truffle', qty: 1 }], { kind: 'order' })
    assert.ok(!/Christmas promo Christmas Promo/i.test(withoutSaving))
    assert.ok(withoutSaving.includes('🎄 PROMOTION'))
    assert.ok(withoutSaving.includes("Please confirm the promotion's availability and eligibility for this order."))
    assert.ok(!withoutSaving.includes('has been applied'))

    const withSaving = buildOrderMessage([{ treatId: 'celebration-box', qty: 1 }], { kind: 'order' }, {
      subtotal: 680,
      saved: 100,
      total: 680,
    })
    assert.ok(withSaving.includes('The promotion has been applied to the prices above.'))
  })

  it('omits empty sections when no customer or delivery details were supplied', () => {
    const msg = buildOrderMessage([{ treatId: 'chocolate-truffle', qty: 1 }], { kind: 'order' })
    assert.ok(!msg.includes('👤 CUSTOMER DETAILS'))
    assert.ok(!msg.includes('🚚 DELIVERY DETAILS'))
    assert.ok(!msg.includes('🏪 COLLECTION DETAILS'))
  })

  it('adds customer and delivery details only when supplied', () => {
    const msg = buildOrderMessage([{ treatId: 'chocolate-truffle', qty: 1 }], {
      kind: 'order',
      name: 'Ama',
      area: 'Community 22, Tema',
      date: '2026-12-20',
    })
    assert.ok(msg.includes('👤 CUSTOMER DETAILS'))
    assert.ok(msg.includes('Name: Ama'))
    assert.ok(msg.includes('🚚 DELIVERY DETAILS'))
    assert.ok(msg.includes('Delivery location: Community 22, Tema'))
    assert.ok(msg.includes('Preferred date: 2026-12-20'))
  })

  it('switches to a collection heading for pickup orders', () => {
    const msg = buildOrderMessage([{ treatId: 'chocolate-truffle', qty: 1 }], {
      kind: 'order',
      area: 'Pickup',
    })
    assert.ok(msg.includes('🏪 COLLECTION DETAILS'))
    assert.ok(!msg.includes('🚚 DELIVERY DETAILS'))
  })

  it('includes per-line options and notes', () => {
    const msg = buildOrderMessage(
      [{ treatId: 'chocolate-truffle', qty: 1, options: ['Extra candle set'], note: 'Happy birthday Ada' }],
      { kind: 'order' },
    )
    assert.ok(msg.includes('Options: Extra candle set'))
    assert.ok(msg.includes('Note: Happy birthday Ada'))
  })
})

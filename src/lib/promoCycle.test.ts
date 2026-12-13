import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { nextCycleIndex } from './promoCycle'

describe('nextCycleIndex', () => {
  it('starts at the first item when no previous index exists', () => {
    assert.equal(nextCycleIndex(5, -1), 0)
    assert.equal(nextCycleIndex(5, Number.NaN), 0)
  })

  it('advances one step and wraps', () => {
    assert.equal(nextCycleIndex(5, 0), 1)
    assert.equal(nextCycleIndex(5, 3), 4)
    assert.equal(nextCycleIndex(5, 4), 0)
  })

  it('normalises a stale or out-of-range stored value', () => {
    assert.equal(nextCycleIndex(5, 99), 0)
    assert.equal(nextCycleIndex(5, -7), 4)
  })

  it('returns -1 for an empty pool', () => {
    assert.equal(nextCycleIndex(0, 2), -1)
    assert.equal(nextCycleIndex(-3, 0), -1)
  })
})

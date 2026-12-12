/**
 * Untrusted persisted-cart validation (BloomCore BC-SEC-STD-001 §6).
 *
 * `localStorage` is shared, unauthenticated input: any script on this origin,
 * a browser extension, or a user with devtools can write to it. The cart is
 * therefore re-validated every time it is read, so a tampered entry can never
 * smuggle control characters or an unbounded blob into the WhatsApp message
 * (XSS via prompt injection is impossible here, but a 5 MB note would still
 * freeze the drawer and pollute the outgoing text).
 *
 * Lives in its own module (no React, no DOM) so it is directly unit-tested in
 * `cartSanitizer.test.ts`.
 */
import { getOrderable, type InquiryKind, type OrderLine } from '../data/bakeryData'
import { FIELD_LIMITS, sanitizeText } from '../lib/security'

export interface StoredCart {
  lines: OrderLine[]
  kind: InquiryKind
}

const MAX_LINES = 40
const MAX_OPTIONS = 12
const MAX_QTY = 99

export function sanitizeStoredCart(raw: unknown): StoredCart {
  const empty: StoredCart = { lines: [], kind: 'order' }
  if (!raw || typeof raw !== 'object') return empty

  const parsed = raw as Partial<StoredCart>
  const seen = new Set<string>()

  const lines: OrderLine[] = (Array.isArray(parsed.lines) ? parsed.lines : [])
    .filter((line) => {
      if (!line || typeof line.treatId !== 'string') return false
      /* Only ids the catalogue actually knows — a stranger id can never reach
         the message builder. */
      if (!getOrderable(line.treatId)) return false
      if (!Number.isFinite(line.qty) || line.qty <= 0) return false
      if (seen.has(line.treatId)) return false /* no duplicated cart lines */
      seen.add(line.treatId)
      return true
    })
    .map((line) => ({
      treatId: line.treatId,
      qty: Math.min(MAX_QTY, Math.max(1, Math.floor(line.qty))),
      note: typeof line.note === 'string' ? sanitizeText(line.note, FIELD_LIMITS.lineNote) : undefined,
      options:
        Array.isArray(line.options) && line.options.length > 0
          ? line.options
              .filter((option): option is string => typeof option === 'string')
              .slice(0, MAX_OPTIONS)
              .map((option) => sanitizeText(option, FIELD_LIMITS.option))
              .filter(Boolean)
          : undefined,
    }))
    .slice(0, MAX_LINES)

  return { lines, kind: parsed.kind === 'inquiry' ? 'inquiry' : 'order' }
}

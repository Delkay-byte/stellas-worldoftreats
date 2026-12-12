import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import {
  TREATS,
  getOrderable,
  type CategoryId,
  type InquiryKind,
  type OrderLine,
  type Orderable,
} from '../data/bakeryData'
import { FIELD_LIMITS, sanitizeText } from '../lib/security'
import { sanitizeStoredCart, type StoredCart } from './cartSanitizer'

/* ── Types ──────────────────────────────────────────────────────────────── */

interface StoreValue {
  lines: OrderLine[]
  totals: { units: number; subtotal: number; estimated: boolean; saved: number }
  kind: InquiryKind
  /** Drawer + navigation state */
  isOpen: boolean
  filter: 'all' | CategoryId
  toast: string | null
  /** Item id the drawer should scroll to + focus after opening (null = drawer top) */
  focusTarget: string | null
  openDrawer: (options?: { focus?: string; kind?: InquiryKind }) => void
  closeDrawer: () => void
  setKind: (kind: InquiryKind) => void
  add: (treatId: string, options?: { qty?: number; opts?: string[]; open?: boolean }) => void
  setQty: (treatId: string, qty: number) => void
  toggleOption: (treatId: string, label: string) => void
  setLineNote: (treatId: string, note: string) => void
  remove: (treatId: string) => void
  clear: () => void
  setFilter: (f: 'all' | CategoryId) => void
  notify: (message: string) => void
}

const StoreContext = createContext<StoreValue | null>(null)
const STORAGE_KEY = 'stellas-basket-v2'

/* Line unit price including add-ons */
export const lineUnitPrice = (line: OrderLine): number => {
  const item = getOrderable(line.treatId)
  if (!item) return 0
  const opts = 'options' in item ? item.options : undefined
  const extras = (line.options ?? []).reduce(
    (sum, label) => sum + (opts?.find((o) => o.label === label)?.priceDelta ?? 0),
    0,
  )
  return item.price + extras
}

/**
 * localStorage is shared, unauthenticated input: any script on this origin, a
 * browser extension, or a user with devtools can write it. Everything read
 * back is re-validated and length-bounded, so a tampered cart can never
 * smuggle control characters or an unbounded blob into the WhatsApp message
 * (or bloat the page). BloomCore BC-SEC-STD-001 §6 — treat client state as
 * untrusted on read.
 */
function readStored(): StoredCart {
  if (typeof window === 'undefined') return { lines: [], kind: 'order' }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return { lines: [], kind: 'order' }
    return sanitizeStoredCart(JSON.parse(raw))
  } catch {
    return { lines: [], kind: 'order' }
  }
}

/* ── Provider ───────────────────────────────────────────────────────────── */

export function StoreProvider({ children }: { children: ReactNode }) {
  const initial = useMemo(readStored, [])
  const [lines, setLines] = useState<OrderLine[]>(initial.lines)
  const [kind, setKindState] = useState<InquiryKind>(initial.kind)
  const [isOpen, setIsOpen] = useState(false)
  const [filter, setFilter] = useState<'all' | CategoryId>('all')
  const [toast, setToast] = useState<string | null>(null)
  const [focusTarget, setFocusTarget] = useState<string | null>(null)

  const toastTimer = useRef<number | undefined>(undefined)
  const returnFocus = useRef<HTMLElement | null>(null)

  /* Persist basket */
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ lines, kind }))
    } catch {
      /* storage may be full / blocked — basket still works in-memory */
    }
  }, [lines, kind])

  /* Toast auto-dismiss (cleared on unmount) */
  const notify = useCallback((message: string) => {
    setToast(message)
    window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToast(null), 2800)
  }, [])

  useEffect(() => () => window.clearTimeout(toastTimer.current), [])

  /* Drawer --------------------------------------------------------------- */
  const openDrawer = useCallback((options?: { focus?: string; kind?: InquiryKind }) => {
    if (options?.kind) setKindState(options.kind)
    setFocusTarget(options?.focus ?? null)
    returnFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    setIsOpen(true)
  }, [])

  const closeDrawer = useCallback(() => {
    setIsOpen(false)
    setFocusTarget(null)
    returnFocus.current?.focus({ preventScroll: true })
    returnFocus.current = null
  }, [])

  const setKind = useCallback((next: InquiryKind) => setKindState(next), [])

  /* Lock scroll + Escape to close while drawer is open */
  useEffect(() => {
    if (!isOpen) return
    const html = document.documentElement
    const prev = html.style.overflow
    html.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeDrawer()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      html.style.overflow = prev
      window.removeEventListener('keydown', onKey)
    }
  }, [isOpen, closeDrawer])

  /* Basket --------------------------------------------------------------- */
  const add = useCallback<StoreValue['add']>(
    (treatId, options) => {
      const item = getOrderable(treatId)
      if (!item) return
      const qty = Math.max(1, options?.qty ?? 1)
      setLines((prev) => {
        const existing = prev.find((l) => l.treatId === treatId)
        if (existing) {
          return prev.map((l) =>
            l.treatId === treatId
              ? { ...l, qty: l.qty + qty, options: options?.opts ?? l.options }
              : l,
          )
        }
        return [...prev, { treatId, qty, options: options?.opts }]
      })
      notify(`${item.name} added to your basket`)
      if (options?.open) openDrawer({ focus: treatId, kind: 'order' })
    },
    [notify, openDrawer],
  )

  const setQty = useCallback((treatId: string, qty: number) => {
    setLines((prev) =>
      qty <= 0
        ? prev.filter((l) => l.treatId !== treatId)
        : prev.map((l) => (l.treatId === treatId ? { ...l, qty } : l)),
    )
  }, [])

  const toggleOption = useCallback((treatId: string, label: string) => {
    setLines((prev) =>
      prev.map((l) => {
        if (l.treatId !== treatId) return l
        const has = l.options?.includes(label)
        return {
          ...l,
          options: has ? l.options?.filter((o) => o !== label) : [...(l.options ?? []), label],
        }
      }),
    )
  }, [])

  const setLineNote = useCallback((treatId: string, note: string) => {
    const bounded = sanitizeText(note, FIELD_LIMITS.lineNote)
    setLines((prev) => prev.map((l) => (l.treatId === treatId ? { ...l, note: bounded } : l)))
  }, [])

  const remove = useCallback((treatId: string) => {
    setLines((prev) => prev.filter((l) => l.treatId !== treatId))
  }, [])

  const clear = useCallback(() => setLines([]), [])

  /* Totals -----------------------------------------------------------------
     Only fixed-price items add to a trustworthy number. "from" prices and
     quote-only commissions are flagged so the summary never over-promises.
     `saved` tracks promo discounts on packs. */
  const totals = useMemo(() => {
    let units = 0
    let subtotal = 0
    let saved = 0
    let estimated = false
    for (const line of lines) {
      const item: Orderable | undefined =
        getOrderable(line.treatId) ?? TREATS.find((t) => t.id === line.treatId)
      if (!item) continue
      units += line.qty
      if (item.price > 0 && item.priceMode === 'fixed') {
        subtotal += lineUnitPrice(line) * line.qty
        if (item.wasPrice && item.wasPrice > item.price) {
          saved += (item.wasPrice - item.price) * line.qty
        }
      } else {
        estimated = true
      }
    }
    return { units, subtotal, estimated, saved }
  }, [lines])

  const value = useMemo<StoreValue>(
    () => ({
      lines,
      totals,
      kind,
      isOpen,
      filter,
      toast,
      focusTarget,
      openDrawer,
      closeDrawer,
      setKind,
      add,
      setQty,
      toggleOption,
      setLineNote,
      remove,
      clear,
      setFilter,
      notify,
    }),
    [
      lines,
      totals,
      kind,
      isOpen,
      filter,
      toast,
      focusTarget,
      openDrawer,
      closeDrawer,
      setKind,
      add,
      setQty,
      toggleOption,
      setLineNote,
      remove,
      clear,
      notify,
    ],
  )

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useStore(): StoreValue {
  const ctx = useContext(StoreContext)
  if (!ctx) throw new Error('useStore must be used inside <StoreProvider>')
  return ctx
}

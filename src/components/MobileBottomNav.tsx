import { CakeSlice, Home, MessageCircle, ShoppingBag } from 'lucide-react'
import { useStore } from '../store/StoreContext'

interface MobileBottomNavProps {
  activeSection: string
}

/**
 * Thumb-reach navigation for mobile. Fixed to the bottom with safe-area
 * padding; every target is ≥48px. `Order` opens the live basket drawer.
 */
export function MobileBottomNav({ activeSection }: MobileBottomNavProps) {
  const { totals, openDrawer, isOpen } = useStore()

  const inquiryActive = activeSection === 'inquire' || activeSection === 'events' || activeSection === 'location'

  const items = [
    { key: 'home', label: 'Home', icon: Home, href: '#home', active: activeSection === 'home' && !isOpen },
    {
      key: 'menu',
      label: 'Menu',
      icon: CakeSlice,
      href: '#menu',
      active: (activeSection === 'menu' || activeSection === 'compare' || activeSection === 'craft' || activeSection === 'packs') && !isOpen,
    },
    {
      key: 'inquire',
      label: 'Inquire',
      icon: MessageCircle,
      href: '#inquire',
      active: inquiryActive && !isOpen,
    },
  ]

  return (
    <nav
      aria-label="Mobile"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-line/80 bg-canvas/92 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden"
    >
      <ul className="grid h-16 grid-cols-4">
        {items.map((item) => {
          const Icon = item.icon
          return (
            <li key={item.key} className="contents">
              <a
                href={item.href}
                aria-current={item.active ? 'page' : undefined}
                className={`relative flex min-h-12 flex-col items-center justify-center gap-1 text-[10.5px] font-medium tracking-[0.02em] transition-colors ${
                  item.active ? 'text-ink' : 'text-ink-soft'
                }`}
              >
                <span
                  aria-hidden
                  className={`absolute top-0 h-[2px] w-7 rounded-full bg-ink transition-transform duration-300 ease-[var(--ease-craft)] ${
                    item.active ? 'scale-x-100' : 'scale-x-0'
                  }`}
                />
                <Icon className="h-[21px] w-[21px]" strokeWidth={item.active ? 2 : 1.6} />
                {item.label}
              </a>
            </li>
          )
        })}

        <li className="contents">
          <button
            type="button"
            onClick={() => openDrawer()}
            aria-expanded={isOpen}
            aria-label={`Order — ${totals.units} ${totals.units === 1 ? 'item' : 'items'} in basket`}
            className={`relative flex min-h-12 flex-col items-center justify-center gap-1 text-[10.5px] font-medium tracking-[0.02em] transition-colors ${
              isOpen ? 'text-ink' : 'text-ink-soft'
            }`}
          >
            <span
              aria-hidden
              className={`absolute top-0 h-[2px] w-7 rounded-full bg-ink transition-transform duration-300 ease-[var(--ease-craft)] ${
                isOpen ? 'scale-x-100' : 'scale-x-0'
              }`}
            />
            <span className="relative">
              <ShoppingBag className="h-[21px] w-[21px]" strokeWidth={isOpen ? 2 : 1.6} />
              {totals.units > 0 && (
                <span
                  key={totals.units}
                  className="tnum absolute -right-2.5 -top-1.5 grid h-[17px] min-w-[17px] place-items-center rounded-full bg-cocoa px-1 text-[10px] font-semibold leading-none text-cream ring-2 ring-canvas"
                  style={{ animation: 'rise-in 260ms var(--ease-craft) both' }}
                >
                  {totals.units > 99 ? '99+' : totals.units}
                </span>
              )}
            </span>
            Order
          </button>
        </li>
      </ul>
    </nav>
  )
}

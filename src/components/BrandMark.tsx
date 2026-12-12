import { BRAND } from '../data/bakeryData'

interface BrandMarkProps {
  className?: string
  /** Font size of the "Stella's" line; the sub-line is sized relatively */
  size?: 'sm' | 'md' | 'lg'
  onDark?: boolean
  as?: 'div' | 'span'
  /** Hide "worldoftreats" (used in the tight mobile top bar) */
  compact?: boolean
}

const SIZES = {
  sm: 'text-[1.2rem]',
  md: 'text-[1.55rem]',
  lg: 'text-[2rem]',
}

const LOGO_SIZES = {
  sm: 'h-8 w-8',
  md: 'h-10 w-10',
  lg: 'h-14 w-14',
}

/**
 * Brand lockup: Stella's circular logo beside "Stella's" on top and
 * "worldoftreats" snug underneath. The editorial serif keeps the hand-lettered feel.
 */
export function BrandMark({
  className = '',
  size = 'md',
  onDark = false,
  as = 'div',
  compact = false,
}: BrandMarkProps) {
  const Tag = as
  return (
    <Tag
      className={`brand-lockup flex select-none flex-row items-center gap-2.5 ${SIZES[size]} ${onDark ? 'text-cream' : 'text-ink'} ${className}`}
      aria-label={BRAND.name + ' ' + BRAND.sub}
    >
      <img
        src={BRAND.logo}
        alt={`${BRAND.name} ${BRAND.sub} logo`}
        width={256}
        height={256}
        loading="eager"
        decoding="async"
        className={`${LOGO_SIZES[size]} shrink-0 rounded-full object-cover ring-1 ${
          onDark ? 'ring-cream/20' : 'ring-ink/10'
        }`}
      />
      <span className="flex min-w-0 flex-col">
        <span className="relative pl-[0.02em] pr-[0.06em] font-semibold italic leading-none tracking-[-0.035em]">
          {BRAND.name}
          <span
            aria-hidden
            className={`absolute -right-[0.18em] top-[0.42em] h-[0.09em] w-[0.09em] rounded-full ${
              onDark ? 'bg-brass' : 'bg-caramel'
            }`}
          />
        </span>
        {!compact && (
          <span className="mt-[0.08em] pl-[0.9em] text-[0.54em] font-normal not-italic leading-none tracking-[0.01em] opacity-90">
            {BRAND.sub}
          </span>
        )}
      </span>
    </Tag>
  )
}

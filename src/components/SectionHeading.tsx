interface SectionHeadingProps {
  eyebrow: string
  title: [string, string]
  italicLine?: 0 | 1
  titleId?: string
  aside?: string
  tone?: 'light' | 'dark'
}

/** Shared editorial section header: small caps rail + two-line display title. */
export function SectionHeading({
  eyebrow,
  title,
  italicLine = 1,
  titleId,
  aside,
  tone = 'light',
}: SectionHeadingProps) {
  const dark = tone === 'dark'
  return (
    <div className="reveal grid gap-6 md:grid-cols-12 md:items-end md:gap-8">
      <div className="md:col-span-7 lg:col-span-8">
        <p className={`type-eyebrow flex items-center gap-3 ${dark ? 'text-brass' : 'text-caramel'}`}>
          <span className={`h-px w-8 ${dark ? 'bg-brass/60' : 'bg-caramel/60'}`} aria-hidden />
          {eyebrow}
        </p>
        <h2
          id={titleId}
          className={`type-display mt-4 text-[length:var(--text-display)] leading-[0.94] ${dark ? 'text-cream' : 'text-ink'}`}
        >
          <span className="block">{title[0]}</span>
          <span className={`block ${italicLine === 1 ? (dark ? 'italic text-blush' : 'italic text-cocoa') : ''}`}>
            {title[1]}
          </span>
        </h2>
      </div>
      {aside && (
        <p
          className={`max-w-md text-[14px] leading-relaxed md:col-span-5 md:pb-2 lg:col-span-4 ${
            dark ? 'text-cream/70' : 'text-ink-soft'
          }`}
        >
          {aside}
        </p>
      )}
    </div>
  )
}

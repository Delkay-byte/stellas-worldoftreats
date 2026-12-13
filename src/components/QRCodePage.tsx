import { useEffect, useState } from 'react'
import { ArrowUpRight, Copy, Download, Printer } from 'lucide-react'
import QRCode from 'qrcode'
import { BRAND, homeUrl } from '../data/bakeryData'
import { safeUrl } from '../lib/security'

export default function QRCodePage() {
  const [qrImage, setQrImage] = useState<string | null>(null)
  const [qrError, setQrError] = useState(false)
  const [copyMessage, setCopyMessage] = useState('')
  /* One source of truth: the destination shown is the destination encoded. */
  const destinationLabel = BRAND.websiteUrl.replace(/^https?:\/\//, '').replace(/\/$/, '')

  useEffect(() => {
    let active = true
    const previousTitle = document.title
    document.title = `Scan to visit ${BRAND.name} ${BRAND.sub}`

    const createBrandedQr = async () => {
      /* `BRAND.websiteUrl` is https-validated; refuse to encode anything else. */
      if (!safeUrl(BRAND.websiteUrl).ok) throw new Error('Website URL failed validation.')
      const canvas = await QRCode.toCanvas(BRAND.websiteUrl, {
        errorCorrectionLevel: 'H',
        margin: 4,
        width: 720,
        color: { dark: '#2b1b14', light: '#ffffff' },
      })
      const context = canvas.getContext('2d')
      if (!context) throw new Error('Could not access the QR canvas context.')

      const logo = new Image()
      await new Promise<void>((resolve, reject) => {
        logo.onload = () => resolve()
        logo.onerror = () => reject(new Error(`Could not load the bakery logo from ${BRAND.logo}.`))
        logo.src = BRAND.logo
      })

      const center = canvas.width / 2
      const badgeRadius = 72
      const logoSize = 108
      context.fillStyle = '#ffffff'
      context.strokeStyle = '#e4d9cb'
      context.lineWidth = 3
      context.beginPath()
      context.arc(center, center, badgeRadius, 0, Math.PI * 2)
      context.fill()
      context.stroke()
      context.drawImage(logo, center - logoSize / 2, center - logoSize / 2, logoSize, logoSize)

      if (active) setQrImage(canvas.toDataURL('image/png'))
    }

    void createBrandedQr()
      .catch((error: unknown) => {
        console.error('Could not generate the branded website QR code.', error)
        if (active) setQrError(true)
      })

    return () => {
      active = false
      document.title = previousTitle
    }
  }, [])

  const copyWebsite = async () => {
    try {
      await navigator.clipboard.writeText(BRAND.websiteUrl)
      setCopyMessage('Website link copied.')
    } catch {
      setCopyMessage('Copy was unavailable. Select the website address in the QR card.')
    }
  }

  return (
    <div className="qr-page min-h-dvh bg-canvas text-ink">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5 sm:px-8">
        <a href={homeUrl()} aria-label={`${BRAND.name} ${BRAND.sub} home`} className="flex items-center gap-3">
          <img src={BRAND.logo} alt="" className="h-11 w-11 rounded-full object-cover" />
          <span className="brand-lockup text-[1.05rem]">
            <span>{BRAND.name}</span>
            <span className="text-[0.72rem] font-normal tracking-[0.02em]">{BRAND.sub}</span>
          </span>
        </a>
        <a href={homeUrl()} className="min-h-12 rounded-full px-4 py-3 text-[12px] font-semibold text-ink-soft transition-colors hover:bg-shell hover:text-ink">
          Back to the shop
        </a>
      </header>

      <main className="mx-auto grid max-w-6xl items-center gap-10 px-5 pb-14 pt-5 sm:px-8 md:pb-20 md:pt-12 lg:grid-cols-[1fr_390px] lg:gap-16">
        <section className="max-w-xl">
          <p className="type-eyebrow flex items-center gap-3 text-caramel">
            <span className="h-px w-8 bg-caramel/60" aria-hidden />
            Share a little sweetness
          </p>
          <h1 className="type-display mt-5 text-[clamp(3rem,7vw,5.8rem)] leading-[0.94] text-ink">
            A little sweetness,
            <span className="block italic text-cocoa">one scan away.</span>
          </h1>
          <p className="mt-5 max-w-lg text-[15px] leading-relaxed text-ink-soft">
            Scan the code with your phone camera to explore Stella&apos;s cakes, cupcakes, Christmas
            treats and more. No typing needed.
          </p>
          <div className="qr-page__actions mt-8 flex flex-wrap gap-3">
            <a href={safeUrl(BRAND.websiteUrl).ok ? BRAND.websiteUrl : undefined} target="_blank" rel="noopener noreferrer" className="btn btn-primary">
              Visit the website
              <ArrowUpRight className="h-4 w-4" aria-hidden />
            </a>
            <button type="button" onClick={copyWebsite} className="btn btn-ghost">
              <Copy className="h-4 w-4" aria-hidden />
              Copy link
            </button>
            <button type="button" onClick={() => window.print()} className="btn btn-ghost">
              <Printer className="h-4 w-4" aria-hidden />
              Print this page
            </button>
          </div>
          <p className="mt-3 min-h-5 text-[13px] text-caramel" role="status" aria-live="polite">
            {copyMessage}
          </p>
        </section>

        <section className="qr-page__card mx-auto w-full max-w-[390px] rounded-[1.6rem] border border-line bg-white p-5 shadow-[0_26px_70px_-48px_rgba(43,27,20,0.5)] sm:p-7">
          <div className="flex items-center justify-between gap-3 border-b border-line pb-4">
            <div>
              <p className="type-eyebrow text-caramel">Scan to discover</p>
              <p className="type-display mt-1 text-[1.35rem] text-ink">Stella&apos;s world</p>
            </div>
            <span className="grid h-10 w-10 place-items-center rounded-full bg-shell text-cocoa" aria-hidden>
              ✦
            </span>
          </div>

          <div className="mt-5 grid aspect-square place-items-center overflow-hidden rounded-[1.1rem] bg-white p-2">
            {qrImage ? (
              <img
                src={qrImage}
                alt={`Branded QR code linking to ${BRAND.websiteUrl}`}
                className="h-full w-full object-contain"
                width={720}
                height={720}
              />
            ) : qrError ? (
              <p className="px-6 text-center text-sm text-ink-soft" role="alert">
                The QR code could not be generated. Use the website link to visit the shop.
              </p>
            ) : (
              <p className="text-sm text-ink-soft" role="status">Preparing your QR code…</p>
            )}
          </div>

          <a
            href={safeUrl(BRAND.websiteUrl).ok ? BRAND.websiteUrl : undefined}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 block break-all text-center text-[14px] font-semibold text-ink underline decoration-caramel/50 underline-offset-4"
          >
            {destinationLabel}
          </a>          <p className="mt-2 text-center text-[11px] text-ink-soft">Point your phone camera at the code</p>

          {qrImage && (
            <a
              href={qrImage}
              download="stellas-worldoftreats-qr.png"
              className="qr-page__actions btn btn-ghost mt-5 w-full"
            >
              <Download className="h-4 w-4" aria-hidden />
              Download QR image
            </a>
          )}
        </section>
      </main>

      <footer className="mx-auto max-w-6xl px-5 pb-8 text-center text-[11px] text-ink-soft sm:px-8">
        {BRAND.tagline}
      </footer>
    </div>
  )
}

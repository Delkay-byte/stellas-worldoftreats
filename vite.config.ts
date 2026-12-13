import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

/**
 * Base path — one knob for both hosts.
 *
 *  • GitHub Pages (project site)  → VITE_BASE_PATH=/<repo-name>/  (set in CI)
 *  • Cloudflare Pages / custom domain / local dev → unset, so `/`
 *
 * Everything that links to a public asset must go through `import.meta.env
 * .BASE_URL` (see `assetUrl` in `src/data/storeConfig.ts`), never a literal
 * `/images/…`.
 */
const base = process.env.VITE_BASE_PATH || '/'

/**
 * Absolute public origin for link previews, taken from the same JSON value
 * that feeds the QR code (`brand.websiteUrl`). Crawlers such as WhatsApp and
 * Telegram never run JavaScript, so og:image / twitter:image / og:url must be
 * absolute in the static HTML. Empty when the JSON value is missing or not
 * https; `%SITE_URL%` then falls back to the base path.
 */
const siteUrl = (() => {
  try {
    const data = JSON.parse(readFileSync(resolve(process.cwd(), 'src/data/stellas-worldoftreats-data.json'), 'utf8'))
    const value = String(data?.brand?.websiteUrl ?? '').trim()
    return /^https:\/\/[a-z0-9.-]+/i.test(value) ? value.replace(/\/+$/, '') + '/' : ''
  } catch {
    return ''
  }
})()

/**
 * Resolve the two hard-coded root-relative paths in `index.html` against the
 * base. Vite rewrites asset URLs it can see in the HTML, but these live in
 * `meta` `content` attributes and a `<link>` href it does not touch, so an
 * unpatched `og:image` would 404 on the GitHub Pages subpath and break every
 * WhatsApp / social link preview.
 */
function htmlBaseUrls(): Plugin {
  /**
   * Rewrite root-relative URLs Vite leaves alone: `meta` content (og:image,
   * twitter:image), the clickjacking guard <script>, and every href/src on the
   * standalone fallback pages (404.html, qr/index.html) — those are NOT run
   * through Vite's index.html pipeline. Already-based URLs are preserved.
   */
  const rewrite = (html: string) => {
    /* %SITE_URL% is absolute already; resolve it before the base pass. */
    const withSite = html.replaceAll('%SITE_URL%', siteUrl || base)
    if (!base || base === '/') return withSite
    return withSite.replace(/(href|content|src)="\/(?!\/)([^"]*)"/g, (match, attr, path) => {
      if (path.startsWith(base.replace(/^\//, ''))) return match // already based
      return `${attr}="${base}${path}"`
    })
  }
  return {
    name: 'stellas-html-base-urls',
    /* `post` runs AFTER Vite's own tag rewriting: `%BASE_URL%` is substituted
       and `href="/src/main.tsx"` is re-pointed by then. */
    transformIndexHtml: { order: 'post', handler: (html) => rewrite(html) },
    /** Vite only passes index.html through transformIndexHtml, so handle the
       standalone pages emitted from public/ here. */
    async closeBundle() {
      const cwd = process.cwd()
      const dist = resolve(cwd, 'dist')

      /* qr/index.html lives outside public/ (Vite would otherwise treat
         "qr" as a multi-page entry); copy it in after the bundle. */
      const qrSrc = resolve(cwd, 'qr/index.html')
      if (existsSync(qrSrc)) {
        mkdirSync(resolve(dist, 'qr'), { recursive: true })
        writeFileSync(resolve(dist, 'qr/index.html'), readFileSync(qrSrc, 'utf8'), 'utf8')
      }

      for (const file of ['404.html', 'qr/index.html']) {
        const full = resolve(dist, file)
        if (!existsSync(full)) continue
        /* Rewrite absolute URLs, and tell the SPA fallback where the app root
           is. Deliberately NOT a <base> tag: a root-relative base href would
           also retarget this page's own script/favicon URLs on a deep path. */
        const out = rewrite(readFileSync(full, 'utf8')).replaceAll('__APP_ROOT__', base)
        writeFileSync(full, out, 'utf8')
      }
    },
  }
}

export default defineConfig({
  base,
  plugins: [react(), tailwindcss(), htmlBaseUrls()],
  resolve: {
    // One physical React copy everywhere (CJS deps like lucide otherwise pull
    // a second entry point in dev and hooks throw "Invalid hook call").
    dedupe: ['react', 'react-dom'],
  },
  optimizeDeps: {
    include: ['react', 'react-dom', 'react-dom/client', 'react/jsx-dev-runtime', 'react/jsx-runtime', 'lucide-react'],
  },
  build: {
    // Static hosting: ship no source maps to the public (BC-SEC-STD-001 §8).
    sourcemap: false,
    rollupOptions: {
      output: {
        // Stable, content-hashed filenames — no inline scripts anywhere, so the
        // strict CSP in index.html needs no hashes or nonces.
        assetFileNames: 'assets/[name]-[hash][extname]',
      },
    },
  },
  server: {
    // 5178 avoids clashing with other dev servers on this machine.
    port: 5178,
    strictPort: true,
    host: true,
  },
})

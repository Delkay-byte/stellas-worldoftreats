/**
 * SPA deep-link fallback for GitHub Pages.
 *
 * GitHub Pages has no rewrite rules, so a path like `/stellas-worldoftreats/qr/`
 * is answered with public/404.html or the generated /qr/index.html. This hands
 * the route to the app, which then renders /#qr. `location.replace()` keeps the
 * 404/redirect URL out of history.
 *
 * The app root is `document.documentElement.dataset.appRoot`, injected at build
 * time from Vite's `base` (see vite.config.ts). It is NOT derived from a
 * `<base>` tag: a root-relative base href would also become the resolution
 * target for this script's own `src` and the favicon, which breaks on a deep
 * path. External file, so `script-src 'self'` holds (no inline JS).
 */
;(function spaFallback() {
  try {
    var root = document.documentElement.dataset.appRoot || '/'
    var rest = location.pathname.slice(root.length - (root.endsWith('/') ? 1 : 0))
    if (!rest || rest === '/') return
    if (/^\/?(index\.html)?$/.test(rest)) return
    /* Emit a clean hash route — "qr", not "qr/" — because App.tsx matches
       '#qr' exactly (and '#/qr'). A trailing slash would silently no-op and
       leave the visitor on the home page. */
    var route = rest.replace(/^\/+/, '').replace(/\/+$/, '')
    if (!route) return
    location.replace(root + '#' + route + location.search)
  } catch (_) {
    /* Nothing to do — the plain "Opening…" note and links stay visible. */
  }
})()

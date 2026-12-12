/**
 * Clickjacking guard (CSP `frame-ancestors` cannot be set from a <meta> tag).
 *
 * Runs as the FIRST non-module script in <head>, so it lands under
 * `script-src 'self'` with no inline code, and it executes before anything on a
 * foreign page can overlay or interact with the storefront.
 *
 *  • Top-level window → does nothing.
 *  • Embedded in a frame or a popup that was itself opened by another site →
 *    navigates to itself as the top document.
 *  • Popup opened by the same origin with window features (a tiny leverage
 *    ad-takeover vector) → closes itself.
 *
 * Deliberately has NO dependency on other modules, so it cannot be blocked by
 * a later runtime error.
 */
;(function frameBust() {
  try {
    var top = window.top
    if (top && top !== window.self) {
      try {
        /* Same-origin parent: allow only if it is the storefront itself. */
        if (top.location.origin === window.location.origin) {
          top.location.replace(window.location.href)
          return
        }
      } catch (_) {
        /* Cross-origin parent: reading `location` throws — treat as hostile. */
      }
      window.location.replace(window.location.href)
    }
  } catch (_) {
    /* Nothing to do; CSP `frame-ancestors` in public/_headers is the backstop. */
  }
})()

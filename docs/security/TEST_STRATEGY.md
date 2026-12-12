# Test strategy — security & correctness gates

**Companion to:** [`SECURITY_PROFILE.md`](./SECURITY_PROFILE.md) · BloomCore BC-SEC-STD-001 v1.0 §10

## 1. Principle

A test earns its place only if it can **fail** when a real security property
breaks. Tests that assert "the page rendered" are noise here; these assert that
a `javascript:` URL cannot become an href, that a tampered cart is discarded,
and that every asset URL resolves at both hosting bases.

Tests run on **Node 22's built-in runner** through `tsx` — no Vitest/Jest
dependency added to a marketing site (standard: minimal compatible toolchain).

## 2. Layers

| Layer | What | Where | Command |
| --- | --- | --- | --- |
| Unit — security primitives | Scheme/host allow-list, `javascript:`/`data:` rejection, tel canonicalisation, control-character stripping, length caps, surrogate-safe truncation, strict dates, URL-parameter injection | `src/lib/security.test.ts` (21) | `npm test` |
| Unit — untrusted state | Hostile `localStorage`: junk types, unknown/duplicated ids, NaN/Infinity/huge qty, oversized notes, non-string options, 500-line floods | `src/store/cartSanitizer.test.ts` (7) | `npm test` |
| Config assertions | CSP directives present/forbidden, no inline scripts, all required response headers, no `_headers` continuation corruption, referrer meta | `scripts/verify-headers.mjs` | `node scripts/verify-headers.mjs` |
| Build assertions | Every root-relative `href`/`src`/`content` in every generated HTML resolves to a real file at base `/` **and** `/<repo>/`; the bundle carries the correct base literal for its 70 image references (catches photos that bypass `assetUrl()`); required outputs exist | `scripts/verify-dist-assets.mjs` | after `npm run build` |
| Supply chain | SRI hashes still match live Google Fonts CSS across three user-agent families | `scripts/verify-font-sri.mjs` | `node scripts/verify-font-sri.mjs` |
| Repository hygiene | `.gitignore` covers every sensitive pattern; no credential-shaped string in any tracked file | `scripts/verify-gitignore.mjs` | `node scripts/verify-gitignore.mjs` |
| Type safety | Strict TS (`noUnusedLocals`, `noUnusedParameters`, `verbatimModuleSyntax`) | `tsconfig*.json` | `npx tsc -b` |
| External scanners | Semgrep (`p/default`, `p/typescript`, `p/react`), gitleaks, `npm audit --audit-level=high`, dependency review | `.github/workflows/security.yml` | CI |

## 3. Gates (what blocks a merge / a deploy)

`security.yml` — required on every PR and push to `main`, plus a weekly cron:

1. `secret-scan` (gitleaks) — fails on any finding.
2. `sast` (Semgrep) — `--error`, so ERROR-severity findings fail; SARIF is
   uploaded to code scanning regardless.
3. `dependencies` (`npm audit --audit-level=high`) + dependency review on PRs.
4. `verify` — type-check, 28 tests, builds **both** bases, asset/header/SRI/
   gitignore assertions.

`deploy-pages.yml` re-runs type-check + tests before publishing, so a red suite
can never reach the live preview.

## 4. Verified by hand (not automated)

The runtime check below was performed once against real builds and is **not**
part of CI (it needs a browser). Re-run it after any change to CSP, the base
path or asset resolution.

- Served `dist/` and `dist/` built at `/stellas-worldoftreats/` and loaded both
  in **headless Chrome 158** over the DevTools protocol, reading every
  `securitypolicyviolation` and console error:
  - base `/`: **0** CSP violations, **0** console errors, **0** failed requests,
    **0** broken images of 114, 92 stylesheet rules, JSON-LD present.
  - base `/stellas-worldoftreats/`: same — **0** violations, **0** broken
    images, and every image URL under the repo subpath.
  - Deep link `/stellas-worldoftreats/qr/` (what GitHub Pages answers with
    `404.html`) → redirected to `#qr` and rendered the QR page, **0** violations.
- A GitHub Pages emulation server confirmed unknown paths return the fallback
  page and that `security.txt`, `_headers` and `robots.txt` reach `dist/`.

**Bug found this way:** hero, catalog, cake-variant and promo images came
straight from JSON and were rendered without the base, so they 404'd on the
subpath. Fixed in `bakeryData.ts` (`HERO`, `CATALOG_TREATS`, `CAKE_VARIANTS`,
`PROMO`) and now guarded by the bundle check above.

## 5. Not tested here, and why

- **Browser E2E / visual regression** — the site is small, static media, and no
  user data is processed; a headless-browser suite would add a heavy dependency
  for little security value. The manual pass documented in the PR description
  covers rendering.
- **DAST (ZAP baseline)** — no server or API of our own to scan beyond static
  assets; the header assertions above cover the useful part of a passive scan.
- **Load / DoS testing** — explicitly out of scope in `PROJECT_PROFILE.yaml`.
- **Auth, tenancy, payment** — features that do not exist.

## 6. Reproducing every gate locally

```bash
npm ci
npm run verify                        # type-check + tests + build
node scripts/verify-headers.mjs
node scripts/verify-font-sri.mjs
node scripts/verify-gitignore.mjs
npm run build && node scripts/verify-dist-assets.mjs
VITE_BASE_PATH=/stellas-worldoftreats/ npm run build && node scripts/verify-dist-assets.mjs
npm audit --audit-level=high
```

## 7. When a check fails

| Failure | Meaning | Fix |
| --- | --- | --- |
| `verify-font-sri` mismatch | Google changed the font CSS | Re-pin the printed hashes in `index.html`, review the diff of what changed |
| `verify-dist-assets` missing path | A new asset bypasses `assetUrl()`/`%BASE_URL%` | Route it through `assetUrl()` |
| `verify-headers` missing directive | Someone loosened the CSP | Restore the directive, never widen it silently |
| `verify-gitignore` tracked secret-ish path | A private file was committed | `git rm --cached <file>`, add to `.gitignore`, **rotate any real secret** |
| Semgrep ERROR | A real injection sink | Fix the code, not the rule |

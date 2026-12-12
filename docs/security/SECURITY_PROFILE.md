# Security profile — Stella's worldoftreats

**Standard:** BloomCore Secure Engineering & Quality Standard **BC-SEC-STD-001 v1.0**
**Profile:** [`PROJECT_PROFILE.yaml`](../../PROJECT_PROFILE.yaml) (`application_type: marketing_site`)
**Risk:** Low · **Internet-facing:** Yes · **Last reviewed:** 2026-01 (see `git log`)

Every claim below carries its evidence class, as the standard requires:

| Label | Meaning |
| --- | --- |
| `Verified in code` | Readable in this repository and covered by an automated check |
| `Verified in config` | A file in this repository configures it (e.g. `public/_headers`) |
| `Approved product rule` | A deliberate decision by the shop owner |
| `Assumption` | Believed true, not proven here |
| `Unknown` | Not verified — recorded as a gap |

---

## 1. What this system is

A static React + Vite storefront. There is **no backend, no database, no
authentication and no payment path**. The browser renders a catalogue read from
a JSON file that ships with the build, then hands the customer to WhatsApp with
a pre-written message.

That shape decides the threat model: the attack surface is *what a visitor's
browser executes*, not *what a server stores*. Server-side controls (auth,
RBAC, SQL injection, session fixation) are **not applicable** — not "we did not
get around to them".

`Verified in code` — `src/data/storeConfig.ts` has no `fetch`; the single
outbound integration is a `wa.me` deep link (`src/lib/security.ts`).

---

## 2. Controls implemented

### 2.1 Injection & client-side code execution
| Control | Where | Class |
| --- | --- | --- |
| No `dangerouslySetInnerHTML`, `eval`, `new Function`, `innerHTML` anywhere | entire `src/` | Verified in code |
| Strict CSP, `script-src 'self'` only, no `'unsafe-inline'` or `'unsafe-eval'` for scripts | `index.html`, `public/_headers` | Verified in config |
| No inline `<script>` blocks — enforced by `scripts/verify-headers.mjs` | `index.html`, `scripts/` | Verified in code |
| JSON-LD written via `textContent` into a `<script type="application/ld+json">` (data block, not executed) | `src/components/SeoHead.tsx` | Verified in code |
| All customer-entered text: control/bidi/zero-width stripped, whitespace collapsed, code-point-safe length cap | `src/lib/security.ts` | Verified in code (21 tests) |
| Message text `encodeURIComponent`-ed, so `&phone=…` cannot append a URL parameter | `src/lib/security.ts::waLink` | Verified in code (test asserts `searchParams.get('phone') === null`) |
| Persisted cart re-validated on read: known ids only, no duplicates, qty 1–99, capped notes/options | `src/store/cartSanitizer.ts` | Verified in code (7 tests) |
| Enumerated inquiry fields re-checked against their allow-lists before the message is built | `src/data/bakeryData.ts::buildInquiryMessage` | Verified in code |

### 2.2 URL handling (open redirect / `javascript:` sinks)
| Control | Where | Class |
| --- | --- | --- |
| Single validator `safeUrl()` — absolute URLs only, scheme allow-list (`https`, `tel`, `mailto`), host allow-list, no credentials, no `//` or `\` tricks, ≤2048 chars | `src/lib/security.ts` | Verified in code |
| `tel:` links canonicalised to digits (`` tel:(+233) 54-712-0079`` → `tel:233547120079`) | `src/lib/security.ts::canonicalTel` | Verified in code |
| Social profile URLs, Maps links and the QR payload pass through `safeUrl`/https-only checks | `Footer.tsx`, `QRCodePage.tsx` | Verified in code |
| Every `target="_blank"` carries `rel="noopener noreferrer"` (tabnabbing) | 16 anchors across 8 components | Verified in code |
| `window.open` guarded by `safeUrl` with explicit `noopener,noreferrer` | `src/components/InquirySection.tsx` | Verified in code |
| Host-relative home links use `homeUrl()` so they cannot escape the `/repo/` subpath | `src/data/bakeryData.ts` | Verified in code |
| No query-string or `URLSearchParams` parsing (nothing attacker-controlled is read from the URL) | — | Verified in code |

### 2.3 Headers (transport & framing)
| Header | Production (Cloudflare) | GitHub Pages preview |
| --- | --- | --- |
| `Content-Security-Policy` (incl. `frame-ancestors 'none'`) | `public/_headers` | `<meta>` CSP only — `frame-ancestors` is **ignored** in `<meta>` |
| `Strict-Transport-Security` | `public/_headers` | Not settable (GitHub-owned `.github.io`) |
| `X-Frame-Options: DENY` | `public/_headers` | JS frame-bust guard (`public/security/frame-bust.js`) |
| `X-Content-Type-Options: nosniff` | `public/_headers` | Sent by GitHub Pages |
| `Referrer-Policy` | `public/_headers` | `<meta name="referrer">` |
| `Permissions-Policy` | `public/_headers` | Not settable on `*.github.io` |
| `Cross-Origin-Opener-Policy` / `-Resource-Policy` | `public/_headers` | Not settable |
| Cache policy: immutable hashed assets, revalidated HTML | `public/_headers` | GitHub Pages default |

`Verified in config` — assertions in `scripts/verify-headers.mjs` run in CI, so
a header cannot silently disappear.

### 2.4 Supply chain
| Control | Where | Class |
| --- | --- | --- |
| `npm ci` from a committed lockfile in every workflow | workflows | Verified in config |
| `npm audit --audit-level=high` gate + weekly Dependabot, majors held for human review | `security.yml`, `dependabot.yml` | Verified in config |
| All GitHub Actions pinned by **commit SHA** with the version in a comment | `deploy-pages.yml`, `security.yml` | Verified in config |
| Subresource Integrity on the third-party font CSS, pinned per UA family and re-verified in CI | `index.html`, `scripts/verify-font-sri.mjs` | Verified in code |
| No secrets in the repo: `.gitignore` + gitleaks (`--redact`) + heuristic scan of every tracked file | `.gitignore`, `gitleaks-action`, `scripts/verify-gitignore.mjs` | Verified in code |
| Least-privilege workflow tokens, `persist-credentials: false`, one deploy at a time | workflows | Verified in config |
| Deploy source maps disabled (no readable source in `dist/`) | `vite.config.ts` | Verified in config |

### 2.5 Reliability & correctness as security
| Control | Where | Class |
| --- | --- | --- |
| Type-check + 28 security regression tests block the deploy | `security.yml`, `deploy-pages.yml` | Verified in config |
| Build verified at **both** bases (`/` and `/<repo>/`) with every absolute URL resolved against `dist/` | `scripts/verify-dist-assets.mjs` | Verified in code |
| SPA deep links (`/qr/`) survive GitHub Pages' lack of rewrites | `public/404.html`, `qr/index.html` | Verified in code |

---

## 3. Deliberate decisions

- **`'unsafe-inline'` is allowed for `style-src`, never for `script-src`.**
  `Approved product rule` — Tailwind/Framer Motion inject inline style
  attributes; DOM XSS is explicitly out of scope for CSP v3, and script
  injection remains blocked by `script-src 'self'`.
- **No nonce/hash machinery.** `Verified in code` — the build emits zero inline
  scripts, so `'self'` alone is the tightest policy that works.
- **`upgrade-insecure-requests`** ships in CSP so mixed content is rewritten on
  hosts where we cannot send HSTS.
- **Google Fonts is the only third party.** `Approved product rule` — kept for
  typography; fonts are `preconnect`-ed and the CSS is SRI-pinned.
- **No analytics, pixels or tag managers.** `Approved product rule` — nothing
  third-party can execute on the page beyond the font stylesheet.

---

## 4. Residual risk (accepted, with reasoning)

| Risk | Why accepted | Mitigation |
| --- | --- | --- |
| Clickjacking on the GitHub Pages preview | GitHub ignores `public/_headers`; `frame-ancestors` cannot be set from `<meta>` | Frame-busting guard, plus real `X-Frame-Options: DENY` on the Cloudflare production domain |
| No HSTS / `Permissions-Policy` on `*.github.io` | We do not control GitHub's edge | Production domain sends them; preview is a preview |
| Tampered `localStorage` cart | Client state is attacker-controlled **by definition**; prices are re-validated against the catalogue server-side of the message | `cartSanitizer.ts` bounds and filters everything |
| A visitor with devtools can change anything client-side | Physics of the web — there is no server to enforce it | The shop confirms every order over WhatsApp before baking |
| Third-party font CSS could change | Google can re-publish the file | SRI pinned + CI re-check fails loudly on change |
| `noindex` is absent on real content | The shop *wants* to be found | `robots.txt` allows crawling |

---

## 5. Unknowns (gaps, not claims)

- `Unknown` — Cloudflare WAF / bot-fight rule set for the production domain.
- `Unknown` — GitHub branch protection and "require Code Owner review" are
  repository settings, not files; must be confirmed in the GitHub UI.
- `Unknown` — whether any secret was ever committed before this standard was
  adopted (history predates the gate; gitleaks scans all history from the first
  CI run onward).

---

## 6. How to verify all of this yourself

```bash
npm ci
npx tsc -b                     # types
npm test                       # 28 security tests
node scripts/verify-headers.mjs    # CSP + header assertions
node scripts/verify-font-sri.mjs   # SRI hashes still match Google Fonts
npm run build && node scripts/verify-dist-assets.mjs
VITE_BASE_PATH=/stellas-worldoftreats/ npm run build && node scripts/verify-dist-assets.mjs
npm audit --audit-level=high
```

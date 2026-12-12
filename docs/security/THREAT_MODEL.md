# Threat model — Stella's worldoftreats

**Companion to:** [`SECURITY_PROFILE.md`](./SECURITY_PROFILE.md) · BloomCore BC-SEC-STD-001 v1.0
**Method:** STRIDE over the actual attack surface (browser + static CDN), OWASP WSTG INFO/CONF/CLNT/ERRH profile for marketing sites.

---

## 1. Assets worth protecting

| Asset | Why it matters | Where it lives |
| --- | --- | --- |
| Customer trust / brand | A defaced or phishing-looking bakery site costs real sales | The rendering of this repo |
| Customers' message content | Names, phone/area, occasion details | Composed in the visitor's browser, sent straight to WhatsApp |
| Deploy credentials | A stolen token could publish arbitrary code to the live domain | GitHub Actions secrets, Cloudflare |
| Dependency integrity | The live site executes whatever npm ships | `package-lock.json` |
| The shop's own contact/social identity | Impersonation risk | JSON config |

**Not an asset here:** password hashes, payment data, PII database — none exist.

---

## 2. Attack surface

```
visitor ──HTTPS──▶ Cloudflare Pages (static dist/) ──▶ browser
                                     │
                                     ├─ localStorage (attacker-controllable)
                                     ├─ Google Fonts CSS (SRI-pinned)
                                     └─ wa.me / google.com deep links (outbound only)
```

Entry points:

1. **URL** — hash route (`#qr`). No query parameters are read anywhere
   (`Verified in code`).
2. **`localStorage`** — cart id/kind/notes/options. Untrusted.
3. **Form inputs** — name, phone, area, occasion, notes, date, guests.
4. **Parsed JSON config** — trusted (it is our own source), but every field is
   still type-checked.
5. **Third-party content** — Google Fonts CSS/font files.
6. **CI/CD** — GitHub Actions + Pages deploy.

---

## 3. STRIDE analysis

### S — Spoofing
- *Site impersonation / phishing clones.* We cannot stop a clone. **Mitigation:**
  a canonical domain, `robots.txt`, structured data tying the brand to the
  location, and a `security.txt` contact so customers can verify.
- *Spoofed `window.opener`* (fake "share" popups). **Mitigation:** every
  `target="_blank"` carries `rel="noopener noreferrer"` (16 links, asserted in
  review); `Cross-Origin-Opener-Policy: same-origin` in `public/_headers`.
- *Leaked deploy token.* **Mitigation:** least-privilege workflows,
  `persist-credentials: false`, gitleaks gate.

### T — Tampering
- *Modified `localStorage`* (another script on the same origin, an extension, or
  devtools). **Mitigation:** `cartSanitizer.ts` — catalogue-validated ids, no
  duplicates, qty clamped to 1–99, notes/options stripped and capped, max 40
  lines / 12 options. Orders are confirmed by the shop on WhatsApp, so a forged
  client price never becomes a paid order.
- *Modified dependency* (supply chain). **Mitigation:** lockfile + `npm ci`,
  Dependabot with a 7-day cooldown for Actions, every action pinned by SHA,
  `npm audit` gate, Semgrep.
- *TLS stripping / mixed content.* **Mitigation:** `upgrade-insecure-requests`
  in CSP, `Strict-Transport-Security` in `public/_headers`.

### R — Repudiation
Not applicable — no accounts, no transactions, nothing to audit server-side.
The shop's WhatsApp thread *is* the record of every order.

### I — Information disclosure
- *Leaked secrets in git.* **Mitigation:** `.gitignore` (secrets, `.env*`, keys,
  `.tmp/`, notes/screenshots) + gitleaks `--redact` + a heuristic scan of every
  tracked file in `verify-gitignore.mjs`.
- *Source exposure.* **Mitigation:** `build.sourcemap: false`; the bundle is
  minified. `Assumption` — minification is obfuscation, not security; we assume
  every visitor can read our JS. Nothing secret is in it.
- *Referrer leakage to external sites.* **Mitigation:** `Referrer-Policy:
  strict-origin-when-cross-origin` as both a header and a `<meta>`.
- *Error-message leakage.* **Mitigation:** no server code, so no stack traces
  reach users; React renders no raw exception text.
- *Private workspace data.* **Mitigation:** `.gitignore` covers `.vscode`,
  `.cursor`, `.claude`, `.opencode`, `.tmp/`, raw client photos and screenshots;
  asserted by `verify-gitignore.mjs` on every push.

### D — Denial of service
A static CDN absorbs volumetric attacks; we hold no state to exhaust.
`Not in scope` (BloomCore profile) — no load testing against production.

### E — Elevation of privilege
- *Stored/DOM XSS → arbitrary script in the shop's origin.* **Mitigation:**
  strict CSP with no inline/`eval` scripts, zero `dangerouslySetInnerHTML`, all
  customer text sanitised, JSON-LD via `textContent`.
- *Clickjacking to trick a customer into sending an order.* **Mitigation:**
  `frame-ancestors 'none'` + `X-Frame-Options: DENY` on production, frame-bust
  guard on GitHub Pages.
- *Open redirect on a trusted domain (used for phishing).* **Mitigation:**
  `safeUrl()` allow-lists scheme **and** host; no code interpolates a URL from
  input.
- *Tabnabbing.* **Mitigation:** `rel="noopener noreferrer"` everywhere.

---

## 4. Misuse cases (not just failures)

| Misuse | Control |
| --- | --- |
| A "customer" injects `&phone=1900evil` to redirect the shop's replies | `encodeURIComponent` + `searchParams.get('phone') === null` test |
| A prankster edits `localStorage` to order 10 000 cakes | qty clamped to 99 and echoed from the validated catalogue; the shop confirms every order |
| A scammer clones the site on a lookalike domain | Out of our control; mitigated by brand verification and `security.txt`. Deliberately not "solved" by insecure hacks. |
| A scraper harvests prices | Prices are public marketing content. |
| Someone forces the site into an iframe for clickjacking | Frame-bust + `frame-ancestors 'none'` |

---

## 5. Threat actors

| Actor | Capability | Motivation | Primary controls |
| --- | --- | --- | --- |
| Opportunistic scanner | Automated, low effort | Find anything loud | No known CVEs, headers present, no verbose errors |
| Script-kiddie / prankster | Browser devtools | Defacement, fake orders | CSP, sanitisation, no server trust of client state |
| Phisher | Own domain | Impersonate the shop | Canonical domain, `security.txt`, structured data |
| Supply-chain attacker | Publish a malicious package/action | Code execution at build | Lockfile, SHA-pinned actions, Dependabot cooldown, SRI, Semgrep |
| Competitor scraping | Medium | Price intelligence | None — prices are public by design |

---

## 6. Explicitly out of scope

- WhatsApp, Google Maps, Instagram, TikTok, GitHub Pages and Cloudflare
  platform security.
- Volumetric DDoS and load testing.
- Physical or social-engineering attacks on staff.
- Anything requiring the visitor's device to already be compromised.

---

## 7. Residual risk summary

The highest realistic risk is **customer deception through a lookalike domain**
and **clickjacking on the GitHub Pages preview** — the first cannot be fixed in
code, the second is mitigated to a best effort because GitHub ignores
`public/_headers`. Neither can exfiltrate data, because the site never collects
any. That is the honest bottom line: this property has little to steal and a
lot to deface, so the controls focus on *integrity of what the browser runs*.

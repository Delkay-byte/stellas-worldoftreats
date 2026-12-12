# Semgrep triage — Stella's worldoftreats

**Standard:** BloomCore BC-SEC-STD-001 v1.0 §10 · **Gate:** `.github/workflows/security.yml` → `sast`
**Policy:** a finding is either **fixed** or **triaged here with a reason**. No blanket `nosemgrep`.

Semgrep runs `p/default`, `p/typescript` and `p/react` with `--error`, so any
ERROR-severity finding fails the build. The entries below were reviewed, judged
not to be vulnerabilities in this codebase, and suppressed inline at the exact
line with a trailing reason.

| # | Rule | Location | Verdict | Reason | Owner | Expires |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `javascript.lang.security.audit.unknown-value-with-script-tag` | `scripts/verify-headers.mjs` | Triaged | Regex-*counts* inline `<script>` blocks in a build artifact to prove none exist. No HTML is constructed, and the script is a CI tool, not shipped code. | @Delkay-byte | 2027-01-01 |
| 2 | `javascript.lang.security.audit.unknown-value-with-script-tag` | `src/store/cartSanitizer.test.ts` | Triaged | `'<script>alert(1)</script>'` is hostile *fixture input* asserting that `sanitizeStoredCart` discards it. Never rendered. | @Delkay-byte | 2027-01-01 |
| 3 | `html.security.audit.missing-integrity` | `index.html` (Google Fonts `<link>`) | **Fixed** | The stylesheet carries three per-UA SRI hashes, re-verified against the live CDN by `scripts/verify-font-sri.mjs` in CI. (Google serves different CSS per user agent, so one hash would break fonts on iOS.) | @Delkay-byte | — |
| 4 | `html.security.audit.missing-integrity` | `index.html` (`rel="preconnect"`) | Triaged | A preconnect hint only opens a TLS connection early. It fetches no content and executes nothing, so there is nothing to hash. | @Delkay-byte | 2027-01-01 |
| 5 | `yaml.github-actions.security.github-actions-mutable-action-tag` | `.github/workflows/security.yml` | **Fixed** | `actions/setup-python@v5` was a mutable tag; now pinned to SHA `6d4fd22b…` (v7.1.0). Every other action was already SHA-pinned. | @Delkay-byte | — |
| 6 | `package_managers.dependabot.dependabot-missing-cooldown` | `.github/dependabot.yml` | **Fixed** | Cooldown added (patch 3d / minor 7d / major 30d) so a hijacked release is reported before it can be merged. | @Delkay-byte | — |

## Why the triage list lives here, not in `security.yml`

Inside a workflow file, an arbitrary file containing the string that disables a
rule makes Semgrep treat that **whole file** as ignored — which would silently
disable the entire SAST gate. Keeping the list in a Markdown doc keeps the
workflow honest.

## Re-review

Re-check entries 1, 2 and 4 when the expiry date passes, or sooner if
`verify-headers.mjs`, `cartSanitizer.test.ts` or the font `<link>`s change.

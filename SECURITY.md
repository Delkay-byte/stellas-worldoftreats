# Reporting a security issue

**Stella's worldoftreats** is a small, static marketing + WhatsApp-ordering
site. It collects no accounts, passwords or payments, and holds no customer
database — the browser talks to nothing but WhatsApp and Google Maps.

Even so, reports are genuinely welcome and will be taken seriously.

## Please do not open a public issue

Use **GitHub → Security → [Report a vulnerability](https://github.com/Delkay-byte/stellas-worldoftreats/security/advisories/new)**
(private security advisory) for anything that could be abused.

If you cannot use that form, message the shop and ask for the maintainer's
security contact.

## What to include

- A clear description of the issue and its impact.
- Exact URL, browser/version, and the smallest steps that reproduce it.
- Any proof-of-concept (screenshot, request, or a few lines of code).
- Whether the detail is already public.

## Scope

**In scope**

- This site and the code in this repository.
- Content injection / XSS, clickjacking, unsafe redirects, weak headers.
- Leaked secrets, tokens or private data in git history.
- Supply-chain risk in the dependency tree.

**Out of scope**

- WhatsApp itself, Google Maps, Instagram, TikTok, GitHub Pages or Cloudflare —
  report those to the provider.
- Reports requiring physical access to a visitor's device.
- Social engineering of the shop owner or staff.
- Denial of service through sheer traffic volume.
- Findings from automated scanners with no demonstrated impact.
- "Missing" headers on `*.github.io` preview URLs that GitHub controls
  (`frame-ancestors` cannot be set from a `<meta>` tag — see
  `docs/security/THREAT_MODEL.md` for the documented residual risk).

## What to expect

This is a one-person shop, not a company with an on-call team:

| Stage | Target |
| --- | --- |
| Acknowledgement of your report | 5 working days |
| Triage + first assessment | 10 working days |
| Fix or documented mitigation | 30 days for high severity, best effort otherwise |

You will be told what was decided and why, even if the answer is "accepted
risk". Please give a reasonable window to fix before publishing.

## Safe harbour

Good-faith research that stays within the scope above will not lead to a
complaint, provided you do not:

- degrade the site for real customers,
- access, alter or exfiltrate other people's data,
- use social engineering against staff.

## Supported versions

Only the current `main` (the live deploy) is supported. There are no versioned
releases or LTS branches.

## Acknowledgements

Reporters who ask to be credited will be named here in the fix commit or
release notes.

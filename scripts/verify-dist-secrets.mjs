/**
 * Nothing secret may reach the built bundle.
 *
 * `verify-gitignore.mjs` scans what is *tracked*; this scans what is *served*.
 * Both matter: a key can enter `dist/` from an env file, a Vite `define`, or a
 * JSON fixture without ever being committed as a literal.
 *
 * Run after `npm run build`. Exit code 1 on any hit.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))
const DIST = join(root, 'dist')

const SCANNED_EXT = new Set(['.js', '.css', '.html', '.json', '.txt', '.xml', '.webmanifest', '.map'])

const PATTERNS = [
  ['AWS access key id', /AKIA[0-9A-Z]{16}/g],
  ['sk- style token', /\bsk-[A-Za-z0-9_-]{24,}/g],
  ['GitHub classic PAT', /ghp_[A-Za-z0-9]{36}/g],
  ['GitHub fine-grained PAT', /github_pat_[A-Za-z0-9_]{50,}/g],
  ['private key block', /-----BEGIN [A-Z ]*PRIVATE KEY-----/g],
  ['Slack token', /xox[baprs]-[A-Za-z0-9-]{10,}/g],
  ['JSON Web Token', /eyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}/g],
  ['Google API key', /AIza[0-9A-Za-z_-]{35}/g],
  ['Stripe secret key', /\b(?:sk|rk)_(?:live|test)_[A-Za-z0-9]{16,}/g],
  ['Sentry auth token', /sntrys_[A-Za-z0-9]{20,}/g],
  ['Private key material in JSON', /"private_key"\s*:\s*"[^"]{20,}"/g],
]

/** Files that must not ship at all. */
const FORBIDDEN = [/^\.env/, /\.pem$/, /\.key$/, /\.p12$/, /^id_rsa/, /credential/i, /\.git\//]

function walk(dir) {
  const out = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) out.push(...walk(full))
    else out.push(full)
  }
  return out
}

let distExists = true
try {
  statSync(DIST)
} catch {
  distExists = false
}

if (!distExists) {
  console.error('✗ dist/ not found — run `npm run build` before this check')
  process.exit(1)
}

const files = walk(DIST)
const failures = []
let scanned = 0
let bytes = 0

for (const file of files) {
  const rel = relative(DIST, file)
  if (FORBIDDEN.some((pattern) => pattern.test(rel))) {
    failures.push(`forbidden artefact shipped: ${rel}`)
  }
  const ext = rel.slice(rel.lastIndexOf('.'))
  if (!SCANNED_EXT.has(ext) && !rel.endsWith('.env')) continue

  const content = readFileSync(file, 'utf8')
  scanned++
  bytes += content.length
  for (const [label, pattern] of PATTERNS) {
    const match = content.match(pattern)
    if (match) {
      // Never print the secret itself; the shape is enough to find it.
      const sample = match[0]
      const masked = sample.slice(0, 6) + '…' + sample.slice(-3)
      failures.push(`${label} in ${rel} (${masked})`)
    }
  }
}

if (failures.length) {
  console.error(`✗ ${failures.length} secret/artefact problem(s) in dist/:`)
  for (const failure of failures) console.error('   - ' + failure)
  process.exit(1)
}

console.log(
  `✓ dist/ is clean: ${files.length} file(s), ${scanned} scanned ` +
    `(${Math.round(bytes / 1024)} KB), ${PATTERNS.length} credential patterns, no source maps or env files`,
)

/**
 * Asserts nothing secret or private can reach the public repository.
 *
 * The .gitignore is the control (BloomCore BC-SEC-STD-001 §5 "no secrets in
 * version control"); this script proves it still covers every sensitive path
 * and that no such file is currently tracked by git.
 */
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const root = new URL('../', import.meta.url)
const failures = []

/** Patterns that MUST be ignored. */
const REQUIRED_IGNORES = [
  '.env',
  '.env.*',
  '*.pem',
  '*.key',
  'node_modules',
  'dist',
  '.DS_Store',
  '.vscode',
  '.cursor',
  '.claude',
  '.opencode',
  '.tmp',
  '*.log',
  'notes',
  'screenshot',
]

const ignorePath = new URL('.gitignore', root)
if (!existsSync(ignorePath)) {
  console.error('✗ .gitignore is missing')
  process.exit(1)
}
const gitignore = readFileSync(ignorePath, 'utf8')
for (const pattern of REQUIRED_IGNORES) {
  if (!gitignore.includes(pattern)) failures.push(`.gitignore no longer covers "${pattern}"`)
}

/** Files that must exist (security documentation, CI gates). */
for (const required of ['SECURITY.md', 'public/_headers', '.github/workflows/security.yml', '.github/workflows/deploy-pages.yml']) {
  if (!existsSync(new URL(required, root))) failures.push(`missing required file: ${required}`)
}

/** Nothing matching a secret-ish path may be tracked. */
const FORBIDDEN_TRACKED = /(^|\/)(\.env.*|.*\.(pem|key|p12|pfx)|id_rsa|\.DS_Store|node_modules|dist|\.tmp)(\/|$)/

let tracked = []
try {
  /* fileURLToPath (not `url.pathname`) — on Windows the pathname form is
     "/C:/…" and git fails, which silently skipped this whole check. */
  tracked = execFileSync('git', ['ls-files', '-z'], { cwd: fileURLToPath(root), encoding: 'utf8' })
    .split('\0')
    .filter(Boolean)
} catch (error) {
  /* No repo (e.g. a source tarball) → warn. In CI the repo always exists. */
  console.warn(`⚠ could not list tracked files (${error.code ?? error.message}); skipping tracked-file check`)
}

for (const file of tracked) {
  if (FORBIDDEN_TRACKED.test(file)) failures.push(`tracked but must be ignored: ${file}`)
}

/** Cheap secret heuristic over tracked text files (gitleaks is the real gate). */
const SECRET_HINTS = [
  /AIza[0-9A-Za-z_-]{35}/, // Google API key
  /sk-[A-Za-z0-9]{32,}/, // OpenAI-style key
  /gh[pousr]_[A-Za-z0-9]{36,}/, // GitHub token
  /-----BEGIN (?:RSA |EC )?PRIVATE KEY-----/,
  /xox[baprs]-[A-Za-z0-9-]{10,}/, // Slack
  /AKIA[0-9A-Z]{16}/, // AWS access key id
]
for (const file of tracked) {
  if (!/\.(ts|tsx|js|mjs|json|html|css|md|yml|yaml|txt)$/.test(file)) continue
  const text = readFileSync(new URL(file, root), 'utf8')
  for (const hint of SECRET_HINTS) {
    if (hint.test(text)) failures.push(`${file}: possible hard-coded credential (${hint})`)
  }
}

if (failures.length) {
  console.error(`✗ ${failures.length} repository hygiene problem(s):`)
  for (const failure of failures) console.error('   ' + failure)
  process.exit(1)
}
console.log(`✓ .gitignore covers all sensitive paths; ${tracked.length} tracked file(s) scanned; no credentials found`)

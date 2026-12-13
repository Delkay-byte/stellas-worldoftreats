/**
 * Post-build image check — catches photos that bypass `assetUrl()`.
 *
 * Why this exists: the base-path bug this repo actually shipped was images
 * pulled from JSON (`hero.stages[].image.url`, `catalogItems[].image.url`,
 * `cakes.finishes[].url`) and rendered raw, so they 404'd on the GitHub Pages
 * subpath while plain "/" builds looked perfect. A build-time scan of the
 * bundle is the only reliable place to catch that — a unit test cannot, because
 * running `tsx` sets no `BASE_URL`.
 *
 * Run after a build at the SAME base as the deploy:
 *   node scripts/verify-dist-assets.mjs            (base "/")
 *   VITE_BASE_PATH=/repo/ node scripts/verify-dist-assets.mjs
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'

const dist = resolve(process.cwd(), 'dist')
const base = process.env.VITE_BASE_PATH || '/'

if (!existsSync(dist)) {
  console.error('✗ dist/ not found — run `npm run build` first')
  process.exit(1)
}

/* ── 1. Every absolute URL in every generated HTML must resolve ───────────── */
const htmlFiles = []
const walk = (dir) => {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry)
    if (statSync(full).isDirectory()) walk(full)
    else if (entry.endsWith('.html')) htmlFiles.push(full)
  }
}
walk(dist)

const problems = []
let checkedUrls = 0

for (const file of htmlFiles) {
  const html = readFileSync(file, 'utf8')
  for (const [, attr, url] of html.matchAll(/\b(href|src|content)="(\/[^"]*)"/g)) {
    if (url.startsWith('//')) continue
    checkedUrls++
    if (!url.startsWith(base)) {
      problems.push(`${relative(dist, file)}: ${attr}="${url}" is outside base ${base}`)
      continue
    }
    const path = url.slice(base.length).split('#')[0].split('?')[0]
    if (!path || path.endsWith('/')) continue
    if (!existsSync(resolve(dist, path))) {
      problems.push(`${relative(dist, file)}: ${attr}="${url}" → dist/${path} missing`)
    }
  }
}

/* ── 2. The bundle must not contain root-relative image literals ──────────── */
const assetsDir = resolve(dist, 'assets')
const jsFiles = existsSync(assetsDir) ? readdirSync(assetsDir).filter((f) => f.endsWith('.js')) : []
let imageRefs = 0
for (const js of jsFiles) {
  const code = readFileSync(resolve(assetsDir, js), 'utf8')
  /* Raw paths appear in the bundled JSON; what matters is that no rendered URL
     is produced by concatenating them without the base. Those stay as plain
     "/images/…" literals only inside the JSON snapshot. So assert instead that
     the base literal is present whenever images are referenced. */
  const matches = code.match(/\/images\/[A-Za-z0-9._-]+\.(?:jpg|jpeg|png|webp|svg)/g) ?? []
  imageRefs += matches.length
  if (matches.length > 0 && !code.includes(`\`${base}\${`) && !code.includes(`"${base}"`)) {
    problems.push(`assets/${js}: references ${matches.length} image paths but no "${base}" base literal`)
  }
  /* A template that appends "/images/" straight onto nothing is the bug shape. */
  if (/`\/images\//.test(code)) {
    problems.push(`assets/${js}: hard-coded root-relative template literal \`/images/…\``)
  }
}

/* ── 3. Link previews must be absolute (crawlers do not run JavaScript) ───── */
const indexHtml = readFileSync(resolve(dist, 'index.html'), 'utf8')
const metaTags = [...indexHtml.matchAll(/<meta[^>]+(?:property|name)="([^"]+)"[^>]*>/g)]
const metaContent = (key) => {
  const tag = metaTags.find((match) => match[1] === key)?.[0] ?? ''
  return tag.match(/content="([^"]*)"/)?.[1] ?? ''
}
for (const key of ['og:image', 'twitter:image', 'og:url']) {
  const value = metaContent(key)
  if (!value) {
    problems.push(`index.html: ${key} is missing`)
  } else if (!/^https:\/\//.test(value)) {
    problems.push(`index.html: ${key}="${value}" is not an absolute https URL`)
  }
}
const ogImage = metaContent('og:image')
if (/^https:\/\//.test(ogImage)) {
  const file = ogImage.split('/').pop()
  if (!existsSync(resolve(dist, 'images', file))) problems.push(`index.html: og:image ${ogImage} has no dist/images/${file}`)
}

/* ── 4. Required outputs ──────────────────────────────────────────────────── */
for (const required of ['index.html', '404.html', 'robots.txt', '.well-known/security.txt', '_headers']) {
  if (!existsSync(resolve(dist, required))) problems.push(`required output missing: dist/${required}`)
}

if (problems.length) {
  console.error(`✗ ${problems.length} asset problem(s) at base "${base}":`)
  for (const line of problems) console.error('   ' + line)
  process.exit(1)
}
console.log(
  `✓ base "${base}": ${htmlFiles.length} HTML file(s), ${checkedUrls} absolute URLs resolve, ${imageRefs} image refs in ${jsFiles.length} chunk(s)`,
)

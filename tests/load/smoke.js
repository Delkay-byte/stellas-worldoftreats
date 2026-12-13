/**
 * Stella's worldoftreats — gentle smoke test (BloomCore Tier 1, BC-SEC-STD-OBS-001 v1.0).
 *
 * Read-only GETs against the published preview: it never submits a form, opens
 * the WhatsApp drawer or writes anything, so it is safe against the live host.
 *
 * The site is hosted on GitHub Pages (Fastly CDN). Concurrency is deliberately
 * small: 5 VUs for 15s is a smoke probe for availability and latency, not a
 * load test. Thresholds fail the run if the CDN degrades or a page 404s.
 *
 *   k6 run tests/load/smoke.js
 *   BASE_URL=https://example.com/ k6 run tests/load/smoke.js --vus 8 --duration 20s
 *
 * Thresholds: p(95) < 500ms, error rate < 1%.
 */
import { check, sleep } from 'k6' // eslint-disable-line import/no-unresolved -- k6 runtime builtin
import http from 'k6/http' // eslint-disable-line import/no-unresolved -- k6 runtime builtin
import { Rate } from 'k6/metrics' // eslint-disable-line import/no-unresolved -- k6 runtime builtin

export const errorRate = new Rate('errors')

/** Live preview. Override with BASE_URL for a Cloudflare/custom-domain run. */
const BASE_URL = (__ENV.BASE_URL || 'https://delkay-byte.github.io/stellas-worldoftreats').replace(
  /\/+$/,
  '',
)

/** Public entry points that must always answer. Both are cacheable HTML. */
const PATHS = (__ENV.PATHS || '/, /qr/').split(',').map((p) => p.trim()).filter(Boolean)

export const options = {
  vus: Number(__ENV.VUS || 5),
  duration: __ENV.DURATION || '15s',
  thresholds: {
    http_req_failed: ['rate<0.01'], // <1% failed requests
    http_req_duration: ['p(95)<500'], // 95th percentile under 500 ms
    errors: ['rate<0.01'],
  },
  // Fail before generating load if the preview is not up.
  setupTimeout: '20s',
  summaryTrendStats: ['avg', 'min', 'med', 'p(90)', 'p(95)', 'max'],
}

export function setup() {
  const res = http.get(BASE_URL + '/', { tags: { phase: 'setup' } })
  if (res.status !== 200) {
    throw new Error(`Preview not ready: ${BASE_URL} returned ${res.status}`)
  }
  return { baseUrl: BASE_URL }
}

export default function () {
  for (const path of PATHS) {
    const res = http.get(BASE_URL + path, {
      tags: { path },
      headers: { Accept: 'text/html' },
    })

    const ok = check(res, {
      'status is 200': (r) => r.status === 200,
      'body is HTML': (r) => (r.headers['Content-Type'] || '').includes('text/html'),
      'served in < 1000ms': (r) => r.timings.duration < 1000,
      'has a page title': (r) => r.status === 200 && /<title[^>]*>\s*\S/i.test(r.body || ''),
    })
    errorRate.add(!ok)

    // Human-ish pacing so the CDN sees a gentle, steady trickle.
    sleep(Math.random() * 2 + 0.5)
  }
}

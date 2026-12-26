// The built site in out/, served straight from disk: no errors, the 3D takes over, the whole journey plays and the links land.
// npm run build && node tools/prod.mjs
import { chromium } from 'playwright'
import { readFileSync, existsSync, statSync } from 'node:fs'
import { extname, join } from 'node:path'

const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.txt': 'text/plain', '.ico': 'image/x-icon' }
const serve = async p => p.route('https://site.local/**', r => {
  let f = join('out', decodeURIComponent(new URL(r.request().url()).pathname))
  if (existsSync(f) && statSync(f).isDirectory()) f = join(f, 'index.html')
  if (!existsSync(f)) return r.fulfill({ status: 404, body: 'missing' })
  r.fulfill({ body: readFileSync(f), contentType: types[extname(f)] ?? 'application/octet-stream' })
})
const b = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] })
let bad = 0
for (const [w, h, mobile] of [[1440, 900, false], [390, 844, true]]) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, isMobile: mobile, hasTouch: mobile })
  const p = await ctx.newPage()
  await serve(p)
  const errs = [], missing = []
  p.on('console', m => m.type() === 'error' && errs.push(m.text()))
  p.on('pageerror', e => errs.push(String(e)))
  p.on('response', r => r.status() >= 400 && missing.push(r.url()))
  await p.goto('https://site.local/')
  await p.waitForTimeout(6000)
  const live = await p.evaluate(() => document.documentElement.classList.contains('gl-live'))
  const r = await p.evaluate(() => new Promise(done => {
    const total = document.documentElement.scrollHeight - innerHeight
    let y = 0, last = performance.now(), worst = 0
    const tick = now => { worst = Math.max(worst, now - last); last = now; y += innerHeight * 0.02; scrollTo({ top: Math.min(total, y), behavior: 'instant' }); if (y < total) requestAnimationFrame(tick); else done({ total, worst: Math.round(worst) }) }
    requestAnimationFrame(tick)
  }))
  const lands = []
  for (const id of ['about', 'focusbond', 'top']) {
    await p.evaluate(id => { const a = [...document.querySelectorAll(`a[href="#${id}"]`)].find(a => a.offsetParent); a?.click() }, id)
    await p.waitForTimeout(2600)
    const s = await p.evaluate(id => { const t = id === 'top' ? 0 : Math.round(document.getElementById(id).getBoundingClientRect().top + scrollY); return { y: Math.round(scrollY), t } }, id)
    lands.push(`${id} ${Math.abs(s.y - s.t) <= 2 ? 'ok' : `off ${s.y}/${s.t}`}`)
  }
  const ok = live && !errs.length && !missing.length && lands.every(l => l.endsWith('ok'))
  if (!ok) bad++
  console.log(`${w}: ${ok ? 'ok' : 'BAD'} gl-live=${live} journey=${r.total}px worst frame=${r.worst}ms links: ${lands.join(', ')} errors=${errs.length ? errs.join(' | ') : 'none'} missing=${missing.length ? missing.join(' ') : 'none'}`)
  await ctx.close()
}
await b.close()
process.exit(bad ? 1 : 0)

// Screenshots for checking the page.
// node tools/shoot.mjs board
// node tools/shoot.mjs page <name> [sizes] [waitMs] [scrollY,...]
import { chromium } from 'playwright'
import { mkdirSync, readFileSync, existsSync } from 'node:fs'
import { extname, join } from 'node:path'

const BASE = 'http://localhost:4321'
const types = { '.html': 'text/html', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2' }
const [, , mode = 'page', name = 'top', sizes = '390x844,1440x900', wait = '2600', scrolls = '0'] = process.argv
const out = `.shots/${mode === 'board' ? 'storyboard' : name}`
mkdirSync(out, { recursive: true })
const browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] })
const errors = []

if (mode === 'board') {
  const p = await browser.newPage({ viewport: { width: 2200, height: 1200 }, deviceScaleFactor: 1 })
  await p.route('http://board.local/**', r => {
    let f = join(process.cwd(), decodeURIComponent(new URL(r.request().url()).pathname))
    if (f.endsWith('/')) f += 'index.html'
    return existsSync(f) ? r.fulfill({ body: readFileSync(f), contentType: types[extname(f)] ?? 'application/octet-stream' }) : r.fulfill({ status: 404 })
  })
  await p.goto('http://board.local/storyboard/')
  await p.waitForSelector('body[data-ready="1"]')
  await p.waitForTimeout(600)
  const parts = await p.$$('.part .frames')
  for (let i = 0; i < parts.length; i++) await parts[i].screenshot({ path: `${out}/stop-${i}.png` })
  console.log(`${parts.length} stills in ${out}`)
} else {
  for (const s of sizes.split(',')) {
    const [w, h] = s.split('x').map(Number)
    const mobile = w < 800
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: mobile ? 2 : 1, isMobile: mobile, hasTouch: mobile })
    const p = await ctx.newPage()
    p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errors.push(`${s} ${m.type()}: ${m.text()}`) })
    p.on('pageerror', e => errors.push(`${s} pageerror: ${e.message}`))
    await p.goto(`${BASE}/${name === 'top' ? '' : name}`)
    await p.waitForTimeout(Number(wait))
    for (const y of scrolls.split(',')) {
      // 120vh, a pixel value, or stop@fraction for a point inside a stop (0 is when its frame enters, 1 when it lets go)
      const px = y.includes('@')
        ? await p.evaluate(([id, f]) => { const el = document.getElementById(id); const top = el.getBoundingClientRect().top + scrollY; return top - innerHeight + el.offsetHeight * Number(f) }, y.split('@'))
        : y.endsWith('vh') ? parseFloat(y) * h / 100 : Number(y)
      await p.evaluate(v => window.scrollTo({ top: v, behavior: 'instant' }), px)
      await p.waitForTimeout(px || y !== scrolls.split(',')[0] ? 1600 : 10)
      await p.screenshot({ path: `${out}/${s}-${y.replace('@', '-')}.png` })
    }
    await ctx.close()
  }
  console.log(errors.length ? errors.join('\n') : 'no console errors')
}
await browser.close()

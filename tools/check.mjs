// Behaviour checks: poke, reduced motion, no WebGL and a slow CPU.
// node tools/check.mjs [poke,calm,nogl,slow]
import { chromium } from 'playwright'
import { mkdirSync } from 'node:fs'

const BASE = 'http://localhost:4321'
const only = (process.argv[2] ?? 'poke,calm,nogl,slow').split(',')
const out = '.shots/check'
mkdirSync(out, { recursive: true })
const gpu = ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist']
const errors = []
const watch = (p, tag) => {
  p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errors.push(`${tag} ${m.type()}: ${m.text()}`) })
  p.on('pageerror', e => errors.push(`${tag} pageerror: ${e.message}`))
}

if (only.includes('poke')) {
  const b = await chromium.launch({ args: gpu })
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } })
  watch(p, 'poke')
  await p.goto(BASE)
  await p.waitForTimeout(6500)
  const c = await p.evaluate(() => { const r = document.querySelector('.still .dot').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, r: r.width / 2 } })
  await p.mouse.move(c.x - c.r * 1.6, c.y - c.r * 0.6, { steps: 8 })
  await p.waitForTimeout(700)
  await p.screenshot({ path: `${out}/poke-0-near.png` })
  const cursor = await p.evaluate(() => document.documentElement.classList.contains('over-dot'))
  await p.mouse.move(c.x, c.y + c.r * 0.3, { steps: 6 })
  await p.waitForTimeout(300)
  const over = await p.evaluate(() => document.documentElement.classList.contains('over-dot'))
  await p.mouse.down(); await p.mouse.up()
  await p.waitForTimeout(90)
  await p.screenshot({ path: `${out}/poke-1-squash.png` })
  await p.waitForTimeout(250)
  await p.mouse.down(); await p.mouse.up()
  await p.waitForTimeout(200)
  await p.mouse.down(); await p.mouse.up()
  await p.waitForTimeout(260)
  await p.screenshot({ path: `${out}/poke-2-spin.png` })
  await p.waitForTimeout(2600)
  await p.screenshot({ path: `${out}/poke-3-after.png` })
  console.log(`poke: hover class away=${cursor} over=${over}`)
  await b.close()
}

if (only.includes('calm')) {
  const b = await chromium.launch({ args: gpu })
  for (const [w, h] of [[390, 844], [1440, 900]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce', deviceScaleFactor: w < 800 ? 2 : 1, isMobile: w < 800, hasTouch: w < 800 })
    const p = await ctx.newPage()
    watch(p, `calm ${w}`)
    await p.goto(BASE)
    await p.waitForTimeout(2500)
    await p.screenshot({ path: `${out}/calm-${w}-0.png` })
    await p.evaluate(() => scrollTo(0, innerHeight))
    await p.waitForTimeout(1500)
    await p.screenshot({ path: `${out}/calm-${w}-100vh.png` })
    const live = await p.evaluate(() => document.documentElement.classList.contains('gl-live'))
    console.log(`calm ${w}: gl-live=${live}`)
    await ctx.close()
  }
  await b.close()
}

if (only.includes('nogl')) {
  const b = await chromium.launch({ args: ['--disable-3d-apis', '--disable-webgl', '--disable-webgl2'] })
  for (const [w, h] of [[390, 844], [1440, 900]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: w < 800 ? 2 : 1, isMobile: w < 800, hasTouch: w < 800 })
    const p = await ctx.newPage()
    watch(p, `nogl ${w}`)
    await p.goto(BASE)
    await p.waitForTimeout(4000)
    await p.screenshot({ path: `${out}/nogl-${w}-0.png` })
    await p.evaluate(() => scrollTo(0, innerHeight * 1.8))
    await p.waitForTimeout(1200)
    await p.screenshot({ path: `${out}/nogl-${w}-180vh.png` })
    const cls = await p.evaluate(() => document.documentElement.className)
    console.log(`nogl ${w}: class="${cls}"`)
    await ctx.close()
  }
  await b.close()
}

if (only.includes('slow')) {
  const b = await chromium.launch({ args: gpu })
  for (const [w, h, mobile] of [[390, 844, true], [1440, 900, false]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: mobile ? 2 : 1, isMobile: mobile, hasTouch: mobile })
    const p = await ctx.newPage()
    watch(p, `slow ${w}`)
    const cdp = await ctx.newCDPSession(p)
    await p.goto(BASE)
    await p.waitForTimeout(6000)
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 })
    const r = await p.evaluate(() => new Promise(done => {
      const frames = []
      let last = performance.now()
      let y = 0
      const total = document.documentElement.scrollHeight - innerHeight
      const tick = now => {
        frames.push(now - last); last = now
        y += total / 700
        scrollTo(0, y)
        if (y < total) requestAnimationFrame(tick)
        else {
          frames.shift()
          frames.sort((a, b) => a - b)
          const avg = frames.reduce((a, b) => a + b, 0) / frames.length
          done({ n: frames.length, avg: avg.toFixed(1), p95: frames[Math.floor(frames.length * 0.95)].toFixed(1), max: frames[frames.length - 1].toFixed(1), long: frames.filter(f => f > 50).length })
        }
      }
      requestAnimationFrame(tick)
    }))
    const dpr = await p.evaluate(() => window.__s?.renderer.getPixelRatio())
    console.log(`slow ${w} (4x CPU): frames=${r.n} avg=${r.avg}ms p95=${r.p95}ms max=${r.max}ms over50ms=${r.long} dpr=${dpr}`)
    await ctx.close()
  }
  await b.close()
}

console.log(errors.length ? errors.join('\n') : 'no console errors')

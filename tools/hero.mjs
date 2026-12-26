// The opening, watched closely: long frames, canvas resets and the pixel ratio, on a normal and a 4x slower CPU.
// node tools/hero.mjs
// The capped run copies Chrome's energy saver, which shows only every second frame.
import { chromium } from 'playwright'
const b = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] })
let bad = 0
for (const [rate, capped] of [[1, false], [4, false], [1, true]]) {
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 })
  const p = await ctx.newPage()
  const cdp = await ctx.newCDPSession(p)
  await cdp.send('Emulation.setCPUThrottlingRate', { rate })
  if (capped) await p.addInitScript(() => {
    const raf = window.requestAnimationFrame.bind(window)
    window.requestAnimationFrame = f => raf(() => raf(f))
  })
  await p.addInitScript(() => {
    window.__log = { long: [], resets: [] }
    const t0 = performance.now()
    let last = 0
    const tick = now => { if (last && now - last > 50) window.__log.long.push(`${Math.round(now - last)}ms@${((now - t0) / 1000).toFixed(1)}s`); last = now; requestAnimationFrame(tick) }
    requestAnimationFrame(tick)
    const d = Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype, 'width')
    Object.defineProperty(HTMLCanvasElement.prototype, 'width', { set(v) { if (this.width !== v && this.classList?.contains('gl') && document.documentElement.classList.contains('gl-live')) window.__log.resets.push(`${this.width}->${v}@${((performance.now() - t0) / 1000).toFixed(1)}s`); d.set.call(this, v) }, get() { return d.get.call(this) } })
  })
  await p.goto('http://localhost:4321/')
  for (let s = 0; s < 7; s++) { await p.waitForTimeout(1500); await p.mouse.move(500 + s * 80, 300 + s * 50, { steps: 12 }) }
  // a slow scroll into the first stop and back, like reading
  await p.evaluate(() => new Promise(done => { let y = 0, dir = 1; const tick = () => { y += dir * 9; if (y > 1400) dir = -1; scrollTo(0, Math.max(0, y)); if (dir === 1 || y > 0) requestAnimationFrame(tick); else done() }; requestAnimationFrame(tick) }))
  await p.waitForTimeout(1000)
  const r = await p.evaluate(() => ({ dpr: window.__s?.dpr, ...window.__log }))
  const live = r.long.filter(x => parseFloat(x.split('@')[1]) > 3)
  if (r.dpr !== 2 || r.resets.length || live.length) bad++
  console.log(`cpu x${rate}${capped ? ' at 30 fps' : ''}: pixel ratio ${r.dpr}, canvas resets while live ${r.resets.length ? r.resets.join(' ') : 'none'}, long frames ${r.long.join(' ') || 'none'}`)
  await ctx.close()
}
await b.close()
console.log(bad ? 'the opening is not clean yet' : 'the opening is clean')

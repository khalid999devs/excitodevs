// Compares the still and the 3D at rest, pixel by pixel. Writes a picture of the difference.
import { chromium } from 'playwright'
import { writeFileSync, mkdirSync } from 'node:fs'
const sizes = (process.argv[2] ?? '390x844,1440x900').split(',')
mkdirSync('.shots/match', { recursive: true })
const b = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] })
for (const s of sizes) {
  const [w, h] = s.split('x').map(Number), m = w < 800
  const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, isMobile: m, hasTouch: m })
  const p = await ctx.newPage()
  await p.goto('http://localhost:4321/')
  await p.waitForFunction(() => document.documentElement.classList.contains('gl-live'), null, { timeout: 15000 })
  await p.evaluate(() => { const j = window.__j; j.coarse = false; j.calm = true; j.dot.breathe = false })
  await p.waitForTimeout(5200)
  await p.addStyleTag({ content: '.hero, .bar, body::after { visibility: hidden !important } .still { transition: none !important }' })
  await p.waitForTimeout(300)
  const gl = await p.screenshot()
  await p.evaluate(() => document.documentElement.classList.remove('gl-live'))
  await p.waitForTimeout(300)
  const still = await p.screenshot()
  const r = await p.evaluate(async ([a, c]) => {
    const load = src => new Promise(res => { const i = new Image(); i.onload = () => res(i); i.src = 'data:image/png;base64,' + src })
    const [A, C] = await Promise.all([load(a), load(c)])
    const cv = document.createElement('canvas'); cv.width = A.width; cv.height = A.height
    const x = cv.getContext('2d'); x.drawImage(A, 0, 0); const da = x.getImageData(0, 0, cv.width, cv.height)
    x.drawImage(C, 0, 0); const dc = x.getImageData(0, 0, cv.width, cv.height)
    const out = x.createImageData(cv.width, cv.height); let sum = 0, big = 0
    for (let i = 0; i < da.data.length; i += 4) {
      const d = (Math.abs(da.data[i] - dc.data[i]) + Math.abs(da.data[i + 1] - dc.data[i + 1]) + Math.abs(da.data[i + 2] - dc.data[i + 2])) / 3
      sum += d; if (d > 24) big++
      out.data[i] = out.data[i + 1] = out.data[i + 2] = Math.min(255, d * 6); out.data[i + 3] = 255
    }
    x.putImageData(out, 0, 0)
    return { mean: +(sum / (da.data.length / 4)).toFixed(3), over24: +(100 * big / (da.data.length / 4)).toFixed(3) + '%', png: cv.toDataURL('image/png').split(',')[1] }
  }, [gl.toString('base64'), still.toString('base64')])
  writeFileSync(`.shots/match/${s}-diff.png`, Buffer.from(r.png, 'base64'))
  writeFileSync(`.shots/match/${s}-gl.png`, gl)
  writeFileSync(`.shots/match/${s}-still.png`, still)
  console.log(s, 'mean diff', r.mean, 'pixels off by more than 24:', r.over24)
  await ctx.close()
}
await b.close()

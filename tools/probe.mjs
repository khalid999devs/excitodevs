// Prints the still and the 3D positions of the dot for one viewport.
import { chromium } from 'playwright'
const [, , size = '390x844', mobile = '1'] = process.argv
const [w, h] = size.split('x').map(Number)
const b = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] })
const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: mobile === '1', hasTouch: mobile === '1' })
const p = await ctx.newPage()
await p.goto('http://localhost:4321/')
await p.waitForTimeout(4500)
console.log(JSON.stringify(await p.evaluate(() => {
  const r = e => { const b = document.querySelector(e).getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2, b.width / 2].map(v => +v.toFixed(1)) }
  const j = window.__j, s = window.__s
  return { inner: [innerWidth, innerHeight], scrollY, canvas: [s?.w, s?.h, s?.dpr], still: r('.still .dot'), moon: r('.still .disc'), dot3d: j ? [j.dot.pxCenter.x, j.dot.pxCenter.y, j.dot.pxRadius].map(v => +v.toFixed(1)) : null, moon3d: j ? [j.moon.px.x, j.moon.px.y] : null, portrait: j?.portrait }
}), null, 1))
await b.close()

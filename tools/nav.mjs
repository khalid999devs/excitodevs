// Every link inside the page, clicked like a visitor would: does it land on its stop, with the words and the 3D there?
// node tools/nav.mjs [outDir]
import { chromium } from 'playwright'
import { mkdirSync } from 'node:fs'

const BASE = 'http://localhost:4321'
const out = process.argv[2] ?? '.shots/nav'
mkdirSync(out, { recursive: true })
const b = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] })
let bad = 0

const settle = async p => {
  let last = -1, same = 0
  for (let i = 0; i < 80 && same < 4; i++) {
    await p.waitForTimeout(100)
    const y = await p.evaluate(() => scrollY)
    same = y === last ? same + 1 : 0
    last = y
  }
  await p.waitForTimeout(900)
}

const state = (p, id) => p.evaluate(id => {
  const t = id === 'top' ? document.documentElement : document.getElementById(id)
  const top = id === 'top' ? 0 : t.getBoundingClientRect().top + scrollY
  const max = document.documentElement.scrollHeight - innerHeight
  const want = Math.min(max, Math.round(top))
  const on = id === 'top' ? document.querySelector('.hero').hasAttribute('data-on') : (t.closest('[data-stop]') ?? t).hasAttribute('data-on')
  const j = window.__j
  const i = j ? j.where().cur : -1
  const st = j?.stations?.[i]
  let screens = 'n/a'
  if (st) {
    const faces = []
    st.group.traverse(o => { const v = o.material?.uniforms?.uA?.value; if (v?.isTexture) faces.push(!!v.image) })
    if (faces.length) screens = faces.every(Boolean) ? 'loaded' : `missing ${faces.filter(f => !f).length}/${faces.length}`
  }
  return { y: Math.round(scrollY), want, on, cur: i, visible: st ? st.group.visible : null, screens, live: document.documentElement.classList.contains('gl-live'), hash: location.hash }
}, id)

for (const [w, h, dpr, mobile] of [[1440, 900, 1, false], [390, 844, 2, true]]) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, isMobile: mobile, hasTouch: mobile })
  const p = await ctx.newPage()
  const errs = []
  p.on('console', m => m.type() === 'error' && errs.push(m.text()))
  p.on('pageerror', e => errs.push(String(e)))
  await p.goto(BASE)
  await p.waitForTimeout(5500)
  const groups = [
    ['header', '.bar nav a'],
    ['brand', '.bar .brand'],
    ['opening', '.hero a'],
    ['rail', '.rail a'],
    ['footer', '.foot nav a, .foot .legal a'],
  ]
  let n = 0
  for (const [name, sel] of groups) {
    const count = await p.locator(sel).count()
    for (let k = 0; k < count; k++) {
      const link = p.locator(sel).nth(k)
      if (!(await link.isVisible())) continue
      if (name === 'opening') { await p.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); await settle(p) }
      const href = await link.getAttribute('href')
      const label = (await link.innerText()).replace(/\s+/g, ' ').trim()
      const box = await link.boundingBox()
      if (!box || box.width < 1) continue
      await link.click()
      await settle(p)
      const s = await state(p, href.slice(1))
      const ok = Math.abs(s.y - s.want) <= 2 && s.on && s.live && !String(s.screens).startsWith('missing')
      if (!ok) bad++
      console.log(`${w} ${ok ? 'ok ' : 'BAD'} ${name.padEnd(7)} ${label.slice(0, 22).padEnd(22)} ${href.padEnd(11)} y=${s.y} want=${s.want} on=${s.on} stop=${s.cur} 3d=${s.visible} screens=${s.screens}`)
      await p.screenshot({ path: `${out}/${w}-${String(n++).padStart(2, '0')}-${href.slice(1)}.jpg`, type: 'jpeg', quality: 60 })
    }
  }
  // a shared link that opens straight on a stop
  await p.goto(`${BASE}/#about`)
  await p.waitForTimeout(6000)
  const s = await state(p, 'about')
  const ok = Math.abs(s.y - s.want) <= 2 && s.on && s.live
  if (!ok) bad++
  console.log(`${w} ${ok ? 'ok ' : 'BAD'} opened at #about y=${s.y} want=${s.want} on=${s.on} stop=${s.cur} 3d=${s.visible}`)
  await p.screenshot({ path: `${out}/${w}-zz-open-about.jpg`, type: 'jpeg', quality: 60 })
  console.log(`${w} errors: ${errs.length ? errs.join(' | ') : 'none'}`)
  await ctx.close()
}
await b.close()
console.log(bad ? `${bad} links need work` : 'every link lands where it should')

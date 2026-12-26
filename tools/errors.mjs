// Scrolls through the whole page once and prints every distinct console error, shader logs included.
import { chromium } from 'playwright'
const b = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] })
const p = await b.newPage({ viewport: { width: 1440, height: 900 } })
const seen = new Set()
p.on('console', m => { const t = m.text(); if ((m.type() === 'error' || m.type()==='warning') && !seen.has(t.slice(0,200))) { seen.add(t.slice(0,200)); console.log(m.type(), t.slice(0, 1800)) } })
p.on('pageerror', e => console.log('pageerror', e.message))
await p.goto('http://localhost:4321/')
await p.waitForTimeout(5000)
for (const y of [900, 2500, 5000, 8000, 12000, 16000, 20000]) { await p.evaluate(y => scrollTo({ top: y, behavior: 'instant' }), y); await p.waitForTimeout(700) }
await b.close()

// Draws the 1200x630 sharing image and the small favicon from the logo, with the page's own font.
import { chromium } from 'playwright'
import { readFileSync } from 'node:fs'
import sharp from 'sharp'

const icon = readFileSync('public/favicon.svg', 'utf8')
const face = `<circle r="450" fill="url(#ob)"/><ellipse cx="-115" cy="-190" rx="116" ry="132" fill="#fffaf3"/><circle cx="-79" cy="-236" r="66" fill="#1e1f2e"/><circle cx="-56.56" cy="-259.76" r="19.8" fill="#fff"/><ellipse cx="150" cy="-190" rx="116" ry="132" fill="#fffaf3"/><circle cx="186" cy="-236" r="66" fill="#1e1f2e"/><circle cx="208.44" cy="-259.76" r="19.8" fill="#fff"/>`
const html = `<!doctype html><html><head><style>
@font-face { font-family: F; src: url(http://og.local/figtree.woff2); font-weight: 300 900 }
* { margin: 0; box-sizing: border-box }
body { width: 1200px; height: 630px; overflow: hidden; font-family: F; color: #fff6e6; background: radial-gradient(circle 900px at 87% 55%, #34364f 0%, #191a27 48%, #0e0f17 100%); position: relative }
.brand { position: absolute; left: 72px; top: 64px; display: flex; align-items: center; gap: 14px; font-size: 27px; font-weight: 650; letter-spacing: -.03em }
.brand svg { width: 46px; height: 46px }
h1 { position: absolute; left: 72px; top: 178px; font-size: 92px; font-weight: 600; letter-spacing: -.055em; line-height: .94 }
h1 span { color: rgba(255, 246, 230, .5) } h1 i { font-style: normal; color: #e8764a }
p { position: absolute; left: 72px; top: 492px; font-size: 25px; line-height: 1.45; color: rgba(255, 246, 230, .72); letter-spacing: -.01em }
.art { position: absolute; inset: 0 }
</style></head><body>
<div class="brand">${icon.replace('<svg ', '<svg width="46" height="46" ')}ExcitoDevs</div>
<h1><span>We turn<br>ideas into</span><br>real software<i>.</i></h1>
<p>Apps, web platforms and AI tools<br>for people and businesses.</p>
<svg class="art" viewBox="0 0 1200 630"><defs><radialGradient id="ob" cx=".64" cy=".1" r=".98"><stop offset="0" stop-color="#ffa57c"/><stop offset=".38" stop-color="#ea7a4d"/><stop offset=".8" stop-color="#c9572f"/><stop offset="1" stop-color="#a8431f"/></radialGradient><radialGradient id="og"><stop offset="0" stop-color="#ffe9c9" stop-opacity=".75"/><stop offset="1" stop-color="#ffe9c9" stop-opacity="0"/></radialGradient></defs>
<circle cx="1041" cy="214" r="102" fill="url(#og)"/><circle cx="1041" cy="214" r="29.4" fill="#fff6e6"/>
<g transform="translate(913 604) scale(.64)">${face}</g></svg>
</body></html>`

const browser = await chromium.launch()
const p = await browser.newPage({ viewport: { width: 1200, height: 630 } })
await p.route('http://og.local/**', r => r.request().url().endsWith('.woff2') ? r.fulfill({ body: readFileSync('app/fonts/figtree.woff2'), contentType: 'font/woff2' }) : r.fulfill({ body: html, contentType: 'text/html' }))
await p.goto('http://og.local/')
await p.evaluate(() => document.fonts.ready)
await p.screenshot({ path: 'public/og.png' })
await browser.close()
await sharp(Buffer.from(icon)).resize(32, 32).png().toFile('public/favicon-32.png')
console.log('og.png and favicon-32.png written')

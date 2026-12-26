// The cover at the top of the README, drawn with the page's own font and the logo's geometry.
// node tools/cover.mjs   (writes docs/cover.jpg and docs/founder.png)
import { chromium } from 'playwright'
import { readFileSync } from 'node:fs'
import sharp from 'sharp'

const W = 1280, H = 600
// the dot as in the icon, radius 450, eyes up at the moon
const face = `<circle r="450" fill="url(#ob)"/><ellipse cx="-115" cy="-190" rx="116" ry="132" fill="#fffaf3"/><circle cx="-79" cy="-236" r="66" fill="#1e1f2e"/><circle cx="-56.56" cy="-259.76" r="19.8" fill="#fff"/><ellipse cx="150" cy="-190" rx="116" ry="132" fill="#fffaf3"/><circle cx="186" cy="-236" r="66" fill="#1e1f2e"/><circle cx="208.44" cy="-259.76" r="19.8" fill="#fff"/>`
// the dot rises from the bottom right; the moon sits where the icon puts it, 0.444r right and 1.356r up
const r = 270, cx = 1000, cy = 640
const mx = cx + 0.444 * r, my = cy - 1.356 * r, mr = 0.102 * r
let seed = 7
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
const stars = Array.from({ length: 90 }, () => `<circle cx="${(rnd() * W).toFixed(1)}" cy="${(rnd() * H * 0.8).toFixed(1)}" r="${(0.5 + rnd() * 1.1).toFixed(2)}" fill="#fff6e6" opacity="${(0.12 + rnd() * 0.4).toFixed(2)}"/>`).join('')

const html = `<!doctype html><html><head><style>
@font-face { font-family: F; src: url(http://cover.local/figtree.woff2); font-weight: 300 900 }
* { margin: 0; box-sizing: border-box }
body { width: ${W}px; height: ${H}px; overflow: hidden; font-family: F; color: #fff6e6; position: relative;
  background: radial-gradient(circle 760px at ${mx}px ${my + 120}px, #34364f 0%, #22233a 34%, #191a27 62%, #0e0f17 100%) }
.art { position: absolute; inset: 0 }
.over { position: absolute; left: 76px; top: 92px; display: flex; align-items: center; gap: 14px; font-size: 14px; font-weight: 600; letter-spacing: .24em; text-transform: uppercase; color: #ffa57c }
.over i { width: 34px; height: 1.5px; background: linear-gradient(90deg, #a8431f, #ffa57c) }
h1 { position: absolute; left: 72px; top: 140px; font-size: 98px; font-weight: 600; letter-spacing: -.055em; line-height: .95 }
h1 span { color: rgba(255, 246, 230, .48) } h1 b { font-weight: 600; color: #ea7a4d }
p { position: absolute; left: 76px; top: 372px; font-size: 24px; line-height: 1.5; color: rgba(255, 246, 230, .7); letter-spacing: -.01em }
.sign { position: absolute; left: 76px; bottom: 58px; display: flex; gap: 34px; font-size: 16px; font-weight: 500; color: rgba(255, 246, 230, .56); letter-spacing: .01em }
.sign b { color: #fff6e6; font-weight: 600 }
</style></head><body>
<svg class="art" viewBox="0 0 ${W} ${H}"><defs>
<radialGradient id="ob" cx=".64" cy=".1" r=".98"><stop offset="0" stop-color="#ffa57c"/><stop offset=".38" stop-color="#ea7a4d"/><stop offset=".8" stop-color="#c9572f"/><stop offset="1" stop-color="#a8431f"/></radialGradient>
<radialGradient id="og"><stop offset="0" stop-color="#ffe9c9" stop-opacity=".7"/><stop offset=".45" stop-color="#ffe9c9" stop-opacity=".16"/><stop offset="1" stop-color="#ffe9c9" stop-opacity="0"/></radialGradient>
<radialGradient id="warm"><stop offset="0" stop-color="#ea7a4d" stop-opacity=".34"/><stop offset="1" stop-color="#ea7a4d" stop-opacity="0"/></radialGradient>
</defs>
${stars}
<circle cx="${cx}" cy="${cy}" r="${r * 1.9}" fill="url(#warm)"/>
<circle cx="${mx}" cy="${my}" r="${mr * 9}" fill="url(#og)"/><circle cx="${mx}" cy="${my}" r="${mr}" fill="#fff6e6"/>
<g transform="translate(${cx} ${cy}) scale(${r / 450})">${face}</g>
</svg>
<div class="over"><i></i>Software studio</div>
<h1><span>We turn ideas into</span><br>real software<b>.</b></h1>
<p>Apps, web platforms and AI tools<br>for people and businesses, made with care.</p>
<div class="sign"><span><b>ExcitoDevs</b></span><span>by Khalid Ahammed</span><span>excitodevs.pages.dev</span></div>
</body></html>`

const browser = await chromium.launch()
const p = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 2 })
await p.route('http://cover.local/**', q => q.request().url().endsWith('.woff2') ? q.fulfill({ body: readFileSync('app/fonts/figtree.woff2'), contentType: 'font/woff2' }) : q.fulfill({ body: html, contentType: 'text/html' }))
await p.goto('http://cover.local/')
await p.evaluate(() => document.fonts.ready)
const shot = await p.screenshot()
await browser.close()
await sharp(shot).jpeg({ quality: 88, mozjpeg: true }).toFile('docs/cover.jpg')

// the founder, round, for the credits
const size = 320
const mask = Buffer.from(`<svg width="${size}" height="${size}"><circle cx="${size / 2}" cy="${size / 2}" r="${size / 2}"/></svg>`)
await sharp('public/img/founder.webp').resize(size).composite([{ input: mask, blend: 'dest-in' }]).png().toFile('docs/founder.png')
console.log('docs/cover.jpg and docs/founder.png written')

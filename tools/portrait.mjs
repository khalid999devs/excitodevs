// The founder portrait: the photo from the yellow badge, its yellow turned into the orange of the dot.
// node tools/portrait.mjs   (reads material/founder/portrait-youtube.jpg, writes public/img/founder.webp)
import sharp from 'sharp'

const SRC = 'material/founder/portrait-youtube.jpg'
const OUT = 'public/img/founder.webp'
const { data, info } = await sharp(SRC).removeAlpha().raw().toBuffer({ resolveWithObject: true })
const W = info.width, H = info.height, N = W * H
const cx = W / 2, cy = H / 2, R = W * 0.44
const Y = [251, 191, 79]

// 1. Where the yellow is surely gone: the person.
const mask = new Float32Array(N), mc = new Float32Array(N * 3)
for (let i = 0; i < N; i++) {
  // The yellow is flat (green minus blue 108 to 115). Skin, hair and shirt stay far below.
  const m = data[i * 3 + 1] - data[i * 3 + 2] < 80 ? 1 : 0
  mask[i] = m
  for (let c = 0; c < 3; c++) mc[i * 3 + c] = m * data[i * 3 + c]
}

// 2. The person's own colour near every edge pixel, from a blur of the sure part.
const blur = async (buf, ch) => {
  const raw = await sharp(Buffer.from(buf.buffer), { raw: { width: W, height: H, channels: ch, depth: 'float' } }).blur(5).raw({ depth: 'float' }).toBuffer()
  return new Float32Array(raw.buffer, raw.byteOffset, raw.length / 4)
}
const bm = await blur(mask, 1), bc = await blur(mc, 3)

// 3. How much of each pixel is person, measured along the line from yellow to that colour.
const stops = [[0, [255, 165, 124]], [0.38, [234, 122, 77]], [0.8, [201, 87, 47]], [1, [168, 67, 31]]]
const dot = t => {
  t = Math.min(1, Math.max(0, t))
  for (let s = 1; s < stops.length; s++) if (t <= stops[s][0]) {
    const [a, ca] = stops[s - 1], [b, cb] = stops[s], k = (t - a) / (b - a)
    return ca.map((v, c) => v + (cb[c] - v) * k)
  }
  return stops.at(-1)[1]
}
const out = Buffer.alloc(N * 4)
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const i = y * W + x
  const C = [data[i * 3], data[i * 3 + 1], data[i * 3 + 2]]
  let a = 1
  if (!mask[i]) {
    if (Math.hypot(C[0] - Y[0], C[1] - Y[1], C[2] - Y[2]) < 14) a = 0
    else if (bm[i] > 0.02) {
      const F = [0, 1, 2].map(c => bc[i * 3 + c] / bm[i])
      const d = F.map((v, c) => v - Y[c]), e = C.map((v, c) => v - Y[c])
      const dd = d[0] * d[0] + d[1] * d[1] + d[2] * d[2]
      a = dd > 1 ? Math.min(1, Math.max(0, (e[0] * d[0] + e[1] * d[1] + e[2] * d[2]) / dd)) : 0
    } else a = 0
  }
  // The new ground follows the dot's own light, from the top right.
  const u = (x - (cx - R)) / (2 * R), v = (y - (cy - R)) / (2 * R)
  const B = dot(Math.hypot(u - 0.64, v - 0.1) / 0.98)
  for (let c = 0; c < 3; c++) out[i * 4 + c] = Math.round(Math.min(255, Math.max(0, C[c] + (1 - a) * (B[c] - Y[c]))))
  // Only the disc stays, with a soft edge.
  const r = Math.hypot(x + 0.5 - cx, y + 0.5 - cy)
  out[i * 4 + 3] = Math.round(255 * Math.min(1, Math.max(0, R - r + 0.5)))
}

const S = Math.round(2 * R)
await sharp(out, { raw: { width: W, height: H, channels: 4 } })
  .extract({ left: Math.round(cx - R), top: Math.round(cy - R), width: S, height: S })
  .resize(880)
  .webp({ quality: 84, alphaQuality: 90, effort: 6 })
  .toFile(OUT)
console.log('wrote', OUT)

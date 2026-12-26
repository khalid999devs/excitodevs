export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
export const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a))
  return t * t * (3 - 2 * t)
}
export const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)

// A damped spring. zeta below 1 overshoots a little and settles, which gives things weight.
export class Spring {
  value: number
  target: number
  velocity = 0

  constructor(value: number, public freq = 2, public zeta = 0.75) {
    this.value = this.target = value
  }

  step(dt: number) {
    const w = 2 * Math.PI * this.freq
    const k = w * w
    const c = 2 * this.zeta * w
    const n = Math.max(1, Math.ceil(dt / 0.008))
    const h = dt / n
    for (let i = 0; i < n; i++) {
      this.velocity += (k * (this.target - this.value) - c * this.velocity) * h
      this.value += this.velocity * h
    }
    return this.value
  }

  get resting() {
    return Math.abs(this.target - this.value) < 1e-4 && Math.abs(this.velocity) < 1e-3
  }

  snap(v = this.target) {
    this.value = this.target = v
    this.velocity = 0
  }
}

export class Springs {
  list: Spring[] = []
  make(value: number, freq?: number, zeta?: number) {
    const s = new Spring(value, freq, zeta)
    this.list.push(s)
    return s
  }
  step(dt: number) {
    let busy = false
    for (const s of this.list) {
      s.step(dt)
      if (!s.resting) busy = true
    }
    return busy
  }
}

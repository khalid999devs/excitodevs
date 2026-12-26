import * as THREE from 'three'
import type { Stage } from './stage'
import { Sky } from './sky'
import { Moon } from './moon'
import { Dot } from './dot'
import { Springs, clamp, lerp, smooth } from './springs'
import { track, measure as measureTrack } from '@/lib/track'
import { D, ENTRY, LEG, TALL, WIDE, type Pose } from './stations/plan'
import { build, type Ctx, type Station } from './stations'
import { setup } from './stations/kit'

// Reused every frame, so the journey makes no garbage while it plays.
const V = { base: new THREE.Vector3(), pivot: new THREE.Vector3(), off: new THREE.Vector3(), look: new THREE.Vector3(), a: new THREE.Vector3(), b: new THREE.Vector3() }
const Q = { pitch: new THREE.Quaternion(), orbit: new THREE.Quaternion(), cam: new THREE.Quaternion() }
const E = { pitch: new THREE.Euler(), orbit: new THREE.Euler(0, 0, 0, 'YXZ') }
const G = { g: new THREE.Vector2(), t: new THREE.Vector2(), moon: new THREE.Vector2(), mn: new THREE.Vector2(), p: new THREE.Vector2(), px: new THREE.Vector2(), ray: new THREE.Vector2() }
const FORWARD = new THREE.Vector3(0, 0, 1)
const idle = (f: () => void) => ('requestIdleCallback' in window ? requestIdleCallback(f, { timeout: 2500 }) : setTimeout(f, 400))

type Circle = { x: number; y: number; r: number }
const rectCircle = (el: Element): Circle => {
  const b = el.getBoundingClientRect()
  return { x: b.left + b.width / 2, y: b.top + b.height / 2, r: b.width / 2 }
}
const ease = (t: number) => t * t * (3 - 2 * t)
const LIFT = 1.4
const PITCH = 0.05

// Turns scroll, pointer and time into one continuous shot through every place on the journey.
export class Journey {
  sky: Sky
  moon: Moon
  dot: Dot
  wide = true
  coarse = matchMedia('(pointer: coarse)').matches
  private rest = { dot: { x: 0, y: 0, r: 1 }, moon: { x: 0, y: 0, r: 1 }, glow: 1000 }
  private stations: (Station | null)[] = []
  private loaded = new Set<number>()
  private pointer = new THREE.Vector2(-1, -1)
  private pointerNdc = new THREE.Vector2(9, 9)
  private pointerAt = -99
  private scrollAt = -99
  private pointerIn = false
  private lookYouUntil = 0
  private liveAt = 0
  private clock = 0
  private springs = new Springs()
  private orbitX = this.springs.make(0, 0.8, 0.9)
  private orbitY = this.springs.make(0, 0.8, 0.9)
  private ray = new THREE.Raycaster()
  private hovering = false
  private far = new THREE.Vector2(9, 9)
  private button: Element | null = null
  private ctx: Ctx
  private mood = [0, 0, 0]
  private tint = [0, 0, 0, 0]
  private moodAt = new THREE.Vector2()
  private warmed = 0

  constructor(private stage: Stage, private root: HTMLElement, private calm: boolean) {
    this.sky = new Sky(stage)
    this.moon = new Moon(stage)
    this.dot = new Dot(stage)
    setup(stage.renderer, () => stage.wake(600))
    this.ctx = { t: 0, dt: 0, arrive: 0, q: 0, vis: 0, wide: true, calm, low: stage.low, dpr: 1, focal: 1, pointer: this.far }
  }

  measure(snap = false) {
    const q = (s: string) => this.root.querySelector(s)!
    this.rest.dot = rectCircle(q('.p-dot'))
    this.rest.moon = rectCircle(q('.p-moon'))
    this.rest.glow = q('.probe').getBoundingClientRect().width
    this.button = document.querySelector('.end .button')
    measureTrack()
    const wide = innerWidth / innerHeight >= 0.8
    if (wide !== this.wide || !this.stations.length) {
      this.wide = wide
      this.rebuild()
    }
    this.place()
    if (snap) {
      this.liveAt = performance.now() / 1000
      this.frame(0, 0, true)
    }
  }

  private rebuild() {
    for (const st of this.stations) {
      if (!st) continue
      this.stage.scene.remove(st.group)
      st.group.traverse(o => {
        const m = o as THREE.Mesh
        m.geometry?.dispose()
        ;(m.material as THREE.Material | undefined)?.dispose?.()
      })
    }
    this.stations = build(this.wide, this.stage.low)
    this.loaded.clear()
    for (const st of this.stations) if (st) this.stage.scene.add(st.group)
    this.warm()
  }

  // While nothing else is happening: every picture fetched and every shader compiled,
  // so no place on the journey waits for the GPU when it first comes into view, even after a jump from the menu.
  private warm() {
    const run = ++this.warmed
    setTimeout(() => idle(() => {
      if (run !== this.warmed) return
      const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData
      if (!saveData) this.stations.forEach((_, i) => this.load(i))
      this.stage.renderer.compileAsync(this.stage.scene, this.stage.camera).then(() => this.stage.wake(200), () => {})
    }), run === 1 ? 1800 : 0)
  }

  private load(i: number) {
    const st = this.stations[i]
    if (!st || this.loaded.has(i)) return
    this.loaded.add(i)
    st.load()
  }

  // A link inside the page was followed: the place it leads to gets ready before the scroll arrives.
  prepare(id: string) {
    const i = track.stops.findIndex(st => st.id === id)
    for (let k = i - 1; k <= i + 1; k++) if (i >= 0) this.load(k)
  }

  // Each place stands where the camera will be looking while its stop is pinned.
  private place() {
    const s = this.stage
    const tan = Math.tan(THREE.MathUtils.degToRad(s.camera.fov) / 2)
    const qh = new THREE.Quaternion().setFromEuler(new THREE.Euler(PITCH, 0, 0))
    const unit = 2 * D * tan * (this.wide ? 1 : s.camera.aspect)
    this.stations.forEach((st, i) => {
      const pose = this.pose(i)
      if (!st || !pose) return
      const hold = new THREE.Vector3(0, LIFT, -LEG * (i - 1 + ENTRY + (1 - ENTRY) / 2))
      const nx = pose.at[0] * 2 - 1
      const ny = 1 - pose.at[1] * 2
      const local = new THREE.Vector3(nx * tan * s.camera.aspect * D, ny * tan * D, -D).applyQuaternion(qh)
      st.group.position.copy(hold).add(local)
      st.group.quaternion.copy(qh)
      st.group.scale.setScalar(unit)
      st.group.visible = false
    })
  }

  private pose(i: number): Pose | null {
    return (this.wide ? WIDE : TALL)[i] ?? null
  }

  onPointer(x: number, y: number) {
    this.pointer.set(x, y)
    this.stage.ndc(x, y, this.pointerNdc)
    this.pointerAt = performance.now() / 1000
    this.pointerIn = true
    this.stage.wake(2600)
  }

  onScroll() {
    this.scrollAt = performance.now() / 1000
  }

  onLeave() {
    this.pointerIn = false
    this.pointerNdc.set(9, 9)
    this.stage.wake(2000)
  }

  overDot(x: number, y: number) {
    this.ray.setFromCamera(this.stage.ndc(x, y, G.ray), this.stage.camera)
    return this.dot.hit(this.ray.ray)
  }

  onDown(x: number, y: number) {
    if (!this.overDot(x, y)) return false
    const now = performance.now() / 1000
    const big = this.dot.poke(now)
    this.lookYouUntil = now + (big ? 2.6 : 1.5)
    this.moon.glow.velocity += big ? 3 : 1.2
    this.stage.wake(3200)
    return true
  }

  hover(x: number, y: number) {
    const over = this.overDot(x, y)
    if (over !== this.hovering) {
      this.hovering = over
      document.documentElement.classList.toggle('over-dot', over)
    }
  }

  tick(t: number, dt: number) {
    return this.frame(t, dt, false)
  }

  // Where the scroll is: the stop in progress, how far it has arrived and how far through its pinned part.
  private where() {
    const y = scrollY
    let cur = 0
    let arrive = 0
    let q = 0
    track.stops.forEach((st, i) => {
      if (i === 0) return
      const p = clamp((y - st.a) / Math.max(1, st.b - st.a))
      if (p <= 0) return
      cur = i
      arrive = clamp(p / st.e)
      q = clamp((p - st.e) / Math.max(1e-3, 1 - st.e))
    })
    const foot = clamp((y - (track.footTop - track.vh)) / Math.max(1, Math.min(track.footH, track.vh)))
    return { cur, arrive, q, foot }
  }

  private frame(t: number, dt: number, snap: boolean) {
    const s = this.stage
    const now = performance.now() / 1000
    const live = now - this.liveAt
    this.clock += this.calm ? 0 : dt
    const { w, h } = s
    const R = this.rest
    const { cur, arrive, q, foot } = this.where()
    const k = ease(arrive)
    const travel = cur === 0 ? 0 : cur - 1 + ENTRY * k + (1 - ENTRY) * q
    const m = clamp(travel)
    const first = ease(m)

    // the camera flies forward from place to place, with a small orbit from the pointer
    const fresh = now - this.pointerAt < 5
    const wob = snap ? 0 : smooth(0.4, 4, live)
    const ambient = this.calm ? 0 : 1
    if (!this.coarse && this.pointerIn && fresh) {
      this.orbitX.target = -((this.pointer.x / w) * 2 - 1) * lerp(0.024, 0.034, first)
      this.orbitY.target = ((this.pointer.y / h) * 2 - 1) * lerp(0.016, 0.022, first)
    } else {
      this.orbitX.target = Math.sin(t * 0.11) * 0.008 * ambient * wob
      this.orbitY.target = Math.sin(t * 0.07) * 0.005 * ambient * wob
    }
    const busy = this.springs.step(snap ? 1 : dt)
    const base = V.base.set(0, LIFT * first, -LEG * travel)
    const q0 = Q.pitch.setFromEuler(E.pitch.set(PITCH * first, 0, 0))
    const qo = Q.orbit.setFromEuler(E.orbit.set(this.orbitY.value, this.orbitX.value, 0))
    const pd = lerp(this.dot.dist.value, D, first)
    const pivot = V.pivot.set(0, 0, -pd).applyQuaternion(q0).add(base)
    const qc = Q.cam.copy(q0).multiply(qo)
    s.camera.quaternion.copy(qc)
    s.camera.position.copy(V.off.set(0, 0, pd).applyQuaternion(qc)).add(pivot)
    s.camera.updateMatrixWorld()

    // the dot flies with us as a guide and finds its own place at every stop
    const A = this.pose(cur - 1)
    const B = this.pose(cur)
    const unit = this.wide ? h : w
    const dotOf = (p: Pose | null): Circle => (p ? { x: p.dot[0] * w, y: p.dot[1] * h, r: p.dot[2] * unit } : R.dot)
    const da = dotOf(A)
    const db = cur === 0 ? R.dot : dotOf(B)
    const tm = cur <= 1 ? smooth(0.04, 0.96, arrive) : k
    const hopH = h * (cur <= 1 ? 0.05 : 0.07) * Math.sin(Math.PI * tm)
    const dx = lerp(da.x, db.x, tm)
    let dy = lerp(da.y, db.y, tm) - hopH
    let dr = da.r * Math.pow(db.r / da.r, tm)
    if (foot > 0 && track.wordH) {
      const f = ease(foot)
      dr = lerp(dr, unit * (this.wide ? 0.15 : 0.22), f)
      dy = lerp(dy, track.wordTop - scrollY + track.wordH * 0.05 - dr * 0.12, f)
    }
    this.dot.axis = ease(clamp(travel / 0.7))
    this.dot.place(dx, dy, dr, snap)

    // the moon goes with us, and waxes from a thin crescent at the idea to full when the work is live
    const moonOf = (p: Pose | null, c: Circle) => {
      if (!p) return { ...R.moon, ph: 1 }
      if (p.icon) return { x: c.x + 0.444 * c.r, y: c.y - 1.356 * c.r, r: 0.102 * c.r, ph: 1 }
      return { x: p.moon[0] * w, y: p.moon[1] * h, r: R.moon.r * p.moon[2], ph: p.moon[3] }
    }
    const ma = moonOf(A, da)
    const mb = cur === 0 ? { ...R.moon, ph: 1 } : moonOf(B, B?.icon ? { x: dx, y: dy, r: dr } : db)
    let mx = lerp(ma.x, mb.x, k)
    let my = lerp(ma.y, mb.y, k)
    const mr = lerp(ma.r, mb.r, k)
    let ph = lerp(ma.ph, mb.ph, k)
    if (cur === 7) ph = lerp(0.76, 1, smooth(0.1, 0.95, q))
    this.moon.phase.target = ph
    if (snap) this.moon.phase.snap()
    if (!this.coarse && this.pointerIn && fresh && !this.calm) {
      const ddx = this.pointer.x - mx
      const ddy = this.pointer.y - my
      const pull = Math.min(1, (h * 0.07) / Math.max(1, Math.hypot(ddx, ddy) * 0.14)) * lerp(1, 0.5, first)
      mx += ddx * 0.14 * pull
      my += ddy * 0.14 * pull
    } else if (!this.calm) {
      mx += Math.sin(t * 0.21) * h * 0.006 * wob
      my += Math.sin(t * 0.17) * h * 0.005 * wob
    }
    const mn = s.ndc(mx, my, G.mn)
    this.moon.place(mn.x, mn.y, mr, snap)

    // the places: each one knows how far it has arrived, and comes out of the night as we fly in
    const pointer = !this.coarse && this.pointerIn && fresh ? this.pointerNdc : this.far
    let lookAt: THREE.Vector3 | null = null
    let lookW = 0
    let animated = false
    const mood = this.mood.fill(0)
    let moodA = 0
    let visSum = 0
    const moodAt = this.moodAt.set(0, 0)
    const ctx = this.ctx
    ctx.t = this.clock
    ctx.dt = snap ? 1 : dt
    ctx.wide = this.wide
    ctx.dpr = s.dpr
    ctx.focal = s.focal
    ctx.pointer = pointer
    this.stations.forEach((st, i) => {
      if (!st) return
      const near = Math.abs(i - cur) <= 1
      if (Math.abs(i - cur) <= 2) this.load(i)
      const d = -V.a.copy(st.group.position).applyMatrix4(s.camera.matrixWorldInverse).z
      const vis = near ? (1 - smooth(D * 2.3, D * 3.4, d)) * smooth(D * 0.3, D * 0.62, d) : 0
      st.group.visible = vis > 0.002
      if (!st.group.visible) return
      ctx.arrive = i < cur ? 1 : i === cur ? arrive : 0
      ctx.q = i < cur ? 1 : i === cur ? q : 0
      ctx.vis = vis
      st.update(ctx)
      if (vis > 0.3) animated = true
      const pz = this.pose(i)!
      for (let c = 0; c < 3; c++) mood[c] += pz.mood[c] * vis
      moodA += pz.mood[3] * vis
      visSum += vis
      moodAt.x += pz.at[0] * w * vis
      moodAt.y += pz.at[1] * h * vis
      if (vis > lookW) {
        lookW = vis
        lookAt = st.group.localToWorld(V.look.copy(st.look))
      }
    })
    const peak = Math.max(mood[0], mood[1], mood[2], 1e-3)
    const tint = this.tint
    for (let c = 0; c < 3; c++) tint[c] = mood[c] / peak
    const strength = (tint[3] = Math.min(1, moodA))
    if (visSum > 0) moodAt.divideScalar(visSum)
    this.sky.world(tint, moodAt, h * 0.75)

    // where the eyes go: the moon at first, then whatever the stop is showing, you when you come close, and the moon again at the very end
    const moonPx = this.moon.px.x ? this.moon.px : G.moon.set(R.moon.x, R.moon.y)
    const toG = (x: number, y: number, out = G.t) => out.set((x - this.dot.pxCenter.x) / this.dot.pxRadius, (this.dot.pxCenter.y - y) / this.dot.pxRadius)
    const g = toG(moonPx.x, moonPx.y, G.g)
    if (snap) g.set(0.444, 1.356)
    const target = lookAt as THREE.Vector3 | null
    if (target) {
      const p = V.a.copy(target).project(s.camera)
      const px = s.px(G.p.set(p.x, p.y), G.px)
      g.lerp(toG(px.x, px.y).clampLength(0, 3), smooth(0.2, 0.7, lookW) * first)
    }
    if (cur === 10 && this.button) {
      const b = this.button.getBoundingClientRect()
      g.lerp(toG(b.left + b.width / 2, b.top + b.height / 2), k * 0.85 * (1 - smooth(0, 0.6, foot)))
    }
    if (this.coarse && !this.calm && now - this.pointerAt > 4) {
      g.x += Math.sin(t * 0.31) * 0.6 + Math.sin(t * 0.77) * 0.2
      g.y += Math.sin(t * 0.23 + 2) * 0.35
    }
    const you = cur === 1 ? smooth(0.03, 0.14, arrive) * (1 - smooth(0.34, 0.5, arrive)) : 0
    const hello = this.calm ? 0 : smooth(2.6, 3.0, live) * (1 - smooth(4.2, 4.6, live)) * (fresh ? 0 : 1) * (cur === 0 ? 1 : 0)
    g.multiplyScalar(1 - Math.max(you, hello))
    if (this.pointerIn && fresh && !snap) {
      const pg = toG(this.pointer.x, this.pointer.y)
      const close = 1 - smooth(1.4, 2.6, pg.length())
      if (close > 0) g.lerp(pg.multiplyScalar(0.55), close)
    }
    if (now < this.lookYouUntil) g.set(((this.pointer.x - this.dot.pxCenter.x) / this.dot.pxRadius) * 0.25, 0)
    this.dot.look(g)
    if (snap) for (const sp of [this.dot.yaw, this.dot.pitch, this.dot.ux, this.dot.uy]) sp.snap()

    // light: exactly the icon at rest, then depth, a moonlit rim and the warm light of each world
    const u = this.dot.u
    const icon = cur === 10 ? k : 0
    u.uDepth.value = 0.4 * m * (1 - 0.5 * icon)
    u.uRim.value = 0.32 * m
    u.uSpec.value = 0.14 * m
    u.uWarm.value = strength * 0.5 * first * (1 - icon)
    u.uWarmCol.value.setRGB(tint[0] * 0.6, tint[1] * 0.42, tint[2] * 0.22)
    if (target) {
      const inv = s.camera.matrixWorldInverse
      const toward = V.a.copy(target).applyMatrix4(inv).sub(V.b.copy(this.dot.mesh.position).applyMatrix4(inv))
      u.uWarmDir.value.copy(toward.normalize()).lerp(FORWARD, 0.35).normalize()
    }
    this.dot.breathe = !this.calm
    const fade = this.calm ? 1 : smooth(0.2, 3.6, live)
    this.moon.detail = 0.04 + 0.3 * m

    const b1 = this.dot.update(t, snap ? 1 : dt)
    const b2 = this.moon.update(snap ? 1 : dt)
    s.project()
    this.sky.update(t, this.moon.px, R.glow, fade, this.pointerIn ? this.pointerNdc : this.far, this.calm)
    const idle = now - Math.max(this.pointerAt, this.scrollAt, this.liveAt)
    return busy || b1 || b2 || live < 4.8 || (animated && idle < 9 && !this.calm)
  }
}

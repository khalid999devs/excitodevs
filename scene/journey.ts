import * as THREE from 'three'
import type { Stage } from './stage'
import { Sky } from './sky'
import { Moon } from './moon'
import { Dot } from './dot'
import { Springs, clamp, easeInOut, lerp, smooth } from './springs'

type Circle = { x: number; y: number; r: number }
const rectCircle = (el: Element): Circle => {
  const b = el.getBoundingClientRect()
  return { x: b.left + b.width / 2, y: b.top + b.height / 2, r: b.width / 2 }
}

// Turns scroll, pointer and time into one continuous shot.
export class Journey {
  sky: Sky
  moon: Moon
  dot: Dot
  portrait = false
  coarse = matchMedia('(pointer: coarse)').matches
  private rest = { dot: { x: 0, y: 0, r: 1 }, moon: { x: 0, y: 0, r: 1 }, glow: 1000 }
  private heroH = 1
  private pointer = new THREE.Vector2(-1, -1)
  private pointerNdc = new THREE.Vector2(9, 9)
  private pointerAt = -99
  private pointerIn = false
  private lookYouUntil = 0
  private liveAt = 0
  private springs = new Springs()
  private orbitX = this.springs.make(0, 0.8, 0.9)
  private orbitY = this.springs.make(0, 0.8, 0.9)
  private ray = new THREE.Raycaster()
  private hovering = false

  constructor(private stage: Stage, private root: HTMLElement, private calm: boolean) {
    this.sky = new Sky(stage)
    this.moon = new Moon(stage)
    this.dot = new Dot(stage)
  }

  measure(snap = false) {
    const q = (s: string) => this.root.querySelector(s)!
    this.rest.dot = rectCircle(q('.p-dot'))
    this.rest.moon = rectCircle(q('.p-moon'))
    this.rest.glow = q('.probe').getBoundingClientRect().width
    this.heroH = document.getElementById('top')?.offsetHeight ?? innerHeight
    this.portrait = innerWidth / innerHeight < 0.8
    if (snap) {
      this.liveAt = performance.now() / 1000
      this.frame(0, 0, true)
    }
  }

  onPointer(x: number, y: number, kind: string) {
    this.pointer.set(x, y)
    this.pointerNdc.copy(this.stage.ndc(x, y))
    this.pointerAt = performance.now() / 1000
    this.pointerIn = kind !== 'touch' || true
    this.stage.wake(2600)
  }

  onLeave() {
    this.pointerIn = false
    this.pointerNdc.set(9, 9)
    this.stage.wake(2000)
  }

  overDot(x: number, y: number) {
    this.ray.setFromCamera(this.stage.ndc(x, y), this.stage.camera)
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

  private frame(t: number, dt: number, snap: boolean) {
    const s = this.stage
    const now = performance.now() / 1000
    const live = now - this.liveAt
    const p = clamp(scrollY / this.heroH)
    const e = easeInOut(p)
    const { w, h } = s
    const R = this.rest

    // the camera rises a little and moves into the night, with a small orbit from the pointer
    const fresh = now - this.pointerAt < 5
    const ambient = this.calm ? 0 : 1
    const wob = snap ? 0 : smooth(0.4, 4, live)
    if (!this.coarse && this.pointerIn && fresh) {
      this.orbitX.target = -((this.pointer.x / w) * 2 - 1) * 0.024
      this.orbitY.target = ((this.pointer.y / h) * 2 - 1) * 0.016
    } else {
      this.orbitX.target = Math.sin(t * 0.11) * 0.008 * ambient * wob
      this.orbitY.target = Math.sin(t * 0.07) * 0.005 * ambient * wob
    }
    const busy = this.springs.step(snap ? 1 : dt)
    const base = new THREE.Vector3(0, 1.4 * e, -40 * e)
    const q0 = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.05 * e, 0, 0))
    const qo = new THREE.Quaternion().setFromEuler(new THREE.Euler(this.orbitY.value, this.orbitX.value, 0, 'YXZ'))
    const d = this.dot.dist.value
    const pivot = base.clone().add(new THREE.Vector3(0, 0, -d).applyQuaternion(q0))
    const q = q0.clone().multiply(qo)
    s.camera.quaternion.copy(q)
    s.camera.position.copy(pivot).add(new THREE.Vector3(0, 0, d).applyQuaternion(q))
    s.camera.updateMatrixWorld()

    // the dot lifts off from the icon and flies ahead as our guide
    const end = this.portrait ? { x: w * 0.72, y: h * 0.27, r: w * 0.15 } : { x: w * 0.72, y: h * 0.58, r: Math.min(h * 0.15, w * 0.11) }
    const m = smooth(0.04, 0.96, p)
    const arc = Math.sin(Math.PI * m) * h * 0.05
    this.dot.place(lerp(R.dot.x, end.x, m), lerp(R.dot.y, end.y, m) - arc, R.dot.r * Math.pow(end.r / R.dot.r, m), snap)

    // the moon goes with us and drifts towards the pointer
    let mx = this.portrait ? lerp(R.moon.x, w * 0.36, e) : R.moon.x
    let my = this.portrait ? lerp(R.moon.y, h * 0.14, e) : R.moon.y + h * 0.035 * e
    if (!this.coarse && this.pointerIn && fresh && !this.calm) {
      const dx = this.pointer.x - mx
      const dy = this.pointer.y - my
      const k = Math.min(1, (h * 0.07) / Math.max(1, Math.hypot(dx, dy) * 0.14))
      mx += dx * 0.14 * k
      my += dy * 0.14 * k
    } else if (!this.calm) {
      mx += Math.sin(t * 0.21) * h * 0.006 * wob
      my += Math.sin(t * 0.17) * h * 0.005 * wob
    }
    const mn = s.ndc(mx, my)
    this.moon.place(mn.x, mn.y, R.moon.r, snap)

    // where the eyes go
    const moonPx = this.moon.px.x ? this.moon.px : new THREE.Vector2(R.moon.x, R.moon.y)
    const g = new THREE.Vector2((moonPx.x - this.dot.pxCenter.x) / this.dot.pxRadius, (this.dot.pxCenter.y - moonPx.y) / this.dot.pxRadius)
    if (snap) g.set(0.444, 1.356)
    if (this.coarse && !this.calm && now - this.pointerAt > 4) {
      g.x += Math.sin(t * 0.31) * 0.9 + Math.sin(t * 0.77) * 0.25
      g.y += Math.sin(t * 0.23 + 2) * 0.5
    }
    const you = smooth(0.03, 0.14, p) * (1 - smooth(0.34, 0.5, p))
    const hello = this.calm ? 0 : smooth(2.6, 3.0, live) * (1 - smooth(4.2, 4.6, live)) * (fresh ? 0 : 1)
    g.lerp(new THREE.Vector2(0, 0), Math.max(you, hello))
    if (this.pointerIn && fresh && !snap) {
      const pg = new THREE.Vector2((this.pointer.x - this.dot.pxCenter.x) / this.dot.pxRadius, (this.dot.pxCenter.y - this.pointer.y) / this.dot.pxRadius)
      const near = 1 - smooth(1.4, 2.4, pg.length())
      if (near > 0) g.lerp(pg.multiplyScalar(0.55), near)
    }
    if (now < this.lookYouUntil) g.set((this.pointer.x - this.dot.pxCenter.x) / this.dot.pxRadius * 0.25, 0)
    this.dot.look(g)
    if (snap) for (const sp of [this.dot.yaw, this.dot.pitch, this.dot.ux, this.dot.uy]) sp.snap()

    // light: exactly the icon at rest, more depth and a moonlit rim as it flies
    const u = this.dot.u
    u.uDepth.value = 0.4 * m
    u.uRim.value = 0.32 * m
    u.uSpec.value = 0.14 * m
    this.dot.breathe = !this.calm
    const fade = this.calm ? 1 : smooth(0.2, 3.6, live)
    this.moon.detail = 0.04 + 0.3 * m

    const b1 = this.dot.update(t, snap ? 1 : dt)
    const b2 = this.moon.update(snap ? 1 : dt)
    s.project()
    this.sky.update(t, this.moon.px, R.glow, fade, this.pointerIn ? this.pointerNdc : new THREE.Vector2(9, 9), this.calm)
    return busy || b1 || b2 || live < 4.8
  }
}

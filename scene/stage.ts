import * as THREE from 'three'

export type Tick = (t: number, dt: number) => boolean

const coarse = () => matchMedia('(pointer: coarse)').matches

// One renderer, one camera. The lens is shifted so the dot always sits on the optical axis
// and stays a perfect circle wherever it is on screen.
export class Stage {
  renderer: THREE.WebGLRenderer
  scene = new THREE.Scene()
  camera = new THREE.PerspectiveCamera(22, 1, 0.1, 3000)
  shift = new THREE.Vector2()
  w = 1
  h = 1
  dpr = 1
  focal = 1
  low: boolean
  private maxDpr: number
  private raf = 0
  private last = 0
  private awakeUntil = 0
  private hidden = false
  private slow = 0
  private frames = 0
  private dead = false

  constructor(public canvas: HTMLCanvasElement, private tick: Tick) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance', stencil: false })
    this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace
    this.renderer.setClearColor(0x0e0f17, 1)
    const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8
    this.low = coarse() && (mem <= 4 || (navigator.hardwareConcurrency ?? 8) <= 4)
    this.maxDpr = coarse() ? (this.low ? 1.25 : 1.6) : 2
    this.dpr = Math.min(devicePixelRatio || 1, this.maxDpr)
    this.resize()
  }

  resize() {
    this.w = Math.max(1, this.canvas.clientWidth)
    this.h = Math.max(1, this.canvas.clientHeight)
    this.renderer.setPixelRatio(this.dpr)
    this.renderer.setSize(this.w, this.h, false)
    this.camera.aspect = this.w / this.h
    this.project()
  }

  project() {
    const c = this.camera
    c.updateProjectionMatrix()
    const e = c.projectionMatrix.elements
    e[8] = -this.shift.x
    e[9] = -this.shift.y
    c.projectionMatrixInverse.copy(c.projectionMatrix).invert()
    this.focal = this.h / 2 / Math.tan(THREE.MathUtils.degToRad(c.fov) / 2)
  }

  ndc(px: number, py: number, out = new THREE.Vector2()) {
    return out.set((px / this.w) * 2 - 1, 1 - (py / this.h) * 2)
  }

  px(ndc: THREE.Vector2, out = new THREE.Vector2()) {
    return out.set(((ndc.x + 1) / 2) * this.w, ((1 - ndc.y) / 2) * this.h)
  }

  // A point in camera space at distance d that lands on the given ndc.
  camPoint(ndc: THREE.Vector2, d: number, out = new THREE.Vector3()) {
    const t = Math.tan(THREE.MathUtils.degToRad(this.camera.fov) / 2)
    return out.set((ndc.x - this.shift.x) * t * this.camera.aspect * d, (ndc.y - this.shift.y) * t * d, -d)
  }

  // Distance at which a sphere of radius r shows with the given radius in pixels.
  distanceFor(pxRadius: number, r = 1) {
    return r / Math.sin(Math.atan(pxRadius / this.focal))
  }

  radiusFor(pxRadius: number, d: number) {
    return d * Math.sin(Math.atan(pxRadius / this.focal))
  }

  wake(ms = 1200) {
    if (this.dead) return
    this.awakeUntil = Math.max(this.awakeUntil, performance.now() + ms)
    if (!this.raf && !this.hidden) this.raf = requestAnimationFrame(this.loop)
  }

  setHidden(h: boolean) {
    this.hidden = h
    if (h && this.raf) {
      cancelAnimationFrame(this.raf)
      this.raf = 0
    }
    if (!h) {
      this.last = 0
      this.wake()
    }
  }

  private loop = (now: number) => {
    this.raf = 0
    const dt = this.last ? Math.min(0.05, (now - this.last) / 1000) : 1 / 60
    this.last = now
    const busy = this.tick(now / 1000, dt)
    this.renderer.render(this.scene, this.camera)
    this.adapt(dt)
    if (busy || now < this.awakeUntil) this.raf = requestAnimationFrame(this.loop)
    else this.last = 0
  }

  // Weaker devices get a lower pixel ratio after a short measurement, never a different story.
  private adapt(dt: number) {
    if (this.frames++ < 30 || this.dpr <= 1) return
    this.slow = this.slow * 0.95 + (dt > 1 / 45 ? 1 : 0) * 0.05
    if (this.slow > 0.6) {
      this.dpr = Math.max(1, this.dpr - 0.25)
      this.slow = 0
      this.frames = 0
      this.resize()
    }
  }

  dispose() {
    this.dead = true
    cancelAnimationFrame(this.raf)
    this.raf = 0
    this.scene.traverse(o => {
      const m = o as THREE.Mesh
      m.geometry?.dispose()
      ;(m.material as THREE.Material | undefined)?.dispose?.()
    })
    this.renderer.dispose()
  }
}

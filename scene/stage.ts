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

  constructor(public canvas: HTMLCanvasElement, private tick: Tick) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance', stencil: false })
    this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace
    this.renderer.setClearColor(0x0e0f17, 1)
    const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8
    this.low = coarse() && (mem <= 4 || (navigator.hardwareConcurrency ?? 8) <= 4)
    this.maxDpr = coarse() ? (this.low ? 1.25 : 1.6) : 2
    this.resize()
  }

  // The pixel ratio is chosen once for each window size and never lowered while the page runs.
  // A browser that caps its frame rate (Chrome's energy saver runs at 30 fps) is not a slow device,
  // and changing the size live clears the canvas for a frame and makes everything soft.
  private ratio() {
    const budget = coarse() ? 3.2e6 : 8.4e6
    return Math.max(1, Math.min(devicePixelRatio || 1, this.maxDpr, Math.sqrt(budget / (this.w * this.h))))
  }

  resize() {
    this.w = Math.max(1, this.canvas.clientWidth)
    this.h = Math.max(1, this.canvas.clientHeight)
    this.dpr = this.ratio()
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

  ndc(px: number, py: number) {
    return new THREE.Vector2((px / this.w) * 2 - 1, 1 - (py / this.h) * 2)
  }

  px(ndc: THREE.Vector2) {
    return new THREE.Vector2(((ndc.x + 1) / 2) * this.w, ((1 - ndc.y) / 2) * this.h)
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
    if (busy || now < this.awakeUntil) this.raf = requestAnimationFrame(this.loop)
    else this.last = 0
  }

  // Draws at once, in the same task as a resize, so the cleared canvas is never shown.
  drawNow() {
    this.tick(performance.now() / 1000, 0)
    this.renderer.render(this.scene, this.camera)
  }

  dispose() {
    cancelAnimationFrame(this.raf)
    this.renderer.dispose()
  }
}

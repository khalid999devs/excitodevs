import { Stage } from './stage'
import { Journey } from './journey'

const html = document.documentElement

export async function start(canvas: HTMLCanvasElement, root: HTMLElement) {
  const calm = html.classList.contains('calm')
  const still = root.querySelector('.still')!
  await Promise.all(still.getAnimations({ subtree: true }).map(a => a.finished.catch(() => undefined)))

  let journey: Journey | undefined
  const stage = new Stage(canvas, (t, dt) => journey!.tick(t, dt))
  journey = new Journey(stage, root, calm)
  journey.measure(true)
  // Every shader is compiled while the still picture is still showing, so no place stalls when it first appears.
  await Promise.race([stage.renderer.compileAsync(stage.scene, stage.camera).catch(() => undefined), new Promise(r => setTimeout(r, 3000))])
  journey.measure(true)
  if (process.env.NODE_ENV !== 'production') Object.assign(window, { __j: journey, __s: stage })
  stage.drawNow()
  stage.wake(5200)
  requestAnimationFrame(() => requestAnimationFrame(() => html.classList.add('gl-live')))

  const interactive = (e: Event) => (e.target as Element | null)?.closest?.('a, button, input, .card')
  const move = (e: PointerEvent) => {
    journey!.onPointer(e.clientX, e.clientY, e.pointerType)
    if (e.pointerType === 'mouse') journey!.hover(e.clientX, e.clientY)
  }
  const down = (e: PointerEvent) => {
    if (interactive(e)) return
    journey!.onPointer(e.clientX, e.clientY, e.pointerType)
    journey!.onDown(e.clientX, e.clientY)
  }
  const out = (e: PointerEvent) => {
    if (!e.relatedTarget) journey!.onLeave()
  }
  const up = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') journey!.onLeave()
  }
  const scroll = () => {
    journey!.onScroll()
    stage.wake(1600)
  }
  let w = innerWidth
  let h = innerHeight
  const resize = () => {
    if (innerWidth === w && Math.abs(innerHeight - h) < 160) return
    w = innerWidth
    h = innerHeight
    stage.resize()
    journey!.measure()
    stage.drawNow()
    stage.wake()
  }
  const vis = () => stage.setHidden(document.hidden)
  const lost = (e: Event) => {
    e.preventDefault()
    html.classList.remove('gl-live')
  }
  // three.js rebuilds its own state when the GPU comes back. Then the 3D takes over from the still again.
  const restored = () => {
    stage.drawNow()
    stage.wake(1200)
    requestAnimationFrame(() => requestAnimationFrame(() => html.classList.add('gl-live')))
  }

  const pulse = window.setInterval(() => !document.hidden && stage.wake(380), 3700)

  addEventListener('pointermove', move, { passive: true })
  addEventListener('pointerdown', down, { passive: true })
  addEventListener('pointerup', up, { passive: true })
  addEventListener('pointerout', out, { passive: true })
  addEventListener('scroll', scroll, { passive: true })
  addEventListener('resize', resize)
  document.addEventListener('visibilitychange', vis)
  canvas.addEventListener('webglcontextlost', lost)
  canvas.addEventListener('webglcontextrestored', restored)

  return () => {
    window.clearInterval(pulse)
    removeEventListener('pointermove', move)
    removeEventListener('pointerdown', down)
    removeEventListener('pointerup', up)
    removeEventListener('pointerout', out)
    removeEventListener('scroll', scroll)
    removeEventListener('resize', resize)
    document.removeEventListener('visibilitychange', vis)
    canvas.removeEventListener('webglcontextlost', lost)
    canvas.removeEventListener('webglcontextrestored', restored)
    html.classList.remove('gl-live', 'over-dot')
    stage.dispose()
  }
}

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
  if (process.env.NODE_ENV !== 'production') Object.assign(window, { __j: journey, __s: stage })
  stage.wake(5200)
  requestAnimationFrame(() => requestAnimationFrame(() => html.classList.add('gl-live')))

  const interactive = (e: Event) => (e.target as Element | null)?.closest?.('a, button, input, .card')
  const move = (e: PointerEvent) => {
    journey!.onPointer(e.clientX, e.clientY)
    if (e.pointerType === 'mouse') journey!.hover(e.clientX, e.clientY)
  }
  const down = (e: PointerEvent) => {
    if (interactive(e)) return
    journey!.onPointer(e.clientX, e.clientY)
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
  // Phones change their height while the address bar slides; only a real change of size rebuilds anything.
  const touch = matchMedia('(pointer: coarse)').matches
  let w = innerWidth
  let h = innerHeight
  let sizing = 0
  const resize = () => {
    if (innerWidth === w && innerHeight === h) return
    if (touch && innerWidth === w && Math.abs(innerHeight - h) < 160) return
    if (sizing) return
    sizing = requestAnimationFrame(() => {
      sizing = 0
      w = innerWidth
      h = innerHeight
      stage.resize()
      journey!.measure()
      stage.wake()
    })
  }
  const vis = () => stage.setHidden(document.hidden)
  // If the GPU drops the page, the still picture shows until it comes back, then the 3D carries on.
  const lost = (e: Event) => {
    e.preventDefault()
    html.classList.remove('gl-live')
  }
  const restored = () => {
    journey!.measure(true)
    stage.wake(1200)
    requestAnimationFrame(() => html.classList.add('gl-live'))
  }
  const follow = (e: MouseEvent) => {
    const a = (e.target as Element | null)?.closest?.('a[href^="#"]')
    const id = a?.getAttribute('href')?.slice(1)
    if (id) journey!.prepare(id)
  }

  const pulse = window.setInterval(() => !document.hidden && stage.wake(380), 3700)

  addEventListener('pointermove', move, { passive: true })
  addEventListener('pointerdown', down, { passive: true })
  addEventListener('pointerup', up, { passive: true })
  addEventListener('pointerout', out, { passive: true })
  addEventListener('scroll', scroll, { passive: true })
  addEventListener('resize', resize)
  document.addEventListener('visibilitychange', vis)
  document.addEventListener('click', follow, { capture: true, passive: true })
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
    document.removeEventListener('click', follow, { capture: true })
    canvas.removeEventListener('webglcontextlost', lost)
    canvas.removeEventListener('webglcontextrestored', restored)
    cancelAnimationFrame(sizing)
    html.classList.remove('gl-live', 'over-dot')
    stage.dispose()
  }
}

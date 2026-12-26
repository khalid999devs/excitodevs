'use client'
import { useEffect, useRef } from 'react'
import { DotFace } from './DotMark'

function hasWebGL2() {
  try {
    return !!document.createElement('canvas').getContext('webgl2')
  } catch {
    return false
  }
}

export default function Stage() {
  const root = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const html = document.documentElement
    const away = () => html.classList.toggle('away', scrollY > innerHeight * 0.35)
    away()
    addEventListener('scroll', away, { passive: true })
    return () => removeEventListener('scroll', away)
  }, [])

  useEffect(() => {
    if (!hasWebGL2()) {
      document.documentElement.classList.add('no-gl')
      return
    }
    let dead = false
    let stop: (() => void) | undefined
    const go = () =>
      import('@/scene').then(async m => {
        if (dead) return
        stop = await m.start(canvas.current!, root.current!)
        if (dead) stop()
      })
    const idle = window.requestIdleCallback ?? ((f: () => void) => window.setTimeout(f, 200))
    const t = window.setTimeout(() => idle(go, { timeout: 1200 }), 150)
    return () => {
      dead = true
      window.clearTimeout(t)
      stop?.()
    }
  }, [])

  return (
    <div className="stage" ref={root} aria-hidden="true">
      <div className="sky" />
      <canvas ref={canvas} className="gl" />
      <div className="still">
        <div className="moon"><i className="halo" /><i className="disc" /></div>
        <svg className="dot" viewBox="-450 -450 900 900"><DotFace gradient="still-ball" /></svg>
      </div>
      <i className="probe" />
      <i className="probe p-dot" />
      <i className="probe p-moon" />
    </div>
  )
}

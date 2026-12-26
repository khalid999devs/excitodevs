'use client'
import { useEffect } from 'react'
import { measure, track, update } from '@/lib/track'

// Keeps the words, the journey rail and the 3D in step with the scroll.
export default function Tracker() {
  useEffect(() => {
    const html = document.documentElement
    const rail = document.querySelector<HTMLElement>('.rail')
    let raf = 0
    const paint = () => {
      raf = 0
      const changed = update()
      const n = track.stops.length
      html.style.setProperty('--s', ((track.s - 1) / Math.max(1, n - 1)).toFixed(4))
      if (changed || !rail?.dataset.k) {
        const k = String(track.index)
        if (rail) rail.dataset.k = k
        rail?.querySelectorAll('a').forEach((a, i) => a.toggleAttribute('data-here', i + 1 === track.index))
      }
    }
    const ask = () => {
      if (!raf) raf = requestAnimationFrame(paint)
    }
    let w = innerWidth
    let h = innerHeight
    const resize = () => {
      if (innerWidth === w && Math.abs(innerHeight - h) < 160) return
      w = innerWidth
      h = innerHeight
      measure()
      ask()
    }
    measure()
    paint()
    html.classList.add('io')
    document.fonts?.ready.then(() => {
      measure()
      ask()
    })
    addEventListener('scroll', ask, { passive: true })
    addEventListener('resize', resize)
    addEventListener('load', () => (measure(), ask()))
    return () => {
      cancelAnimationFrame(raf)
      removeEventListener('scroll', ask)
      removeEventListener('resize', resize)
    }
  }, [])
  return null
}

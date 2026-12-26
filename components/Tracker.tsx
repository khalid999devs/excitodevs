'use client'
import { useEffect } from 'react'
import { measure, track, update } from '@/lib/track'

// Keeps the words, the journey rail and the 3D in step with the scroll.
export default function Tracker() {
  useEffect(() => {
    const rail = document.querySelector<HTMLElement>('.rail')
    const bar = document.querySelector<HTMLElement>('.bar')
    const links = rail ? [...rail.querySelectorAll('a')] : []
    let raf = 0
    let line = ''
    const paint = () => {
      raf = 0
      const changed = update()
      // the thin progress line under the header; set on the header only, so the rest of the page is left alone
      const n = track.stops.length
      const s = ((track.s - 1) / Math.max(1, n - 1)).toFixed(4)
      if (s !== line) {
        line = s
        bar?.style.setProperty('--s', s)
      }
      if (changed || !rail?.dataset.k) {
        if (rail) rail.dataset.k = String(track.index)
        links.forEach((a, i) => a.toggleAttribute('data-here', i + 1 === track.index))
      }
    }
    const ask = () => {
      if (!raf) raf = requestAnimationFrame(paint)
    }
    const again = () => {
      measure()
      ask()
    }
    // Phones change their height while the address bar slides; that alone is not a new layout.
    const touch = matchMedia('(pointer: coarse)').matches
    let w = innerWidth
    let h = innerHeight
    const resize = () => {
      if (innerWidth === w && innerHeight === h) return
      if (touch && innerWidth === w && Math.abs(innerHeight - h) < 160) return
      w = innerWidth
      h = innerHeight
      again()
    }
    let alive = true
    measure()
    paint()
    document.documentElement.classList.add('io')
    document.fonts?.ready.then(() => alive && again())
    addEventListener('scroll', ask, { passive: true })
    addEventListener('resize', resize)
    addEventListener('load', again)
    return () => {
      alive = false
      cancelAnimationFrame(raf)
      removeEventListener('scroll', ask)
      removeEventListener('resize', resize)
      removeEventListener('load', again)
    }
  }, [])
  return null
}

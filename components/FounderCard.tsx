'use client'
import { useEffect, useRef } from 'react'
import { Logo } from './DotMark'

export function FounderCard() {
  const ref = useRef<HTMLElement>(null)

  useEffect(() => {
    const el = ref.current!
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let raf = 0
    const move = (e: PointerEvent) => {
      const b = el.getBoundingClientRect()
      const x = (e.clientX - b.left) / b.width - 0.5
      const y = (e.clientY - b.top) / b.height - 0.5
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        el.style.setProperty('--ry', `${x * 14}deg`)
        el.style.setProperty('--rx', `${-y * 12}deg`)
        el.style.setProperty('--gx', `${(x + 0.5) * 100}%`)
        el.style.setProperty('--gy', `${(y + 0.5) * 100}%`)
        el.dataset.live = '1'
      })
    }
    const leave = () => {
      cancelAnimationFrame(raf)
      el.dataset.live = ''
      el.style.setProperty('--rx', '0deg')
      el.style.setProperty('--ry', '0deg')
    }
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerleave', leave)
    return () => {
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerleave', leave)
    }
  }, [])

  return (
    <article className="card" ref={ref} aria-label="Founder of ExcitoDevs">
      <header className="top">
        <Logo />
        <span>ExcitoDevs</span>
        <em>Founder</em>
      </header>
      <div className="photo">
        <div className="orb">
          <img src="/img/founder.webp" width={880} height={880} alt="Khalid Ahammed" loading="lazy" decoding="async" />
          <svg viewBox="0 0 100 100" aria-hidden="true">
            <circle className="ring" cx="50" cy="50" r="48.6" pathLength="100" />
            <circle className="moon" cx="84.4" cy="15.6" r="2.6" />
          </svg>
        </div>
      </div>
      <div className="meta">
        <h3>Khalid Ahammed</h3>
        <p className="title">Software engineer</p>
        <dl>
          <div><dt>Builds</dt><dd>Apps, web platforms and applied AI</dd></div>
          <div><dt>Based in</dt><dd>Bangladesh, works remotely</dd></div>
        </dl>
        <p className="links">
          <a href="https://khalidahammed.com" target="_blank" rel="noopener">khalidahammed.com<span className="arrow" aria-hidden="true">↗</span></a>
          <a href="https://www.linkedin.com/in/khalid-ahammed/" target="_blank" rel="noopener">LinkedIn<span className="arrow" aria-hidden="true">↗</span></a>
        </p>
      </div>
      <i className="sheen" aria-hidden="true" />
    </article>
  )
}

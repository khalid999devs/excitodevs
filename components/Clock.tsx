'use client'
import { useEffect, useState } from 'react'

const fmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Dhaka', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })

// The time in Bangladesh, with the dot blinking where a colon would be.
export function Clock() {
  const [t, setT] = useState<string[] | null>(null)
  useEffect(() => {
    const tick = () => setT(fmt.formatToParts(new Date()).filter(p => p.type === 'hour' || p.type === 'minute').map(p => p.value))
    tick()
    const id = window.setInterval(tick, 15000)
    return () => window.clearInterval(id)
  }, [])
  return (
    <time className="clock" aria-label={t ? `${t[0]} ${t[1]} in Bangladesh` : undefined}>
      <span>{t?.[0] ?? '00'}</span>
      <i aria-hidden="true" />
      <span>{t?.[1] ?? '00'}</span>
    </time>
  )
}

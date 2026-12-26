'use client'
import { useState } from 'react'

export function CopyButton({ text }: { text: string }) {
  const [done, setDone] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      const t = document.createElement('textarea')
      t.value = text
      document.body.append(t)
      t.select()
      document.execCommand('copy')
      t.remove()
    }
    setDone(true)
    window.dispatchEvent(new CustomEvent('excito:copied'))
    window.setTimeout(() => setDone(false), 2200)
  }
  return (
    <button type="button" className="ghost" onClick={copy}>
      <span aria-live="polite">{done ? 'Copied' : 'Copy email'}</span>
    </button>
  )
}

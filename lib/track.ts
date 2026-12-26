// Where the visitor is on the journey. One number s runs from 1 at the top to the number of stops at the end.
// Each stop owns the scroll from the moment its frame enters at the bottom until it stops being pinned.
export type Stop = {
  id: string
  el: HTMLElement
  a: number
  b: number
  e: number
  steps: number
  p: number
  q: number
  step: number
  out: number
  on: boolean
}

export const track = { s: 1, vh: 1, stops: [] as Stop[], index: 0, foot: 0, footTop: 0, footH: 1, wordTop: 0, wordH: 0 }

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))

export function measure() {
  const vh = innerHeight
  track.vh = vh
  track.stops = [...document.querySelectorAll<HTMLElement>('[data-stop]')].map(el => {
    const top = el.getBoundingClientRect().top + scrollY
    const h = el.offsetHeight
    return { id: el.id, el, a: top - vh, b: top + h - vh, e: Math.min(1, vh / h), steps: Number(el.dataset.steps ?? 0), p: 0, q: 0, step: -1, out: -1, on: false }
  })
  const top = track.stops[0]
  if (top) {
    top.a = -vh
    top.b = 0
  }
  const foot = document.querySelector<HTMLElement>('.foot')
  if (foot) {
    track.footTop = foot.getBoundingClientRect().top + scrollY
    track.footH = foot.offsetHeight
  }
  // the big word at the very end, where the dot comes to rest on its letters
  const word = document.querySelector<HTMLElement>('.foot .word')
  if (word) {
    const b = word.getBoundingClientRect()
    track.wordTop = b.top + scrollY
    track.wordH = b.height
  }
}

// Returns true when the stop shown changed, so the caller can update its labels.
export function update() {
  const y = scrollY
  const vh = track.vh
  let s = 0
  let index = 0
  track.stops.forEach((st, i) => {
    st.p = clamp((y - st.a) / Math.max(1, st.b - st.a))
    st.q = clamp((st.p - st.e) / Math.max(1e-3, 1 - st.e))
    s += st.p
    if (y >= st.a + (st.b - st.a) * st.e * 0.5) index = i
    const out = clamp((y - st.b) / (vh * 0.62))
    if (Math.abs(out - st.out) > 0.002) {
      st.out = out
      st.el.style.setProperty('--out', out.toFixed(3))
    }
    const on = i === 0 ? y < vh * 0.5 : st.p > st.e * 0.55 && out < 0.55
    if (on !== st.on) {
      st.on = on
      st.el.toggleAttribute('data-on', on)
    }
    if (st.steps) {
      const step = Math.min(st.steps - 1, Math.floor(st.q * st.steps))
      if (step !== st.step) {
        st.step = step
        st.el.dataset.step = String(step)
      }
    }
  })
  track.s = Math.max(1, s)
  track.foot = clamp((y - (track.footTop - vh)) / Math.max(1, Math.min(track.footH, vh)))
  const changed = index !== track.index
  track.index = index
  return changed
}

export const stopAt = (id: string) => track.stops.find(s => s.id === id)

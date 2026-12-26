import * as THREE from 'three'
import { Device } from './device'
import { Photos } from './photos'
import { Constellation, Network } from './lights'
import { canvas, glow, plate, uni } from './kit'
import { clamp, lerp, smooth } from '../springs'

export type Ctx = { t: number; dt: number; arrive: number; q: number; vis: number; wide: boolean; calm: boolean; low: boolean; dpr: number; focal: number; pointer: THREE.Vector2 }

// One place on the journey. Its group is a frame where one unit is the screen height (wide) or width (tall).
export type Station = {
  group: THREE.Group
  look: THREE.Vector3
  load(): void
  update(c: Ctx): void
}

type V3 = [number, number, number]
const v = (a: V3) => new THREE.Vector3(...a)
const bump = (f: number, i: number, last: boolean) => smooth(i - 0.15, i + 0.12, f) * (last ? 1 : 1 - smooth(i + 0.88, i + 1.1, f))
const ease = (t: number) => t * t * (3 - 2 * t)

// Everything turns a little towards the pointer, as if it noticed you.
function lean(g: THREE.Object3D, c: Ctx, k = 1, base = new THREE.Euler()) {
  const on = c.pointer.x < 5 && !c.calm
  const tx = base.y + (on ? c.pointer.x * 0.16 * k : Math.sin(c.t * 0.21) * 0.025 * k)
  const ty = base.x + (on ? -c.pointer.y * 0.1 * k : Math.sin(c.t * 0.17) * 0.015 * k)
  const a = Math.min(1, c.dt * 3.2)
  g.rotation.y += (tx - g.rotation.y) * a
  g.rotation.x += (ty - g.rotation.x) * a
  g.rotation.z = base.z
}

function sized(d: Device, height: number, at: V3, rot: V3 = [0, 0, 0]) {
  d.group.scale.setScalar(height / d.h)
  d.group.position.set(...at)
  d.group.rotation.set(...rot)
  return d
}

function light(color: THREE.ColorRepresentation, size: number, at: V3, a = 0.5) {
  const g = glow(color, a)
  g.scale.setScalar(size)
  g.position.set(...at)
  return g
}

function idea(wide: boolean): Station {
  const group = new THREE.Group()
  const holder = new THREE.Group()
  const browser = sized(new Device('browser'), wide ? 0.36 : 0.5, wide ? [-0.02, 0.08, -0.2] : [-0.08, 0.08, -0.2], [0, 0.18, 0])
  const phone = sized(new Device('phone'), wide ? 0.5 : 0.6, wide ? [0.26, -0.08, 0.14] : [0.27, -0.06, 0.14], [0, -0.22, 0])
  browser.screens(['/img/scamoffer-d-home-dark.jpg'])
  phone.screens(['/img/focusbond-1-focus.jpg'])
  const back = light('#ffe9c9', 1.6, [0.05, 0, -0.6], 0.16)
  holder.add(back, browser.group, phone.group)
  group.add(holder)
  return {
    group,
    look: new THREE.Vector3(0.1, 0, 0),
    load() {
      browser.load()
      phone.load()
    },
    update(c) {
      const u = 0.35 * c.arrive + 0.65 * c.q
      browser.set({ draw: smooth(0.05, 0.36, u), reveal: smooth(0.5, 0.8, u), sheen: lerp(-1.6, 1.8, smooth(0.84, 1, u)), alpha: c.vis, fog: 1 - c.vis })
      phone.set({ draw: smooth(0.12, 0.42, u), reveal: smooth(0.58, 0.9, u), sheen: lerp(-1.2, 1.6, smooth(0.9, 1, u)), alpha: c.vis, fog: 1 - c.vis })
      uni(back).uA.value = 0.16 * c.vis * (0.4 + 0.6 * smooth(0.5, 0.9, u))
      lean(holder, c, 1, new THREE.Euler(0, wide ? -0.12 : 0, 0))
    },
  }
}

function focusbond(wide: boolean, low: boolean): Station {
  const group = new THREE.Group()
  const holder = new THREE.Group()
  const shots = ['focus', 'results', 'share', 'board'].map((n, i) => `/img/focusbond-${i + 1}-${n}.jpg`)
  const H = wide ? 0.64 : 0.7
  const phone = sized(new Device('phone'), H, [0, 0, 0])
  phone.screens(shots)
  phone.bu!.uWarm.value.set(0.5, 0.33, 0.08)
  const screenH = 0.964 * (H / phone.h)
  const slots: { at: V3; rot: V3; s: number }[] = wide
    ? [
        { at: [-0.28, 0.17, -0.16], rot: [0.04, 0.42, 0.05], s: 0.5 },
        { at: [0.3, 0.2, -0.3], rot: [-0.02, -0.36, -0.04], s: 0.44 },
        { at: [-0.26, -0.21, 0.08], rot: [-0.05, 0.3, -0.04], s: 0.46 },
      ]
    : [
        { at: [-0.34, 0.15, -0.16], rot: [0.04, 0.42, 0.05], s: 0.46 },
        { at: [0.34, 0.18, -0.28], rot: [-0.02, -0.4, -0.04], s: 0.42 },
        { at: [-0.3, -0.2, 0.06], rot: [-0.05, 0.32, -0.04], s: 0.42 },
      ]
  const cards = slots.map((_, i) => {
    const d = new Device('card', 520 / 1125)
    d.screens([shots[i]])
    d.u.uRad.value = 0.026
    holder.add(d.group)
    return d
  })
  const back = light('#ffb547', 1.9, [0, 0, -0.7], 0.3)
  holder.add(back, phone.group)
  group.add(holder)
  return {
    group,
    look: new THREE.Vector3(0, 0.05, 0),
    load() {
      phone.load()
      cards.forEach(d => d.load())
    },
    update(c) {
      const f = c.q * 4
      const idx = Math.min(3, Math.floor(f))
      phone.show(idx, smooth(0.8, 0.97, f - idx))
      const spin = (1 - ease(c.arrive)) * (wide ? 0.6 : 0.4)
      phone.set({ alpha: c.vis, fog: 1 - c.vis, sheen: lerp(-1.4, 1.6, (f % 1) * 1.2) })
      cards.forEach((d, i) => {
        const k = ease(smooth(i + 0.8, i + 1.12, f))
        const s = slots[i]
        const pop = Math.sin(Math.PI * k)
        d.group.position.set(s.at[0] * k, s.at[1] * k, 0.035 + (s.at[2] - 0.035) * k + pop * 0.22)
        d.group.rotation.set(s.rot[0] * k, s.rot[1] * k, s.rot[2] * k)
        d.group.scale.setScalar((screenH / 0.44) * lerp(1, s.s, k))
        const bob = c.calm ? 0 : Math.sin(c.t * 0.8 + i * 2) * 0.006 * k
        d.group.position.y += bob
        d.set({ alpha: k > 0.004 ? c.vis : 0, fog: (1 - c.vis) + 0.12 * k * (s.at[2] < 0 ? 1 : 0) })
      })
      uni(back).uA.value = 0.3 * c.vis
      lean(holder, c, 1, new THREE.Euler(0, (wide ? 0.16 : 0) + spin, 0))
      if (low) holder.rotation.x = 0
    },
  }
}

function piccove(wide: boolean, low: boolean): Station {
  const group = new THREE.Group()
  const holder = new THREE.Group()
  const H = wide ? 0.56 : 0.66
  const phone = sized(new Device('phone'), H, wide ? [0.14, 0, 0.06] : [0.2, 0, 0.06], [0, -0.16, 0])
  phone.screens(['/img/piccove-home-dark.webp', '/img/piccove-home-light.webp'])
  phone.bu!.uWarm.value.set(0.45, 0.22, 0.12)
  const stacks: [number, number][] = wide
    ? [[-0.3, 0.12], [-0.13, 0.12], [-0.3, -0.07], [-0.13, -0.07]]
    : [[-0.33, 0.11], [-0.15, 0.11], [-0.33, -0.08], [-0.15, -0.08]]
  const sea = new Photos(low ? 90 : 160, stacks, wide ? { x: [-1.5, 0.8], y: [-0.56, 0.56], z: [-0.9, 0.42] } : { x: [-0.62, 0.62], y: [-0.5, 0.5], z: [-0.8, 0.35] })
  sea.u.uKeep.value.set(wide ? 1 : 0, wide ? 0 : 1, wide ? -0.12 : -0.1)
  const back = light('#e3916a', 2.2, [-0.1, 0, -0.9], 0.26)
  holder.add(back, sea.mesh, phone.group)
  group.add(holder)
  return {
    group,
    look: new THREE.Vector3(-0.2, 0, 0),
    load() {
      phone.load()
    },
    update(c) {
      const sort = smooth(0.12, 0.85, c.q)
      sea.u.uSort.value = sort
      sea.u.uTime.value = c.t
      sea.u.uMotion.value = c.calm ? 0 : 1
      sea.u.uAlpha.value = c.vis
      sea.u.uFog.value = 1 - c.vis
      phone.show(0, smooth(0.9, 1, c.q))
      phone.set({ alpha: c.vis, fog: 1 - c.vis, sheen: lerp(-1.4, 1.8, smooth(0.78, 0.98, c.q)) })
      uni(back).uA.value = 0.26 * c.vis
      lean(holder, c, 0.7, new THREE.Euler(0, wide ? -0.1 : 0, 0))
    },
  }
}

function scamoffer(wide: boolean): Station {
  const group = new THREE.Group()
  const holder = new THREE.Group()
  const browser = sized(new Device('browser'), wide ? 0.4 : 0.52, wide ? [-0.04, 0.06, -0.12] : [-0.06, 0.09, -0.14], [0, 0.16, 0])
  const phone = sized(new Device('phone'), wide ? 0.44 : 0.56, wide ? [0.3, -0.1, 0.14] : [0.3, -0.1, 0.14], [0, -0.26, 0])
  browser.screens(['/img/scamoffer-d-home-dark.jpg', '/img/scamoffer-d-result-top.jpg'])
  phone.screens(['/img/scamoffer-m-home.jpg', '/img/scamoffer-m-result.jpg'])
  phone.bu!.uWarm.value.set(0.4, 0.33, 0.08)
  const back = light('#ffd94a', 2, [0.1, 0, -0.8], 0.2)
  holder.add(back, browser.group, phone.group)
  group.add(holder)
  return {
    group,
    look: new THREE.Vector3(0.2, -0.05, 0),
    load() {
      browser.load()
      phone.load()
    },
    update(c) {
      const f = c.q * 3
      browser.show(0, smooth(0.7, 1.05, f))
      phone.show(0, smooth(0.85, 1.2, f))
      const fwd = ease(smooth(1.7, 2.2, f))
      phone.group.position.z = 0.14 + fwd * 0.14
      phone.group.position.x = 0.3 - fwd * 0.04
      browser.u.uTint.value.setScalar(1 - fwd * 0.3)
      browser.set({ alpha: c.vis, fog: 1 - c.vis, sheen: lerp(-1.6, 1.8, smooth(0.8, 1.2, f)) })
      phone.set({ alpha: c.vis, fog: 1 - c.vis, sheen: lerp(-1.4, 1.6, smooth(1.0, 1.4, f)) })
      uni(back).uA.value = c.vis * (0.16 + 0.1 * fwd)
      lean(holder, c, 1, new THREE.Euler(0, wide ? -0.1 : 0, 0))
    },
  }
}

function ai(wide: boolean, low: boolean): Station {
  const group = new THREE.Group()
  const holder = new THREE.Group()
  const net = new Network(low ? 110 : 170)
  net.group.scale.setScalar(wide ? 1.2 : 1.25)
  const core = light('#ffe2c4', 0.9, [0, 0, 0], 0.22)
  const on = new THREE.Vector4()
  holder.add(core, net.group)
  group.add(holder)
  let spin = 0
  return {
    group,
    look: new THREE.Vector3(0, 0, 0),
    load() {},
    update(c) {
      const f = Math.min(2.99, c.q * 3)
      on.set(bump(f, 0, false), bump(f, 1, false), bump(f, 2, true), 0)
      on.w = 0.35 + 0.3 * Math.max(on.x, on.y, on.z)
      if (!c.calm) spin += c.dt * 0.06
      net.group.rotation.y = spin + f * 0.7
      net.group.rotation.x = 0.18 + Math.sin(c.t * 0.1) * 0.05
      net.update(c.t, c.dpr, c.focal, c.vis, on, c.calm)
      uni(core).uA.value = c.vis * (0.18 + 0.08 * Math.sin(c.t * 1.3))
      lean(holder, c, 1.2)
    },
  }
}

function think(wide: boolean): Station {
  const group = new THREE.Group()
  const holder = new THREE.Group()
  const at: V3[] = wide ? [[-0.64, 0.12, -0.3], [0, 0.37, -0.8], [0.64, 0.1, -0.3]] : [[-0.32, 0.06, 0], [0.02, 0.16, -0.3], [0.32, 0.04, 0]]
  const stars = new Constellation(at.map(v), 0.05)
  const halos = at.map(p => light('#ffe9c9', 0.55, p, 0.2))
  const on = new THREE.Vector4()
  const look = new THREE.Vector3()
  holder.add(...halos, stars.group)
  group.add(holder)
  return {
    group,
    look,
    load() {},
    update(c) {
      const f = Math.min(2.99, c.q * 3)
      on.set(bump(f, 0, false), bump(f, 1, false), bump(f, 2, true), 0)
      // the dot looks at the thought that is speaking
      look.set(0, 0, 0)
      at.forEach((p, i) => look.addScaledVector(v(p), on.getComponent(i)))
      look.applyMatrix4(holder.matrix)
      stars.update(c.t, c.dpr, c.focal, c.vis, on, clamp(c.arrive * 0.3 + c.q * 1.1), c.calm)
      halos.forEach((h, i) => {
        uni(h).uA.value = c.vis * (0.08 + 0.32 * on.getComponent(i))
        h.scale.setScalar(0.4 + 0.35 * on.getComponent(i))
      })
      lean(holder, c, 0.8)
    },
  }
}

function process(wide: boolean): Station {
  const group = new THREE.Group()
  const holder = new THREE.Group()
  const at: V3[] = wide
    ? [[-0.3, -0.22, 0.3], [-0.04, -0.07, -0.2], [0.2, 0.08, -0.8], [0.42, 0.24, -1.5]]
    : [[-0.3, -0.13, 0.2], [-0.08, -0.03, -0.2], [0.12, 0.07, -0.7], [0.3, 0.17, -1.3]]
  const path = new Constellation(at.map(v), 0.04)
  const halos = at.map(p => light('#ffe9c9', 0.5, p, 0.2))
  const on = new THREE.Vector4()
  holder.add(...halos, path.group)
  group.add(holder)
  return {
    group,
    look: new THREE.Vector3(0, 0, 0),
    load() {},
    update(c) {
      const f = c.q * 4
      on.set(smooth(-0.2, 0.1, f), smooth(0.8, 1.1, f), smooth(1.8, 2.1, f), smooth(2.8, 3.1, f))
      path.update(c.t, c.dpr, c.focal, c.vis, on, clamp(f / 3), c.calm)
      halos.forEach((h, i) => {
        const k = on.getComponent(i)
        uni(h).uA.value = c.vis * (0.05 + 0.3 * k)
        h.scale.setScalar(0.3 + 0.35 * k)
      })
      lean(holder, c, 0.8)
    },
  }
}

// Remme is still on the drawing board, so it stays a drawing of light.
function next(wide: boolean): Station {
  const group = new THREE.Group()
  const holder = new THREE.Group()
  const phone = sized(new Device('phone'), wide ? 0.6 : 0.62, [0, 0, 0], [0, 0.18, 0])
  const card = canvas('remme-note', 512, 300, x => {
    x.strokeStyle = 'rgba(255,240,220,.85)'
    x.lineWidth = 5
    x.beginPath()
    x.roundRect(6, 6, 500, 288, 34)
    x.stroke()
    x.fillStyle = '#ea7a4d'
    x.beginPath()
    x.arc(62, 66, 18, 0, Math.PI * 2)
    x.fill()
    x.lineCap = 'round'
    x.lineWidth = 12
    x.strokeStyle = 'rgba(255,240,220,.8)'
    for (const [y, w] of [[66, 220], [150, 360], [210, 250]]) {
      x.beginPath()
      x.moveTo(y === 66 ? 104 : 46, y)
      x.lineTo((y === 66 ? 104 : 46) + w, y)
      x.stroke()
      x.lineWidth = 9
      x.strokeStyle = 'rgba(255,240,220,.45)'
    }
  })
  const spots: V3[] = wide
    ? [[-0.3, 0.2, -0.12], [0.27, 0.14, -0.22], [-0.28, -0.17, 0.1], [0.26, -0.22, 0.04]]
    : [[-0.33, 0.17, -0.12], [0.33, 0.12, -0.2], [-0.3, -0.16, 0.1], [0.31, -0.2, 0.04]]
  const notes = spots.map(p => {
    const m = plate(card, 0.2, 0.117)
    m.position.set(...p)
    holder.add(m)
    return m
  })
  const back = light('#ea7a4d', 1.8, [0, 0, -0.7], 0.22)
  holder.add(back, phone.group)
  group.add(holder)
  return {
    group,
    look: new THREE.Vector3(0, 0, 0),
    load() {},
    update(c) {
      const u = 0.35 * c.arrive + 0.65 * c.q
      phone.set({ draw: smooth(0.05, 0.62, u), reveal: 0, alpha: c.vis })
      notes.forEach((m, i) => {
        const k = ease(smooth(0.3 + i * 0.1, 0.5 + i * 0.1, u))
        uni(m).uAlpha.value = k * c.vis * 0.9
        const p = spots[i]
        const drift = c.calm ? 0 : Math.sin(c.t * 0.5 + i * 1.7) * 0.012
        m.position.set(p[0] * (0.5 + 0.5 * k), p[1] * (0.5 + 0.5 * k) + drift, p[2])
        m.rotation.set(0, -p[0] * 0.6, p[0] * 0.05)
      })
      uni(back).uA.value = 0.2 * c.vis
      lean(holder, c, 1, new THREE.Euler(0, wide ? 0.14 : 0, 0))
    },
  }
}

function about(): Station {
  const group = new THREE.Group()
  const back = light('#ffd2a8', 1.5, [0, 0, -0.6], 0.2)
  group.add(back)
  return {
    group,
    look: new THREE.Vector3(0, 0, 0),
    load() {},
    update(c) {
      uni(back).uA.value = 0.18 * c.vis
    },
  }
}

export function build(wide: boolean, low: boolean): (Station | null)[] {
  return [null, idea(wide), focusbond(wide, low), piccove(wide, low), scamoffer(wide), ai(wide, low), think(wide), process(wide), next(wide), about(), null]
}

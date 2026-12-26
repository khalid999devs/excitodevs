import * as THREE from 'three'
import { rng } from './kit'

const point = /* glsl */ `
  attribute float aSize, aSeed, aGroup; uniform float uTime, uDpr, uFocal, uAlpha, uMotion; uniform vec4 uOn; varying float vA, vHot;
  void main(){
    vec4 mv = modelViewMatrix * vec4(position, 1.);
    gl_Position = projectionMatrix * mv;
    float on = aGroup < .5 ? uOn.x : aGroup < 1.5 ? uOn.y : aGroup < 2.5 ? uOn.z : uOn.w;
    float tw = .75 + .25 * sin(uTime * uMotion * (.6 + aSeed) + aSeed * 30.);
    gl_PointSize = aSize * (1. + on * .9) * uDpr * uFocal / max(-mv.z, .1);
    vA = uAlpha * tw * (.35 + .65 * on);
    vHot = on;
  }`

const pointFrag = /* glsl */ `
  varying float vA, vHot;
  void main(){
    float d = length(gl_PointCoord - .5) * 2.;
    float core = smoothstep(.35, 0., d), halo = pow(max(1. - d, 0.), 3.) * .5;
    vec3 c = mix(vec3(1., .95, .87), vec3(1., .63, .45), vHot * .8);
    gl_FragColor = vec4(c * (core + halo) * vA, 1.);
  }`

const line = /* glsl */ `
  attribute float aT, aSeed, aGroup; uniform vec4 uOn; uniform float uTime, uAlpha, uMotion, uDraw; varying float vA;
  void main(){
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
    float on = aGroup < .5 ? uOn.x : aGroup < 1.5 ? uOn.y : aGroup < 2.5 ? uOn.z : uOn.w;
    float head = fract(uTime * uMotion * (.18 + aSeed * .2) + aSeed * 7.);
    float pulse = exp(-pow((aT - head) * 9., 2.)) * on;
    vA = uAlpha * (.07 + .12 * on + pulse * .9) * step(aT, uDraw);
  }`

const lineFrag = /* glsl */ `varying float vA; void main(){ gl_FragColor = vec4(vec3(1., .82, .66) * vA, 1.); }`

const add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending } as const

function points(pos: number[], size: number[], seed: number[], group: number[]) {
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('aSize', new THREE.Float32BufferAttribute(size, 1))
  g.setAttribute('aSeed', new THREE.Float32BufferAttribute(seed, 1))
  g.setAttribute('aGroup', new THREE.Float32BufferAttribute(group, 1))
  const u = { uTime: { value: 0 }, uDpr: { value: 1 }, uFocal: { value: 1000 }, uAlpha: { value: 1 }, uMotion: { value: 1 }, uOn: { value: new THREE.Vector4() } }
  const p = new THREE.Points(g, new THREE.ShaderMaterial({ ...add, uniforms: u, vertexShader: point, fragmentShader: pointFrag }))
  p.frustumCulled = false
  p.renderOrder = 6
  return p
}

// Each segment is cut into short pieces so a pulse of light can run along it.
function lines(pairs: [THREE.Vector3, THREE.Vector3, number][], pieces = 8, linkU?: Record<string, THREE.IUniform>) {
  const pos: number[] = []
  const t: number[] = []
  const seed: number[] = []
  const group: number[] = []
  const r = rng(5)
  for (const [a, b, gr] of pairs) {
    const s = r()
    for (let i = 0; i < pieces; i++) {
      const p0 = a.clone().lerp(b, i / pieces)
      const p1 = a.clone().lerp(b, (i + 1) / pieces)
      pos.push(p0.x, p0.y, p0.z, p1.x, p1.y, p1.z)
      t.push(i / pieces, (i + 1) / pieces)
      seed.push(s, s)
      group.push(gr, gr)
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('aT', new THREE.Float32BufferAttribute(t, 1))
  g.setAttribute('aSeed', new THREE.Float32BufferAttribute(seed, 1))
  g.setAttribute('aGroup', new THREE.Float32BufferAttribute(group, 1))
  const u = linkU ?? { uTime: { value: 0 }, uAlpha: { value: 1 }, uMotion: { value: 1 }, uDraw: { value: 1 }, uOn: { value: new THREE.Vector4() } }
  const l = new THREE.LineSegments(g, new THREE.ShaderMaterial({ ...add, uniforms: u, vertexShader: line, fragmentShader: lineFrag }))
  l.frustumCulled = false
  l.renderOrder = 5
  return l
}

type U = Record<string, THREE.IUniform>
const us = (o: THREE.Object3D) => ((o as THREE.Mesh).material as THREE.ShaderMaterial).uniforms

// A thinking network: points on a loose sphere, linked to their neighbours, with three regions that light up in turn.
export class Network {
  group = new THREE.Group()
  dots: THREE.Points
  links: THREE.LineSegments
  constructor(count: number) {
    const r = rng(3)
    const heads = [new THREE.Vector3(-0.55, 0.45, 0.7), new THREE.Vector3(0.75, 0.15, 0.6), new THREE.Vector3(-0.1, -0.8, 0.55)].map(v => v.normalize())
    const pts: THREE.Vector3[] = []
    const gl = Math.PI * (3 - Math.sqrt(5))
    for (let i = 0; i < count; i++) {
      const y = 1 - (i / (count - 1)) * 2
      const rad = Math.sqrt(1 - y * y)
      const th = gl * i
      const v = new THREE.Vector3(Math.cos(th) * rad, y, Math.sin(th) * rad)
      v.multiplyScalar(0.36 + (r() - 0.5) * 0.06)
      if (r() < 0.18) v.multiplyScalar(0.35 + r() * 0.5)
      pts.push(v)
    }
    const groupOf = (v: THREE.Vector3) => {
      const n = v.clone().normalize()
      let best = 3
      let d = 0.62
      heads.forEach((h, i) => {
        const k = n.dot(h)
        if (k > d) {
          d = k
          best = i
        }
      })
      return best
    }
    const group = pts.map(groupOf)
    this.dots = points(pts.flatMap(v => [v.x, v.y, v.z]), pts.map(() => 0.006 + r() * 0.008), pts.map(() => r()), group)
    const pairs: [THREE.Vector3, THREE.Vector3, number][] = []
    const seen = new Set<string>()
    pts.forEach((a, i) => {
      const near = pts.map((b, j) => [a.distanceToSquared(b), j] as const).sort((x, y) => x[0] - y[0]).slice(1, 4)
      for (const [, j] of near) {
        const key = i < j ? `${i}-${j}` : `${j}-${i}`
        if (seen.has(key)) continue
        seen.add(key)
        pairs.push([a, pts[j], group[i] === group[j] ? group[i] : 3])
      }
    })
    this.links = lines(pairs, 6)
    this.group.add(this.links, this.dots)
  }

  update(t: number, dpr: number, focal: number, alpha: number, on: THREE.Vector4, calm: boolean) {
    const a = us(this.dots)
    a.uTime.value = t
    a.uDpr.value = dpr
    a.uFocal.value = focal * this.group.matrixWorld.getMaxScaleOnAxis()
    a.uAlpha.value = alpha
    a.uMotion.value = calm ? 0 : 1
    a.uOn.value.copy(on)
    const l = us(this.links)
    l.uTime.value = t
    l.uAlpha.value = alpha
    l.uMotion.value = calm ? 0.3 : 1
    l.uOn.value.copy(on)
  }
}

// Bright points joined by a thin line of light, drawn in order: thoughts, or the steps of a path.
export class Constellation {
  group = new THREE.Group()
  dots: THREE.Points
  links: THREE.LineSegments
  nodes: THREE.Vector3[]
  constructor(nodes: THREE.Vector3[], size = 0.03) {
    this.nodes = nodes
    const n = nodes.length
    this.dots = points(nodes.flatMap(v => [v.x, v.y, v.z]), nodes.map(() => size), nodes.map((_, i) => i * 0.37), nodes.map((_, i) => i))
    const pairs: [THREE.Vector3, THREE.Vector3, number][] = []
    for (let i = 0; i < n - 1; i++) pairs.push([nodes[i], nodes[i + 1], i])
    this.links = lines(pairs, 24)
    // the line is drawn along the whole path, so its t runs across all pieces
    const t = this.links.geometry.getAttribute('aT') as THREE.BufferAttribute
    for (let i = 0; i < t.count; i++) t.setX(i, (Math.floor(i / 48) + t.getX(i)) / (n - 1))
    this.group.add(this.links, this.dots)
  }

  update(t: number, dpr: number, focal: number, alpha: number, on: THREE.Vector4, draw: number, calm: boolean) {
    const a = us(this.dots)
    a.uTime.value = t
    a.uDpr.value = dpr
    a.uFocal.value = focal * this.group.matrixWorld.getMaxScaleOnAxis()
    a.uAlpha.value = alpha
    a.uMotion.value = calm ? 0 : 1
    a.uOn.value.copy(on)
    const l = us(this.links) as U
    l.uTime.value = t
    l.uAlpha.value = alpha * 1.6
    l.uMotion.value = calm ? 0 : 0.6
    l.uDraw.value = draw
    l.uOn.value.copy(on)
  }
}

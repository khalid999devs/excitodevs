import * as THREE from 'three'

// Shared pieces for the stations: lazy textures, a soft glow, seeded randomness and canvas drawings.
const cache = new Map<string, THREE.Texture>()
let onLoad = () => {}
let aniso = 4
let gl: THREE.WebGLRenderer | null = null

export function setup(renderer: THREE.WebGLRenderer, wake: () => void) {
  gl = renderer
  onLoad = wake
  aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy())
}

export const blank = new THREE.DataTexture(new Uint8Array([9, 9, 13, 255]), 1, 1)
blank.needsUpdate = true

// A picture is decoded away from the main thread, then sent to the GPU at once,
// so the frame where it first appears never has to wait for it.
export function tex(url: string) {
  const had = cache.get(url)
  if (had) return had
  const t = new THREE.Texture()
  t.colorSpace = THREE.NoColorSpace
  t.anisotropy = aniso
  cache.set(url, t)
  const img = new Image()
  img.decoding = 'async'
  let done = false
  const ready = () => {
    if (done || !img.naturalWidth) return
    done = true
    t.image = img
    t.needsUpdate = true
    gl?.initTexture(t)
    onLoad()
  }
  img.onload = () => img.decode().then(ready, ready)
  img.src = url
  return t
}

// Every picture the journey uses, fetched while nothing else is happening.
export function prefetch(urls: string[]) {
  for (const u of urls) tex(u)
}

// Drawn once and kept, like the pictures, so a layout change never makes a second copy.
export function canvas(key: string, w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  const had = cache.get(key)
  if (had) return had
  const el = document.createElement('canvas')
  el.width = w
  el.height = h
  draw(el.getContext('2d')!)
  const t = new THREE.CanvasTexture(el)
  t.colorSpace = THREE.NoColorSpace
  t.anisotropy = aniso
  cache.set(key, t)
  return t
}

export function rng(seed: number) {
  return () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export const sdBox = /* glsl */ `float sdBox(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }`
export const NIGHT = new THREE.Color(0.082, 0.086, 0.122)

// A soft round light. Additive, so it only ever brightens the night.
export function glow(color: THREE.ColorRepresentation, strength = 1) {
  const m = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uColor: { value: new THREE.Color(color) }, uA: { value: strength } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: `varying vec2 vUv; uniform vec3 uColor; uniform float uA; void main(){ float r = length(vUv * 2. - 1.); float a = pow(max(1. - r, 0.), 2.2); gl_FragColor = vec4(uColor * a * uA, 1.); }`,
  })
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m)
  mesh.renderOrder = 5
  return mesh
}

export const uni = (m: THREE.Object3D) => ((m as THREE.Mesh).material as THREE.ShaderMaterial).uniforms

// A flat picture with its own transparency, for drawings made on a canvas.
export function plate(map: THREE.Texture, w: number, h: number) {
  const m = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uMap: { value: map }, uAlpha: { value: 1 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: `varying vec2 vUv; uniform sampler2D uMap; uniform float uAlpha; void main(){ vec4 c = texture2D(uMap, vUv); gl_FragColor = vec4(c.rgb, c.a * uAlpha); }`,
  })
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m)
  mesh.renderOrder = 5
  return mesh
}

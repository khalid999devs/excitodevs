import * as THREE from 'three'
import { NIGHT, rng, sdBox, tex } from './kit'

const vert = /* glsl */ `
  attribute vec3 aFrom, aTo, aRot; attribute float aTile, aSeed, aSize;
  uniform float uSort, uTime, uMotion; uniform vec3 uKeep;
  varying vec2 vUv; varying float vTile, vShade, vDim;
  mat3 rot(vec3 a){
    vec3 s = sin(a), c = cos(a);
    return mat3(c.y * c.z, c.y * s.z, -s.y, s.x * s.y * c.z - c.x * s.z, s.x * s.y * s.z + c.x * c.z, s.x * c.y, c.x * s.y * c.z + s.x * s.z, c.x * s.y * s.z - s.x * c.z, c.x * c.y);
  }
  void main(){
    float k = smoothstep(aSeed * .45, aSeed * .45 + .55, uSort);
    k = k * k * (3. - 2. * k);
    float t = uTime * uMotion;
    vec3 drift = vec3(sin(t * .13 + aSeed * 40.) * .03, cos(t * .11 + aSeed * 23.) * .025, sin(t * .09 + aSeed * 9.) * .02);
    vec3 from = aFrom + drift;
    vec3 c = mix(from, aTo, k) + vec3(0., 0., sin(3.14159 * k) * .16);
    vec3 a = mix(aRot + vec3(t * .05, t * .04, 0.) * (aSeed - .5), vec3(0., 0., aRot.z * .08), k);
    float size = mix(aSize, .1, k);
    mat3 R = rot(a);
    vec3 p = R * (position * vec3(size, size, 1.)) + c;
    vUv = uv; vTile = aTile;
    vShade = .78 + .22 * clamp((R * vec3(0., 0., 1.)).z, 0., 1.);
    vec4 mv = modelViewMatrix * vec4(p, 1.);
    gl_Position = projectionMatrix * mv;
    vec2 n = gl_Position.xy / gl_Position.w;
    vDim = mix(1., .22, (1. - smoothstep(uKeep.z - .2, uKeep.z + .12, dot(n, uKeep.xy))) * (1. - k));
  }`

const frag = /* glsl */ `
  uniform sampler2D uMap; uniform float uAlpha, uFog; uniform vec3 uFogCol, uTint;
  varying vec2 vUv; varying float vTile, vShade, vDim;
  ${sdBox}
  void main(){
    vec2 p = vUv - .5;
    float aa = fwidth(p.x) * 1.5;
    float d = sdBox(p, vec2(.5), .07);
    float a = 1. - smoothstep(-aa, aa, d);
    vec2 cell = vec2(mod(vTile, 4.), 2. - floor(vTile / 4.));
    vec3 col = texture2D(uMap, (cell + mix(vec2(.02), vec2(.98), vUv)) / vec2(4., 3.)).rgb;
    if (a < .35) discard;
    col = mix(col, vec3(1., .97, .92), smoothstep(-.03, -.018, d) * .6);
    col *= vShade * uTint;
    col = mix(col, uFogCol, uFog);
    gl_FragColor = vec4(col * vDim, a * uAlpha);
  }`

// A sea of photos that drifts around, then sorts itself into four neat stacks, one per topic.
export class Photos {
  mesh: THREE.Mesh
  u: Record<string, THREE.IUniform>

  constructor(count: number, stacks: [number, number][], spread: { x: [number, number]; y: [number, number]; z: [number, number] }) {
    const r = rng(11)
    const g = new THREE.InstancedBufferGeometry()
    const plane = new THREE.PlaneGeometry(1, 1)
    g.index = plane.index
    g.setAttribute('position', plane.getAttribute('position'))
    g.setAttribute('uv', plane.getAttribute('uv'))
    const from = new Float32Array(count * 3)
    const to = new Float32Array(count * 3)
    const rot = new Float32Array(count * 3)
    const tile = new Float32Array(count)
    const seed = new Float32Array(count)
    const size = new Float32Array(count)
    const depth = [0, 0, 0, 0]
    for (let i = 0; i < count; i++) {
      const tl = Math.floor(r() * 12)
      const cat = Math.floor(tl / 3)
      const lerp = (a: [number, number]) => a[0] + (a[1] - a[0]) * r()
      from.set([lerp(spread.x), lerp(spread.y), lerp(spread.z)], i * 3)
      const n = depth[cat]++
      const [sx, sy] = stacks[cat]
      to.set([sx + (r() - 0.5) * 0.014, sy + (r() - 0.5) * 0.014, -0.004 * Math.min(n, 30)], i * 3)
      rot.set([(r() - 0.5) * 1.6, (r() - 0.5) * 1.8, (r() - 0.5) * 0.9], i * 3)
      tile[i] = tl
      seed[i] = r()
      size[i] = 0.055 + Math.pow(r(), 2) * 0.07
    }
    g.setAttribute('aFrom', new THREE.InstancedBufferAttribute(from, 3))
    g.setAttribute('aTo', new THREE.InstancedBufferAttribute(to, 3))
    g.setAttribute('aRot', new THREE.InstancedBufferAttribute(rot, 3))
    g.setAttribute('aTile', new THREE.InstancedBufferAttribute(tile, 1))
    g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seed, 1))
    g.setAttribute('aSize', new THREE.InstancedBufferAttribute(size, 1))
    g.instanceCount = count
    this.u = {
      uMap: { value: tex('/img/piccove-tiles.jpg') }, uSort: { value: 0 }, uTime: { value: 0 }, uMotion: { value: 1 },
      uAlpha: { value: 1 }, uFog: { value: 0 }, uFogCol: { value: NIGHT }, uTint: { value: new THREE.Color(1, 1, 1) },
      uKeep: { value: new THREE.Vector3(1, 0, -9) },
    }
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: vert, fragmentShader: frag, transparent: true, depthWrite: true, side: THREE.DoubleSide }))
    this.mesh.frustumCulled = false
    this.mesh.renderOrder = 2
  }
}

import * as THREE from 'three'
import type { Stage } from './stage'

const noise = /* glsl */ `
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
`

// The night. Same radial gradient as the CSS still, centred on the moon, plus a slow haze.
function background() {
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3))
  const m = new THREE.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: { uRes: { value: new THREE.Vector2() }, uDpr: { value: 1 }, uMoon: { value: new THREE.Vector2() }, uR: { value: 1000 }, uTime: { value: 0 }, uHaze: { value: 0 }, uLift: { value: 0 }, uWorld: { value: new THREE.Vector4() }, uWorldAt: { value: new THREE.Vector3(0, 0, 1) } },
    vertexShader: `void main(){ gl_Position = vec4(position.xy, 1., 1.); }`,
    fragmentShader: /* glsl */ `
      uniform vec2 uRes, uMoon; uniform float uDpr, uR, uTime, uHaze, uLift; uniform vec4 uWorld; uniform vec3 uWorldAt;
      ${noise}
      void main(){
        vec2 p = vec2(gl_FragCoord.x, uRes.y * uDpr - gl_FragCoord.y) / uDpr;
        float t = length(p - uMoon) / uR;
        vec3 c0 = vec3(.204, .212, .310), c1 = vec3(.098, .102, .153), c2 = vec3(.055, .059, .090);
        vec3 col = t < .5 ? mix(c0, c1, t / .5) : mix(c1, c2, clamp((t - .5) / .5, 0., 1.));
        vec2 q = p / 420. + vec2(uTime * .012, -uTime * .006);
        float h = vnoise(q) * .6 + vnoise(q * 2.3 + 7.) * .4;
        col += vec3(.020, .021, .032) * (h - .45) * uHaze * (1. - smoothstep(0., .8, t));
        col += vec3(.035, .030, .040) * uLift * (1. - smoothstep(0., 1., t));
        float w = 1. - smoothstep(0., uWorldAt.z, length(p - uWorldAt.xy));
        col += uWorld.rgb * uWorld.a * w * w * .085;
        col += (hash(gl_FragCoord.xy + fract(uTime)) - .5) / 255.;
        gl_FragColor = vec4(col, 1.);
      }`,
  })
  const mesh = new THREE.Mesh(g, m)
  mesh.frustumCulled = false
  mesh.renderOrder = -100
  return mesh
}

// Stars live on a far shell that follows the camera, so they sit at infinity.
function stars(count: number) {
  const pos = new Float32Array(count * 3)
  const size = new Float32Array(count)
  const seed = new Float32Array(count)
  for (let i = 0; i < count; i++) {
    const u = Math.random() * 2 - 1
    const a = Math.random() * Math.PI * 2
    const s = Math.sqrt(1 - u * u)
    pos.set([Math.cos(a) * s * 900, u * 900, Math.sin(a) * s * 900], i * 3)
    const big = Math.random() < 0.06
    size[i] = big ? 2.2 + Math.random() * 1.4 : 0.9 + Math.random() * 1.2
    seed[i] = Math.random()
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  g.setAttribute('aSize', new THREE.BufferAttribute(size, 1))
  g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1))
  const m = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uTime: { value: 0 }, uDpr: { value: 1 }, uFade: { value: 0 }, uTwinkle: { value: 1 } },
    vertexShader: /* glsl */ `
      attribute float aSize, aSeed; uniform float uTime, uDpr, uFade, uTwinkle; varying float vA;
      void main(){
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
        gl_PointSize = aSize * uDpr * 1.6;
        float tw = 1. - uTwinkle * .45 * (.5 + .5 * sin(uTime * (.4 + aSeed * 1.3) + aSeed * 50.));
        float show = smoothstep(aSeed * .7, aSeed * .7 + .3, uFade);
        vA = (.16 + .5 * fract(aSeed * 13.7)) * tw * show;
      }`,
    fragmentShader: /* glsl */ `
      varying float vA;
      void main(){ float d = length(gl_PointCoord - .5) * 2.; float a = pow(max(1. - d, 0.), 2.2); gl_FragColor = vec4(1., .965, .902, a * vA); }`,
  })
  const p = new THREE.Points(g, m)
  p.frustumCulled = false
  p.renderOrder = -50
  return p
}

// Motes of dust through the whole journey. Near ones are big and soft, like a real lens.
function dust(count: number) {
  const pos = new Float32Array(count * 3)
  const size = new Float32Array(count)
  const seed = new Float32Array(count)
  for (let i = 0; i < count; i++) {
    pos.set([(Math.random() * 2 - 1) * 20, (Math.random() * 2 - 1) * 12, 22 - Math.random() * 640], i * 3)
    size[i] = 0.01 + Math.pow(Math.random(), 3) * 0.035
    seed[i] = Math.random()
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  g.setAttribute('aSize', new THREE.BufferAttribute(size, 1))
  g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1))
  const m = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uTime: { value: 0 }, uDpr: { value: 1 }, uFocal: { value: 1000 }, uFocus: { value: 14 }, uFade: { value: 0 }, uPointer: { value: new THREE.Vector2(9, 9) }, uAspect: { value: 1 }, uMotion: { value: 1 } },
    vertexShader: /* glsl */ `
      attribute float aSize, aSeed; uniform float uTime, uDpr, uFocal, uFocus, uFade, uAspect, uMotion; uniform vec2 uPointer;
      varying float vA, vSoft;
      void main(){
        vec3 p = position;
        float t = uTime * uMotion;
        p += vec3(sin(t * .07 + aSeed * 6.28) * .7, cos(t * .05 + aSeed * 12.) * .5, sin(t * .04 + aSeed * 3.) * .5);
        vec4 mv = modelViewMatrix * vec4(p, 1.);
        float depth = -mv.z;
        gl_Position = projectionMatrix * mv;
        vec2 ndc = gl_Position.xy / gl_Position.w;
        vec2 dv = ndc - uPointer; dv.x *= uAspect;
        float near = clamp(10. / depth, 0., 1.);
        ndc += normalize(dv + 1e-5) * smoothstep(.32, 0., length(dv)) * .09 * near;
        gl_Position.xy = ndc * gl_Position.w;
        float size = aSize * uFocal / max(depth, .1);
        float coc = abs(depth - uFocus) / max(depth, .1) * 22.;
        float px = min(size + coc, 110.);
        gl_PointSize = px * uDpr;
        float energy = clamp((size * size + 2.) / (px * px), 0., 1.);
        vA = uFade * energy * smoothstep(1.2, 4., depth) * (1. - smoothstep(70., 150., depth)) * (.3 + .7 * fract(aSeed * 7.3));
        vSoft = clamp(coc / px, 0., 1.);
      }`,
    fragmentShader: /* glsl */ `
      varying float vA, vSoft;
      void main(){ float d = length(gl_PointCoord - .5) * 2.; float e = mix(.5, .92, vSoft);
        float a = 1. - smoothstep(1. - e, 1., d); a *= mix(1., .78 + .22 * smoothstep(.6, .95, d), vSoft);
        gl_FragColor = vec4(1., .94, .86, a * vA * .55); }`,
  })
  const p = new THREE.Points(g, m)
  p.frustumCulled = false
  p.renderOrder = 10
  return p
}

export class Sky {
  bg = background()
  stars: THREE.Points
  dust: THREE.Points
  private shell = new THREE.Group()

  constructor(private stage: Stage) {
    this.stars = stars(stage.low ? 520 : 1100)
    this.dust = dust(stage.low ? 1000 : 2500)
    this.shell.add(this.stars)
    stage.scene.add(this.bg, this.shell, this.dust)
  }

  get bgU() {
    return (this.bg.material as THREE.ShaderMaterial).uniforms
  }

  // The light of the world we are in: a colour, a strength and where on screen it shines from.
  world(color: number[], at: THREE.Vector2, radius: number) {
    this.bgU.uWorld.value.set(color[0], color[1], color[2], color[3])
    this.bgU.uWorldAt.value.set(at.x, at.y, radius)
  }

  update(t: number, moonPx: THREE.Vector2, glowR: number, fade: number, pointer: THREE.Vector2, calm: boolean) {
    const s = this.stage
    const u = this.bgU
    u.uRes.value.set(s.w, s.h)
    u.uDpr.value = s.dpr
    u.uMoon.value.copy(moonPx)
    u.uR.value = glowR
    u.uTime.value = calm ? 0 : t
    u.uHaze.value = fade
    this.shell.position.copy(s.camera.position)
    const su = (this.stars.material as THREE.ShaderMaterial).uniforms
    su.uTime.value = t
    su.uDpr.value = s.dpr
    su.uFade.value = fade
    su.uTwinkle.value = calm ? 0 : 1
    const du = (this.dust.material as THREE.ShaderMaterial).uniforms
    du.uTime.value = t
    du.uDpr.value = s.dpr
    du.uFocal.value = s.focal
    du.uFade.value = fade
    du.uAspect.value = s.camera.aspect
    du.uPointer.value.copy(pointer)
    du.uMotion.value = calm ? 0 : 1
  }
}

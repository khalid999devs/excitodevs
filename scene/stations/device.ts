import * as THREE from 'three'
import { NIGHT, blank, sdBox, tex } from './kit'

type Kind = 'phone' | 'browser' | 'card'

const SPEC = {
  phone: { scr: [0.445, 0.964], bez: 0.018, bar: 0, rad: 0.07, depth: 0.05 },
  browser: { scr: [1.44, 0.9], bez: 0.012, bar: 0.066, rad: 0.03, depth: 0.03 },
  card: { scr: [0.44, 0.44], bez: 0, bar: 0, rad: 0.04, depth: 0.004 },
}

const face = /* glsl */ `
  uniform vec2 uSize, uScr, uAspA, uAspB; uniform float uRad, uBez, uBar, uKind;
  uniform sampler2D uA, uB; uniform float uMix, uReveal, uDraw, uOn, uSheen, uAlpha, uFog, uLine;
  uniform vec3 uFogCol, uTint;
  varying vec2 vP;
  ${sdBox}
  float ring(float d, float w, float aa){ return 1. - smoothstep(w, w + aa, abs(d)); }
  void main(){
    vec2 p = vP, hs = uSize * .5;
    float aa = fwidth(p.x) * 1.5;
    float dO = sdBox(p, hs, uRad);
    vec2 sc = vec2(0., -uBar * .5), sh = uScr * .5;
    float dS = sdBox(p - sc, sh, max(uRad - uBez, .006));
    float seam = mix(-hs.y - .03, hs.y + .03, uReveal);
    vec2 suv = (p - sc) / uScr + .5;
    vec3 a = texture2D(uA, (suv - .5) * uAspA + .5).rgb, b = texture2D(uB, (suv - .5) * uAspB + .5).rgb;
    vec3 scr = mix(vec3(.03, .032, .045), mix(a, b, uMix), uOn);
    float sweep = p.x * .55 + p.y - uSheen;
    scr += vec3(1., .97, .92) * .07 * exp(-sweep * sweep * 40.) * uOn;
    float inS = 1. - smoothstep(-aa, aa, dS);
    vec4 solid = vec4(scr, inS);
    if (uKind > .5 && uKind < 1.5) {
      float top = hs.y - uBez - uBar * .5;
      float dots = 0.;
      for (int i = 0; i < 3; i++) dots += 1. - smoothstep(.009, .009 + aa, length(p - vec2(-hs.x + .045 + float(i) * .032, top)));
      float pill = 1. - smoothstep(0., aa, sdBox(p - vec2(0., top), vec2(.26, .018), .018));
      vec3 bar = mix(vec3(.1, .104, .14), vec3(.16, .165, .21), pill);
      bar = mix(bar, vec3(1., .96, .9) * .45, clamp(dots, 0., 1.));
      float inBar = step(sc.y + sh.y, p.y) * (1. - smoothstep(-aa, aa, dO + uBez * .5));
      solid = mix(solid, vec4(bar, 1.), inBar);
    }
    // the line drawing: the outline is drawn around like a pen, then the screen sketch appears
    float ang = atan(p.x, -p.y) / 6.28318 + .5;
    float pen = smoothstep(uDraw - .002, uDraw - .03, ang) * step(.001, uDraw);
    float lines = (ring(dO, .0025, aa) + exp(-abs(dO) * 70.) * .35) * pen;
    lines += ring(dS, .0016, aa) * .55 * smoothstep(.45, .7, uDraw);
    for (int i = 0; i < 6; i++) {
      float fi = float(i);
      float on = smoothstep(.55 + fi * .07, .62 + fi * .07, uDraw);
      vec2 c = sc + vec2(-sh.x * .12 * mod(fi, 2.), sh.y * (.62 - fi * .25));
      vec2 s = vec2(sh.x * (mod(fi, 2.) > .5 ? .5 : .72), sh.y * (fi < 2. ? .03 : .07));
      lines += ring(sdBox(p - c, s, .012), .0016, aa) * .7 * on * uLine;
    }
    vec4 drawn = vec4(vec3(1., .94, .84), clamp(lines, 0., 1.) * .95);
    vec4 col = p.y < seam ? solid : drawn;
    float sg = exp(-abs(p.y - seam) * 110.) * step(.001, uReveal) * step(uReveal, .999) * (1. - smoothstep(0., .03, dO));
    col = vec4(mix(col.rgb, vec3(1., .93, .8), sg), max(col.a, sg));
    col.rgb = mix(col.rgb * uTint, uFogCol, uFog);
    gl_FragColor = vec4(col.rgb, col.a * uAlpha);
  }`

const body = /* glsl */ `
  uniform float uSeam, uFog; uniform vec3 uRim, uFogCol, uWarm;
  varying vec3 vN, vV, vL;
  void main(){
    if (vL.y > uSeam) discard;
    vec3 N = normalize(vN), V = normalize(vV);
    float fr = pow(1. - abs(dot(N, V)), 2.4);
    vec3 col = vec3(.07, .072, .098) * (.75 + .5 * max(dot(N, normalize(vec3(.3, .8, .5))), 0.));
    col += uRim * fr * .5 + uWarm * max(dot(N, normalize(vec3(-.8, .1, .4))), 0.) * .5;
    col += vec3(.16, .15, .16) * smoothstep(.55, .95, 1. - abs(N.z)) * .45;
    gl_FragColor = vec4(mix(col, uFogCol, uFog), 1.);
  }`

function rounded(w: number, h: number, r: number) {
  const s = new THREE.Shape()
  const x = -w / 2
  const y = -h / 2
  s.moveTo(x + r, y)
  s.lineTo(x + w - r, y)
  s.quadraticCurveTo(x + w, y, x + w, y + r)
  s.lineTo(x + w, y + h - r)
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  s.lineTo(x + r, y + h)
  s.quadraticCurveTo(x, y + h, x, y + h - r)
  s.lineTo(x, y + r)
  s.quadraticCurveTo(x, y, x + r, y)
  return s
}

// A phone, a browser window or a floating card. It can be pure light lines, a solid object, or anything between.
export class Device {
  group = new THREE.Group()
  face: THREE.Mesh
  body?: THREE.Mesh
  u: Record<string, THREE.IUniform>
  bu?: Record<string, THREE.IUniform>
  w: number
  h: number
  private urls: string[] = []
  private shown = -1

  constructor(kind: Kind, aspect = 1) {
    const sp = SPEC[kind]
    const scr = kind === 'card' ? [sp.scr[0] * aspect, sp.scr[1]] : sp.scr
    this.w = scr[0] + sp.bez * 2
    this.h = scr[1] + sp.bez * 2 + sp.bar
    const m = 0.06
    this.u = {
      uSize: { value: new THREE.Vector2(this.w, this.h) }, uScr: { value: new THREE.Vector2(scr[0], scr[1]) },
      uAspA: { value: new THREE.Vector2(1, 1) }, uAspB: { value: new THREE.Vector2(1, 1) },
      uRad: { value: sp.rad }, uBez: { value: sp.bez }, uBar: { value: sp.bar }, uKind: { value: kind === 'browser' ? 1 : kind === 'card' ? 2 : 0 },
      uA: { value: blank }, uB: { value: blank }, uMix: { value: 0 }, uReveal: { value: 1 }, uDraw: { value: 1 }, uOn: { value: 1 },
      uSheen: { value: -1 }, uAlpha: { value: 1 }, uFog: { value: 0 }, uFogCol: { value: NIGHT }, uLine: { value: kind === 'card' ? 0 : 1 }, uTint: { value: new THREE.Color(1, 1, 1) },
    }
    this.face = new THREE.Mesh(
      new THREE.PlaneGeometry(this.w + m, this.h + m),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: this.u,
        vertexShader: `varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
        fragmentShader: face,
      }),
    )
    this.face.position.z = sp.depth / 2 + 0.009
    this.face.renderOrder = 4
    this.group.add(this.face)
    if (kind !== 'card') {
      this.bu = { uSeam: { value: 9 }, uFog: { value: 0 }, uRim: { value: new THREE.Color(1, 0.88, 0.74) }, uFogCol: { value: NIGHT }, uWarm: { value: new THREE.Color(0, 0, 0) } }
      const g = new THREE.ExtrudeGeometry(rounded(this.w, this.h, sp.rad), { depth: sp.depth, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.005, bevelSegments: 3, curveSegments: 10 })
      g.translate(0, 0, -sp.depth / 2)
      this.body = new THREE.Mesh(
        g,
        new THREE.ShaderMaterial({
          uniforms: this.bu,
          vertexShader: `varying vec3 vN, vV, vL; void main(){ vL = position; vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.); vV = -mv.xyz; gl_Position = projectionMatrix * mv; }`,
          fragmentShader: body,
        }),
      )
      this.body.renderOrder = 3
      this.group.add(this.body)
    }
  }

  screens(urls: string[]) {
    this.urls = urls
  }

  load() {
    for (const u of this.urls) tex(u)
    if (this.urls.length && this.u.uA.value === blank) this.show(0, 0)
  }

  // Shows screen i; mix runs from 0 to 1 while the next screen fades in.
  show(i: number, mix: number) {
    const n = this.urls.length
    if (!n) return
    const a = Math.max(0, Math.min(n - 1, i))
    const b = Math.min(n - 1, a + 1)
    if (a !== this.shown) {
      this.shown = a
      this.u.uA.value = tex(this.urls[a])
      this.u.uB.value = tex(this.urls[b])
    }
    this.u.uMix.value = b === a ? 0 : mix
    this.fit(this.u.uA.value, this.u.uAspA.value)
    this.fit(this.u.uB.value, this.u.uAspB.value)
  }

  // Cover the screen the way object-fit cover does, from the top.
  private fit(t: THREE.Texture, out: THREE.Vector2) {
    const img = t.image as { width?: number; height?: number } | undefined
    if (!img?.width || !img.height) return
    const ta = img.width / img.height
    const sa = this.u.uScr.value.x / this.u.uScr.value.y
    out.set(ta > sa ? sa / ta : 1, ta > sa ? 1 : ta / sa)
  }

  set(o: { reveal?: number; draw?: number; on?: number; fog?: number; alpha?: number; sheen?: number }) {
    const u = this.u
    if (o.reveal !== undefined) {
      u.uReveal.value = o.reveal
      if (this.bu) this.bu.uSeam.value = THREE.MathUtils.lerp(-this.h / 2 - 0.05, this.h / 2 + 0.05, o.reveal)
    }
    if (o.draw !== undefined) u.uDraw.value = o.draw
    if (o.on !== undefined) u.uOn.value = o.on
    if (o.sheen !== undefined) u.uSheen.value = o.sheen
    if (o.alpha !== undefined) u.uAlpha.value = o.alpha
    if (o.fog !== undefined) {
      u.uFog.value = o.fog
      if (this.bu) this.bu.uFog.value = o.fog
    }
    if (this.body) this.body.visible = u.uReveal.value > 0.001 && u.uAlpha.value > 0.01
    this.face.visible = u.uAlpha.value > 0.01
  }
}

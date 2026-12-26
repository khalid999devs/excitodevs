import * as THREE from 'three'
import type { Stage } from './stage'
import { Springs, clamp } from './springs'

// Icon geometry in units of the ball radius (the icon draws it with radius 450).
const YAW_I = Math.atan2(0.444, 1)
const PITCH_I = Math.atan2(1.356, Math.hypot(0.444, 1))
const ICON_U = new THREE.Vector2(0.72, 0.697)
const HEAD = 0.5
const REACH = 0.75

const frag = /* glsl */ `
varying vec3 vObj, vN;
uniform float uD, uDepth, uSpec, uWarm, uRim, uBig, uDilate;
uniform vec3 uKey, uWarmDir, uWarmCol, uRimCol;
uniform mat3 uAlign;
uniform vec2 uPupil, uLid, uSlant;

const vec2 EL = vec2(-.255556, .422222), ER = vec2(.333333, .422222), ERAD = vec2(.257778, .293333);
const float PR = .146667, HR = .044; const vec2 HO = vec2(.049867, .0528);

vec3 ramp(float t){
  vec3 a = vec3(1., .647, .486), b = vec3(.918, .478, .302), c = vec3(.788, .341, .184), d = vec3(.659, .263, .122);
  return t < .38 ? mix(a, b, t / .38) : t < .8 ? mix(b, c, (t - .38) / .42) : mix(c, d, clamp((t - .8) / .2, 0., 1.));
}

float fill(float d){ float w = fwidth(d) * .8 + 1e-5; return 1. - smoothstep(-w, w, d); }

void eye(vec2 p, vec2 c, float lid, float slant, inout vec3 col, vec3 light){
  vec2 r = ERAD * uBig;
  vec2 q = (p - c) / r;
  float m = fill((length(q) - 1.) * r.x);
  float ly = mix(1.06, -1.06, lid) + slant * q.x - .1 * q.x * q.x * lid;
  float open = fill((q.y - ly) * r.y);
  vec3 white = vec3(1., .980, .953) * (1. - .05 * uDepth * smoothstep(.0, 1., -q.y)) + light * .35;
  vec2 pc = c + uPupil;
  float pm = fill(length(p - pc) - PR * uBig * uDilate);
  float hm = fill(length(p - pc - HO * uBig) - HR * uBig);
  vec3 e = mix(white, vec3(.118, .122, .180), pm);
  e = mix(e, vec3(1.), hm);
  col = mix(col, e, m * open);
  float rim = m * (1. - open) * (1. - smoothstep(0., .1, (q.y - ly) * r.y)) * step(.02, lid);
  col *= 1. - .16 * rim;
}

void main(){
  vec3 N = normalize(uAlign * vN);
  float k = sqrt(uD * uD - 1.);
  vec2 pv = N.xy * k / (uD - N.z);
  float t2 = length(pv - uKey.xy) / 1.96;
  float t3 = length(N - uKey) * .5;
  vec3 col = ramp(clamp(mix(t2, t3, uDepth), 0., 1.));
  float w = max(dot(N, uWarmDir), 0.);
  vec3 light = uWarmCol * w * w * uWarm;
  col += light;
  float fr = pow(1. - clamp(N.z, 0., 1.), 3.);
  col += uRimCol * fr * uRim * smoothstep(-.4, 1., dot(normalize(N.xy + 1e-4), normalize(uKey.xy + 1e-4)));
  col += vec3(1., .93, .84) * pow(max(dot(N, normalize(uKey + vec3(0., 0., 1.))), 0.), 38.) * uSpec;
  if (vObj.z > 0.) {
    vec2 p = vObj.xy * k / (uD - vObj.z);
    eye(p, EL, uLid.x, uSlant.x, col, light);
    eye(p, ER, uLid.y, uSlant.y, col, light);
  }
  gl_FragColor = vec4(col, 1.);
}`

export class Dot {
  mesh: THREE.Mesh
  springs = new Springs()
  dist = this.springs.make(10, 1.1, 0.82)
  sx = this.springs.make(0, 1.1, 0.82)
  sy = this.springs.make(0, 1.1, 0.82)
  yaw = this.springs.make(0, 1.5, 0.55)
  pitch = this.springs.make(0, 1.5, 0.55)
  ux = this.springs.make(ICON_U.x, 5.5, 0.6)
  uy = this.springs.make(ICON_U.y, 5.5, 0.6)
  squash = this.springs.make(1, 3.1, 0.28)
  spin = this.springs.make(0, 0.9, 0.7)
  hop = this.springs.make(0, 1.7, 0.42)
  big = this.springs.make(1, 3, 0.5)
  lidL = this.springs.make(0, 4, 0.9)
  lidR = this.springs.make(0, 4, 0.9)
  gaze = new THREE.Vector2(0.444, 1.356)
  pxCenter = new THREE.Vector2()
  pxRadius = 1
  breathe = true
  // 0 keeps the dot on the optical axis, as in the opening. 1 lets it move freely while the lens stays put.
  axis = 0
  lens = new THREE.Vector2()
  private align = new THREE.Quaternion()
  private z = new THREE.Vector3(0, 0, 1)
  private blinkAt = 0
  private blinkT = -1
  private double = false
  private pokes: number[] = []
  private tmp = new THREE.Vector3()
  // reused every frame, so drawing makes no garbage
  private at = new THREE.Vector2()
  private dir = new THREE.Vector3()
  private inv = new THREE.Quaternion()
  private turn = new THREE.Quaternion()
  private euler = new THREE.Euler(0, 0, 0, 'YXZ')
  private m4 = new THREE.Matrix4()
  private reach = new THREE.Vector2()
  private sphere = new THREE.Sphere()

  constructor(private stage: Stage) {
    const seg = stage.low ? [72, 54] : [128, 96]
    this.mesh = new THREE.Mesh(
      new THREE.SphereGeometry(1, seg[0], seg[1]),
      new THREE.ShaderMaterial({
        uniforms: {
          uD: { value: 10 }, uDepth: { value: 0 }, uSpec: { value: 0.05 }, uKey: { value: new THREE.Vector3(0.28, 0.8, 0.53) },
          uWarm: { value: 0 }, uWarmDir: { value: new THREE.Vector3(-1, 0, 0.3).normalize() }, uWarmCol: { value: new THREE.Color(0.55, 0.36, 0.1) },
          uRim: { value: 0 }, uRimCol: { value: new THREE.Color(1, 0.86, 0.72) },
          uBig: { value: 1 }, uDilate: { value: 1 }, uPupil: { value: new THREE.Vector2(0.08, 0.10222) },
          uLid: { value: new THREE.Vector2() }, uSlant: { value: new THREE.Vector2() }, uAlign: { value: new THREE.Matrix3() },
        },
        vertexShader: /* glsl */ `varying vec3 vObj, vN; void main(){ vObj = position; vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
        fragmentShader: frag,
      }),
    )
    stage.scene.add(this.mesh)
    this.blinkAt = performance.now() / 1000 + 2.5
  }

  get u() {
    return (this.mesh.material as THREE.ShaderMaterial).uniforms
  }

  // Where the dot sits on screen: centre and radius in pixels.
  place(px: number, py: number, pr: number, snap = false) {
    this.sx.target = (px / this.stage.w) * 2 - 1
    this.sy.target = 1 - (py / this.stage.h) * 2
    this.dist.target = this.stage.distanceFor(pr)
    if (snap) for (const s of [this.sx, this.sy, this.dist]) s.snap()
  }

  // Look at a point given in units of the dot radius from its centre, y up. (0, 0) is the viewer.
  look(g: THREE.Vector2) {
    this.gaze.copy(g)
    const yaw = Math.atan2(g.x, 1)
    const pitch = Math.atan2(g.y, Math.hypot(g.x, 1))
    this.yaw.target = HEAD * (yaw - YAW_I)
    this.pitch.target = HEAD * (pitch - PITCH_I)
    const u = this.reach.set(ICON_U.x + ((1 - HEAD) * (yaw - YAW_I)) / REACH, ICON_U.y + ((1 - HEAD) * (pitch - PITCH_I)) / REACH)
    if (u.length() > 1) u.normalize()
    this.ux.target = u.x
    this.uy.target = u.y
  }

  lookAtPx(x: number, y: number) {
    this.look(new THREE.Vector2((x - this.pxCenter.x) / this.pxRadius, (this.pxCenter.y - y) / this.pxRadius))
  }

  blink(double = false) {
    this.blinkT = 0
    this.double = double
  }

  hit(ray: THREE.Ray) {
    this.sphere.center.copy(this.mesh.position)
    this.sphere.radius = Math.max(this.mesh.scale.x, this.mesh.scale.y)
    return ray.intersectsSphere(this.sphere)
  }

  poke(now: number) {
    this.squash.velocity -= 5.5
    this.big.velocity += 2.5
    this.blink()
    this.pokes = this.pokes.filter(t => now - t < 1.6)
    this.pokes.push(now)
    if (this.pokes.length >= 3) {
      this.pokes = []
      this.hop.velocity += 9
      this.spin.target += Math.PI * 2
      return true
    }
    return false
  }

  update(t: number, dt: number) {
    if (t > this.blinkAt && this.blinkT < 0) this.blink(Math.random() < 0.18)
    let lid = 0
    if (this.blinkT >= 0) {
      this.blinkT += dt
      const b = this.blinkT
      lid = b < 0.075 ? (b / 0.075) ** 2 : b < 0.1 ? 1 : 1 - Math.min(1, (b - 0.1) / 0.14) ** 0.8
      if (b > 0.26) {
        if (this.double) {
          this.double = false
          this.blinkT = 0
        } else {
          this.blinkT = -1
          this.blinkAt = t + 2.6 + Math.random() * 4.2
        }
      }
    }
    const busy = this.springs.step(dt)
    const s = this.stage
    const at = this.at.set(this.sx.value, this.sy.value)
    s.shift.lerpVectors(at, this.lens, this.axis)
    const d = this.dist.value
    s.camPoint(at, d, this.tmp)
    this.tmp.y += this.hop.value * 0.06
    const dir = this.dir.copy(this.tmp).negate().normalize()
    this.align.setFromUnitVectors(this.z, dir)
    this.u.uAlign.value.setFromMatrix4(this.m4.makeRotationFromQuaternion(this.inv.copy(this.align).invert()))
    const range = this.tmp.length()
    this.mesh.position.copy(s.camera.localToWorld(this.tmp))
    const q = this.squash.value * (this.breathe ? 1 + 0.006 * Math.sin(t * 1.7) : 1)
    this.mesh.scale.set(1 / Math.sqrt(q), q, 1 / Math.sqrt(q))
    this.euler.set(-this.pitch.value, this.yaw.value + this.spin.value, 0)
    this.mesh.quaternion.copy(s.camera.quaternion).multiply(this.align).multiply(this.turn.setFromEuler(this.euler))
    const u = this.u
    const big = this.big.value
    u.uD.value = range
    u.uBig.value = big
    const shrink = 0.146667 * big * u.uDilate.value
    u.uPupil.value.set(clamp(this.ux.value, -1, 1) * (0.257778 * big - shrink), clamp(this.uy.value, -1, 1) * (0.293333 * big - shrink))
    u.uLid.value.set(Math.max(lid, this.lidL.value), Math.max(lid, this.lidR.value))
    this.pxCenter.set(((at.x + 1) / 2) * s.w, ((1 - at.y) / 2) * s.h)
    this.pxRadius = s.focal / Math.sqrt(d * d - 1)
    return busy || this.blinkT >= 0
  }
}

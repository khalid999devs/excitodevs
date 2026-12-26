import * as THREE from 'three'
import type { Stage } from './stage'
import { Springs } from './springs'

const DEPTH = 420

// The moon rides with the camera, far away, so it goes with us on the whole journey.
export class Moon {
  mesh: THREE.Mesh
  halo: THREE.Mesh
  springs = new Springs()
  x = this.springs.make(0, 0.7, 0.8)
  y = this.springs.make(0, 0.7, 0.8)
  size = this.springs.make(10, 0.9, 0.85)
  phase = this.springs.make(1, 0.6, 0.9)
  glow = this.springs.make(1, 1.2, 0.6)
  detail = 0.15
  px = new THREE.Vector2()
  private tmp = new THREE.Vector3()

  constructor(private stage: Stage) {
    this.mesh = new THREE.Mesh(
      new THREE.SphereGeometry(1, 64, 48),
      new THREE.ShaderMaterial({
        uniforms: { uPhase: { value: 1 }, uDetail: { value: 0.15 } },
        vertexShader: /* glsl */ `varying vec3 vObj, vN; void main(){ vObj = position; vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
        fragmentShader: /* glsl */ `
          varying vec3 vObj, vN; uniform float uPhase, uDetail;
          float h3(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
          float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
            return mix(mix(mix(h3(i), h3(i + vec3(1, 0, 0)), f.x), mix(h3(i + vec3(0, 1, 0)), h3(i + vec3(1, 1, 0)), f.x), f.y),
                       mix(mix(h3(i + vec3(0, 0, 1)), h3(i + vec3(1, 0, 1)), f.x), mix(h3(i + vec3(0, 1, 1)), h3(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
          float fbm(vec3 p){ float a = .5, s = 0.; for (int i = 0; i < 4; i++){ s += a * n3(p); p *= 2.07; a *= .5; } return s; }
          void main(){
            vec3 N = normalize(vN);
            float maria = smoothstep(.46, .66, fbm(vObj * 1.7 + 3.1));
            float pits = .6 * smoothstep(.7, .86, n3(vObj * 13. + 2.)) + .4 * smoothstep(.72, .88, n3(vObj * 27. + 4.));
            vec3 col = vec3(1., .965, .902) * (1. - uDetail * (.16 * maria + .07 * pits));
            col *= mix(1., mix(.84, 1., pow(max(N.z, 0.), .4)), uDetail);
            float a = (1. - uPhase) * 2.9;
            float lit = smoothstep(-.05, .07, dot(N, vec3(sin(a), .12 * sin(a), cos(a))) + .12 * smoothstep(.96, 1., uPhase));
            col = mix(vec3(.14, .145, .22) + .03 * maria, col, lit);
            gl_FragColor = vec4(col, 1.);
          }`,
      }),
    )
    this.halo = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { uAlpha: { value: 1 } },
        vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
        fragmentShader: `varying vec2 vUv; uniform float uAlpha; void main(){ float r = length(vUv * 2. - 1.); gl_FragColor = vec4(1., .914, .788, clamp(1. - r, 0., 1.) * .75 * uAlpha); }`,
      }),
    )
    this.mesh.renderOrder = 0
    this.halo.renderOrder = -40
    stage.scene.add(this.halo, this.mesh)
  }

  // Put the moon where its centre and radius in pixels say, at a fixed far distance.
  place(ndcX: number, ndcY: number, pxR: number, snap = false) {
    this.x.target = ndcX
    this.y.target = ndcY
    this.size.target = pxR
    if (snap) for (const s of [this.x, this.y, this.size]) s.snap()
  }

  update(dt: number) {
    const busy = this.springs.step(dt)
    const s = this.stage
    const ndc = new THREE.Vector2(this.x.value, this.y.value)
    s.camPoint(ndc, DEPTH, this.tmp)
    this.mesh.position.copy(s.camera.localToWorld(this.tmp))
    const r = s.radiusFor(this.size.value, DEPTH)
    this.mesh.scale.setScalar(r)
    this.mesh.quaternion.copy(s.camera.quaternion)
    s.camPoint(ndc, DEPTH + 2, this.tmp)
    this.halo.position.copy(s.camera.localToWorld(this.tmp))
    this.halo.quaternion.copy(s.camera.quaternion)
    const g = Math.max(0, this.glow.value)
    this.halo.scale.setScalar(s.radiusFor(this.size.value * 3.48 * (0.75 + 0.25 * g), DEPTH + 2))
    const mu = (this.mesh.material as THREE.ShaderMaterial).uniforms
    mu.uPhase.value = this.phase.value
    mu.uDetail.value = this.detail
    ;(this.halo.material as THREE.ShaderMaterial).uniforms.uAlpha.value = (0.45 + 0.55 * this.phase.value) * Math.min(1.35, g)
    this.px.copy(s.px(ndc))
    return busy
  }
}

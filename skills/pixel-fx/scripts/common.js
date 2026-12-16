import * as THREE from 'three';
export { THREE };

// 모든 이펙트가 같은 값을 쓴다. 그래야 한 게임 안에서 도트 크기가 섞이지 않는다.
export const DOTS_PER_UNIT = 30;   // 1.9 유닛 캐릭터 = 약 57도트
export const PITCH = 40;           // 내려다보는 각도(도)

// 시트의 줄 순서. 화면 아래쪽부터 반시계 방향
export const DIRS = ['S', 'SE', 'E', 'NE', 'N', 'NW', 'W', 'SW'];
// 이펙트는 로컬 +X 를 앞, +Y 를 위, +Z 를 오른쪽으로 만든다. 방향은 이 회전 하나로 적용한다.
export const yawOf = i => (i * 2 * Math.PI) / DIRS.length - Math.PI / 2;

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const easeOut = (t, p = 3) => 1 - (1 - clamp(t)) ** p;
export const rng = seed => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// per 로 되풀이되는 노이즈. 반복 이펙트의 이음매를 없앤다.
export const GLSL = /* glsl */`
float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p, vec2 per){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  #define C(o) h21(mod(i + o, per))
  return mix(mix(C(vec2(0, 0)), C(vec2(1, 0)), f.x), mix(C(vec2(0, 1)), C(vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p){ return vn(p, vec2(512.)) * .62 + vn(p * 2. + 7., vec2(512.)) * .38; }
vec3 ramp(vec3 a, vec3 b, vec3 c, vec3 d, float h){
  return h < .33 ? mix(a, b, h / .33) : h < .66 ? mix(b, c, (h - .33) / .33) : mix(c, d, clamp((h - .66) / .34, 0., 1.)); }
`;
// 덮기와 더하기를 함께 쓰는 재질. 출력은 vec4(색 * a, a)
export const layer = (uniforms, vertexShader, fragmentShader, o = {}) => new THREE.ShaderMaterial({
  uniforms, vertexShader, fragmentShader: GLSL + fragmentShader, transparent: true, depthWrite: false, side: THREE.DoubleSide,
  blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, ...o });
export const rgb = (...c) => ({ value: new THREE.Vector3(...c) });

// 속도 방향으로 늘어나는 3D 조각(불티, 파편). list 의 at(t) 이 { p, v, s, len, heat } 를 돌려주거나 null 이면 숨긴다.
const M = new THREE.Matrix4(), Qn = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0), Sc = new THREE.Vector3(), Dn = new THREE.Vector3();
export class Bits {
  constructor(parent, list, colors, geo = new THREE.OctahedronGeometry(1, 0), o = {}) {
    this.list = list; this.heat = new THREE.InstancedBufferAttribute(new Float32Array(list.length), 1);
    geo.setAttribute('iHeat', this.heat);
    this.mesh = new THREE.InstancedMesh(geo, layer(colors, `attribute float iHeat; varying float h; void main(){ h = iHeat; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }`,
      `uniform vec3 A, B, C, D; varying float h; void main(){ gl_FragColor = vec4(ramp(A, B, C, D, h), 1.); }`, o), list.length);
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 9; parent.add(this.mesh);
  }
  update(t) {
    this.list.forEach((b, i) => { const r = b(t);
      if (!r) M.makeScale(0, 0, 0); else { Dn.copy(r.v).normalize(); Qn.setFromUnitVectors(X, Dn); M.compose(r.p, Qn, Sc.set(r.len, r.s, r.s)); this.heat.setX(i, r.heat); }
      this.mesh.setMatrixAt(i, M); });
    this.mesh.instanceMatrix.needsUpdate = this.heat.needsUpdate = true;
  }
}

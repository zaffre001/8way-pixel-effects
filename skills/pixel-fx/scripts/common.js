import * as THREE from 'three';
export { THREE };

// Shared by every effect, so dot sizes never mix within one game.
export const DOTS_PER_UNIT = 30;   // a 1.9-unit character is about 57 dots
export const PITCH = 40;           // how far the camera looks down, in degrees

// Row order in the sheet: counter-clockwise from the bottom of the screen
export const DIRS = ['S', 'SE', 'E', 'NE', 'N', 'NW', 'W', 'SW'];
// Effects are built with local +X forward, +Y up, +Z right. This one rotation applies the direction.
export const yawOf = i => (i * 2 * Math.PI) / DIRS.length - Math.PI / 2;

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const easeOut = (t, p = 3) => 1 - (1 - clamp(t)) ** p;
export const rng = seed => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// Noise that repeats every per. Removes the seam in looping effects.
export const GLSL = /* glsl */`
float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p, vec2 per){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  #define C(o) h21(mod(i + o, per))
  return mix(mix(C(vec2(0, 0)), C(vec2(1, 0)), f.x), mix(C(vec2(0, 1)), C(vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p){ return vn(p, vec2(512.)) * .62 + vn(p * 2. + 7., vec2(512.)) * .38; }
vec3 ramp(vec3 a, vec3 b, vec3 c, vec3 d, float h){
  return h < .33 ? mix(a, b, h / .33) : h < .66 ? mix(b, c, (h - .33) / .33) : mix(c, d, clamp((h - .66) / .34, 0., 1.)); }
`;
// Material that can both cover and add. Output is vec4(color * a, a)
export const layer = (uniforms, vertexShader, fragmentShader, o = {}) => new THREE.ShaderMaterial({
  uniforms, vertexShader, fragmentShader: GLSL + fragmentShader, transparent: true, depthWrite: false, side: THREE.DoubleSide,
  blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, ...o });
export const rgb = (...c) => ({ value: new THREE.Vector3(...c) });

// 3D bits stretched along their velocity (sparks, debris). Each at(t) in list returns { p, v, s, len, heat }, or null to hide.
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

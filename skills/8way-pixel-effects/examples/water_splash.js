import { THREE, Bits, layer, rgb, clamp, easeOut, rng, lerp } from '8way-pixel-effects';
// Water splash: a crown of water leaps up around the impact, its toothed rim pinches off into thick drops that arc out and fall while the crown sinks.
export const info = { title: 'Water splash', place: 'target', cell: 128, frames: 8, fps: 18, loop: false, center: [0, .55, 0], time: i => .03 + i * .06 };
const TEETH = 9;
export function create(root) {
  const U = { T: { value: 0 }, top: { value: 0 }, fade: { value: 0 }, A: rgb(.04, .13, .30), B: rgb(.10, .42, .78), C: rgb(.42, .80, .96), D: rgb(.92, 1., 1.) };
  // Crown: an open flared tube; the rim is cut into teeth in the shader
  const g = new THREE.CylinderGeometry(1, .5, 1, 64, 8, true).translate(0, .5, 0);
  const crown = new THREE.Mesh(g, layer(U, `varying vec2 q; varying vec3 n; void main(){ q = uv; n = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, /* glsl */`
    uniform float T, top, fade; uniform vec3 A, B, C, D; varying vec2 q; varying vec3 n;
    void main(){
      float tooth = pow(abs(cos(q.x * 3.14159 * ${TEETH}.)), 2.5);
      float lim = top * mix(.62, 1., tooth);
      if (q.y > lim) discard;
      float holes = fbm(vec2(q.x * 14., q.y * 3. + 2.)) + q.y * .25;
      if (holes < fade * 1.25 - .05) discard;
      vec3 m = gl_FrontFacing ? n : -n;
      float l = dot(m, normalize(vec3(-.55, .62, .5)));
      float h = l < 0. ? .14 : l < .45 ? .40 : l < .8 ? .62 : .86;
      if (!gl_FrontFacing) h = min(h, .3);
      h += smoothstep(lim - .14, lim - .03, q.y) * .45;       // bright rim
      gl_FragColor = vec4(ramp(A, B, C, D, clamp(h, 0., 1.)), 1.); }`));
  crown.frustumCulled = false; crown.renderOrder = 3; root.add(crown);
  // Flat puddle ring on the ground
  const ring = new THREE.Mesh(new THREE.RingGeometry(.4, 1, 48, 1).rotateX(-Math.PI / 2), layer(U, `varying vec3 w; void main(){ w = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, /* glsl */`
    uniform float fade; uniform vec3 A, B, C, D; varying vec3 w;
    void main(){ float r = length(w.xz), a = atan(w.z, w.x); float k = fbm(vec2(a * 3., r * 4.));
      if (abs(r - .78) > .16 * (1. - fade) + (k - .5) * .12 || k < fade * .9) discard;
      gl_FragColor = vec4(ramp(A, B, C, D, .3 + k * .25), 1.); }`));
  ring.renderOrder = 1; root.add(ring);
  // Thick drops thrown from the teeth
  const R = rng(3), V = (...a) => new THREE.Vector3(...a);
  const drops = [];
  for (let i = 0; i < TEETH * 2; i++) { const a = (i / (TEETH * 2)) * Math.PI * 2 + R() * .15, big = i % 2 === 0, born = .10 + R() * .06 + (big ? 0 : .06);
    const out = V(Math.cos(a), 0, Math.sin(a)), sp = big ? 1.3 + R() * .5 : .7 + R() * .5, up = big ? 2.4 + R() * .8 : 1.6 + R() * .6, s = big ? .10 : .07;
    drops.push(t => { const q = t - born; if (q < 0) return null; const r0 = 1.25, y0 = 1.05;
      const p = V(out.x * (r0 + sp * q), y0 + up * q - 6 * q * q, out.z * (r0 + sp * q)); if (p.y < .05 || q > .4) return null;
      const v = V(out.x * sp, up - 12 * q, out.z * sp); return { p, v, s: s * (1 - q * 1.2), len: s * 1.6 + .04, heat: .85 - q }; }); }
  const B = new Bits(root, drops, U);
  return t => { U.T.value = t;
    const rise = easeOut(t / .14, 2), sink = clamp((t - .2) / .26);
    const r = lerp(.55, 1.3, easeOut(t / .3, 2)), h = 1.15 * rise * (1 - sink * .7);
    crown.scale.set(r, Math.max(h, .001), r); crown.visible = h > .02;
    U.top.value = 1.; U.fade.value = clamp((t - .18) / .3);
    ring.scale.setScalar(lerp(.8, 1.7, easeOut(t / .4)));
    B.update(t); };
}

import { THREE, Bits, layer, rgb, clamp, rng } from '8way-pixel-effects';
// Dark aura: ragged tongues of shadow flicker upward in a ring round the feet while chunks drift up. Loops.
export const info = { title: 'Dark aura', place: 'caster', cell: 128, frames: 16, fps: 16, loop: true, split: .9, center: [0, .95, 0], time: i => i / 16 };
export function create(root) {
  const U = { T: { value: 0 }, A: rgb(.05, .02, .07), B: rgb(.21, .06, .24), C: rgb(.52, .13, .48), D: rgb(.95, .50, .88) };
  const o = { blendEquation: THREE.MaxEquation, depthTest: false };
  const cyl = new THREE.Mesh(new THREE.CylinderGeometry(.95, .78, 2.0, 64, 12, true).translate(0, 1., 0), layer(U, `varying vec2 q; void main(){ q = vec2(uv.x, position.y); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, /* glsl */`
    uniform float T; uniform vec3 A, B, C, D; varying vec2 q;
    void main(){ float c = q.x * 11., id = floor(c), fr = fract(c);
      float top = (.95 + 1.15 * h21(vec2(id, 3.))) * (.78 + .22 * sin(6.2832 * (T * 2. + h21(vec2(id, 7.)))));
      float shape = top * (1. - pow(abs(fr - .5) * 2., 1.6) * .85);
      float n = vn(vec2(q.x * 11., q.y * 2.2 - T * 5.), vec2(11., 5.));
      float f = shape + (n - .5) * .7 - q.y; if (f < 0.) discard;
      gl_FragColor = vec4(ramp(A, B, C, D, clamp(f * .75 + (n - .5) * .3 + .08, 0., 1.)), 1.); }`, o));
  cyl.frustumCulled = false; cyl.renderOrder = 2; root.add(cyl);
  const ring = new THREE.Mesh(new THREE.RingGeometry(.55, 1.3, 64, 2).rotateX(-Math.PI / 2), layer(U, `varying vec2 q; void main(){ q = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, /* glsl */`
    uniform float T; uniform vec3 A, B, C, D; varying vec2 q;
    void main(){ float r = length(q), a = atan(q.y, q.x) / 6.2832 + .5, n = vn(vec2(a * 14., r * 3. + T * 3.), vec2(14., 512.));
      float f = 1. - abs(r - .95) / .32 + (n - .5) * .9; if (f < .25) discard; gl_FragColor = vec4(ramp(A, B, C, D, clamp(f * .45, 0., .55)), 1.); }`, o));
  ring.frustumCulled = false; ring.renderOrder = 1; root.add(ring);
  const R = rng(9), V = (...a) => new THREE.Vector3(...a);
  const bits = Array.from({ length: 10 }, (_, i) => { const ph = i / 10, a = R() * 6.28, r = .7 + .3 * R(), s = .07 + .04 * R();
    return t => { const n = (ph + t) % 1; if (n > .8) return null; const k = n / .8; return { p: V(Math.cos(a) * r * (1 - .3 * k), .3 + k * 2.1, Math.sin(a) * r * (1 - .3 * k)), v: V(0, 1, 0), s: s * (1 - k * .55), len: s * 2.6 * (1 - k * .4), heat: .9 - k * .6 }; }; });
  const B = new Bits(root, bits, U, undefined, o);
  return t => { U.T.value = t; B.update(t); };
}

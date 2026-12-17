import { THREE, Bits, layer, rgb, clamp, easeOut, rng } from '8way-pixel-effects';
// Web shot: a web drops onto the target and snaps open into a disc of spokes and rings, holds, then the threads snap apart.
export const info = { title: 'Web shot', place: 'target', cell: 128, frames: 16, fps: 18, loop: false, center: [0, .1, 0], time: i => .02 + i * .042 };
const LAND = .14, HOLD = .48;
export function create(root) {
  const U = { open: { value: 0 }, fade: { value: 0 }, A: rgb(.18, .12, .30), B: rgb(.62, .60, .76), C: rgb(.86, .88, .96), D: rgb(1., 1., 1.) };
  const disc = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4).rotateX(-Math.PI / 2), layer(U, `varying vec2 q; void main(){ q = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, /* glsl */`
    uniform float open, fade; uniform vec3 A, B, C, D; varying vec2 q;
    void main(){ float Rr = 1.5 * open, r = length(q), a = atan(q.y, q.x), n = 8., st = 6.2832 / n;
      float da = mod(a + st * .5, st) - st * .5, w = .062;
      float spoke = r * abs(sin(da));
      float rp = r * cos(da) / cos(st * .5) * (1. + .10 * (1. - abs(da) / (st * .5)));   // straight segments that sag between spokes
      float ring = 9.;
      for (int i = 1; i <= 3; i++) ring = min(ring, abs(rp - Rr * (float(i) / 3.2 + .03)));
      float d = min(spoke, ring); if (r < .14 * open) d = 0.;
      if (d > w || r > Rr + .02 || open < .02) discard;
      float k = vn(vec2(a * 3., r * 4.), vec2(512.));
      if (k < fade * 1.05 - .1 + r * fade * .3) discard;                           // threads snap, rim first
      float h = clamp(.35 + .5 * (1. - d / w) + .25 * (1. - r / 1.5) - fade * .2, 0., 1.);
      gl_FragColor = vec4(ramp(A, B, C, D, h), 1.); }`));
  disc.frustumCulled = false; root.add(disc);
  // Silk wisps thrown outward when it lands
  const R = rng(9), V = (...a) => new THREE.Vector3(...a), bits = Array.from({ length: 10 }, (_, i) => { const a = i / 10 * 6.28 + R() * .4, sp = 2.2 + 1.5 * R(), L = .18 + .14 * R();
    const v = V(Math.cos(a) * sp, .8 + R(), Math.sin(a) * sp);
    return t => { const q = t - LAND * .7, n = q / L; if (q < 0 || n > 1) return null; const p = V(0, .15, 0).addScaledVector(v, (1 - Math.exp(-4 * q)) / 4); return { p, v, s: .045, len: .16 * (1 - n * .5), heat: .8 - n * .4 }; }; });
  const B = new Bits(root, bits, U);
  return t => { const l = easeOut(t / LAND, 2); U.open.value = .15 + .85 * l * (1 + .06 * Math.sin(clamp((t - LAND) / .12) * Math.PI));
    disc.position.y = .9 * (1 - l) + .02; U.fade.value = clamp((t - .40) / .34); B.update(t); };
}

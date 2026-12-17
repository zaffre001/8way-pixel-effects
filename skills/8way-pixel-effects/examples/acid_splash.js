import { THREE, Bits, layer, rgb, clamp, easeOut, rng } from '8way-pixel-effects';
// Acid splash: a crown of acid bursts up from the target and rains down onto a spreading pool that eats dark smoking holes into the ground.
export const info = { title: 'Acid splash', place: 'target', cell: 128, frames: 16, fps: 18, loop: false, center: [0, .6, 0], time: i => .02 + i * .056 };
export function create(root) {
  const U = { A: rgb(.14, .18, .02), B: rgb(.55, .76, .05), C: rgb(.84, .96, .22), D: rgb(1., 1., .72), grow: { value: 0 }, eat: { value: 0 }, fade: { value: 0 } };
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4).rotateX(-Math.PI / 2).translate(0, .01, 0), layer(U, `varying vec2 q; void main(){ q = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, /* glsl */`
    uniform vec3 A, B, C, D; uniform float grow, eat, fade; varying vec2 q;
    void main(){ float n = fbm(q * 1.6 + 4.), f = 1. - length(q) / max(grow * (.7 + .6 * n), .001);
      if (f < 0.) discard;
      float hn = fbm(q * 3.1 + 9.), cut = eat * .62;
      if (hn < cut) { if (f + .25 - fade * 1.15 + (hn - .3) * .8 < 0.) discard; gl_FragColor = vec4(A * .35, 1.); return; }   // eaten through
      if (f + (n - .5) * .5 - fade * 1.5 < 0.) discard;
      float h = hn < cut + .05 ? .97 : f < .12 ? .70 : .30 + .25 * step(.55, n);
      gl_FragColor = vec4(ramp(A, B, C, D, h), 1.); }`));
  pool.renderOrder = 1; root.add(pool);
  const R = rng(31), V = (...a) => new THREE.Vector3(...a), list = [];
  for (let i = 0; i < 16; i++) { const a = R() * 6.283, sp = .8 + 1.3 * R(), v = V(Math.cos(a) * sp, 2.3 + 1.7 * R(), Math.sin(a) * sp), s = .065 + .04 * R(), b = R() * .05, h = .5 + .5 * R();
    list.push(t => { const q = t - b; if (q < 0) return null; const p = V().copy(v).multiplyScalar(q); p.y -= 5 * q * q; if (p.y < 0) return null;
      const vv = V(v.x, v.y - 10 * q, v.z); return { p, v: vv, s, len: s * 1.3 + vv.length() * .03, heat: h }; }); }
  for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + R() * .3, d = V(Math.cos(a), 0, Math.sin(a));             // crown spikes
    list.push(t => { const n = t / .26; if (n > 1) return null; const up = easeOut(n * 2.5, 2); return { p: V(d.x * (.42 + .25 * n), .5 * up + .1, d.z * (.42 + .25 * n)), v: V(d.x * .5, 1, d.z * .5), s: .11 * (1 - n * .5), len: .42 * up * (1 - n * .4) + .02, heat: .85 }; }); }
  list.push(t => { const n = t / .36; if (n > 1) return null; const y = 2.6 * t - 7 * t * t; return { p: V(0, Math.max(.1, y + .3), 0), v: V(0, 1, 0), s: .17 * (1 - n * .5), len: .34 * (1 - n * .6), heat: 1 }; });
  const B = new Bits(root, list, U);
  return t => { U.grow.value = 1.45 * easeOut((t - .05) / .3, 2); U.eat.value = clamp((t - .2) / .4); U.fade.value = clamp((t - .5) / .36); B.update(t); };
}

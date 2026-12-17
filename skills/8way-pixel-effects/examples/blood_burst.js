import { THREE, Bits, layer, rgb, clamp, easeOut, rng } from '8way-pixel-effects';
// Blood burst: a hit throws a cone of thick red drops away from the attacker; they arc down and leave flat stains that break apart.
export const info = { title: 'Blood burst', place: 'target', cell: 128, frames: 16, fps: 20, loop: false, center: [.85, .55, 0], time: i => .02 + i * .034 };
const G = 13;
export function create(root) {
  const R = rng(31), V = (...a) => new THREE.Vector3(...a), RR = (a, b) => a + (b - a) * R();
  const C = { A: rgb(.26, .02, .07), B: rgb(.62, .04, .09), C: rgb(.90, .18, .16), D: rgb(1, .64, .54) };
  const drops = Array.from({ length: 16 }, (_, i) => { const a = RR(-.8, .8), sp = RR(2.2, 4.2), big = R();
    const d = { o: V(.2, RR(.85, 1.2), RR(-.15, .15)), v: V(Math.cos(a) * sp, RR(-.3, 1.6), Math.sin(a) * sp * .9), s: .1 + .12 * big, born: R() * .03, big };
    d.land = (d.v.y + Math.sqrt(d.v.y * d.v.y + 4 * G * d.o.y)) / (2 * G); d.lp = V(d.o.x + d.v.x * d.land, 0, d.o.z + d.v.z * d.land); return d; });
  const pos = (d, q) => V(d.o.x + d.v.x * q, d.o.y + d.v.y * q - G * q * q, d.o.z + d.v.z * q);
  const bits = drops.map(d => t => { const q = t - d.born; if (q < 0 || q > d.land) return null;
    const v = V(d.v.x, d.v.y - 2 * G * q, d.v.z); return { p: pos(d, q), v, s: d.s, len: d.s * 1.6 + v.length() * .045, heat: .35 + .45 * d.big }; });
  const B = new Bits(root, bits, C);
  // Flat stains where the biggest drops land, plus one under the wound
  const big = [...drops].sort((a, b) => b.s - a.s).slice(0, 9);
  const S = { ...C, st: { value: Array.from({ length: 10 }, () => new THREE.Vector4()) }, fade: { value: 0 } };
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(4, 3).rotateX(-Math.PI / 2).translate(1.2, .01, 0), layer(S,
    `varying vec2 q; void main(){ q = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, /* glsl */`
    uniform vec3 A, B, C, D; uniform vec4 st[10]; uniform float fade; varying vec2 q;
    void main(){ float n = fbm(q * 6.), f = -1., h = 0.;
      for (int i = 0; i < 10; i++){ vec2 d = (q - st[i].xy) / vec2(st[i].z * 1.5, st[i].z); float e = 1. - length(d) + (n - .5) * .7; if (e > f){ f = e; h = st[i].w; } }
      f -= fade * (1.2 + (1. - n) * .8); if (st[0].z < .01 && f < 0. || f < .05) discard;
      gl_FragColor = vec4(ramp(A, B, C, D, clamp(.15 + f * .5 + h * .2, 0., .62)), 1.); }`));
  plane.renderOrder = 1; root.add(plane);
  return t => { B.update(t);
    big.forEach((d, i) => { const k = easeOut((t - d.born - d.land) / .08); S.st.value[i].set(d.lp.x, d.lp.z, k > 0 ? (.36 + .3 * d.big) * k : 0.001, d.big); });
    S.st.value[9].set(.35, 0, .62 * easeOut((t - .05) / .2), .3); S.fade.value = .45 * clamp((t - .4) / .14); };
}

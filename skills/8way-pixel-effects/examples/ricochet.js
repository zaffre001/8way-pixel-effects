import { THREE, Bits, layer, rgb, clamp, rng } from '8way-pixel-effects';
// Ricochet: a hot tracer streaks down, strikes the ground with a spark star and bends off at a sharp upward angle, then the line breaks into short dashes.
export const info = { title: 'Ricochet', place: 'target', cell: 64, frames: 8, fps: 20, loop: false, center: [0, .45, 0], time: i => .05 + i * .028 };
export function create(root) {
  const C = { A: rgb(.40, .12, .02), B: rgb(.94, .50, .08), C: rgb(1., .82, .30), D: rgb(1., 1., .86) };
  const R = rng(4), V = (...a) => new THREE.Vector3(...a), RR = (a, b) => a + (b - a) * R();
  const P0 = V(-.6, 1.0, -.55), HIT = V(0, .02, 0), P1 = V(.6, .9, .6), SPD = 11;
  const L0 = P0.distanceTo(HIT), L1 = HIT.distanceTo(P1);
  const at = d => d < L0 ? P0.clone().lerp(HIT, d / L0) : HIT.clone().lerp(P1, Math.min(1, (d - L0) / L1));
  // The line: short thick segments that trail the head along the bent path
  const N = 9, TRAIL = .9, seg = TRAIL / N;
  const line = Array.from({ length: N }, (_, i) => t => {
    const head = t * SPD, d1 = head - i * seg, d0 = d1 - seg * 1.15; if (d0 < 0 && d1 < 0) return null;
    const gone = (t - .16) * 5 - (N - i) / N * .6; if (gone > (i % 2 ? .35 : .7)) return null;   // breaks into dashes from the tail
    const a = at(Math.max(0, d0)), b = at(Math.max(0, d1)); if (a.distanceTo(b) < .02) return null;
    return { p: a.clone().lerp(b, .5), v: b.clone().sub(a), s: .15 * (1 - i / N * .4), len: a.distanceTo(b) * .62 + .03, heat: 1 - i / N * .7 - clamp(gone) * .3 };
  });
  // Spark star at the point of impact, kicked mostly forward and up
  const tHit = L0 / SPD, sp = Array.from({ length: 7 }, (_, i) => { const a = (i / 7 - .5) * 2.6, v = V(Math.cos(a) * RR(1.6, 2.6), RR(1.0, 2.2), Math.sin(a) * RR(1.6, 2.6)), s = RR(.05, .065);
    return t => { const q = t - tHit, n = q / .2; if (q < 0 || n > 1) return null; const p = HIT.clone().addScaledVector(v, q); p.y -= 4 * q * q; return { p, v, s, len: .16 * (1 - n) + .05, heat: .9 - n * .6 }; }; });
  const B = new Bits(root, [...line, ...sp], C);
  // Ground scorch: a flat star painted on the floor
  const U = { ...C, k: { value: 0 } };
  const star = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), layer(U, `varying vec2 q; void main(){ q = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    `uniform vec3 A, B, C, D; uniform float k; varying vec2 q; void main(){ float r = length(q) * 2., a = atan(q.y, q.x), s = .35 + .65 * pow(abs(cos(a * 2.5)), 6.);
      float f = s * (1. - k * .8) - r; if (f < 0. || k >= 1.) discard; gl_FragColor = vec4(ramp(A, B, C, D, clamp(f * 2.2 + .25 - k * .4, 0., 1.)), 1.); }`));
  star.position.copy(HIT); star.renderOrder = 1; star.frustumCulled = false; root.add(star);
  return t => { const q = t - tHit; star.visible = q > 0; star.scale.setScalar(.95); U.k.value = clamp(q / .2); B.update(t); };
}

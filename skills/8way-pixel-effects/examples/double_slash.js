import { THREE, Bits, layer, rgb, clamp, lerp, easeOut, rng } from '8way-pixel-effects';
// Two crossing arcs: the first sweeps down-left on a tilted plane, and as it breaks the second sweeps back across it on the opposite tilt.
export const info = { title: 'Double slash', place: 'caster', cell: 128, frames: 16, fps: 22, loop: false, center: [.35, .95, 0], time: i => .02 + i * .03 };
const rad = Math.PI / 180;
function arc(parent, C, a0, a1, r0, R, seed) {
  const U = { head: { value: 0 }, fade: { value: 0 }, s: { value: seed }, ...C }, NU = 100, NV = 8, p = [], uv = [], ix = [];
  for (let i = 0; i <= NU; i++) for (let j = 0; j <= NV; j++) { const f = i / NU, a = lerp(a0, a1, f) * rad, r = lerp(R, r0, j / NV);
    p.push(Math.cos(a) * r, 0, Math.sin(a) * r); uv.push(f, j / NV); if (i < NU && j < NV) { const q = i * (NV + 1) + j, b = q + NV + 1; ix.push(q, b, q + 1, b, b + 1, q + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
  const m = new THREE.Mesh(g, layer(U, `varying vec2 q; void main(){ q = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, /* glsl */`
    uniform float head, fade, s; uniform vec3 A, B, C, D; varying vec2 q;
    void main(){ float f = q.x, back = head - f; if (back < 0.) discard;
      float k = clamp(f / max(head, .001), 0., 1.), w = mix(.14, 1., pow(k, 1.3)) * mix(1., .55, fade), x = q.y / w;
      float n = vn(vec2(f * 6. + s, q.y * 1.4 + s), vec2(512.));
      float body = 1. - x + (n - .5) * .5 * smoothstep(.2, .8, x) - smoothstep(0., .6, fade * 1.6 - f * .6 - n * .55) * 1.4;
      if (body < 0.) discard;
      float h = clamp(.18 + body * .35 + exp(-back * 4.) * (1. - fade) * .3 + smoothstep(.3, 0., q.y) * .4 - fade * .25, 0., 1.);
      gl_FragColor = vec4(ramp(A, B, C, D, h), 1.); }`));
  m.frustumCulled = false; parent.add(m); return U;
}
export function create(root) {
  const C = { A: rgb(.07, .12, .32), B: rgb(.25, .50, .90), C: rgb(.62, .88, 1.), D: rgb(.97, 1., 1.) };
  const mk = (tilt, a0, a1, seed) => { const gr = new THREE.Group(); gr.position.y = .95; gr.rotation.x = tilt; root.add(gr); return [gr, arc(gr, C, a0, a1, .7, 1.85, seed)]; };
  const [g1, u1] = mk(.55, 115, -105, 0), [g2, u2] = mk(-.55, -115, 105, 7);
  const st = [[0, u1, g1], [.15, u2, g2]], R = rng(3), V = (...a) => new THREE.Vector3(...a);
  // Sparks where the second arc crosses the first
  const bits = Array.from({ length: 8 }, (_, i) => { const a = R() * 6.28, v = V(1.2 + R() * 1.5, Math.cos(a) * 1.6, Math.sin(a) * 1.8), b = .2 + R() * .05, L = .16 + R() * .1;
    return t => { const q = t - b, n = q / L; if (q < 0 || n > 1) return null; return { p: V(1.75, .95, 0).addScaledVector(v, q), v, s: .045, len: .16 * (1 - n * .6), heat: 1 - n * .6 }; }; });
  const Bt = new Bits(root, bits, C);
  return t => { for (const [b, u] of st) { const q = t - b; u.head.value = q < 0 ? 0 : easeOut(q / .12, 2); u.fade.value = clamp((q - .12) / .26); } Bt.update(t); };
}

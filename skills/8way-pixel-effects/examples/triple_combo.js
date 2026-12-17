import { THREE, Bits, layer, rgb, clamp, lerp, easeOut, rng } from '8way-pixel-effects';
// Three arcs in quick succession: a low flat one, a rising diagonal one, then a wide high finisher that is the biggest of the three.
export const info = { title: 'Triple combo', place: 'caster', cell: 128, frames: 16, fps: 20, loop: false, center: [.2, .85, 0], time: i => .02 + i * .04 };
const rad = Math.PI / 180;
function arc(parent, C, a0, a1, r0, R, seed) {
  const U = { head: { value: 0 }, fade: { value: 0 }, s: { value: seed }, ...C }, NU = 100, NV = 8, p = [], uv = [], ix = [];
  for (let i = 0; i <= NU; i++) for (let j = 0; j <= NV; j++) { const f = i / NU, a = lerp(a0, a1, f) * rad, r = lerp(R, r0, j / NV);
    p.push(Math.cos(a) * r, 0, Math.sin(a) * r); uv.push(f, j / NV); if (i < NU && j < NV) { const q = i * (NV + 1) + j, b = q + NV + 1; ix.push(q, b, q + 1, b, b + 1, q + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
  const m = new THREE.Mesh(g, layer(U, `varying vec2 q; void main(){ q = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, /* glsl */`
    uniform float head, fade, s; uniform vec3 A, B, C, D; varying vec2 q;
    void main(){ float f = q.x, back = head - f; if (back < 0.) discard;
      float k = clamp(f / max(head, .001), 0., 1.), w = mix(.16, 1., pow(k, 1.2)) * mix(1., .5, fade), x = q.y / w;
      float n = vn(vec2(f * 5. + s, q.y * 1.3 + s), vec2(512.));
      float body = 1. - x + (n - .5) * .5 * smoothstep(.2, .8, x) - smoothstep(0., .6, fade * 1.6 - f * .6 - n * .55) * 1.4;
      if (body < 0.) discard;
      float h = clamp(.15 + body * .35 + exp(-back * 4.) * (1. - fade) * .35 + smoothstep(.3, 0., q.y) * .4 - fade * .25, 0., 1.);
      gl_FragColor = vec4(ramp(A, B, C, D, h), 1.); }`));
  m.frustumCulled = false; parent.add(m); return U;
}
export function create(root) {
  const C = { A: rgb(.34, .10, .02), B: rgb(.88, .46, .08), C: rgb(1., .80, .30), D: rgb(1., .98, .80) };
  // [start, height, tilt x, tilt z, from, to, inner r, outer r]
  const cuts = [[0, .55, -.25, 0, 100, -90, .6, 1.35], [.14, 1.0, .55, -.15, -110, 95, .62, 1.5], [.30, 1.12, -.3, .12, 125, -125, .72, 1.7]];
  const st = cuts.map(([b, y, tx, tz, a0, a1, r0, R], i) => { const g = new THREE.Group(); g.position.y = y; g.rotation.set(tx, 0, tz); root.add(g); return [b, arc(g, C, a0, a1, r0, R, i * 9)]; });
  const R = rng(8), V = (...a) => new THREE.Vector3(...a);
  const bits = Array.from({ length: 10 }, () => { const a = (R() * 220 - 110) * rad, o = V(Math.cos(a) * 1.7, 1.12, Math.sin(a) * 1.7), v = V(Math.cos(a), .4 + R() * .6, Math.sin(a)).multiplyScalar(1.2 + R() * 1.), b = .32 + R() * .1, L = .15 + R() * .1;
    return t => { const q = t - b, n = q / L; if (q < 0 || n > 1) return null; return { p: o.clone().addScaledVector(v, q), v, s: .05, len: .17 * (1 - n * .6), heat: 1 - n * .6 }; }; });
  const Bt = new Bits(root, bits, C);
  return t => { st.forEach(([b, u], i) => { const q = t - b, sw = i === 2 ? .13 : .1; u.head.value = q < 0 ? 0 : easeOut(q / sw, 2); u.fade.value = clamp((q - sw) / (i === 2 ? .26 : .2)); }); Bt.update(t); };
}

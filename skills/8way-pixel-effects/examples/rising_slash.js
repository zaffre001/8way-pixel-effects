import { THREE, Bits, layer, rgb, clamp, lerp, easeOut, rng } from '8way-pixel-effects';
// An upright crescent sweeps from the ground ahead up to overhead, kicking a puff of dust clods up from where it started.
export const info = { title: 'Rising slash', place: 'caster', cell: 128, frames: 16, fps: 20, loop: false, center: [.45, 1.05, -.15], time: i => .02 + i * .03 };
const rad = Math.PI / 180, A0 = -18, A1 = 150, R = 1.75, R0 = .75, SW = .14;
export function create(root) {
  const U = { head: { value: 0 }, fade: { value: 0 }, A: rgb(.20, .06, .34), B: rgb(.56, .28, .88), C: rgb(.84, .66, 1.), D: rgb(1., .96, 1.) };
  // The crescent lies in the plane of forward and up, leaned sideways so it stays wide from the front and back
  const NU = 100, NV = 8, p = [], uv = [], ix = [];
  for (let i = 0; i <= NU; i++) for (let j = 0; j <= NV; j++) { const f = i / NU, a = lerp(A0, A1, f) * rad, r = lerp(R, R0, j / NV);
    p.push(.25 + Math.cos(a) * r * .82, .45 + Math.sin(a) * r, Math.cos(a) * r * .57 - .75); uv.push(f, j / NV); if (i < NU && j < NV) { const q = i * (NV + 1) + j, b = q + NV + 1; ix.push(q, b, q + 1, b, b + 1, q + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
  const m = new THREE.Mesh(g, layer(U, `varying vec2 q; void main(){ q = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, /* glsl */`
    uniform float head, fade; uniform vec3 A, B, C, D; varying vec2 q;
    void main(){ float f = q.x, back = head - f; if (back < 0.) discard;
      float k = clamp(f / max(head, .001), 0., 1.), w = sin(3.1416 * clamp(k * .85 + .15, 0., 1.)) * mix(1., .5, fade) + .08, x = q.y / w;
      float n = vn(vec2(f * 6., q.y * 1.5), vec2(512.));
      float body = 1. - x + (n - .5) * .45 * smoothstep(.2, .8, x) - smoothstep(0., .6, fade * 1.6 - (1. - f) * .6 - n * .55) * 1.4;
      if (body < 0.) discard;
      float h = clamp(.18 + body * .35 + exp(-back * 4.) * (1. - fade) * .3 + smoothstep(.3, 0., q.y) * .4 - fade * .25, 0., 1.);
      gl_FragColor = vec4(ramp(A, B, C, D, h), 1.); }`));
  m.frustumCulled = false; root.add(m);
  // Dust clods lifted from the ground where the blade starts
  const DU = { A: rgb(.22, .15, .10), B: rgb(.52, .40, .28), C: rgb(.74, .63, .47), D: rgb(.90, .84, .70) };
  const Rn = rng(4), V = (...a) => new THREE.Vector3(...a);
  const bits = Array.from({ length: 11 }, () => { const o = V(1.45 + Rn() * .5, .05, .2 + (Rn() - .5) * .9), v = V((Rn() - .3) * 1.2, 2.2 + Rn() * 1.8, (Rn() - .5) * 1.6), b = .02 + Rn() * .06, L = .3 + Rn() * .2, s = .07 + Rn() * .05;
    return t => { const q = t - b, n = q / L; if (q < 0 || n > 1) return null; const e = (1 - Math.exp(-4 * q)) / 4, pp = o.clone().addScaledVector(v, e); pp.y -= 1.2 * q * q;
      return { p: pp, v: V(1, .3, 0), s: s * (1 - n * .5), len: s * 1.4 * (1 - n * .4), heat: .75 - n * .5 }; }; });
  const B = new Bits(root, bits, DU);
  return t => { U.head.value = easeOut(t / SW, 2); U.fade.value = clamp((t - SW) / .32); B.update(t); };
}

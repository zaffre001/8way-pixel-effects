import { THREE, Bits, layer, rgb, clamp, lerp, easeOut, rng } from '8way-pixel-effects';
// A full ring is drawn around the caster on a tilted plane, then settles flat and wide toward the ground as it breaks apart.
export const info = { title: 'Spin slash', place: 'caster', split: .8, cell: 128, frames: 16, fps: 20, loop: false, center: [0, .8, 0], time: i => .02 + i * .03 };
const SW = .2;
export function create(root) {
  const U = { head: { value: 0 }, fade: { value: 0 }, A: rgb(.04, .22, .16), B: rgb(.16, .66, .44), C: rgb(.58, .95, .70), D: rgb(.95, 1., .90) };
  const ring = new THREE.Group(); root.add(ring);
  const NU = 160, NV = 8, R = 1.72, R0 = .9, p = [], uv = [], ix = [];
  for (let i = 0; i <= NU; i++) for (let j = 0; j <= NV; j++) { const f = i / NU, a = Math.PI - f * Math.PI * 2, r = lerp(R, R0, j / NV);
    p.push(Math.cos(a) * r, 0, Math.sin(a) * r); uv.push(f, j / NV); if (i < NU && j < NV) { const q = i * (NV + 1) + j, b = q + NV + 1; ix.push(q, b, q + 1, b, b + 1, q + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
  const m = new THREE.Mesh(g, layer(U, `varying vec2 q; void main(){ q = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, /* glsl */`
    uniform float head, fade; uniform vec3 A, B, C, D; varying vec2 q;
    void main(){ float f = q.x, back = head - f; if (back < 0.) discard;
      float k = clamp(f / max(head, .001), 0., 1.), w = mix(.2, .9, pow(k, 1.5)) * mix(1., .45, fade), x = q.y / w;
      float n = vn(vec2(f * 8., q.y * 1.5), vec2(512.));
      float body = 1. - x + (n - .5) * .45 * smoothstep(.2, .8, x) - smoothstep(0., .6, fade * 1.6 - f * .5 - n * .6) * 1.4;
      if (body < 0.) discard;
      float h = clamp(.18 + body * .35 + exp(-back * 5.) * (1. - fade) * .3 + smoothstep(.3, 0., q.y) * .4 - fade * .25, 0., 1.);
      gl_FragColor = vec4(ramp(A, B, C, D, h), 1.); }`));
  m.frustumCulled = false; ring.add(m);
  const Rn = rng(12), V = (...a) => new THREE.Vector3(...a);
  const bits = Array.from({ length: 10 }, (_, i) => { const a = i / 10 * 6.28 + Rn() * .4, o = V(Math.cos(a) * 1.7, .5, Math.sin(a) * 1.7), v = V(-Math.sin(a) * 1.5 + Math.cos(a) * .4, .3, Math.cos(a) * 1.5 + Math.sin(a) * .4), b = .2 + Rn() * .08, L = .18 + Rn() * .1;
    return t => { const q = t - b, n = q / L; if (q < 0 || n > 1) return null; return { p: o.clone().addScaledVector(v, q), v, s: .05, len: .18 * (1 - n * .6), heat: .95 - n * .6 }; }; });
  const B = new Bits(root, bits, U);
  return t => { const hd = easeOut(t / SW, 2), fl = easeOut((t - SW) / .3, 2) * (t > SW ? 1 : 0);
    U.head.value = hd; U.fade.value = clamp((t - SW - .05) / .3);
    ring.position.y = lerp(.95, .45, fl); ring.rotation.set(lerp(.32, 0, fl), 0, lerp(-.18, 0, fl)); ring.scale.setScalar(lerp(.92, 1.04, fl)); B.update(t); };
}

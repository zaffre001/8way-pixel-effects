import { THREE, Bits, layer, rgb, clamp, lerp, easeOut, rng } from '8way-pixel-effects';
// A heavy arc chops down from overhead to the ground ahead, then a glowing split line tears open along the ground and closes into pieces.
export const info = { title: 'Falling cleave', place: 'caster', cell: 128, frames: 16, fps: 20, loop: false, center: [1.2, .95, -.1], time: i => .02 + i * .034 };
const rad = Math.PI / 180, A0 = 115, A1 = -12, R = 1.85, R0 = .7, SW = .12;
export function create(root) {
  const U = { head: { value: 0 }, fade: { value: 0 }, A: rgb(.30, .04, .03), B: rgb(.82, .18, .08), C: rgb(1., .56, .18), D: rgb(1., .93, .66) };
  const NU = 100, NV = 8, p = [], uv = [], ix = [];
  for (let i = 0; i <= NU; i++) for (let j = 0; j <= NV; j++) { const f = i / NU, a = lerp(A0, A1, f) * rad, r = lerp(R, R0, j / NV);
    p.push(.2 + Math.cos(a) * r * .82, .35 + Math.sin(a) * r, Math.cos(a) * r * .57 - .92); uv.push(f, j / NV); if (i < NU && j < NV) { const q = i * (NV + 1) + j, b = q + NV + 1; ix.push(q, b, q + 1, b, b + 1, q + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
  const m = new THREE.Mesh(g, layer(U, `varying vec2 q; void main(){ q = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, /* glsl */`
    uniform float head, fade; uniform vec3 A, B, C, D; varying vec2 q;
    void main(){ float f = q.x, back = head - f; if (back < 0.) discard;
      float k = clamp(f / max(head, .001), 0., 1.), w = mix(.15, 1., pow(k, 1.1)) * mix(1., .5, fade), x = q.y / w;
      float n = vn(vec2(f * 6., q.y * 1.5), vec2(512.));
      float body = 1. - x + (n - .5) * .45 * smoothstep(.2, .8, x) - smoothstep(0., .6, fade * 1.7 - f * .6 - n * .55) * 1.4;
      if (body < 0.) discard;
      float h = clamp(.18 + body * .35 + exp(-back * 4.) * (1. - fade) * .3 + smoothstep(.3, 0., q.y) * .4 - fade * .25, 0., 1.);
      gl_FragColor = vec4(ramp(A, B, C, D, h), 1.); }`));
  m.frustumCulled = false; root.add(m);
  // The split line on the ground: a jagged crack that runs forward from the impact
  const G = { ...U, open: { value: 0 }, shut: { value: 0 } };
  const crack = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.3, 1, 1).rotateX(-Math.PI / 2).translate(2.2, .01, 0), layer(G, `varying vec2 q; void main(){ q = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, /* glsl */`
    uniform float open, shut; uniform vec3 A, B, C, D; varying vec2 q;
    void main(){ float x = q.x - 1.42, n = vn(vec2(q.x * 4., 1.), vec2(512.)), zig = (n - .5) * .4;
      float run = open * 1.5 - x, w = .38 * smoothstep(0., .25, run) * (1. - x / 2.2);
      float d = abs(q.y - zig) - w - (vn(vec2(q.x * 6., 5.), vec2(512.)) - .5) * .06;
      if (x < 0. || d > 0. || run < 0. || w < .1) discard;
      if (vn(vec2(q.x * 3.5, 9.), vec2(512.)) < shut * 1.2 - .1) discard;
      gl_FragColor = vec4(ramp(A, B, C, D, clamp(.5 + smoothstep(0., -.05, d) * .4 - shut * .35, 0., 1.)), 1.); }`));
  crack.frustumCulled = false; crack.renderOrder = 1; root.add(crack);
  const Rn = rng(6), V = (...a) => new THREE.Vector3(...a);
  const bits = Array.from({ length: 5 }, () => { const o = V(1.45 + Rn() * 1.2, .05, (Rn() - .5) * .3), v = V(Rn() * .8, 1.8 + Rn() * 1.6, (Rn() - .5) * 2.), b = SW + (o.x - 1.42) * .08, L = .25 + Rn() * .15, s = .1 + Rn() * .04;
    return t => { const q = t - b, n = q / L; if (q < 0 || n > 1) return null; const pp = o.clone().addScaledVector(v, q); pp.y -= 5 * q * q; return { p: pp, v, s, len: s * 2, heat: .9 - n * .6 }; }; });
  const B = new Bits(root, bits, U);
  return t => { U.head.value = easeOut(t / SW, 2); U.fade.value = clamp((t - SW) / .32); G.open.value = clamp((t - SW) / .14); G.shut.value = clamp((t - .34) / .24); B.update(t); };
}

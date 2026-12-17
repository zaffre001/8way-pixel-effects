import { THREE, Bits, layer, rgb, clamp, easeOut, rng } from '8way-pixel-effects';
// Landing dust: a low curling wave of dust rolls outward from the feet and tears into lumps, while small pebbles hop out ahead of it.
export const info = { title: 'Landing dust', place: 'caster', cell: 128, frames: 16, fps: 20, loop: false, center: [0, .2, 0], time: i => .02 + i * .036 };
export function create(root) {
  const R = rng(29), RR = (a, b) => a + (b - a) * R(), V = (...a) => new THREE.Vector3(...a);
  const C = { A: rgb(.26, .19, .16), B: rgb(.60, .50, .40), C: rgb(.82, .74, .60), D: rgb(.97, .93, .84) };
  const prof = [[0, 0], [.1, .16], [.22, .3], [.36, .34], [.48, .26], [.5, .14], [.42, .05], [.3, .02]].map(([x, y]) => new THREE.Vector2(x + .02, y));
  const U = { ...C, grow: { value: 0 }, hgt: { value: 1 }, fade: { value: 0 } };
  const wave = new THREE.Mesh(new THREE.LatheGeometry(prof, 64), layer(U, /* glsl */`
    uniform float grow, hgt; varying vec3 v; varying vec2 q;
    void main(){ q = uv; vec3 p = position; float r = length(p.xz); vec2 d = p.xz / max(r, .001);
      float lump = .8 + .2 * sin(uv.x * 62.83) + .15 * sin(uv.x * 113.1 + 1.); p.xz = d * (r * (.8 + .5 * hgt) + grow); p.y *= hgt * lump;
      vec4 m = modelViewMatrix * vec4(p, 1.); v = m.xyz; gl_Position = projectionMatrix * m; }`, /* glsl */`
    uniform vec3 A, B, C, D; uniform float fade; varying vec3 v; varying vec2 q;
    void main(){ float n = vn(vec2(q.x * 18., q.y * 3.), vec2(18., 512.)); if (n < fade * 1.15 - .1) discard;
      vec3 nn = normalize(cross(dFdx(v), dFdy(v))); if (nn.z < 0.) nn = -nn; float l = dot(nn, normalize(vec3(-.55, .62, .5)));
      float h = (gl_FrontFacing ? (l < .2 ? .32 : l < .5 ? .58 : .86) : .12) + (q.y > .4 && q.y < .7 ? .08 : 0.);
      gl_FragColor = vec4(ramp(A, B, C, D, clamp(h, 0., 1.)), 1.); }`, { depthWrite: true }));
  wave.frustumCulled = false; root.add(wave);
  const P = { A: rgb(.14, .12, .12), B: rgb(.36, .32, .30), C: rgb(.56, .52, .48), D: rgb(.74, .70, .64) };
  const peb = Array.from({ length: 12 }, (_, i) => { const a = i / 12 * Math.PI * 2 + RR(-.2, .2), sp = RR(2.4, 3.6), up = RR(1.6, 2.4), s = RR(.05, .075), b = RR(0, .05);
    return t => { const q = t - b; if (q < 0 || q > .5) return null; let y = .05 + up * q - 8 * q * q; const r = .3 + sp * (1 - Math.exp(-2.5 * q)) / 2.5 * 1.3;
      if (y < .03) y = .03; return { p: V(Math.cos(a) * r, y, Math.sin(a) * r), v: V(Math.cos(a), up - 16 * q, Math.sin(a)), s, len: s * 1.6, heat: .3 + .6 * (i % 3) / 2 }; }; });
  const B = new Bits(root, peb, P);
  return t => { const g = easeOut(t / .4, 2.5); U.grow.value = .15 + 1.0 * g; U.hgt.value = clamp(t / .06) * (1 - .45 * clamp((t - .2) / .4)); U.fade.value = clamp((t - .26) / .34); B.update(t); };
}

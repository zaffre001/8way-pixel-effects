import { THREE, Bits, layer, rgb, clamp, easeOut } from '8way-pixel-effects';
// A single thin straight cut flashes across the front in two frames, snaps apart into short pieces, and leaves a small star glint at its far end.
export const info = { title: 'Quick cut', place: 'caster', cell: 64, frames: 8, fps: 20, loop: false, center: [.42, .8, 0], time: i => .015 + i * .03 };
const P0 = new THREE.Vector3(-.15, 1.25, -.56), P1 = new THREE.Vector3(1.0, .45, .56), W = .11, DRAW = .08, LIFE = .2;
export function create(root) {
  const U = { head: { value: 0 }, fade: { value: 0 }, A: rgb(.10, .16, .30), B: rgb(.62, .78, .92), C: rgb(.88, .96, 1.), D: rgb(1., 1., .94) };
  const dir = P1.clone().sub(P0), up = new THREE.Vector3(0, 1, 0), w1 = dir.clone().cross(up).normalize(), w2 = dir.clone().cross(w1).normalize();
  // Two crossed strips along the cut, so it never turns edge-on
  const p = [], uv = [], ix = [], N = 40; let base = 0;
  for (const w of [w1, w2]) { for (let i = 0; i <= N; i++) for (const s of [-1, 1]) { const u = i / N, q = P0.clone().addScaledVector(dir, u).addScaledVector(w, s * W); p.push(q.x, q.y, q.z); uv.push(u, s); }
    for (let i = 0; i < N; i++) { const a = base + i * 2; ix.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } base += (N + 1) * 2; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
  const m = new THREE.Mesh(g, layer(U, `varying vec2 q; void main(){ q = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, /* glsl */`
    uniform float head, fade; uniform vec3 A, B, C, D; varying vec2 q;
    void main(){ float u = q.x; if (u > head) discard;
      float n = vn(vec2(u * 6.5, 2.), vec2(512.));
      float w = pow(sin(3.1416 * u), .5) * (1. - fade * .45), x = abs(q.y) / max(w, .001);
      float body = 1. - x - smoothstep(0., .5, fade * 1.5 - n * .9) * 2.;
      if (body < 0. || w < .3) discard;
      float h = clamp(.3 + (1. - x) * .45 + smoothstep(.2, 0., head - u) * .3 * (1. - fade) - fade * .3, 0., 1.);
      gl_FragColor = vec4(ramp(A, B, C, D, h), 1.); }`));
  m.frustumCulled = false; root.add(m);
  // Glint: four short spikes crossing at the end point
  const V = (...a) => new THREE.Vector3(...a), dirs = [V(1, 0, 0), V(0, 1, 0), V(0, 0, 1), V(.7, .7, 0)];
  const B = new Bits(root, dirs.map((d, i) => t => { const q = t - DRAW, n = q / (.25 - DRAW); if (q < 0 || n > 1) return null;
    return { p: P1.clone(), v: d, s: .06, len: (i < 3 ? .36 : .2) * (.25 + Math.sin(Math.PI * Math.min(1, n * 1.6)) * .75) * (1 - n * .6), heat: 1 - n * .6 }; }), U);
  return t => { U.head.value = easeOut(t / DRAW, 2); U.fade.value = clamp((t - DRAW) / (LIFE - DRAW)); B.update(t); };
}

import { THREE, Bits, layer, rgb, rng } from '8way-pixel-effects';
// Tornado: separate wind bands spin around a funnel that widens upward, with debris riding the spiral. Loops seamlessly.
export const info = { title: 'Tornado', place: 'target', cell: 128, frames: 16, fps: 16, loop: true, center: [0, 1.15, 0], time: i => i / 16 };
const NB = 6, TAU = Math.PI * 2;
export function create(root) {
  const R = rng(7), V = (...a) => new THREE.Vector3(...a);
  const C = { A: rgb(.16, .20, .32), B: rgb(.50, .60, .72), C: rgb(.80, .88, .94), D: rgb(.98, 1., 1.) };
  const mat = layer(C, `varying vec2 q; varying float f; void main(){ q = uv; vec4 m = modelViewMatrix * vec4(position, 1.); f = normalize(mat3(modelViewMatrix) * normal).z; gl_Position = projectionMatrix * m; }`, /* glsl */`
    uniform vec3 A, B, C, D; varying vec2 q; varying float f;
    void main(){ float w = smoothstep(0., .45, q.x); if (abs(q.y - .5) * 2. > w) discard;
      float h = gl_FrontFacing ? .45 + q.x * .45 + (q.y > .62 ? .12 : 0.) : .12 + q.x * .2;
      gl_FragColor = vec4(ramp(A, B, C, D, clamp(h, 0., 1.)), 1.); }`, { depthWrite: true, depthTest: true });
  const bands = [];
  for (let k = 0; k < NB; k++) { const y = .1 + k * .4, r0 = .28 + y * .5, r1 = .28 + (y + .24) * .5, arc = TAU * (.55 + .2 * R());
    const g = new THREE.CylinderGeometry(r1, r0, .24, 48, 1, true, 0, arc); const m = new THREE.Mesh(g, mat); m.frustumCulled = false; root.add(m);
    bands.push({ m, y: y + .12, ph: R() * TAU, spd: k < 3 ? 2 : 1, wob: k * .9 }); }
  const D = { A: rgb(.18, .12, .08), B: rgb(.44, .32, .20), C: rgb(.66, .54, .38), D: rgb(.85, .78, .62) };
  const deb = Array.from({ length: 11 }, (_, i) => { const ph = i / 11, a0 = R() * TAU, s = .05 + .03 * R(), spin = 2 + (i % 2);
    return t => { const n = (ph + t) % 1; if (n < .06 || n > .94) return null; const y = .15 + n * 2.2, r = .4 + y * .5 + .12, a = a0 + TAU * spin * t + n * 5;
      return { p: V(Math.cos(a) * r, y, Math.sin(a) * r), v: V(-Math.sin(a), .25, Math.cos(a)), s, len: s * 1.8, heat: .3 + .6 * ((i * 7) % 5) / 5 }; }; });
  const B = new Bits(root, deb, D);
  return t => { bands.forEach(b => { b.m.rotation.y = b.ph - TAU * b.spd * t; b.m.position.set(.1 * Math.sin(TAU * t + b.wob), b.y + .03 * Math.sin(TAU * 2 * t + b.wob), .1 * Math.cos(TAU * t + b.wob)); }); B.update(t); };
}

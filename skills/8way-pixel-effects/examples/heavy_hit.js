import { THREE, Bits, layer, rgb, clamp, easeOut, rng } from '8way-pixel-effects';
// Heavy hit: a large uneven star bursts, a thick shock ring rolls outward and tears apart, and chunks fly off.
export const info = { title: 'Heavy hit', place: 'target', cell: 128, frames: 8, fps: 18, loop: false, center: [0, 1.0, 0], time: i => .015 + i * .05 };
export function create(root) {
  const R = rng(7), V = (...a) => new THREE.Vector3(...a), RR = (a, b) => a + (b - a) * R();
  const U = { A: rgb(.30, .04, .02), B: rgb(.86, .22, .06), C: rgb(1., .62, .18), D: rgb(1., .96, .78), fade: { value: 0 }, r: { value: 0 } };
  const g = new THREE.Group(); g.position.y = 1.0; root.add(g);
  // Uneven star: seven diamonds of different lengths radiating from the centre
  const spikes = Array.from({ length: 7 }, (_, i) => { const a = i / 7 * 6.28 + RR(-.3, .3), d = V(RR(-.5, .3), Math.sin(a), Math.cos(a)).normalize(), L = i % 2 ? RR(.55, .8) : RR(1.0, 1.35);
    return t => { const k = easeOut(t / .05, 2), br = clamp((t - .08) / .16); if (br >= 1) return null;
      const len = L * k * (1 - br * .6) * .5; return { p: d.clone().multiplyScalar(len + br * .5), v: d, s: (.17 + L * .06) * (1 - br * .5), len, heat: 1 - br * .6 }; }; });
  const core = t => t > .1 ? null : { p: V(0, 0, 0), v: V(0, 1, 0), s: .42 * (1 - t / .13), len: .42 * (1 - t / .13), heat: 1 };
  // Chunks with gravity
  const chunks = Array.from({ length: 8 }, (_, i) => { const a = i / 8 * 6.28 + RR(-.3, .3), v = V(RR(-.6, .6), Math.sin(a) * RR(2.2, 3.2) + .8, Math.cos(a) * RR(2.2, 3.2)), s = RR(.08, .12);
    return t => { const q = t - .04, n = q / .34; if (q < 0 || n > 1) return null; const p = v.clone().multiplyScalar(q * .9); p.y -= 4.5 * q * q; return { p, v: V(v.x, v.y - 9 * q, v.z), s: s * (1 - n * .3), len: s * 1.4, heat: .8 - n * .5 }; }; });
  const B = new Bits(g, [...spikes, core, ...chunks], U);
  // Thick shock ring, nearly flat and slightly tilted so it reads as a ring from every side
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1, .16, 8, 48), layer(U, `varying vec2 q; void main(){ q = vec2(atan(position.y, position.x), 0.); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, `
    uniform vec3 A, B, C, D; uniform float fade; varying vec2 q;
    void main(){ float n = vn(vec2(q.x * 2.6 + 10., 0.), vec2(512.)); if (n < fade * 1.1 - .05) discard;
      gl_FragColor = vec4(ramp(A, B, C, D, clamp(.85 - fade * .7 + (n - .5) * .4, 0., 1.)), 1.); }`));
  ring.rotation.x = -Math.PI / 2 + .45; ring.renderOrder = 4; g.add(ring);
  return t => { const k = easeOut(clamp((t - .02) / .22), 2.5); ring.scale.setScalar(.35 + k * 1.05); ring.scale.z = .35 + k * 1.05; ring.visible = t > .02 && t < .36;
     U.fade.value = clamp((t - .14) / .22); B.update(t); };
}

import { THREE, Bits, layer, rgb, clamp, easeOut, rng } from '8way-pixel-effects';
// Claw swipe: three parallel curved gashes rake diagonally down in quick succession, then crack apart and shrink.
export const info = { title: 'Claw swipe', place: 'caster', cell: 128, frames: 8, fps: 20, loop: false, center: [.8, .8, -.15], time: i => .03 + i * .045 };
export function create(root0) {
  const root = new THREE.Group(); root.rotation.y = -.45; root.scale.setScalar(.72); root0.add(root);   // turned off-axis so no row sees the plane edge-on
  const C = { A: rgb(.26, .02, .07), B: rgb(.80, .10, .14), C: rgb(1., .52, .34), D: rgb(1., .94, .84) };
  const n0 = [.64, .77], T = [-n0[1], n0[0]];   // a plane tilted about 50 degrees back so it reads from the side as well as the front
  const mats = [-1, 0, 1].map(k => {
    const U = { ...C, head: { value: 0 }, fade: { value: 0 } }, p = [], uv = [], ix = [], NU = 60, NV = 6, W = k ? .3 : .35;
    for (let i = 0; i <= NU; i++) for (let j = 0; j <= NV; j++) {
      const u = i / NU, w = W * Math.sin(Math.PI * u) ** .55, s0 = (j / NV - .5) * 2 * w, bow = Math.sin(Math.PI * u) * .45;
      const a = -1.35 + 2.7 * u + k * .62 * .7 + s0 * .7 - bow * .7, b = 1.2 - 2.4 * u + k * .62 * .7 + s0 * .7 - bow * .7;
      p.push(1.15 + b * T[0] + .12 * a * a, .95 + b * T[1], a); uv.push(u, j / NV);
      if (i < NU && j < NV) { const q = i * (NV + 1) + j, b = q + NV + 1; ix.push(q, b, q + 1, b, b + 1, q + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
    root.add(new THREE.Mesh(g, layer(U, `varying vec2 q; void main(){ q = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, /* glsl */`
      uniform float head, fade; uniform vec3 A, B, C, D; varying vec2 q;
      void main(){ float u = q.x, x = abs(q.y - .5) * 2.; if (u > head) discard;
        float n = fbm(vec2(u * 6. + ${k + 2}., x * 1.5));
        if (abs(fract(u * 4. + (n - .5) * .6) - .5) > .5 - fade * .2 || x > 1. - fade * .6) discard;
        float h = clamp(.28 + (1. - x) * .5 + exp(-(head - u) * 7.) * .35 * (1. - fade) + (n - .5) * .3 - fade * .3, 0., 1.);
        gl_FragColor = vec4(ramp(A, B, C, D, h), 1.); }`)));
    return { U, delay: (k + 1) * .03 }; });
  const R = rng(3), V = (x, y, z) => new THREE.Vector3(x, y, z);
  const bits = Array.from({ length: 5 }, (_, i) => { const o = V(1.0 + R() * .4, .3 + R() * 1.4, (R() - .5) * 1.6), v = V(.8 + R(), -.6 - R(), (R() - .5) * 1.5), born = .04 + R() * .08;
    return t => { const q = t - born, n = q / .22; if (q < 0 || n > 1) return null; return { p: o.clone().addScaledVector(v, q), v, s: .09 * (1 - n * .5), len: .14, heat: .9 - n * .6 }; }; });
  const Bt = new Bits(root, bits, C);
  return t => { mats.forEach(m => { m.U.head.value = easeOut((t - m.delay) / .09, 2) * 1.001; m.U.fade.value = clamp((t - .15 - m.delay) / .26); }); Bt.update(t); };
}

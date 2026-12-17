import { THREE, Bits, layer, rgb, clamp, easeOut, rng } from '8way-pixel-effects';
// Holy smite: a wide stepped beam drops from the sky, stamps a square halo on the floor, then narrows and breaks apart.
export const info = { title: 'Holy smite', place: 'target', cell: 128, frames: 16, fps: 18, loop: false, center: [0, 1.15, 0], time: i => .02 + i * .05 };
const H = 3.01;
export function create(root) {
  const C = { A: rgb(.36, .17, .03), B: rgb(.86, .58, .12), C: rgb(1., .88, .42), D: rgb(1., 1., .88) };
  const U = { ...C, T: { value: 0 }, bot: { value: H }, fade: { value: 0 } }, beam = new THREE.Group(); root.add(beam);
  [[1.3, .3], [.92, .6], [.56, .93]].forEach(([w, tier]) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, H, w).translate(0, H / 2, 0), layer({ ...U, tier: { value: tier } }, `varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, `
      uniform vec3 A, B, C, D; uniform float T, bot, fade, tier; varying vec3 p;
      void main(){ float n = fbm(vec2((p.x + p.z) * 2.2, p.y * 1.7 - T * 9.));
        if (p.y < bot || p.y > ${H} - .7 * n - .05 || n < fade * 1.25 - .15 + tier * .1 * fade) discard;
        float h = tier + (n - .5) * .22 + smoothstep(.3, 0., p.y - bot) * .3 * (1. - fade);
        gl_FragColor = vec4(ramp(A, B, C, D, clamp(h, 0., 1.)), 1.); }`, { blendEquation: THREE.MaxEquation, depthTest: false }));
    m.frustumCulled = false; m.renderOrder = 4; beam.add(m); });
  const G = { ...C, e: { value: 0 }, fade: { value: 0 } };
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6).rotateX(-Math.PI / 2).translate(0, .01, 0), layer(G, `varying vec2 q; void main(){ q = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, `
    uniform vec3 A, B, C, D; uniform float e, fade; varying vec2 q;
    void main(){ float d = max(abs(q.x), abs(q.y)), n = fbm(q * 3. + 9.), h = -1.;
      if (abs(d - 1.12 * e) < .09) h = .55; if (abs(d - .7 * e) < .07) h = .8; if (d < .45 * e) h = .2 + n * .25;
      if (h < 0. || e < .05 || n < fade * 1.2 - .1) discard; gl_FragColor = vec4(ramp(A, B, C, D, h), 1.); }`));
  halo.renderOrder = 1; halo.frustumCulled = false; root.add(halo);
  const R = rng(4), V = (...a) => new THREE.Vector3(...a);
  const bits = Array.from({ length: 12 }, (_, i) => { const a = i / 12 * 6.28 + R() * .4, v = V(Math.cos(a) * (1.4 + R()), 1.8 + 1.4 * R(), Math.sin(a) * (1.4 + R())), L = .3 + .2 * R();
    return t => { const q = t - .1, n = q / L; if (q < 0 || n > 1) return null; const p = V(0, .1, 0).addScaledVector(v, q); p.y -= 5 * q * q; return { p, v: V(v.x, v.y - 10 * q, v.z), s: .08 * (1 - n * .5), len: .16, heat: 1 - n * .5 }; }; });
  const B = new Bits(root, bits, C);
  return t => { U.T.value = t; U.bot.value = H * (1 - easeOut(t / .1, 2)); const nar = 1 - .65 * clamp((t - .42) / .3);
    beam.scale.set(nar, 1, nar); U.fade.value = clamp((t - .46) / .36);
    G.e.value = easeOut((t - .07) / .2); G.fade.value = clamp((t - .46) / .36); B.update(t); };
}

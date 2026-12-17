import { THREE, Bits, layer, rgb, clamp, easeOut, rng } from '8way-pixel-effects';
// Block spark: a thin curved guard line flashes where the blow is stopped, a white star marks the contact point and a wide fan of sparks flies back at the attacker.
export const info = { title: 'Block spark', place: 'target', cell: 64, frames: 8, fps: 20, loop: false, center: [-.4, 1.05, 0], time: i => .01 + i * .036 };
export function create(root) {
  const R = rng(41), V = (...a) => new THREE.Vector3(...a), RR = (a, b) => a + (b - a) * R();
  const G = { A: rgb(.10, .22, .42), B: rgb(.45, .78, 1.), C: rgb(.80, .95, 1.), D: rgb(1., 1., 1.), grow: { value: 0 }, fade: { value: 0 } };
  const S = { A: rgb(.46, .16, .02), B: rgb(1., .56, .10), C: rgb(1., .86, .36), D: rgb(1., 1., .88) };
  const g = new THREE.Group(); g.position.y = 1.0; root.add(g);
  // Guard line: a crescent bulging toward the attacker (-X), its plane tipped back so it curves in every view
  const O = V(.5, 0, 0), dA = V(-1, .22, 0).normalize(), dB = V(0, 0, 1), RAD = .66;
  const curve = new THREE.CatmullRomCurve3(Array.from({ length: 13 }, (_, i) => { const a = (i / 12 - .5) * 2.6; return O.clone().addScaledVector(dA, Math.cos(a) * RAD).addScaledVector(dB, Math.sin(a) * RAD); }));
  const arc = new THREE.Mesh(new THREE.TubeGeometry(curve, 48, .05, 5), layer(G, `varying vec2 q; void main(){ q = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, `
    uniform vec3 A, B, C, D; uniform float grow, fade; varying vec2 q;
    void main(){ float d = abs(q.x - .5) * 2.; if (d > grow) discard;
      if (vn(vec2(q.x * 9., 0.), vec2(512.)) < fade * 1.3 - .15 + d * fade) discard;
      gl_FragColor = vec4(ramp(A, B, C, D, clamp(1. - d * .7 - fade * .5, 0., 1.)), 1.); }`, { depthTest: false }));
  arc.renderOrder = 1; g.add(arc);
  // Contact point and a wide tilted fan of sparks of different lengths
  const P = O.clone().addScaledVector(dA, RAD), N = 8;
  const sparks = Array.from({ length: N }, (_, i) => { const a = (i / (N - 1) - .5) * 2.6 + RR(-.08, .08);
    const v = V(-Math.cos(a), .3 + RR(-.3, .3), Math.sin(a) * 1.1).normalize().multiplyScalar(RR(3, 5)), L = RR(.2, .5), s = RR(.055, .075), b = RR(0, .03);
    return t => { const q = t - b, n = q / .25; if (q < 0 || n > 1) return null; const e = (1 - Math.exp(-5 * q)) / 5, p = P.clone().addScaledVector(v, e); p.y -= 2 * q * q;
      return { p, v: V(v.x, v.y - 4 * q, v.z), s: s * (1 - n * .3), len: L * (1 - n * .7) + .04, heat: 1 - n * .6 }; }; });
  // White star: three crossed spikes so it stays a star from every side
  const star = [V(0, 1, 0), V(0, 0, 1), V(.6, 0, .8)].map((d, i) => t => t > .12 ? null : { p: P, v: d, s: .07 * (1 - t / .14), len: (i < 2 ? .32 : .2) * (1 - t / .14), heat: 1 });
  const Bt = new Bits(g, [...sparks, ...star], S, undefined, { depthTest: false });
  return t => { G.grow.value = easeOut(t / .05); G.fade.value = clamp((t - .07) / .16); arc.visible = t < .25; Bt.update(t); };
}

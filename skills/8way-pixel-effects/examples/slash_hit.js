import { THREE, Bits, layer, rgb, clamp, easeOut, rng } from '8way-pixel-effects';
// Slash hit: a lens-shaped red gash opens diagonally across the target, stylised drops spray along the cut, and the gash splits apart.
export const info = { title: 'Slash hit', place: 'target', cell: 64, frames: 8, fps: 20, loop: false, center: [0, 1.0, 0], time: i => .01 + i * .03 };
export function create(root) {
  const R = rng(17), V = (...a) => new THREE.Vector3(...a), RR = (a, b) => a + (b - a) * R();
  const U = { A: rgb(.24, .01, .06), B: rgb(.72, .05, .10), C: rgb(1., .34, .30), D: rgb(1., .90, .84), open: { value: 0 }, fade: { value: 0 } };
  const g = new THREE.Group(); g.position.y = 1.0; root.add(g);
  // The cut runs from upper right to lower left, leaning toward the viewer side so it does not go edge-on
  const cut = V(.3, -.9, -.3).normalize(), side = V(.7, .25, .2).normalize();
  const gash = new THREE.Group(); gash.quaternion.setFromUnitVectors(V(1, 0, 0), cut); g.add(gash);
  // Lens: a flattened thick disc pointed at both ends, cut into pieces by noise as it fades
  const lens = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12), layer(U, `varying vec3 q; varying float e; void main(){ q = position; e = normalize((modelViewMatrix * vec4(normal, 0.)).xyz).z; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, `
    uniform vec3 A, B, C, D; uniform float open, fade; varying vec3 q; varying float e;
    void main(){ float x = q.x * .5 + .5; if (abs(q.x) > open) discard; float n = vn(vec2(q.x * 3.5 + 2., 0.), vec2(512.)); if (n < fade * 1.2 - .1) discard;
      float core = 1. - abs(q.y); gl_FragColor = vec4(ramp(A, B, C, D, clamp(core * .7 + .25 * e + .2 - fade * .4, 0., 1.)), 1.); }`, { side: THREE.FrontSide }));
  lens.scale.set(1.0, .24, .24); gash.add(lens);
  // Drops thrown along the cut direction, both ways, slightly outward
  const drops = Array.from({ length: 9 }, (_, i) => { const dir = i % 2 ? 1 : -1, o = cut.clone().multiplyScalar(dir * RR(.1, .45)), v = cut.clone().multiplyScalar(dir * RR(1.0, 1.5)).addScaledVector(side, RR(-.6, .9)), s = RR(.09, .12), b = RR(.02, .07);
    return t => { const q = t - b, n = q / .26; if (q < 0 || n > 1) return null; const p = o.clone().addScaledVector(v, q); p.y -= 3 * q * q; return { p, v: V(v.x, v.y - 6 * q, v.z), s: s * (1 - n * .4), len: s * (2.4 - n), heat: .75 - n * .4 }; }; });
  const B = new Bits(g, drops, U);
  return t => { U.open.value = easeOut(t / .06, 2); U.fade.value = clamp((t - .1) / .2); lens.scale.y = lens.scale.z = .25 * (1 - U.fade.value * .3); B.update(t); };
}

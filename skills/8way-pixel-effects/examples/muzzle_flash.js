import { THREE, Bits, rgb, rng } from '8way-pixel-effects';
// Muzzle flash: a star of hot spikes and two side vents burst from the barrel, snap apart within five frames and leave chunky smoke puffs.
export const info = { title: 'Muzzle flash', place: 'projectile', cell: 64, frames: 8, fps: 20, loop: false, center: [.7, .15, 0], time: i => .005 + i * .04 };
const LIFE = .19;
export function create(root) {
  const V = (...a) => new THREE.Vector3(...a), R = rng(7);
  root.scale.setScalar(1.25);
  const F = { A: rgb(.50, .12, .02), B: rgb(.98, .46, .07), C: rgb(1., .80, .26), D: rgb(1., 1., .86) };
  const rays = [[V(1, 0, 0), .66, .17, 1]];
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4; rays.push([V(.75, Math.sin(a) * .75, Math.cos(a) * .75).normalize(), .36, .11, .78]); }
  for (const s of [-1, 1]) rays.push([V(.12, .1, s).normalize(), .34, .11, .7], [V(.12, s, 0).normalize(), .24, .09, .6]);
  const list = [t => { const n = t / LIFE; if (n > .8) return null; return { p: V(.08, 0, 0), v: V(1, 0, 0), s: .2 * (1 - n * .7), len: .26 * (1 - n * .6), heat: 1 - n * .4 }; }];
  rays.forEach(([d, L, w, h]) => {
    const fl = .9 + .2 * R();
    list.push(t => { const n = t / LIFE; if (n > .62) return null; const l = L * fl * (n < .2 ? 1 : 1 - (n - .2) * 1.2); return { p: d.clone().multiplyScalar(l), v: d, s: w * (1 - n * .5), len: l, heat: h * (1 - n * .5) }; });
    list.push(t => { const n = t / LIFE; if (n < .5 || n > 1) return null; return { p: d.clone().multiplyScalar(L * fl * (1.5 + n * .5)), v: d, s: w * .8 * (1.3 - n), len: L * .45 * (1.3 - n), heat: h * (.8 - n * .4) }; });
  });
  const B = new Bits(root, list, F, undefined, { blendEquation: THREE.MaxEquation, depthTest: false });
  const S = { A: rgb(.17, .14, .15), B: rgb(.38, .34, .34), C: rgb(.56, .52, .50), D: rgb(.74, .71, .67) };
  const smoke = Array.from({ length: 5 }, (_, i) => { const o = V(.15 + i * .2, (R() - .5) * .2, (R() - .5) * .3), up = .5 + R() * .4, s = .15 - i * .012;
    return t => { const q = t - LIFE * .55 - i * .012, n = q / .17; if (q < 0 || n > 1) return null; return { p: o.clone().add(V(q * .8, q * up * 2, 0)), v: V(1, .3, 0), s: s * (1 - n * .55), len: s * 1.3 * (1 - n * .5), heat: .7 - n * .5 }; }; });
  const Sm = new Bits(root, smoke, S, new THREE.IcosahedronGeometry(1, 1));
  return t => { B.update(t); Sm.update(t); };
}

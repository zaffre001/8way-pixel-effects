import { THREE, Bits, layer, rgb, clamp, easeOut, rng } from '8way-pixel-effects';
// Bone crunch: jagged crack lines shoot out from one point while white splinters burst off it, then the cracks snap into short pieces.
export const info = { title: 'Bone crunch', place: 'target', cell: 64, frames: 8, fps: 18, loop: false, center: [0, 1.05, 0], time: i => .01 + i * .03 };
export function create(root) {
  const C = { A: rgb(.30, .06, .08), B: rgb(.78, .70, .58), C: rgb(.94, .90, .80), D: rgb(1., 1., .97) };
  const R = rng(17), V = (...a) => new THREE.Vector3(...a), RR = (a, b) => a + (b - a) * R(), O = V(-.15, 1.05, 0), list = [];
  // Crack lines: 6 jagged two-bend lines in 3D, drawn as fat dark-edged bars
  for (let i = 0; i < 4; i++) { const a = i / 4 * 6.28 + RR(-.3, .3), d = V(RR(-.6, .5), Math.sin(a), Math.cos(a)).normalize(), side = V(RR(-1, 1), RR(-1, 1), RR(-1, 1)).cross(d).normalize();
    const pts = [O.clone(), O.clone().addScaledVector(d, .3).addScaledVector(side, .09), O.clone().addScaledVector(d, .55).addScaledVector(side, -.06), O.clone().addScaledVector(d, .7).addScaledVector(side, .07)];
    for (let j = 0; j < 3; j++) { const a0 = pts[j], a1 = pts[j + 1], dv = a1.clone().sub(a0), L = dv.length();
      list.push(t => { const grow = easeOut(t / .08) * 3 - j; if (grow <= 0) return null; const k = Math.min(1, grow), brk = (t - .14 - (2 - j) * .03) / .2; if (brk > 1) return null;
        const sh = brk > 0 ? 1 - brk * .5 : 1, p = a0.clone().addScaledVector(dv, k * .5).addScaledVector(dv.clone().normalize(), brk > 0 ? brk * .25 : 0);
        return { p, v: dv, s: .07 * sh, len: L * k * .5 * sh + .02, heat: brk > 0 ? .1 : .02 + (1 - j / 3) * .05 }; }); } }
  // Splinters: long white slivers flung out, spinning down
  for (let i = 0; i < 6; i++) { const a = RR(0, 6.28), v = V(RR(.3, 2.2), Math.sin(a) * RR(1.4, 2.4) + .6, Math.cos(a) * RR(1.4, 2.4)), s = RR(.1, .13), L = RR(.26, .38), sp = RR(-6, 6);
    list.push(t => { const q = t - .02, n = q / .26; if (q < 0 || n > 1) return null; const p = O.clone().addScaledVector(v, q); p.y -= 3.5 * q * q;
      return { p, v: V(v.x, v.y + Math.sin(sp * q) * 2, v.z + Math.cos(sp * q)), s: s * (1 - n * .4), len: L * (1 - n * .5), heat: .95 - n * .5 }; }); }
  list.push(t => { const n = t / .1; if (n > 1) return null; return { p: O, v: V(0, 1, 0), s: .22, len: .22, heat: 1 }; });
  const B = new Bits(root, list, C);
  return t => B.update(t);
}

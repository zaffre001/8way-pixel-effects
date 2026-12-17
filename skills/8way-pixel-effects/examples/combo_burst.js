import { THREE, Bits, layer, rgb, clamp, rng } from '8way-pixel-effects';
// Combo burst: five quick hits land one after another at different spots on the body, each a hard white core with chunky spikes that snap out and shrink.
export const info = { title: 'Combo burst', place: 'target', cell: 128, frames: 16, fps: 24, loop: false, center: [-.1, 1.0, 0], time: i => .01 + i * .03 };
export function create(root) {
  const C = { A: rgb(.05, .18, .34), B: rgb(.10, .56, .86), C: rgb(.50, .92, 1.), D: rgb(1., 1., 1.) };
  const R = rng(9), V = (...a) => new THREE.Vector3(...a), RR = (a, b) => a + (b - a) * R();
  const spots = [V(-.35, 1.35, -.30), V(-.40, .70, .32), V(-.30, 1.65, .25), V(-.45, .95, -.05), V(-.35, .45, -.32)];
  const GAP = .065, LIFE = .2, list = [];
  spots.forEach((o, k) => { const b = k * GAP, big = k === 4 ? 1.6 : 1.3;
    // Spikes: 6 directions spread over a half sphere facing the attacker
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28 + R(), el = RR(-.5, .5), d = V(-Math.cos(el) * .55 - .25, Math.sin(a) * Math.cos(el), Math.cos(a) * Math.cos(el)).normalize();
      list.push(t => { const q = t - b, n = q / LIFE; if (q < 0 || n > 1) return null; const r = (.18 + .5 * (1 - (1 - n) ** 3)) * big, L = (.42 * (1 - n) + .06) * big;
        return { p: o.clone().addScaledVector(d, r), v: d, s: (.11 - n * .05) * big, len: L, heat: .95 - n * .7 }; }); }
    // Core: a fat diamond that pops on the first frame
    list.push(t => { const q = t - b, n = q / (LIFE * .6); if (q < 0 || n > 1) return null; return { p: o, v: V(0, 1, 0), s: (.26 - n * .16) * big, len: (.30 - n * .18) * big, heat: 1 - n * .3 }; });
    // A few small chips flung back
    for (let i = 0; i < 2; i++) { const v = V(RR(-2.4, -1.2), RR(-.6, 1.6), RR(-1.6, 1.6));
      list.push(t => { const q = t - b - .03, n = q / .2; if (q < 0 || n > 1) return null; return { p: o.clone().addScaledVector(v, q), v, s: .05, len: .1, heat: .6 - n * .3 }; }); } });
  const B = new Bits(root, list, C);
  return t => B.update(t);
}

import { THREE, Bits, rgb, clamp, easeOut } from '8way-pixel-effects';
// Light hit: a small four-point star pops at chest height, then splits into four shrinking diamonds.
export const info = { title: 'Light hit', place: 'target', cell: 64, frames: 8, fps: 20, loop: false, center: [0, 1.0, 0], time: i => .01 + i * .032 };
export function create(root) {
  const U = { A: rgb(.36, .17, .02), B: rgb(.95, .62, .10), C: rgb(1., .88, .38), D: rgb(1., 1., .9) }, V = (...a) => new THREE.Vector3(...a);
  // Arms on all three axes, so every view shows a four-point star
  const dirs = [V(0, 1, 0), V(0, -1, 0), V(0, 0, 1), V(0, 0, -1), V(1, 0, 0), V(-1, 0, 0)];
  const arms = dirs.map((d, i) => t => { const pop = easeOut(t / .05, 2), br = clamp((t - .11) / .13), L = (i < 2 ? .82 : .66) * pop * (1 - br * .55);
    if (br >= 1) return null; const off = .30 * L + br * .5;
    return { p: d.clone().multiplyScalar(off + .05), v: d, s: .13 * (1 - br * .5), len: L * .62, heat: 1 - br * .7 }; });
  const core = t => t > .1 ? null : { p: V(0, 0, 0), v: V(0, 1, 0), s: .24 * (1 - t / .14), len: .24 * (1 - t / .14), heat: 1 };
  const B = new Bits(root, [...arms, core], U); B.mesh.position.y = 1.0;
  return t => B.update(t);
}

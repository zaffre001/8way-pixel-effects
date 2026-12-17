import { THREE, Bits, layer, rgb, clamp, lerp, easeOut, rng } from '8way-pixel-effects';
// Thunder thrust: a lightning spear bursts from the hand, pierces to full reach in two frames, crackles, then breaks up from the hand and slips away forward.
export const info = { title: 'Thunder thrust', place: 'caster', cell: 128, frames: 16, fps: 24, loop: false, center: [1.82, .85, 0], time: i => .012 + i / 24 };
const HAND = .42, REACH = 3.52, Y = .85, HIT = .09, FADE = .25, END = .68, MAXQ = 900;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

export function create(root, forward) {
  const U = { A: rgb(.17, .05, .47), B: rgb(.40, .27, .98), C: rgb(.42, .86, 1.), D: rgb(1., 1., .88) };
  // Two directions perpendicular to axis X. P is also perpendicular on screen, so the zigzag never flattens out from any direction.
  const pitch = 40 * Math.PI / 180, yaw = Math.atan2(-forward.z, forward.x);
  const view = V(0, Math.sin(pitch), Math.cos(pitch)).applyAxisAngle(V(0, 1, 0), -yaw);
  const P = V().crossVectors(view, V(1, 0, 0)).normalize(), Q = V().crossVectors(V(1, 0, 0), P);
  const at = (x, p = 0, q = 0) => V(x, Y, 0).addScaledVector(P, p).addScaledVector(Q, q);

  // Bent ribbon: width in screen space, path in 3D. Everything goes into one mesh.
  const pos = new Float32Array(MAXQ * 12), dat = new Float32Array(MAXQ * 12), ix = [];
  for (let i = 0; i < MAXQ; i++) { const b = i * 4; ix.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('dat', new THREE.BufferAttribute(dat, 3)); g.setIndex(ix);
  const mesh = new THREE.Mesh(g, layer(U, `attribute vec3 dat; varying vec3 q; void main(){ q = dat; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, /* glsl */`
    uniform vec3 A, B, C, D; varying vec3 q;
    void main(){
      float v = abs(q.x), d = (1. - v) * q.y, h;            // d: distance to the edge, in units
      h = d < .036 ? 0. : d < .074 ? .33 : (v > .42 || d < .10) ? .66 : 1.;
      h = min(h, q.z);
      gl_FragColor = vec4(ramp(A, B, C, D, h), 1.); }`, { blendEquation: THREE.MaxEquation, depthTest: false }));
  mesh.frustumCulled = false; root.add(mesh);
  let n = 0;
  const bolt = (pts, ws, heat = 1) => {
    if (Math.max(...ws) < .045) return;
    const side = []; for (let i = 0; i < pts.length - 1; i++) side.push(V().subVectors(pts[i + 1], pts[i]).cross(view).normalize());
    const off = pts.map((_, i) => { const a = side[Math.max(0, i - 1)], b = side[Math.min(side.length - 1, i)], m = V().addVectors(a, b).normalize(); return m.multiplyScalar(1 / Math.max(.6, m.dot(b))); });
    for (let i = 0; i < pts.length - 1 && n < MAXQ; i++, n++) [[i, 1], [i, -1], [i + 1, 1], [i + 1, -1]].forEach(([k, s], j) => {
      const o = (n * 4 + j) * 3, c = pts[k], f = off[k]; pos[o] = c.x + f.x * ws[k] * s; pos[o + 1] = c.y + f.y * ws[k] * s; pos[o + 2] = c.z + f.z * ws[k] * s;
      dat[o] = s; dat[o + 1] = ws[k]; dat[o + 2] = heat; });
  };

  // Lightning shapes, swapped every two frames
  const K = 7, R = rng(23), shapes = Array.from({ length: 4 }, (_, s) => {
    const flip = s % 2 ? -1 : 1;
    const main = Array.from({ length: K + 1 }, (_, i) => ({ f: (i + (i && i < K ? (i % 2 ? .20 : -.20) + (R() - .5) * .34 : 0)) / K, p: i && i < K ? flip * (i % 2 ? 1 : -1) * (.15 + .15 * R()) : 0, q: i && i < K ? (R() - .5) * .16 : 0 }));
    const forks = [2, 3].map((k, j) => { const sg = Math.sign(main[k].p), l = .42 + .22 * R(); return { k, d: [[l * .45, sg * (.16 + .08 * R())], [l * .62, sg * (.15 + .05 * R())], [l * 1.25, sg * (.36 + .12 * R())]] }; });
    return { main, forks, barb: [.62 + .12 * R(), .62 + .12 * R()] }; });
  const drift = Array.from({ length: K }, () => ({ p: R() - .5, x: R(), l: R() }));

  // Thick sparks from the hand and the tip
  const bits = Array.from({ length: 12 }, (_, i) => { const tipSide = i > 3, born = tipSide ? HIT + (i % 3) * .035 : 0, life = .20 + .20 * R(), a = i * 2.4 + R(), sp = 1.5 + 1.4 * R(), s = .046 + .02 * R();
    const o = at(tipSide ? lerp(1.7, REACH - .35, (i - 4) / 7) : HAND + .1), v = V((tipSide ? .7 : .5) * sp, 0, 0).addScaledVector(P, Math.cos(a) * sp).addScaledVector(Q, Math.sin(a) * sp);
    return t => { const q = t - born, k = q / life; if (q < 0 || k > 1) return null; const e = (1 - Math.exp(-6 * q)) / 6; return { p: V().copy(o).addScaledVector(v, e), v, s: s * (1 - k * .3), len: .15 * (1 - k) + .05, heat: 1 - k * .65 }; }; });
  const B = new Bits(root, bits, U, undefined, { blendEquation: THREE.MaxEquation, depthTest: false });

  return t => {
    n = 0; pos.fill(0);
    const go = easeOut(t / HIT, 2), fade = clamp((t - FADE) / (END - FADE)), S = shapes[Math.floor(t * 12) % 4];
    const tip = lerp(HAND + .25, REACH, go) + .22 * easeOut((t - HIT) / .5), x0 = HAND, pulse = t < HIT + .06 ? 1.15 : 1;
    const pt = m => at(lerp(x0, tip - .25 - .6 * go, m.f), m.p * Math.min(1, go * 1.3), m.q);
    if (!fade) {
      const pts = S.main.map(pt), ws = S.main.map((m, i) => pulse * lerp(.11, .175, m.f) * (i % 2 ? 1.1 : .85)); ws[0] = .05; ws[K] = .10;
      bolt(pts, ws);
      if (go > .7) for (const f of S.forks) { const c = pts[f.k]; bolt([c, ...f.d.map(([x, p]) => V().copy(c).add(V(x, 0, 0)).addScaledVector(P, p))], [.085, .075, .07, .01], .75); }
    } else [[0, 2], [2, 5], [5, 7]].forEach(([i0, i1], j) => {      // three pieces that keep their bends, thinning from the hand side and slipping forward
      const k = clamp((fade - j * .17) / (.36 + j * .08)); if (k >= 1) return;
      const d = drift[j], mv = V(.45 * k, 0, 0).addScaledVector(P, d.p * .4 * k), pts = S.main.slice(i0, i1 + 1).map(pt);
      const L = lerp(.92, .6, k), c = V().addVectors(pts[0], pts[pts.length - 1]).multiplyScalar(.5);
      pts.forEach(p => p.sub(c).multiplyScalar(L).add(c).add(mv));
      bolt(pts, pts.map((_, i) => i === 0 || i === pts.length - 1 ? .01 : lerp(.16, .055, k)), 1 - k * .5); });
    // Spear tip: a diamond blade with volume, and forks swept back
    const hk = clamp((fade - .25) / .75), hw = lerp(.25, .06, hk) * pulse, hl = lerp(.7, 1.55, go) * (1 - hk * .35);
    bolt([at(tip - hl), at(tip - hl * .60), at(tip - hl * .25), at(tip)], [.02, hw, hw * .52, .005], 1 - hk * .5);
    const open = easeOut((t - .04) / .09, 2) * (1 - clamp(fade / .55));
    if (open > .05) [1, -1].forEach((s, j) => { const r = S.barb[j], w = lerp(.02, .115, open);
      bolt([at(tip - .62, s * .08), at(tip - 1.02, s * r * .66 * open), at(tip - 1.10, s * r * .50 * open), at(tip - 1.78, s * r * 1.2 * open)], [w * .8, w, w * .9, .008], .9); });
    // Flash at the hand: the first two frames
    const fl = 1 - t / .11; if (fl > 0) for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283 + .35, l = (i % 2 ? .78 : .5) * (.55 + .45 * fl), c = at(HAND + .18); bolt([c, at(HAND + .18 + Math.cos(a) * l, Math.sin(a) * l)], [.2 * fl + .04, .005]); }
    g.attributes.position.needsUpdate = g.attributes.dat.needsUpdate = true; g.setDrawRange(0, n * 6); B.update(t);
  };
}

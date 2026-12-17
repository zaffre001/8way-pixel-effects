import { THREE, Bits, layer, rgb, clamp, easeOut, rng, lerp } from '8way-pixel-effects';
// Shock mine: a small metal disc blinks three times, then bursts into a dome of crackling arcs that break apart.
export const info = { title: 'Shock mine', place: 'target', cell: 128, frames: 16, fps: 18, loop: false, center: [0, .62, 0], time: i => .02 + i * .046 };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
// Glowing boxes from a to b: a dark rim, a main shell and a hot core, merged with MAX so joints fuse.
function glow(root, n, U) {
  const geo = new THREE.BoxGeometry(1, 1, 1), heat = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 1); geo.setAttribute('iHeat', heat);
  const mesh = new THREE.InstancedMesh(geo, layer(U, `attribute float iHeat; varying float h; void main(){ h = iHeat; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }`,
    `uniform vec3 A, B, C, D; varying float h; void main(){ gl_FragColor = vec4(ramp(A, B, C, D, h), 1.); }`, { blendEquation: THREE.MaxEquation, depthTest: false }), n * 3);
  mesh.frustumCulled = false; mesh.renderOrder = 5; root.add(mesh);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), X = V(1, 0, 0), d = V(), m = V(), s = V(); let k = 0;
  const put = (i, L, w, h) => { M.compose(m, Q, s.set(L + w * .8, w, w)); mesh.setMatrixAt(i, M); heat.setX(i, h); };
  return { begin() { k = 0; },
    seg(a, b, w, h) { if (k >= n || w < .1) return; d.subVectors(b, a); const L = d.length(); if (L < 1e-4) return;
      Q.setFromUnitVectors(X, d.divideScalar(L)); m.addVectors(a, b).multiplyScalar(.5);
      put(3 * k, L, w + .07, .08); put(3 * k + 1, L, w, h * .45); put(3 * k + 2, L, Math.max(.045, w * .4), h); k++; },
    end() { M.makeScale(0, 0, 0); for (let i = 3 * k; i < 3 * n; i++) mesh.setMatrixAt(i, M); mesh.instanceMatrix.needsUpdate = heat.needsUpdate = true; } };
}
const table = (R, n) => Array.from({ length: n }, () => V(R() - .5, R() - .5, R() - .5).multiplyScalar(2));
// A jagged line from a to b: offsets o pushed out most in the middle.
const jag = (a, b, o, amp) => o.map((r, i) => { const f = i / (o.length - 1); return V().lerpVectors(a, b, f).addScaledVector(r, amp * Math.sin(Math.PI * f)); });
const path = (g, p, w, h) => { for (let i = 1; i < p.length; i++) g.seg(p[i - 1], p[i], w, h); };
// Solid pieces: one tone per face, light fixed at the top left of the screen, and a dark back face one dot larger behind.
const lit = U => layer(U, `varying vec3 v; void main(){ vec4 m = modelViewMatrix * vec4(position, 1.); v = m.xyz; gl_Position = projectionMatrix * m; }`, /* glsl */`
  uniform vec3 A, B, C, D; uniform float k; varying vec3 v;
  void main(){ vec3 n = normalize(cross(dFdx(v), dFdy(v))); if (n.z < 0.) n = -n; float l = dot(n, normalize(vec3(-.55, .62, .50)));
    float h = l < .12 ? .12 : l < .45 ? .38 : l < .8 ? .66 : .92; gl_FragColor = vec4(ramp(A, B, C, D, clamp(h + k, 0., 1.)), 1.); }`, { depthWrite: true, side: THREE.FrontSide });
const rim = A => layer({ A }, `void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, `uniform vec3 A; void main(){ gl_FragColor = vec4(A * .6, 1.); }`, { depthWrite: true, side: THREE.BackSide });
const BOOM = .32, RD = 1.4;
export function create(root) {
  const R = rng(31), MT = { A: rgb(.06, .07, .09), B: rgb(.24, .27, .30), C: rgb(.45, .49, .52), D: rgb(.76, .80, .82), k: { value: 0 } };
  const U = { A: rgb(.02, .20, .12), B: rgb(.12, .78, .42), C: rgb(.58, 1., .70), D: rgb(.95, 1., .94) };
  const mine = new THREE.Group(); root.add(mine);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(.34, .40, .14, 8).translate(0, .09, 0), lit(MT)), dl = new THREE.Mesh(new THREE.CylinderGeometry(.38, .44, .2, 8).translate(0, .09, 0), rim(MT.A));
  disc.renderOrder = 3; dl.renderOrder = 2; mine.add(disc, dl);
  const g = glow(root, 90, U), top = V(0, RD * .95, 0);
  const mer = Array.from({ length: 7 }, (_, i) => ({ a: i / 7 * Math.PI * 2 + R() * .3, vs: [0, 1, 2].map(() => table(R, 6)), die: .45 + R() * .15 }));
  const ring = Array.from({ length: 12 }, (_, i) => ({ a: i / 12 * Math.PI * 2, r: R() * .2 - .1, die: .42 + R() * .2 }));
  const db = Array.from({ length: 6 }, (_, i) => { const a = i * 1.05 + R() * .4, v = V(Math.cos(a) * 1.6, 2.2 + R(), Math.sin(a) * 1.6);
    return t => { const q = t - BOOM, n = q / .3; if (q < 0 || n > 1) return null; const p = V().addScaledVector(v, q); p.y = Math.max(.03, .1 + p.y - 6 * q * q); return { p, v, s: .07 * (1 - n * .4), len: .1, heat: .5 - n * .3 }; }; });
  const B = new Bits(root, db, MT);
  return t => { mine.scale.setScalar(t < BOOM ? 1 + .08 * Math.sin(t * 60) : 0);
    g.begin();
    if (t < BOOM && Math.floor(t * 20) % 2 === 0) g.seg(V(-.06, .2, 0), V(.06, .2, 0), .16, 1);
    if (t >= BOOM) { const q = t - BOOM, v = Math.floor(q * 18) % 3, grow = easeOut(q / .06);
      if (q < .06) g.seg(V(0, .05, 0), V(0, .6, 0), .5, 1);
      mer.forEach(m => { const n = clamp((t - m.die) / .15), e = V(Math.cos(m.a) * RD, 0, Math.sin(m.a) * RD);
        const p = jag(top, e, m.vs[v], .22).map((p, j) => { const f = j / 5, a = f * Math.PI / 2; return V(Math.cos(m.a) * Math.sin(a) * RD * grow, Math.cos(a) * RD * .95 * grow + p.y * 0, Math.sin(m.a) * Math.sin(a) * RD * grow).addScaledVector(m.vs[v][j], .14 * Math.sin(Math.PI * f)); });
        const k = Math.round(n * 5); for (let j = 1; j < 6; j++) if ((j + m.a * 3 | 0) % 5 >= k) g.seg(p[j - 1], p[j], .14 * (1 - n * .3), 1 - n * .4); });
      ring.forEach((r, i) => { const n = clamp((t - r.die) / .12), a0 = r.a, a1 = r.a + Math.PI * 2 / 12, rr = RD * grow, sh = (1 - n) * .5;
        const p0 = V(Math.cos(a0) * rr, .06 + r.r * .3, Math.sin(a0) * rr), p1 = V(Math.cos(a1) * rr, .06 - r.r * .3, Math.sin(a1) * rr), m = V().lerpVectors(p0, p1, .5);
        g.seg(V().lerpVectors(m, p0, sh * 2), V().lerpVectors(m, p1, sh * 2), .13, .8); }); }
    g.end(); B.update(t); };
}

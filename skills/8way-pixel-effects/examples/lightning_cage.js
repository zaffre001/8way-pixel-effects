import { THREE, layer, rgb, clamp, rng, lerp } from '8way-pixel-effects';
// Lightning cage: crackling upright bolts stand in a circle round the target, joined by a jagged ring on top and one on the ground. Loops.
export const info = { title: 'Lightning cage', place: 'target', cell: 128, frames: 16, fps: 16, loop: true, split: .9, center: [0, 1.0, 0], time: i => i / 16 };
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
const NB = 6, RC = .78, HT = 2.0, NV = 4;
export function create(root) {
  const R = rng(53), U = { A: rgb(.02, .18, .26), B: rgb(.10, .66, .78), C: rgb(.55, .96, 1.), D: rgb(.94, 1., 1.) };
  const g = glow(root, 70, U);
  const bars = Array.from({ length: NB }, (_, i) => ({ a: i / NB * Math.PI * 2 + .26, vs: Array.from({ length: NV }, () => table(R, 6)), fl: Math.floor(R() * 16) }));
  const tops = Array.from({ length: NB }, () => Array.from({ length: NV }, () => table(R, 4)));
  const at = (a, y) => V(Math.cos(a) * RC, y, Math.sin(a) * RC);
  return t => { const f = Math.round(t * 16) % 16, v = f % NV; g.begin();
    bars.forEach((b, i) => { const hot = (f + b.fl) % 5 === 0;
      path(g, jag(at(b.a, 0), at(b.a, HT), b.vs[v], .2), hot ? .16 : .13, hot ? 1 : .8);
      const a1 = bars[(i + 1) % NB].a + (i === NB - 1 ? Math.PI * 2 : 0);
      for (const [y, w, h] of [[HT, .13, .9], [.04, .12, .62]]) { const o = tops[i][(v + (y > 1 ? 0 : 2)) % NV];
        const p = o.map((r, j) => { const a = lerp(b.a, a1, j / 3); return at(a, y + r.y * .14 * Math.sin(Math.PI * j / 3)); }); path(g, p, w, h); } });
    g.end(); };
}

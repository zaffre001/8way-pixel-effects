import { THREE, layer, rgb, clamp, easeOut, rng, lerp } from '8way-pixel-effects';
// Railgun: a thick straight beam fires forward at once, square rings snap open along it, then the beam splits into chunks that shrink away.
export const info = { title: 'Railgun', place: 'caster', cell: 128, frames: 8, fps: 20, loop: false, center: [1.95, .95, 0], time: i => .02 + i * .042 };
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
export function create(root) {
  const U = { A: rgb(.04, .08, .30), B: rgb(.12, .42, .95), C: rgb(.50, .86, 1.), D: rgb(.95, 1., 1.) };
  const g = glow(root, 40, U), R = rng(3), X0 = .35, X1 = 3.85, Y = 1.0;
  const chunks = Array.from({ length: 7 }, (_, j) => ({ a: lerp(X0, X1, j / 7), b: lerp(X0, X1, (j + 1) / 7), die: .15 + R() * .12 }));
  const rings = [.85, 1.5, 2.15, 2.8, 3.45].map((x, i) => ({ x, b: .01 + i * .01, spin: .4 + R() * .6, die: .16 + R() * .1 }));
  return t => { g.begin();
    const head = lerp(X0, X1, easeOut(t / .045, 2)), w0 = .38 * (1 - .2 * clamp(t / .15));
    chunks.forEach(c => { const n = clamp((t - c.die) / .12), w = w0 * (1 - n * .8), mid = (c.a + c.b) / 2, half = (c.b - c.a) / 2 * (1 - n * .7) - .03 - n * .05;
      const e = Math.min(head, mid + half); if (e > mid - half) g.seg(V(mid - half, Y, 0), V(e, Y, 0), w, 1 - n * .3); });
    rings.forEach(r => { const q = t - r.b; if (q < 0 || r.x > head) return; const n = clamp((t - r.die) / .1), s = lerp(.28, .66, easeOut(q / .12)), th = .14 * (1 - n * .6), a = .78 + r.spin * q * 6;
      const cs = [0, 1, 2, 3].map(j => { const y = Math.cos(a + j * Math.PI / 2) * s, z = Math.sin(a + j * Math.PI / 2) * s; return V(r.x + z * .45, Y + y, z * .9); });
      for (let j = 0; j < 4; j++) { const p = cs[j], o = cs[(j + 1) % 4], m = V().lerpVectors(p, o, .5), k = (1 - n) * .5; g.seg(V().lerpVectors(m, p, k * 2), V().lerpVectors(m, o, k * 2), th, .8 - n * .3); } });
    g.end(); };
}

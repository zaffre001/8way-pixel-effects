import { THREE, layer, rgb, clamp, easeOut, rng, lerp } from '8way-pixel-effects';
// EMP wave: two broken rings of square-cut blocks race outward over the ground, stepping in and out, then drop away block by block.
export const info = { title: 'EMP wave', place: 'caster', cell: 128, frames: 8, fps: 16, loop: false, center: [0, .3, 0], time: i => .02 + i * .06 };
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
  const R = rng(41), U = { A: rgb(.14, .04, .34), B: rgb(.46, .24, .95), C: rgb(.74, .62, 1.), D: rgb(.97, .95, 1.) };
  const g = glow(root, 40, U);
  const rings = [0, 1].map(k => { const c = k ? 9 : 14; return Array.from({ length: c }, (_, i) => ({ a: (i + R() * .2) / c * Math.PI * 2, span: (.62 + R() * .16) / c * Math.PI * 2, step: (i % 2 ? .1 : -.05) + R() * .05, die: .2 + R() * .2 + k * .05 })); });
  return t => { g.begin();
    rings.forEach((ring, k) => { const r = lerp(.35, k ? 1.15 : 1.72, easeOut((t - k * .04) / .36, 2)); if (t < k * .04) return;
      ring.forEach(s => { const n = clamp((t - s.die) / .12), rr = r + s.step, sp = s.span * (1 - n * .75), a0 = s.a - sp / 2, y = .1 + n * .1;
        for (let j = 0; j < 2; j++) { const b0 = a0 + sp * j / 2, b1 = a0 + sp * (j + 1) / 2;
          g.seg(V(Math.cos(b0) * rr, y, Math.sin(b0) * rr), V(Math.cos(b1) * rr, y, Math.sin(b1) * rr), (k ? .15 : .18) * (1 - n * .4), (k ? .75 : 1) - n * .3); } }); });
    g.end(); };
}

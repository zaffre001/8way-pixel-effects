import { THREE, Bits, layer, rgb, clamp, easeOut, rng, lerp } from '8way-pixel-effects';
// Charge up: jagged arcs are dragged inward from all around to a point in front of the chest, which swells into a bright ball and then cracks apart.
export const info = { title: 'Charge up', place: 'caster', cell: 128, frames: 16, fps: 18, loop: false, center: [.45, 1.05, 0], time: i => .02 + i * .047 };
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
const POP = .62;
export function create(root) {
  const R = rng(61), U = { A: rgb(.36, .14, .02), B: rgb(.96, .58, .10), C: rgb(1., .88, .40), D: rgb(1., 1., .90) }, P = V(.5, 1.1, 0);
  const g = glow(root, 60, U);
  const arcs = Array.from({ length: 11 }, (_, i) => { const a = i * 2.39996 + R() * .3, y = lerp(-.55, .8, (i * .618) % 1); const d = V(Math.cos(a), y, Math.sin(a)).normalize();
    return { d, b: (i / 11) * .38, vs: [0, 1].map(() => table(R, 5)) }; });
  const geo = new THREE.IcosahedronGeometry(1, 2), core = new THREE.Mesh(geo, layer(U, `varying float e; void main(){ e = normalize((modelViewMatrix * vec4(normal, 0.)).xyz).z; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    `uniform vec3 A, B, C, D; varying float e; void main(){ if (e < 0.) discard; gl_FragColor = vec4(ramp(A, B, C, D, clamp(.1 + 1.0 * pow(e, .6), 0., 1.)), 1.); }`, { blendEquation: THREE.MaxEquation, depthTest: false }));
  core.position.copy(P); core.renderOrder = 6; core.frustumCulled = false; root.add(core);
  const chips = Array.from({ length: 5 }, (_, i) => { const a = i * 1.26 + R() * .4, v = V(Math.cos(a) * 2.6, Math.sin(a) * 2.6 + .4, (R() - .5) * 3);
    return t => { const q = t - POP, n = q / .2; if (q < 0 || n > 1) return null; return { p: V().copy(P).addScaledVector(v, q), v, s: .42 * (1 - n * .6), len: .5 * (1 - n * .6), heat: 1 - n * .5 }; }; });
  const B = new Bits(root, chips, U);
  return t => { g.begin();
    arcs.forEach(a => { const n = (t - a.b) / .26; if (n < 0 || n > 1) return; const o = lerp(1.95, .25, n ** 1.4), i = Math.max(.12, o - .95);
      path(g, jag(V().copy(P).addScaledVector(a.d, o), V().copy(P).addScaledVector(a.d, i), a.vs[Math.floor(t * 20) % 2], .3), .14, .55 + n * .45); });
    g.end();
    const r = t < POP ? .08 + .5 * easeOut(t / POP, 1.6) * (1 + .06 * Math.sin(t * 70)) : 0; core.scale.setScalar(r); B.update(t); };
}

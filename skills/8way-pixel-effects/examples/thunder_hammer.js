import { THREE, layer, rgb, clamp, easeOut, rng, lerp } from '8way-pixel-effects';
// Thunder hammer: a hammer made of light swings from overhead and slams the ground, arcs crawl out to both sides, then it cracks into pieces.
export const info = { title: 'Thunder hammer', place: 'caster', cell: 128, frames: 16, fps: 20, loop: false, center: [.9, 1.02, 0], time: i => .02 + i * .04 };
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
const SW = .13, BRK = .38;
export function create(root) {
  const R = rng(17), U = { A: rgb(.06, .10, .34), B: rgb(.28, .50, .96), C: rgb(.64, .86, 1.), D: rgb(.97, 1., 1.), k: { value: .1 } };
  const pivot = new THREE.Group(); pivot.position.set(.15, 1.0, 0); root.add(pivot);
  const mat = lit(U), line = rim(U.A);
  // handle runs along local +X, the head across it along local Y
  const parts = [[.25, 0, 0, .5, .13, .13], [.78, 0, 0, .56, .13, .13], [1.4, 0, 0, .44, .42, .44], [1.4, .34, 0, .40, .26, .38], [1.4, -.34, 0, .40, .26, .38], [.0, 0, 0, .14, .2, .2]].map(r => r.map(v => v * 1.12)).map(([x, y, z, a, b, c]) => {
    const grp = new THREE.Group(), o = V(x, y, z); grp.position.copy(o);
    const m = new THREE.Mesh(new THREE.BoxGeometry(a, b, c), mat), l = new THREE.Mesh(new THREE.BoxGeometry(a + .07, b + .07, c + .07), line);
    m.renderOrder = 3; l.renderOrder = 2; grp.add(m, l); pivot.add(grp);
    return { grp, o, v: V(R() * 1.2 - .2, R() * 1.6 + .4, (R() - .5) * 2.4), spin: V(R() * 9, R() * 9, R() * 9), die: BRK + R() * .1 }; });
  const g = glow(root, 60, U), hit = V(1.7, .05, 0);
  const arcs = [-1.1, -.55, 0, .55, 1.1].map((a, i) => ({ dir: V(Math.cos(a * 1.2) * .7 + .15, 0, Math.sin(a * 1.2) * 1.25), up: i % 2 ? .35 : 0, vs: [0, 1, 2].map(() => table(R, 6)), die: BRK + .02 + R() * .12 }));
  return t => {
    const s = clamp(t / SW), ang = lerp(1.15, -.55, s * s);
    pivot.rotation.z = ang;
    U.k.value = t > SW && t < SW + .05 ? .35 : .18;
    parts.forEach(p => { const q = t - p.die, n = clamp(q / .2); p.grp.position.copy(p.o); p.grp.rotation.set(0, 0, 0); p.grp.scale.setScalar(1);
      if (q > 0) { p.grp.position.addScaledVector(p.v, q).y -= 3 * q * q; p.grp.rotation.set(p.spin.x * q, p.spin.y * q, p.spin.z * q); p.grp.scale.setScalar(n >= 1 ? 0 : 1 - n * .7); } });
    g.begin();
    if (t > SW) { const q = t - SW, v = Math.floor(q * 25) % 3;
      arcs.forEach(a => { const n = clamp((t - a.die) / .12), L = .9 * easeOut(q / .08) * (1 - n * .5), e = V().copy(hit).addScaledVector(a.dir, L).add(V(0, a.up * L, 0));
        const p = jag(hit, e, a.vs[v], .3), w = .2 * (1 - n * .5), cut = Math.round(n * 5); path(g, p.slice(cut), w, 1 - n * .4); }); }
    g.end(); };
}

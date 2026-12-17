import { THREE, Bits, rgb, layer, clamp, easeOut, rng } from '8way-pixel-effects';
// Smoke bomb: a canister pops and thick round smoke puffs roll out to fill a wide area, then the cloud thins out from its middle outward.
export const info = { title: 'Smoke bomb', place: 'target', cell: 128, frames: 16, fps: 16, loop: false, center: [0, .65, 0], time: i => .02 + i * .07 };
// Balls overlapping into one mass. lit = shaded solid lumps (smoke), otherwise the hotter ball wins (fire).
function blobs(parent, list, C, lit) {
  const n = list.length, geo = new THREE.IcosahedronGeometry(1, 3), H = new THREE.InstancedBufferAttribute(new Float32Array(n), 1), K = new THREE.InstancedBufferAttribute(new Float32Array(n), 1);
  geo.setAttribute('iHeat', H); geo.setAttribute('iHole', K);
  const mesh = new THREE.InstancedMesh(geo, layer(C, `attribute float iHeat; attribute float iHole; varying float h, k; varying vec3 w, nv; void main(){ h = iHeat; k = iHole; w = (instanceMatrix * vec4(position, 1.)).xyz; nv = normalize((modelViewMatrix * instanceMatrix * vec4(normal, 0.)).xyz); gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }`,
    `uniform vec3 A, B, C, D; varying float h, k; varying vec3 w, nv; void main(){ if (fbm(w.xy * 2.4 + w.z * 1.7 + 4.) < k) discard; ${lit ? 'float l = dot(nv, normalize(vec3(-.55, .62, .5))); float g = h + (l < -.1 ? 0. : l < .45 ? .22 : .42);' : 'if (nv.z < 0.) discard; float g = h * (.2 + .9 * pow(nv.z, .7));'} gl_FragColor = vec4(ramp(A, B, C, D, clamp(g, 0., 1.)), 1.); }`,
    lit ? { depthWrite: true, side: THREE.FrontSide } : { blendEquation: THREE.MaxEquation, depthTest: false }), n);
  mesh.frustumCulled = false; mesh.renderOrder = lit ? 4 : 6; parent.add(mesh);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3();
  return t => { list.forEach((f, i) => { const r = f(t); if (!r) M.makeScale(0, 0, 0); else { M.compose(r.p, Q, S.setScalar(r.s)); H.setX(i, r.heat); K.setX(i, r.hole || 0); } mesh.setMatrixAt(i, M); });
    mesh.instanceMatrix.needsUpdate = H.needsUpdate = K.needsUpdate = true; };
}
// Solid object: one tone per face lit from the top left of the screen, and a dark back face one dot thicker behind it.
function solid(parent, geo, C, k = { value: 0 }) {
  const g = new THREE.Group(); parent.add(g);
  const m = new THREE.Mesh(geo, layer({ ...C, k }, `varying vec3 v; void main(){ vec4 m = modelViewMatrix * vec4(position, 1.); v = m.xyz; gl_Position = projectionMatrix * m; }`,
    `uniform vec3 A, B, C, D; uniform float k; varying vec3 v; void main(){ vec3 n = normalize(cross(dFdx(v), dFdy(v))); if (n.z < 0.) n = -n; float l = dot(n, normalize(vec3(-.55, .62, .5)));
      gl_FragColor = vec4(ramp(A, B, C, D, clamp((l < .1 ? .12 : l < .45 ? .38 : l < .8 ? .62 : .9) + k, 0., 1.)), 1.); }`, { depthWrite: true, side: THREE.FrontSide }));
  const o = new THREE.Mesh(geo, layer({ A: C.A }, `void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position + normal * .036, 1.); }`, `uniform vec3 A; void main(){ gl_FragColor = vec4(A * .6, 1.); }`, { depthWrite: true, side: THREE.BackSide }));
  m.renderOrder = 3; o.renderOrder = 2; m.frustumCulled = o.frustumCulled = false; g.add(o, m); return g;
}
export function create(root) {
  const R = rng(41), V = (...a) => new THREE.Vector3(...a), RR = (a, b) => a + (b - a) * R();
  const SMOKE = { A: rgb(.22, .20, .30), B: rgb(.48, .47, .58), C: rgb(.68, .68, .76), D: rgb(.88, .88, .92) };
  const CAN = { A: rgb(.12, .18, .14), B: rgb(.25, .40, .30), C: rgb(.40, .58, .44), D: rgb(.70, .82, .70) };
  const can = solid(root, new THREE.CylinderGeometry(.14, .14, .34, 8).translate(0, .17, 0).toNonIndexed(), CAN);
  // puffs on rings: inner ones are born first and also thin out first
  const puffs = [];
  [[0, 1, .62], [.6, 6, .52], [1.2, 9, .48], [1.5, 11, .38]].forEach(([r, n, s], ri) => { for (let i = 0; i < n; i++) { const a = i * 2 * Math.PI / n + ri * .4 + RR(-.15, .15), rr = r + RR(-.1, .1), ss = s * RR(.9, 1.1), y = ss * .7 + RR(0, .25);
    puffs.push(t => { const q = t - .05 - ri * .06; if (q < 0) return null; const g = easeOut(q / .3, 2), thin = (t - .42 - ri * .12) * 2.6;
      if (thin > 1) return null; return { p: V(Math.cos(a) * rr * g, y * (.5 + .5 * g) + q * .15, Math.sin(a) * rr * g), s: ss * (.4 + .6 * g) * (1 + q * .12), heat: .2 + .1 * (y > .5 ? 1 : 0), hole: .1 + Math.max(0, thin) * .85 }; }); } });
  const us = blobs(root, puffs, SMOKE, true);
  const sp = Array.from({ length: 6 }, (_, i) => { const a = i * 1.05, v = V(Math.cos(a) * 2.2, RR(1.5, 2.5), Math.sin(a) * 2.2);
    return t => { const q = t - .04, n = q / .22; if (q < 0 || n > 1) return null; const p = V(0, .3, 0).addScaledVector(v, q); return { p, v, s: .06, len: .14 * (1 - n) + .05, heat: .9 - n * .5 }; }; });
  const B = new Bits(root, sp, SMOKE);
  return t => { can.visible = t < .2; can.rotation.z = t * 6; can.position.y = t * 1.5; us(t); B.update(t); };
}

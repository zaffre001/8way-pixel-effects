import { THREE, Bits, rgb, layer, clamp, easeOut, rng } from '8way-pixel-effects';
// Grenade: a solid grenade bounces forward twice, tumbling, then goes off in a low flat burst that spreads along the ground with dust and shrapnel.
export const info = { title: 'Grenade', place: 'caster', cell: 128, frames: 16, fps: 20, loop: false, center: [1.35, .45, 0], time: i => .02 + i * .052 };
const BOOM = .44, X1 = 1.75;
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
  const R = rng(17), V = (...a) => new THREE.Vector3(...a), RR = (a, b) => a + (b - a) * R();
  const OLIVE = { A: rgb(.10, .14, .06), B: rgb(.30, .38, .14), C: rgb(.50, .58, .24), D: rgb(.78, .82, .50) };
  const STEEL = { A: rgb(.14, .14, .16), B: rgb(.40, .40, .44), C: rgb(.62, .62, .66), D: rgb(.88, .88, .90) };
  const FIRE = { A: rgb(.40, .12, .04), B: rgb(.95, .50, .10), C: rgb(1., .82, .30), D: rgb(1., 1., .85) };
  const DUST = { A: rgb(.24, .19, .13), B: rgb(.45, .37, .26), C: rgb(.62, .53, .38), D: rgb(.78, .70, .54) };
  const g = new THREE.Group(); root.add(g);
  solid(g, new THREE.IcosahedronGeometry(.26, 1).scale(1, 1.25, 1), OLIVE);
  solid(g, new THREE.CylinderGeometry(.11, .13, .14, 7).translate(0, .37, 0).toNonIndexed(), STEEL);
  solid(g, new THREE.BoxGeometry(.08, .44, .1).translate(.14, .2, 0).rotateZ(-.15).toNonIndexed(), STEEL);
  // two bounces, each a lower arc
  const arc = t => { const segs = [[0, .2, .2, 1.0, .8], [.2, .34, 1.0, 1.5, .35], [.34, BOOM, 1.5, X1, .12]];
    for (const [a, b, x0, x1, h] of segs) if (t < b) { const f = (t - a) / (b - a); return V(x0 + (x1 - x0) * f, .3 + h * 4 * f * (1 - f), 0); } return V(X1, .3, 0); };
  const O = V(X1, .2, 0), fire = [t => { const q = t - BOOM, n = q / .08; if (q < 0 || n > 1) return null; return { p: O, s: .62, heat: 1.1 }; }];
  for (let i = 0; i < 12; i++) { const a = i * 2 * Math.PI / 12 + RR(-.1, .1), dist = RR(1.05, 1.35), s = RR(.3, .4);
    fire.push(t => { const q = t - BOOM, n = q / .32; if (q < 0 || n > 1) return null; const gr = easeOut(q / .14, 2), r = .2 + dist * gr;
      return { p: V(X1 + Math.cos(a) * r, .18, Math.sin(a) * r), s: s * (1 - n * .5) * (.6 + .4 * gr), heat: 1 - n * .8, hole: n > .5 ? (n - .5) * 1.6 : 0 }; }); }
  const dust = Array.from({ length: 10 }, (_, i) => { const a = i * 2 * Math.PI / 10 + .3, dist = RR(.7, 1.3), s = RR(.32, .42);
    return t => { const q = t - BOOM - .14, n = q / .42; if (q < 0 || n > 1) return null; const r = dist + q * .8; return { p: V(X1 + Math.cos(a) * r, .2 + q * .5, Math.sin(a) * r), s: s * (1 - n * .3), heat: .1 + .2 * (1 - n), hole: n * n * .8 }; }; });
  const uf = blobs(root, fire, FIRE, false), ud = blobs(root, dust, DUST, true);
  const shr = Array.from({ length: 12 }, (_, i) => { const a = i * 2 * Math.PI / 12 + .26, v = V(Math.cos(a) * RR(3, 4.2), RR(.2, .9), Math.sin(a) * RR(3, 4.2)), L = RR(.2, .3);
    return t => { const q = t - BOOM, n = q / L; if (q < 0 || n > 1) return null; return { p: O.clone().addScaledVector(v, q * (1 - n * .4)), v, s: .05, len: .2 * (1 - n) + .05, heat: 1 - n * .6 }; }; });
  const B = new Bits(root, shr, FIRE);
  return t => { g.visible = t < BOOM; g.position.copy(arc(t)); g.rotation.z = -t * 14; uf(t); ud(t); B.update(t); };
}

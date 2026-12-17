import { THREE, Bits, rgb, layer, clamp, easeOut, rng } from '8way-pixel-effects';
// Bomb: a round black bomb with a sparking fuse swells and flashes, then goes off in a red star of fire and flying shards.
export const info = { title: 'Bomb', place: 'target', cell: 128, frames: 16, fps: 20, loop: false, center: [0, .9, 0], time: i => .02 + i * .05 };
const BOOM = .4;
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
  const R = rng(3), V = (...a) => new THREE.Vector3(...a), RR = (a, b) => a + (b - a) * R();
  const IRON = { A: rgb(.07, .07, .13), B: rgb(.16, .17, .26), C: rgb(.30, .32, .44), D: rgb(.62, .66, .80) };
  const FIRE = { A: rgb(.38, .03, .10), B: rgb(.88, .14, .12), C: rgb(1., .58, .16), D: rgb(1., .96, .72) };
  const k = { value: 0 }, bomb = new THREE.Group(); bomb.position.y = .5; root.add(bomb);
  solid(bomb, new THREE.IcosahedronGeometry(.5, 2), IRON, k);
  solid(bomb, new THREE.CylinderGeometry(.17, .2, .16, 8).translate(0, .52, 0).toNonIndexed(), IRON, k);
  const curve = new THREE.QuadraticBezierCurve3(V(0, .58, 0), V(0, .82, 0), V(-.2, .9, .1));
  solid(bomb, new THREE.TubeGeometry(curve, 6, .05, 5).toNonIndexed(), { A: rgb(.22, .14, .06), B: rgb(.45, .32, .16), C: rgb(.65, .50, .28), D: rgb(.85, .72, .45) });
  // fuse sparks
  const tip = V(-.2, 1.4, .1), sp = Array.from({ length: 6 }, (_, i) => { const a = i * 1.05, v = V(Math.cos(a), RR(.6, 1.4), Math.sin(a)).multiplyScalar(1.4);
    return t => { const q = (t + i * .023) % .14, n = q / .14; if (t > BOOM) return null; return { p: tip.clone().addScaledVector(v, q), v, s: .05, len: .1 * (1 - n) + .04, heat: 1 - n * .5 }; }; });
  const fire = [t => { const q = t - BOOM, n = q / .07; if (q < 0 || n > 1) return null; return { p: V(0, .6, 0), s: .75 + .25 * n, heat: 1.1 }; }];
  for (let i = 0; i < 7; i++) { const a = i * 2 * Math.PI / 7, d = V(Math.cos(a), RR(-.1, .9), Math.sin(a)).normalize(), s = RR(.5, .62), dist = RR(1., 1.25);
    fire.push(t => { const q = t - BOOM + .01, n = q / .4; if (q < 0 || n > 1) return null; const g = easeOut(q / .12, 2);
      return { p: V(0, .6, 0).addScaledVector(d, dist * g), s: s * (.5 + .6 * g) * (1 - n * .45), heat: 1 - n * .8, hole: n > .4 ? (n - .4) * 1.5 : 0 }; }); }
  const uf = blobs(root, fire, FIRE, false);
  const shards = Array.from({ length: 9 }, (_, i) => { const a = i * 2.3, v = V(Math.cos(a) * RR(2.5, 3.5), RR(1, 3), Math.sin(a) * RR(2.5, 3.5)), s = RR(.06, .09), L = RR(.3, .4);
    return t => { const q = t - BOOM, n = q / L; if (q < 0 || n > 1) return null; const p = V(0, .6, 0).addScaledVector(v, q); p.y -= 4 * q * q; return { p, v: V(v.x, v.y - 8 * q, v.z), s, len: s * 2, heat: .2 + .2 * (1 - n) }; }; });
  const B1 = new Bits(root, sp, FIRE), B2 = new Bits(root, shards, IRON);
  return t => { const sw = 1 + .32 * easeOut(t / BOOM, 2); bomb.scale.setScalar(t < BOOM ? sw : 0); bomb.position.y = .5 * sw;
    k.value = Math.floor(t * 30) % 2 ? .55 * t / BOOM : 0; tip.set(-.2 * sw, 1.4 * sw, .1 * sw); uf(t); B1.update(t); B2.update(t); };
}

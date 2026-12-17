import { THREE, rgb, layer, clamp, rng } from '8way-pixel-effects';
// Rocket: a solid finned rocket flies forward on a flickering flame, leaving round smoke puffs that grow and break up. Loops; the game moves it.
export const info = { title: 'Rocket', place: 'projectile', cell: 64, frames: 8, fps: 16, loop: true, center: [-.36, 0, 0], time: i => i / 8 };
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
  const R = rng(9), V = (...a) => new THREE.Vector3(...a), RR = (a, b) => a + (b - a) * R();
  const HULL = { A: rgb(.20, .22, .30), B: rgb(.62, .66, .74), C: rgb(.84, .87, .92), D: rgb(1., 1., 1.) };
  const RED = { A: rgb(.30, .03, .06), B: rgb(.74, .10, .12), C: rgb(.95, .30, .22), D: rgb(1., .66, .52) };
  const FIRE = { A: rgb(.50, .14, .04), B: rgb(1., .52, .10), C: rgb(1., .85, .35), D: rgb(1., 1., .88) };
  const SMOKE = { A: rgb(.26, .25, .28), B: rgb(.50, .49, .52), C: rgb(.68, .67, .70), D: rgb(.86, .85, .86) };
  const ship = new THREE.Group(); root.add(ship);
  const along = g => g.rotateZ(-Math.PI / 2).toNonIndexed();
  solid(ship, along(new THREE.CylinderGeometry(.15, .15, .5, 8)), HULL);
  solid(ship, along(new THREE.ConeGeometry(.15, .26, 8).translate(0, .38, 0)), RED);
  for (let i = 0; i < 4; i++) solid(ship, new THREE.BoxGeometry(.2, .05, .2).translate(-.2, 0, .2).rotateX(i * Math.PI / 2 + Math.PI / 4).toNonIndexed(), RED);
  // flame: balls stream back from the nozzle; whole cycles only, so it loops
  const fire = Array.from({ length: 6 }, (_, i) => { const ph = i / 6;
    return t => { const n = (ph + t * 2) % 1; return { p: V(-.42 - n * .3, 0, 0), s: .12 * (1 - n * .5) + .02 * Math.sin((ph + t) * 12.566), heat: 1.05 - n * .7 }; }; });
  const puffs = Array.from({ length: 4 }, (_, i) => { const ph = i / 4, z = RR(-.06, .06);
    return t => { const n = (ph + t) % 1; return { p: V(-.62 - n * .55, n * .08, z), s: .1 + .12 * Math.sqrt(n), heat: .3 - n * .2, hole: n > .5 ? (n - .5) * 1.4 : 0 }; }; });
  const uf = blobs(root, fire, FIRE, false), up = blobs(root, puffs, SMOKE, true);
  return t => { ship.rotation.x = t * Math.PI * 2 / 4; uf(t); up(t); };
}

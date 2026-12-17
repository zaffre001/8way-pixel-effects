import { THREE, layer, rgb, rng } from '8way-pixel-effects';
// Thrown boulder: a faceted rock tumbles forward while crumbs chip off and drop behind it. Loops; the game moves it.
export const info = { title: 'Rock throw', place: 'projectile', cell: 64, frames: 8, fps: 14, loop: true, center: [-.38, .05, 0], time: i => i / 8 };
// Flat-toned solid pieces with a dark back face one dot thicker, so overlapping pieces stay apart.
const M = new THREE.Matrix4();
function solid(root, geo, n, C, grow = 'normalize(position + 1e-4)', order = 4) {
  const tone = new THREE.InstancedBufferAttribute(new Float32Array(n), 1); geo.setAttribute('iTone', tone);
  const mesh = new THREE.InstancedMesh(geo, layer({ ...C }, `attribute float iTone; varying vec3 v; varying float k; void main(){ k = iTone; vec4 m = modelViewMatrix * instanceMatrix * vec4(position, 1.); v = m.xyz; gl_Position = projectionMatrix * m; }`,
    `uniform vec3 A, B, C, D; varying vec3 v; varying float k; void main(){ vec3 n = normalize(cross(dFdx(v), dFdy(v))); if (n.z < 0.) n = -n;
      float l = dot(n, normalize(vec3(-.55, .62, .50))), h = l < .12 ? .12 : l < .45 ? .38 : l < .80 ? .62 : .88;
      gl_FragColor = vec4(ramp(A, B, C, D, clamp(h + k, 0., 1.)), 1.); }`, { depthWrite: true, side: THREE.FrontSide }), n);
  const line = new THREE.InstancedMesh(geo, layer({ A: C.A }, `void main(){ vec3 s = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
    vec3 p = position + ${grow} * .04 / max(s, vec3(.01)) * step(.002, min(s.x, min(s.y, s.z))); gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(p, 1.); }`,
    `uniform vec3 A; void main(){ gl_FragColor = vec4(A * .6, 1.); }`, { depthWrite: true, side: THREE.BackSide }), n);
  line.instanceMatrix = mesh.instanceMatrix;
  for (const m of [mesh, line]) { m.frustumCulled = false; root.add(m); } mesh.renderOrder = order; line.renderOrder = order - 1;
  return { set(i, p, q, s, k = 0) { M.compose(p, q, s); mesh.setMatrixAt(i, M); tone.setX(i, k); }, done() { mesh.instanceMatrix.needsUpdate = tone.needsUpdate = true; } };
}
// Jittered low-poly rock, centred on the origin
const rockGeo = (seed, d = 0) => { const R = rng(seed), g = new THREE.IcosahedronGeometry(1, d), p = g.attributes.position, key = {};
  for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map(x => x.toFixed(3)).join(); key[k] ??= .78 + .3 * R(); p.setXYZ(i, p.getX(i) * key[k], p.getY(i) * key[k], p.getZ(i) * key[k]); }
  return g; };
export function create(root) {
  const C = { A: rgb(.17, .11, .09), B: rgb(.44, .34, .27), C: rgb(.66, .56, .44), D: rgb(.88, .82, .68) };
  const R = rng(7), V = (...a) => new THREE.Vector3(...a), N = 7;
  const big = solid(root, rockGeo(3), 1, C), crumbs = solid(root, rockGeo(9), N, C);
  const cr = Array.from({ length: N }, (_, i) => ({ ph: i / N, z: (R() - .5) * .5, y: (R() - .5) * .3, s: .09 + .06 * R(), a: R() * 6 }));
  const Q = new THREE.Quaternion(), E = new THREE.Euler();
  return t => {
    const a = t * Math.PI * 2; E.set(a * .5, 0, -a); Q.setFromEuler(E);
    big.set(0, V(.05, 0, 0), Q, V(.38, .33, .35)); big.done();
    cr.forEach((c, i) => { const n = (c.ph + t) % 1, s = c.s * (1 - n * .55); E.set(c.a + n * 5, n * 4, c.a); Q.setFromEuler(E);
      crumbs.set(i, V(-.15 - n * .95, c.y - n * n * .45, c.z * (.6 + n)), Q, V(s, s * .8, s), -.05); });
    crumbs.done();
  };
}

import { THREE, layer, rgb, clamp, easeOut, rng, lerp } from '8way-pixel-effects';
// Rock wall: blocky stone columns shove up one by one in an arc in front of the caster, stand, then topple into blocks.
export const info = { title: 'Rock wall', place: 'caster', cell: 128, frames: 16, fps: 18, loop: false, center: [.95, .75, 0], time: i => .02 + i * .055 };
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
  const C = { A: rgb(.18, .10, .07), B: rgb(.52, .33, .21), C: rgb(.76, .55, .34), D: rgb(.95, .82, .58) };
  const R = rng(12), V = (...a) => new THREE.Vector3(...a), RR = (a, b) => a + (b - a) * R(), N = 7, RAD = 1.35;
  const col = Array.from({ length: N }, (_, i) => { const f = i / (N - 1), a = lerp(-1.05, 1.05, f), mid = 1 - Math.abs(f - .5) * 2;
    return { p: V(Math.cos(a) * RAD, 0, Math.sin(a) * RAD), a, h: lerp(.75, 1.5, mid) * RR(.9, 1.1), w: RR(.36, .44), b: Math.abs(f - .5) * .22, rx: RR(-.08, .08), e: .62 + Math.abs(f - .5) * .1 }; });
  const box = new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0).toNonIndexed();
  const cols = solid(root, box, N, C, 'vec3(sign(position.x), step(.9, position.y), sign(position.z))');
  const NB = N * 4, blocks = solid(root, new THREE.BoxGeometry(1, 1, 1).toNonIndexed(), NB, C, 'sign(position)');
  const bl = []; col.forEach(c => { for (let k = 0; k < 4; k++) bl.push({ c, y: (k + .5) / 4 * c.h, v: V(Math.cos(c.a) * RR(.2, .9), RR(.4, 1.4), Math.sin(c.a) * RR(.2, .9) + RR(-.3, .3)), s: RR(.8, 1.0) }); });
  const Q = new THREE.Quaternion(), E = new THREE.Euler();
  return t => {
    col.forEach((c, i) => { const q = t - c.b, up = q < 0 || t >= c.e ? 0 : easeOut(q / .09, 3) * (1 + .08 * Math.exp(-q * 14) * Math.sin(q * 50));
      E.set(c.rx, -c.a, 0); Q.setFromEuler(E); cols.set(i, c.p, Q, V(c.w * .8, c.h * up, c.w * 1.25), q < .06 ? .12 : 0); });
    cols.done();
    bl.forEach((b, i) => { const q = t - b.c.e, n = q / .34; if (q < 0 || n > 1) { blocks.set(i, V(), Q, V(0, 0, 0)); return; }
      const z = b.c.w * .62 * b.s * (1 - n * .55), p = V(b.c.p.x + b.v.x * q, Math.max(z * .5, b.y + b.v.y * q - 7 * q * q), b.c.p.z + b.v.z * q);
      E.set(q * 5, -b.c.a + i, q * 7); Q.setFromEuler(E); blocks.set(i, p, Q, V(z, z * .9, z * 1.1)); });
    blocks.done();
  };
}

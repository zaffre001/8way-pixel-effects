import { THREE, layer, rgb, clamp, easeOut, rng, lerp } from '8way-pixel-effects';
// Boulder drop: a huge rock falls onto the target, slams down and splits in two halves that fall apart and crumble.
export const info = { title: 'Boulder drop', place: 'target', cell: 128, frames: 16, fps: 18, loop: false, center: [0, 1.0, 0], time: i => .02 + i * .05 };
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
  const C = { A: rgb(.13, .12, .17), B: rgb(.36, .35, .42), C: rgb(.58, .57, .62), D: rgb(.84, .84, .82) };
  const R = rng(17), V = (...a) => new THREE.Vector3(...a), RR = (a, b) => a + (b - a) * R(), RAD = .95, HIT = .16, SPLIT = .3;
  const half = new THREE.SphereGeometry(1, 6, 4, 0, Math.PI).toNonIndexed(), hp = half.attributes.position, R2 = rng(3), key = {};
  for (let i = 0; i < hp.count; i++) { const k = [hp.getX(i), hp.getY(i), hp.getZ(i)].map(x => x.toFixed(2)).join(); key[k] ??= Math.abs(hp.getZ(i)) < .01 ? 1 : .85 + .25 * R2(); hp.setXYZ(i, hp.getX(i) * key[k], hp.getY(i) * key[k], hp.getZ(i) * key[k]); }
  const cap = new THREE.CircleGeometry(1, 8).rotateY(Math.PI).rotateZ(Math.PI / 8).toNonIndexed(), both = new THREE.BufferGeometry();
  both.setAttribute('position', new THREE.Float32BufferAttribute([...half.attributes.position.array, ...cap.attributes.position.array], 3));
  const halves = solid(root, both, 2, C, 'normalize(position + 1e-4)', 6);
  const NC = 10, chunks = solid(root, rockGeo(6), NC, C);
  const ch = Array.from({ length: NC }, (_, i) => { const a = i / NC * 6.28 + RR(-.2, .2); return { a, sp: RR(1.2, 2.4), up: RR(1, 2.2), z: RR(.14, .22), b: i < 5 ? HIT : .58 + RR(0, .06) }; });
  const Q = new THREE.Quaternion(), E = new THREE.Euler(), O = V();
  return t => {
    const fall = clamp(t / HIT), y = lerp(2.35, RAD * .92, fall * fall), sq = t > HIT ? Math.exp(-(t - HIT) * 22) * .18 : 0, q = Math.max(0, t - SPLIT), n = clamp(q / .32);
    for (const k of [0, 1]) { const s = k ? -1 : 1;
      E.set(s * (q > 0 ? easeOut(q / .2, 2) * .6 : 0), k ? Math.PI : 0, 0); Q.setFromEuler(E);
      const gone = t > .6 ? 0 : 1, p = V(0, q > 0 ? Math.max(RAD * .55, y - q * q * 3) : y, s * (q > 0 ? .06 + easeOut(q / .25) * .45 : 0));
      halves.set(k, p, Q, V(RAD * (1 + sq), RAD * (1 - sq), RAD * (1 + sq)).multiplyScalar(gone), t > HIT && t < HIT + .06 ? .1 : 0); }
    halves.done();
    ch.forEach((c, i) => { const q = t - c.b, nn = q / .36; if (q < 0 || nn > 1) { chunks.set(i, O, Q, V(0, 0, 0)); return; }
      const r = .7 + c.sp * q, z = c.z * (1 - nn * .55) * (c.b > .4 ? 1.5 : 1); E.set(q * 7, c.a, q * 5); Q.setFromEuler(E);
      chunks.set(i, V(Math.cos(c.a) * r, Math.max(z * .6, .3 + c.up * q - 7 * q * q), Math.sin(c.a) * r * .9), Q, V(z, z * .85, z)); });
    chunks.done();
  };
}

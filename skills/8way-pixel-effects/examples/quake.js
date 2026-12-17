import { THREE, layer, rgb, clamp, rng, lerp } from '8way-pixel-effects';
// Quake: rings of ground slabs around the caster heave up and drop back as a wave runs outward, then the outer ring breaks into chunks.
export const info = { title: 'Quake', place: 'caster', cell: 128, frames: 16, fps: 16, loop: false, center: [0, .25, 0], time: i => .02 + i * .045 };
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
  const C = { A: rgb(.14, .12, .08), B: rgb(.38, .36, .22), C: rgb(.60, .56, .36), D: rgb(.84, .80, .58) };
  const R = rng(31), V = (...a) => new THREE.Vector3(...a), RR = (a, b) => a + (b - a) * R();
  const sl = []; [[.66, 8], [1.1, 12], [1.54, 16]].forEach(([r, n], ring) => { for (let i = 0; i < n; i++) { const a = (i + (ring % 2) * .5) / n * Math.PI * 2;
    sl.push({ r, a, ring, w: 2 * Math.PI * r / n * .82, d: .36 + ring * .04, j: RR(-.02, .02), tz: RR(-.2, .2) }); } });
  const box = new THREE.BoxGeometry(1, 1, 1).toNonIndexed(), slabs = solid(root, box, sl.length, C, 'sign(position)');
  const outer = sl.filter(s => s.ring === 2), chunks = solid(root, rockGeo(8), 6, C);
  const Q = new THREE.Quaternion(), E = new THREE.Euler(), WAVE = .17;
  return t => {
    sl.forEach((s, i) => { const q = t - (s.ring * WAVE + s.j), dur = s.ring === 2 ? .2 : .3, lift = q < 0 || q > dur ? 0 : Math.sin(q / (s.ring === 2 ? .4 : .3) * Math.PI);
      const h = (.16 + .2 * lift) * (lift > .02 ? 1 : 0); E.set(s.tz * lift, -s.a, -lift * .5); Q.setFromEuler(E);
      slabs.set(i, V(Math.cos(s.a) * s.r, -.12 + lift * .36, Math.sin(s.a) * s.r), Q, V(s.d, h, s.w).multiplyScalar(h > 0 ? 1 : 0), lift > .6 ? .1 : -.05); });
    slabs.done();
    outer.forEach((s, i) => { if (i % 3) return; for (let k = 0; k < 1; k++) { const q = t - 2 * WAVE - .2, n = q / .3, id = i / 3; if (q < 0 || n > 1) { chunks.set(id, V(), Q, V(0, 0, 0)); continue; }
      const a = s.a + (k - .5) * .2, r = s.r + q * .5, z = .46 * (1 - n * .45); E.set(q * 6, a, q * 9); Q.setFromEuler(E);
      chunks.set(id, V(Math.cos(a) * r, Math.max(z * .6, .4 + q * 1.4 - 8 * q * q), Math.sin(a) * r), Q, V(z, z, z)); } });
    chunks.done();
  };
}

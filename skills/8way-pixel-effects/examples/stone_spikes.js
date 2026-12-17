import { THREE, layer, rgb, clamp, easeOut, rng, lerp } from '8way-pixel-effects';
// Stone spikes: two rows of rough rock spikes punch up in a forward V one after another, hold, then crack into chunks.
export const info = { title: 'Stone spikes', place: 'caster', cell: 128, frames: 16, fps: 18, loop: false, center: [1.15, .65, 0], time: i => .02 + i * .052 };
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
  const C = { A: rgb(.16, .13, .14), B: rgb(.43, .39, .37), C: rgb(.64, .60, .53), D: rgb(.86, .84, .74) };
  const R = rng(4), V = (...a) => new THREE.Vector3(...a), RR = (a, b) => a + (b - a) * R();
  const sp = [];
  for (const side of [-1, 1]) for (let i = 0; i < 4; i++) { const f = i / 3, d = lerp(.55, 2.35, f), ang = side * .38;
    sp.push({ p: V(Math.cos(ang) * d, 0, Math.sin(ang) * d + side * RR(-.05, .05)), h: lerp(1.0, 1.85, f) * RR(.9, 1.1), w: lerp(.26, .4, f), b: f * .2 + (side > 0 ? .02 : 0), tilt: V(RR(-.15, .15), R() * 6, -RR(.15, .35)), e: .52 + f * .08 }); }
  sp.push({ p: V(.3, 0, 0), h: .85, w: .28, b: 0, tilt: V(0, 1, -.25), e: .5 });
  const geo = new THREE.CylinderGeometry(0, 1, 1, 4, 2).translate(0, .5, 0).toNonIndexed(), pp = geo.attributes.position, R2 = rng(2);
  for (let i = 0; i < pp.count; i++) if (pp.getY(i) > .3 && pp.getY(i) < .7) pp.setX(i, pp.getX(i) + .12 * (R2() - .5));
  const spikes = solid(root, geo, sp.length, C, 'vec3(normalize(position.xz + 1e-4).x, step(.95, position.y) * 1.5, normalize(position.xz + 1e-4).y)');
  const NC = sp.length * 2, chunks = solid(root, rockGeo(5), NC, C);
  const ch = []; sp.forEach(s => { for (let k = 0; k < 2; k++) ch.push({ s, y: (k + .5) / 2 * s.h * .8, v: V(RR(-.4, 1.2), RR(.6, 1.8), RR(-.8, .8)), z: RR(.16, .22) * (s.w / .3) }); });
  const Q = new THREE.Quaternion(), E = new THREE.Euler();
  return t => {
    sp.forEach((s, i) => { const q = t - s.b, up = q < 0 || t >= s.e ? 0 : easeOut(q / .08, 3) * (1 + .1 * Math.exp(-q * 16) * Math.sin(q * 55));
      E.set(s.tilt.x, s.tilt.y, s.tilt.z); Q.setFromEuler(E); spikes.set(i, s.p, Q, V(s.w * Math.min(1, up * 1.3), s.h * up, s.w * Math.min(1, up * 1.3)), q < .05 ? .12 : 0); });
    spikes.done();
    ch.forEach((c, i) => { const q = t - c.s.e, n = q / .32; if (q < 0 || n > 1) { chunks.set(i, V(), Q, V(0, 0, 0)); return; }
      const p = V(c.s.p.x + c.v.x * q, Math.max(.05, c.y + c.v.y * q - 6 * q * q), c.s.p.z + c.v.z * q); E.set(q * 8, i, q * 6); Q.setFromEuler(E);
      const z = c.z * (1 - n * .6); chunks.set(i, p, Q, V(z, z, z)); });
    chunks.done();
  };
}

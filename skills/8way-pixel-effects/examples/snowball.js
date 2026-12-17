import { THREE, layer, rgb, rng } from '8way-pixel-effects';
// Snowball: a lumpy packed snowball rolls forward, knocking off clumps of snow that tumble back and shrink. Loops.
export const info = { title: 'Snowball', place: 'projectile', cell: 64, frames: 8, fps: 14, loop: true, center: [-.3, 0, 0], time: i => i / 8 };
// Faceted solid: one tone per face lit from the top left, plus a dark back face one dot wider as its outline.
function solid(root, geo, C, N, order = 3) {
  const k = new THREE.InstancedBufferAttribute(new Float32Array(N), 1); geo.setAttribute('iK', k);
  const mesh = new THREE.InstancedMesh(geo, layer({ ...C }, `attribute float iK; varying vec3 v; varying float k; void main(){ k = iK; vec4 m = modelViewMatrix * instanceMatrix * vec4(position, 1.); v = m.xyz; gl_Position = projectionMatrix * m; }`, `uniform vec3 A, B, C, D; varying vec3 v; varying float k;
    void main(){ vec3 n = normalize(cross(dFdx(v), dFdy(v))); if (n.z < 0.) n = -n; float l = dot(n, normalize(vec3(-.55, .62, .5)));
      gl_FragColor = vec4(ramp(A, B, C, D, clamp((l < .12 ? .12 : l < .45 ? .38 : l < .8 ? .66 : .95) + k, 0., 1.)), 1.); }`, { depthWrite: true, side: THREE.FrontSide }), N);
  const line = new THREE.InstancedMesh(geo, layer({ A: C.A }, `void main(){ mat4 w = modelViewMatrix * instanceMatrix; vec4 m = w * vec4(position, 1.), o = w * vec4(0., 0., 0., 1.); vec3 d = m.xyz - o.xyz;
    m.xyz += length(d) > 1e-4 ? normalize(d) * .04 : vec3(0.); gl_Position = projectionMatrix * m; }`, `uniform vec3 A; void main(){ gl_FragColor = vec4(A * .6, 1.); }`, { depthWrite: true, side: THREE.BackSide }), N);
  line.instanceMatrix = mesh.instanceMatrix;
  for (const x of [mesh, line]) { x.frustumCulled = false; root.add(x); } mesh.renderOrder = order; line.renderOrder = order - 1;
  const Z = new THREE.Matrix4().makeScale(0, 0, 0);
  return { set(i, M, h = 0) { mesh.setMatrixAt(i, M || Z); k.setX(i, h); }, done() { mesh.instanceMatrix.needsUpdate = k.needsUpdate = true; } };
}
const lumpy = (detail, amp) => { const g = new THREE.IcosahedronGeometry(1, detail), p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = Math.sin(v.x * 12.9 + v.y * 78.2 + v.z * 37.7) * 43758.5; v.multiplyScalar(1 + amp * (k - Math.floor(k) - .5)); p.setXYZ(i, v.x, v.y, v.z); }
  return g; };
export function create(root) {
  const R = rng(61), V = (...a) => new THREE.Vector3(...a), RR = (a, b) => a + (b - a) * R();
  const C = { A: rgb(.20, .25, .42), B: rgb(.62, .70, .84), C: rgb(.86, .92, .98), D: rgb(1., 1., 1.) };
  const ball = solid(root, lumpy(1, .24), C, 1, 5);
  const NL = 7, lumps = Array.from({ length: NL }, (_, i) => ({ ph: i / NL, z: RR(-.3, .3), y: RR(-.3, .1), up: RR(.2, .7), s: RR(.12, .17), rot: V(RR(-1, 1), RR(-1, 1), RR(-1, 1)).normalize() }));
  const L = solid(root, lumpy(0, .35), C, NL);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Z = V(0, 0, 1);
  return t => {
    Q.setFromAxisAngle(Z, -t * 6.283); M.compose(V(0, 0, 0), Q, V(.44, .44, .44)); ball.set(0, M, 0); ball.done();
    lumps.forEach((b, i) => { const n = (b.ph + t) % 1, s = b.s * (1 - n) ** .7; if (s < .05) return L.set(i, null);
      const p = V(-.3 - n * .95, b.y + b.up * n - 1.1 * n * n, b.z * (1 + n)); Q.setFromAxisAngle(b.rot, n * 9 + i);
      M.compose(p, Q, V(s, s, s)); L.set(i, M, n < .15 ? .1 : -n * .25); });
    L.done();
  };
}

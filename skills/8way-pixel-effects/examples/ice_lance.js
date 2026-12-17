import { THREE, layer, rgb, rng } from '8way-pixel-effects';
// Ice lance: a long faceted crystal spear turns slowly as it flies, shedding cold shards that tumble back and shrink. Loops.
export const info = { title: 'Ice lance', place: 'projectile', cell: 64, frames: 8, fps: 14, loop: true, center: [-.26, 0, 0], time: i => i / 8 };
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
export function create(root) {
  const R = rng(3), V = (...a) => new THREE.Vector3(...a), RR = (a, b) => a + (b - a) * R();
  const C = { A: rgb(.05, .18, .34), B: rgb(.20, .55, .78), C: rgb(.56, .90, .96), D: rgb(.94, 1., 1.) };
  // Profile along the spear: short back point, long shaft, sharp head with a collar
  const prof = [[0, -.62], [.10, -.48], [.11, .12], [.16, .22], [.12, .3], [0, .78]].map(([x, y]) => new THREE.Vector2(x, y));
  const lance = solid(root, new THREE.LatheGeometry(prof, 6).rotateZ(-Math.PI / 2).toNonIndexed(), C, 1, 5);
  const sp = [[0, -.5], [1, 0], [0, .5]].map(([x, y]) => new THREE.Vector2(x, y));
  const NS = 8, shards = Array.from({ length: NS }, (_, i) => ({ ph: i / NS, a: i * 2.4 + RR(-.3, .3), w: RR(.12, .22), s: RR(.85, 1.2), rot: V(RR(-1, 1), RR(-1, 1), RR(-1, 1)).normalize(), spin: 1 + Math.floor(R() * 2) }));
  const S = solid(root, new THREE.LatheGeometry(sp, 4).toNonIndexed(), C, NS);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), X = V(1, 0, 0);
  return t => {
    Q.setFromAxisAngle(X, t * Math.PI / 3); M.compose(V(0, 0, 0), Q, V(1, 1, 1)); lance.set(0, M, 0); lance.done();
    shards.forEach((b, i) => { const n = (b.ph + t) % 1, s = .21 * b.s * (1 - n) ** .8;
      if (s < .045) return S.set(i, null);
      const p = V(-.5 - n * .72, Math.sin(b.a) * b.w * (.5 + n), Math.cos(b.a) * b.w * (.5 + n));
      Q.setFromAxisAngle(b.rot, (n * b.spin + b.ph) * 6.283); M.compose(p, Q, V(s * .6, s * 1.6, s * .6)); S.set(i, M, n < .2 ? .15 : 0); });
    S.done();
  };
}

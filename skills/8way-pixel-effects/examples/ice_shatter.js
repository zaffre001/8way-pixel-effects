import { THREE, layer, Bits, rgb, clamp, easeOut, rng, lerp } from '8way-pixel-effects';
// Ice shatter: a frozen block splits along dark cracks, shudders, then its eight big chunks blow apart, tumble and shrink away.
export const info = { title: 'Ice shatter', place: 'target', cell: 128, frames: 16, fps: 20, loop: false, center: [0, .85, 0], time: i => .02 + i * .03 };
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
  const R = rng(41), V = (...a) => new THREE.Vector3(...a), RR = (a, b) => a + (b - a) * R();
  const C = { A: rgb(.08, .16, .40), B: rgb(.34, .62, .92), C: rgb(.74, .88, 1.), D: rgb(1., 1., 1.) };
  const W = 1.35, H = 1.85, CRACK = .05, BURST = .15, Qb = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), .5);
  const blk = solid(root, new THREE.BoxGeometry(W, H, W).toNonIndexed(), C, 1, 4);
  const cut = V(RR(-.2, .2), RR(-.25, .25), RR(-.2, .2)), list = [];
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
    const lo = V(sx < 0 ? -W / 2 : cut.x, sy < 0 ? -H / 2 : cut.y, sz < 0 ? -W / 2 : cut.z), hi = V(sx < 0 ? cut.x : W / 2, sy < 0 ? cut.y : H / 2, sz < 0 ? cut.z : W / 2);
    const c = lo.clone().add(hi).multiplyScalar(.5), size = hi.clone().sub(lo), dir = V(sx, sy * .5, sz).applyQuaternion(Qb).normalize();
    list.push({ c, size, dir, v: dir.clone().multiplyScalar(RR(1.3, 1.8)).add(V(0, RR(.9, 1.5), 0)), rot: V(RR(-7, 7), RR(-7, 7), RR(-7, 7)), e: RR(.5, .6) }); }
  const g = new THREE.BoxGeometry(1, 1, 1, 2, 2, 2).toNonIndexed(), a = g.attributes.position, v = V();   // knock the corners and edges in so pieces look chipped
  for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i); const k = Math.sin(v.x * 41.3 + v.y * 17.9 + v.z * 63.1) * 9137.3; v.multiplyScalar(1 - .28 * (k - Math.floor(k))); a.setXYZ(i, v.x, v.y, v.z); }
  const P = solid(root, g, C, 8, 5);
  const bits = Array.from({ length: 14 }, () => { const v = V(RR(-1, 1), RR(.2, 1), RR(-1, 1)).normalize().multiplyScalar(RR(2., 3.2)), o = V(RR(-.5, .5), RR(.3, 1.6), RR(-.5, .5)), s = RR(.05, .08), L = RR(.15, .25);
    return t => { const q = t - BURST, n = q / L; if (q < 0 || n > 1) return null; const p = o.clone().addScaledVector(v, q); p.y -= 5 * q * q; return { p, v, s: s * (1 - n * .5), len: s * 2.4, heat: 1 - n * .6 }; }; });
  const B = new Bits(root, bits, C), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
  return t => {
    M.compose(V(0, H / 2, 0), Qb, V(1, 1, 1)); blk.set(0, t < CRACK ? M : null, 0); blk.done();
    list.forEach((c, i) => { if (t < CRACK || t > c.e) return P.set(i, null);
      const u = Math.max(0, t - BURST), gap = lerp(.02, .06, clamp((t - CRACK) / (BURST - CRACK))), sh = t < BURST ? Math.sin(t * 160 + i) * .02 : 0;
      const p = c.c.clone().applyQuaternion(Qb).addScaledVector(c.dir, gap + sh).add(V(0, H / 2, 0)).addScaledVector(c.v, u); p.y -= 4.5 * u * u;
      const n = clamp((t - BURST - .12) / (c.e - BURST - .12)), s = 1 - n * .45; p.y = Math.max(p.y, c.size.y * s * .4);
      E.set(c.rot.x * u, c.rot.y * u, c.rot.z * u); Q.setFromEuler(E).multiply(Qb);
      M.compose(p, Q, c.size.clone().multiplyScalar(s)); P.set(i, M, t < BURST ? (t - CRACK) * 2 : u < .04 ? .3 : 0); });
    P.done(); B.update(t);
  };
}

import { THREE, layer, Bits, rgb, clamp, easeOut, rng, lerp } from '8way-pixel-effects';
// Freeze: tall crystals spring up around the target, swing inward and close into one solid ice block with spikes on top.
export const info = { title: 'Freeze', place: 'target', cell: 128, frames: 16, fps: 18, loop: false, center: [0, 1.0, 0], time: i => .02 + i * .045 };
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
  const R = rng(29), V = (...a) => new THREE.Vector3(...a), RR = (a, b) => a + (b - a) * R();
  const C = { A: rgb(.06, .20, .34), B: rgb(.30, .66, .84), C: rgb(.70, .94, .98), D: rgb(.96, 1., 1.) };
  const prof = [[0, -.5], [1, -.42], [.9, .2], [0, .5]].map(([x, y]) => new THREE.Vector2(x, y));
  const N = 8, CLOSE = .22, BLOCK = .31, Up = V(0, 1, 0);
  const list = Array.from({ length: N }, (_, i) => { const a = (i + RR(-.25, .25)) / N * 6.283; return { out: V(Math.cos(a), 0, Math.sin(a)), r: RR(.78, .92), h: RR(1.7, 2.3) * (i % 2 ? .82 : 1), w: RR(.22, .28), b: (i * 3 % N) * .022, l0: RR(-.25, -.1), l1: RR(.12, .2), spin: R() * 6 }; });
  const S = solid(root, new THREE.LatheGeometry(prof, 5).toNonIndexed(), C, N, 5);
  const blk = solid(root, new THREE.BoxGeometry(1.3, 1.5, 1.3).toNonIndexed(), C, 1, 4);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Qs = new THREE.Quaternion(), Qb = new THREE.Quaternion().setFromAxisAngle(Up, .5);
  const bits = Array.from({ length: 12 }, (_, i) => { const a = i / 12 * 6.283 + RR(-.2, .2), v = V(Math.cos(a) * RR(1.2, 2.), RR(.3, 1.4), Math.sin(a) * RR(1.2, 2.)), y = RR(.3, 1.6), s = RR(.05, .08), L = RR(.16, .26);
    return t => { const q = t - BLOCK, n = q / L; if (q < 0 || n > 1) return null; const p = V(Math.cos(a) * .7, y, Math.sin(a) * .7).addScaledVector(v, q); p.y -= 4 * q * q; return { p, v, s: s * (1 - n * .5), len: s * 2.2, heat: 1 - n * .5 }; }; });
  const B = new Bits(root, bits, C);
  return t => {
    list.forEach((c, i) => { const q = t - c.b, g = q < 0 ? 0 : easeOut(q / .1, 3); if (!g) return S.set(i, null);
      const k = easeOut((t - CLOSE) / (BLOCK - CLOSE), 2), lean = lerp(c.l0, c.l1, k), r = lerp(c.r, c.r * .9, k), h = c.h * g, w = c.w * Math.min(1, g * 1.5) * (1 + k * .3);
      Q.setFromAxisAngle(V(-c.out.z, 0, c.out.x), lean).multiply(Qs.setFromAxisAngle(Up, c.spin)); const d = Up.clone().applyQuaternion(Q);
      M.compose(c.out.clone().multiplyScalar(r).addScaledVector(d, h * .5), Q, V(w, h, w)); S.set(i, M, q < .06 || Math.abs(t - BLOCK) < .03 ? .3 : 0); });
    const u = t - BLOCK, g = u < 0 ? 0 : easeOut(u / .06, 2);
    M.compose(V(0, .75 * g, 0), Qb, V(.85 + .15 * g, g, .85 + .15 * g)); blk.set(0, g ? M : null, u < .05 ? .35 : 0);
    S.done(); blk.done(); B.update(t);
  };
}

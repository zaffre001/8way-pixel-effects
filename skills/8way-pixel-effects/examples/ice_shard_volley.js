import { THREE, layer, Bits, rgb, clamp, rng, lerp } from '8way-pixel-effects';
// Ice shard volley: five small crystals are thrown forward one after another in a fan, then burst into chips where they stop.
export const info = { title: 'Ice shard volley', place: 'caster', cell: 128, frames: 16, fps: 20, loop: false, center: [1.35, .6, 0], time: i => .02 + i * .033 };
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
  const R = rng(17), V = (...a) => new THREE.Vector3(...a), RR = (a, b) => a + (b - a) * R();
  const C = { A: rgb(.10, .12, .40), B: rgb(.36, .48, .92), C: rgb(.70, .84, 1.), D: rgb(.98, .98, 1.) };
  const prof = [[0, -.5], [.75, -.12], [1, .1], [0, .5]].map(([x, y]) => new THREE.Vector2(x, y));
  const order = [2, 0, 4, 1, 3], list = order.map((k, i) => { const a = lerp(-.62, .62, k / 4); return { b: i * .055, dir: V(Math.cos(a), 0, Math.sin(a)), y: lerp(.95, 1.25, R()), D: RR(2.2, 2.6), spin: RR(-6, 6) }; });
  const S = solid(root, new THREE.LatheGeometry(prof, 5).rotateZ(-Math.PI / 2).toNonIndexed(), C, 5, 5);
  const FLY = .17, X = V(1, 0, 0), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion();
  const pos = (c, q) => { const d = .35 + (c.D - .35) * (1 - (1 - clamp(q / FLY)) ** 1.6); return c.dir.clone().multiplyScalar(d).setY(c.y - .25 * clamp(q / FLY) ** 2); };
  const bits = []; list.forEach(c => { for (let i = 0; i < 4; i++) { const v = V(RR(-.6, .9), RR(.4, 1.6), RR(-1.2, 1.2)), s = RR(.15, .2), L = RR(.2, .28);
    bits.push(t => { const q = t - c.b - FLY, n = q / L; if (q < 0 || n > 1) return null; const p = pos(c, FLY).addScaledVector(v, q); p.y -= 4 * q * q; return { p, v, s: s * (1 - n * .5), len: s * 2 * (1 - n * .4), heat: .9 - n * .5 }; }); }
    for (let i = 0; i < 3; i++) { const o = RR(.02, .12), s = RR(.1, .13); bits.push(t => { const q = t - c.b - o; if (q < 0 || q > FLY - .02) return null; const p = pos(c, q - .03 * (i + 1)); return { p, v: c.dir, s, len: s * 2.2, heat: .55 }; }); } });
  const B = new Bits(root, bits, C);
  return t => {
    list.forEach((c, i) => { const q = t - c.b; if (q < 0 || q > FLY + .01) return S.set(i, null);
      Q.setFromUnitVectors(X, c.dir).multiply(Q2.setFromAxisAngle(X, c.spin * q)); const g = Math.min(1, q / .03);
      M.compose(pos(c, q), Q, V(1.35 * g, .32 * g, .32 * g)); S.set(i, M, q < .04 ? .3 : 0); });
    S.done(); B.update(t);
  };
}

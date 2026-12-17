import { THREE, layer, Bits, rgb, clamp, easeOut, rng, lerp } from '8way-pixel-effects';
// Ice wall: thick flat slabs slide up out of the ground one after another across the front, stand, then crack and fall in chunks.
export const info = { title: 'Ice wall', place: 'caster', cell: 128, frames: 16, fps: 20, loop: false, center: [1.2, .75, 0], time: i => .02 + i * .045 };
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
  const R = rng(73), V = (...a) => new THREE.Vector3(...a), RR = (a, b) => a + (b - a) * R();
  const C = { A: rgb(.03, .19, .28), B: rgb(.16, .50, .60), C: rgb(.52, .87, .88), D: rgb(.92, 1., .97) };
  const N = 5, list = Array.from({ length: N }, (_, i) => { const z = lerp(-1.25, 1.25, i / (N - 1));
    return { p: V(1.25 + .42 * z, 0, z * .95), h: RR(1.4, 1.8) * (i % 2 ? .86 : 1), w: .66, d: .3, yaw: -.62 + RR(-.08, .08), tilt: RR(-.08, .08), b: i * .035, e: .42 + i * .025 }; });
  const S = solid(root, new THREE.BoxGeometry(1, 1, 1).toNonIndexed(), C, N, 5), P = solid(root, new THREE.BoxGeometry(1, 1, 1).toNonIndexed(), C, N * 3, 5);
  list.forEach(c => { c.q = new THREE.Quaternion().setFromEuler(new THREE.Euler(c.tilt, c.yaw, 0)); c.parts = [0, 1, 2].map(j => ({ y: (j + .5) / 3, v: V(RR(-.4, 1.), RR(.3, 1.2), RR(-.6, .6)), rot: V(RR(-8, 8), RR(-8, 8), RR(-8, 8)), L: RR(.2, .28) })); });
  const bits = []; list.forEach(c => { for (let i = 0; i < 3; i++) { const v = V(RR(-.6, .8), RR(1., 1.8), RR(-.8, .8)), s = RR(.045, .065);
    bits.push(t => { const q = t - c.b, n = q / .2; if (q < 0 || n > 1) return null; const p = c.p.clone().addScaledVector(v, q); p.y += .05 - 5 * q * q; return { p, v, s, len: s * 2.2, heat: .9 - n * .5 }; }); } });
  const B = new Bits(root, bits, C), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
  return t => {
    list.forEach((c, i) => { const q = t - c.b, g = q < 0 ? 0 : easeOut(q / .09, 3), h = c.h * g;
      M.compose(c.p.clone().add(V(0, h / 2, 0)), c.q, V(c.d, h, c.w)); S.set(i, g && t < c.e ? M : null, q < .06 ? .3 : c.e - t < .04 ? .25 : 0);
      c.parts.forEach((b, j) => { const u = t - c.e, n = u / b.L; if (u < 0 || n > 1) return P.set(i * 3 + j, null);
        const p = c.p.clone().add(V(0, c.h * b.y, 0)).addScaledVector(b.v, u); p.y = Math.max(.08, p.y - 6 * u * u); const s = 1 - n * .65;
        E.set(b.rot.x * u, b.rot.y * u, b.rot.z * u); Q.setFromEuler(E).multiply(c.q); M.compose(p, Q, V(c.d * s, c.h / 3 * s * .95, c.w * s)); P.set(i * 3 + j, M, u < .04 ? .25 : 0); }); });
    S.done(); P.done(); B.update(t);
  };
}

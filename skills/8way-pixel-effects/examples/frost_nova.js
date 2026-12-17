import { THREE, layer, rgb, clamp, easeOut, rng, lerp } from '8way-pixel-effects';
// Frost nova: a ring of crystals bursts out from the caster's feet leaning away, holds, then breaks into tumbling chunks.
export const info = { title: 'Frost nova', place: 'caster', cell: 128, frames: 16, fps: 20, loop: false, center: [0, .45, 0], time: i => .02 + i * .045 };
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
  const R = rng(7), V = (...a) => new THREE.Vector3(...a), RR = (a, b) => a + (b - a) * R();
  const C = { A: rgb(.07, .15, .36), B: rgb(.28, .60, .90), C: rgb(.64, .91, 1.), D: rgb(.97, 1., 1.) };
  const prof = [[0, -.5], [.85, -.34], [1, .08], [0, .5]].map(([x, y]) => new THREE.Vector2(x, y));
  const N = 13, list = Array.from({ length: N }, (_, i) => ({ a: (i + RR(-.2, .2)) / N * 6.283, r: RR(1.0, 1.2), h: RR(.8, 1.0) * (i % 2 ? .72 : 1), w: RR(.17, .22), lean: RR(.45, .7), spin: R() * 6, d: RR(0, .03), e: RR(.38, .48) }));
  const S = solid(root, new THREE.LatheGeometry(prof, 5).toNonIndexed(), C, N), P = solid(root, new THREE.LatheGeometry(prof, 4).toNonIndexed(), C, N * 3);
  const Up = V(0, 1, 0), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Qs = new THREE.Quaternion(), E = new THREE.Euler();
  list.forEach(c => { c.out = V(Math.cos(c.a), 0, Math.sin(c.a)); c.q = new THREE.Quaternion().setFromAxisAngle(V(c.out.z, 0, -c.out.x), c.lean).multiply(Qs.setFromAxisAngle(Up, c.spin)); c.dir = Up.clone().applyQuaternion(c.q);
    c.bits = [0, 1, 2].map(j => ({ f: .2 + j * .3, v: c.out.clone().multiplyScalar(RR(.8, 1.4)).add(V(0, RR(.6, 1.6), 0)), s: RR(.5, .7), rot: V(RR(-9, 9), RR(-9, 9), RR(-9, 9)), L: RR(.2, .3) })); });
  const U = { ...C, ring: { value: 0 }, fade: { value: 0 } };
  const frost = new THREE.Mesh(new THREE.PlaneGeometry(4, 4).rotateX(-Math.PI / 2), layer(U, `varying vec2 q; void main(){ q = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, /* glsl */`
    uniform vec3 A, B, C, D; uniform float ring, fade; varying vec2 q;
    void main(){ float r = length(q), n = fbm(q * 3.2 + 2.); float f = 1. - abs(r - ring * .85) / (.2 + ring * .32) + (n - .5) * 1.3 - fade * 2.;
      if (f < .15) discard; gl_FragColor = vec4(ramp(A, B, C, D, clamp(.14 + n * .42 + f * .15, 0., .66)), 1.); }`));
  frost.renderOrder = 1; root.add(frost);
  return t => {
    list.forEach((c, i) => { const q = t - c.d, g = q < 0 ? 0 : easeOut(q / .13, 3), on = g > 0 && t < c.e;
      const r = lerp(.3, c.r, g), h = c.h * g * (1 + .1 * Math.exp(-q * 16) * Math.sin(q * 50)), w = c.w * Math.min(1, g * 1.5);
      M.compose(c.out.clone().multiplyScalar(r).addScaledVector(c.dir, h * .5), c.q, V(w, h, w)); S.set(i, on ? M : null, q < .07 ? .3 : c.e - t < .05 ? .25 : 0);
      c.bits.forEach((b, j) => { const u = t - c.e, n = u / b.L; if (u < 0 || n > 1) return P.set(i * 3 + j, null);
        const p = c.out.clone().multiplyScalar(c.r).addScaledVector(c.dir, c.h * b.f).addScaledVector(b.v, u); p.y = Math.max(.05, p.y - 5 * u * u);
        E.set(b.rot.x * u, b.rot.y * u, b.rot.z * u); Q.setFromEuler(E).premultiply(c.q); const s = c.w * b.s * 1.6 * (1 - n * .6);
        M.compose(p, Q, V(s, s * 1.5, s)); P.set(i * 3 + j, M, n < .15 ? .2 : 0); }); });
    S.done(); P.done(); U.ring.value = easeOut(t / .15, 2) * 1.35; U.fade.value = clamp((t - .36) / .3);
  };
}

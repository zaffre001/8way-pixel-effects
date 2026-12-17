import { THREE, Bits, layer, rgb, rng } from '8way-pixel-effects';
// Blizzard: three slanted bands of thick snow sweep round the area at different heights, with heavy flakes riding along. Loops.
export const info = { title: 'Blizzard', place: 'target', cell: 128, frames: 16, fps: 20, loop: true, center: [0, .95, 0], time: i => i / 16 };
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
  const R = rng(53), V = (...a) => new THREE.Vector3(...a), RR = (a, b) => a + (b - a) * R();
  const C = { A: rgb(.16, .20, .42), B: rgb(.66, .74, .90), C: rgb(.88, .93, 1.), D: rgb(1., 1., 1.) };
  const bands = [[1.25, .45, .22, .0, 1], [1.6, 1.0, -.18, .3, 2], [1.75, 1.55, .2, -.15, 1]].map(([r, y, tx, tz, sp], i) => {
    const U = { ...C, seed: { value: i * 3.7 } }, g = new THREE.Group(); g.position.y = y; g.rotation.set(tx, 0, tz); root.add(g);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r * .92, .6, 64, 1, true), layer(U, `varying vec2 q; void main(){ q = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, /* glsl */`
      uniform vec3 A, B, C, D; uniform float seed; varying vec2 q;
      void main(){ float n = vn(vec2(q.x * 9. + seed, q.y * 1.6 + seed), vec2(9., 512.)), m = vn(vec2(q.x * 3. + seed * 2., seed), vec2(3., 512.));
        float f = n * .7 + m * .6 - abs(q.y - .5) * 1.5 - .28; if (f < .12) discard;
        float h = .3 + f * 1.1 + (gl_FrontFacing ? .1 : -.25); gl_FragColor = vec4(ramp(A, B, C, D, clamp(h, .05, 1.)), 1.); }`));
    m.frustumCulled = false; m.renderOrder = 2; g.add(m); return { m, sp }; });
  const flakes = Array.from({ length: 22 }, (_, i) => { const r = RR(1.0, 1.7), y = RR(.2, 1.8), a0 = R() * 6.283, sp = 1 + (i % 2), s = RR(.05, .075), tilt = RR(-.3, .3);
    return t => { const a = a0 - t * 6.283 * sp, p = V(Math.cos(a) * r, y + Math.sin(a) * tilt * r, Math.sin(a) * r); return { p, v: V(-Math.sin(a), 0, Math.cos(a)).negate(), s, len: s * 2.6, heat: .55 + .4 * ((i * .37) % 1) }; }; });
  const B = new Bits(root, flakes, C);
  return t => { bands.forEach(b => { b.m.rotation.y = t * 6.283 * b.sp; }); B.update(t); };
}

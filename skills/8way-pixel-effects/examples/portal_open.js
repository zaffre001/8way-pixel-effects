import { THREE, layer, rgb, clamp, easeOut, rng } from '8way-pixel-effects';
// Dimensional portal: a stone ring lands on the ground, spiral iris blades open on a swirling void, then close and the ring breaks apart.
export const info = { title: 'Portal open', place: 'target', cell: 128, frames: 16, fps: 16, loop: false, center: [0, .25, 0], time: i => .02 + i * .062 };
const VS = `varying vec3 v; void main(){ vec4 m = modelViewMatrix * vec4(position, 1.); v = m.xyz; gl_Position = projectionMatrix * m; }`;
const LIT = `uniform vec3 A, B, C, D; varying vec3 v; void main(){ vec3 n = normalize(cross(dFdx(v), dFdy(v))); if (n.z < 0.) n = -n;
  float l = dot(n, normalize(vec3(-.55, .62, .50))); float h = l < .12 ? .12 : l < .45 ? .36 : l < .80 ? .64 : .92; gl_FragColor = vec4(ramp(A, B, C, D, h), 1.); }`;
const OVS = `void main(){ vec4 m = modelViewMatrix * vec4(position, 1.); m.xyz += normalize((modelViewMatrix * vec4(normal, 0.)).xyz) * .036; gl_Position = projectionMatrix * m; }`;
const RAD = 1.5, NSEG = 8;
export function create(root) {
  const K = { A: rgb(.03, .14, .18), B: rgb(.10, .45, .50), C: rgb(.36, .84, .78), D: rgb(.88, 1., .94) };
  const U = { T: { value: 0 }, ap: { value: -1 }, brk: { value: 0 }, A: rgb(.18, .02, .26), B: rgb(.52, .10, .62), C: rgb(.95, .38, .80), D: rgb(1., .88, .96), M: K.A, N: K.B };
  const disk = new THREE.Mesh(new THREE.CircleGeometry(RAD - .04, 64).rotateX(-Math.PI / 2).translate(0, .03, 0), layer(U, `varying vec2 q; void main(){ q = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, /* glsl */`
    uniform float T, ap, brk; uniform vec3 A, B, C, D, M, N; varying vec2 q;
    void main(){ float r = length(q), a = atan(q.y, q.x), n = fbm(q * 2.6 + 4.);
      if (n - brk * 1.2 < -.05) discard;
      float s = fract(a * 6. / 6.2832 + r * .45 - ap * .25);
      if (r > ap + s * .55) { gl_FragColor = vec4(mix(M, N, s > .82 ? 1. : s > .3 ? .45 : 0.), 1.); return; }
      float sw = fbm(vec2(a * 2. / 6.2832 * 6. + r * 3. - T * 5., r * 4. - T * 6.));
      float h = clamp(.15 + sw * .55 + (1. - r / max(ap + .3, .1)) * .5, 0., 1.);
      gl_FragColor = vec4(ramp(A, B, C, D, h), 1.); }`));
  disk.frustumCulled = false; disk.renderOrder = 1; root.add(disk);
  const R = rng(3), segs = [];
  for (let i = 0; i < NSEG; i++) { const geo = new THREE.TorusGeometry(RAD, .12, 5, 7, 6.2832 / NSEG - .06).rotateX(Math.PI / 2).rotateY(-i * 6.2832 / NSEG).toNonIndexed(); geo.computeVertexNormals();
    const g = new THREE.Group(), m = new THREE.Mesh(geo, layer(K, VS, LIT, { depthWrite: true, side: THREE.FrontSide })), o = new THREE.Mesh(geo, layer({ A: K.A }, OVS, `uniform vec3 A; void main(){ gl_FragColor = vec4(A * .6, 1.); }`, { depthWrite: true, side: THREE.BackSide }));
    m.renderOrder = 4; o.renderOrder = 3; m.frustumCulled = o.frustumCulled = false; g.add(o, m); root.add(g);
    const a = (i + .5) * 6.2832 / NSEG; segs.push({ g, d: new THREE.Vector3(Math.cos(a), 0, Math.sin(a)), up: .8 + R(), s: R() * 2 - 1 }); }
  return t => { U.T.value = t;
    const land = easeOut(t / .14, 2), open = easeOut((t - .14) / .3, 2) - easeOut((t - .62) / .2, 2), br = clamp((t - .78) / .2);
    U.ap.value = -.6 + open * 1.95; U.brk.value = br; disk.visible = land > .95;
    segs.forEach(s => { const sc = br > .99 ? 0 : (.4 + .6 * land) * (1 - br * .8); s.g.visible = sc > .05; s.g.scale.setScalar(sc);
      s.g.position.copy(s.d).multiplyScalar(RAD * (1 - sc) + br * .7); s.g.position.y = .06 + br * s.up * .6 - br * br * .6 + (1 - land) * .5; s.g.rotation.set(br * s.s * 2, 0, br * s.s); }); };
}

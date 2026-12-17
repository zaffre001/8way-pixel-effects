import { THREE, layer, rgb, clamp, easeOut, rng } from '8way-pixel-effects';
// Pierce hit: a long needle of light runs straight through a ragged impact ring and four triangular splinters burst from the exit side.
export const info = { title: 'Pierce hit', place: 'target', cell: 128, frames: 8, fps: 20, loop: false, center: [.15, 1.0, 0], time: i => .01 + i * .04 };
const RING = .5, LEN = 2.5 * RING * 2;
export function create(root) {
  const R = rng(23), V = (...a) => new THREE.Vector3(...a), RR = (a, b) => a + (b - a) * R();
  const U = { A: rgb(.36, .12, .04), B: rgb(.92, .50, .10), C: rgb(1., .84, .38), D: rgb(1., 1., .9), fade: { value: 0 } };
  const g = new THREE.Group(); g.position.y = 1.0; root.add(g);
  // Ragged ring: a tilted annulus with saw-tooth outer edge and a torn inner edge, leaning back so it opens up in E and S
  const ring = new THREE.Mesh(new THREE.CircleGeometry(RING * 1.45, 64), layer(U, `varying vec2 q; void main(){ q = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, `
    uniform vec3 A, B, C, D; uniform float fade; varying vec2 q;
    void main(){ float r = length(q) / ${RING.toFixed(2)}, a = atan(q.y, q.x), n = vn(vec2(a * 2.2 + 5., 0.), vec2(512.));
      float saw = abs(fract(a * 11. / 6.2832 + n * .6) - .5) * 2.;
      float outer = 1. + .38 * (1. - saw) * (.5 + n), inner = .58 + .14 * n;
      if (r > outer || r < inner + fade * .3) discard;
      if (vn(vec2(a * 1.6 + 2., 3.), vec2(512.)) < fade * 1.25 - .15) discard;
      float h = .95 - abs(r - .8) * 1.4 - fade * .45; gl_FragColor = vec4(ramp(A, B, C, D, clamp(h, 0., 1.)), 1.); }`));
  ring.quaternion.setFromUnitVectors(V(0, 0, 1), V(.62, .78, 0)); ring.renderOrder = 1; g.add(ring);
  // Needle: a short sharp tip and a long tapered tail along +X, bright down the middle
  const lit = (o = {}) => layer(U, `varying vec3 v; varying float x; void main(){ x = position.x; vec4 m = modelViewMatrix * vec4(position, 1.); v = m.xyz; gl_Position = projectionMatrix * m; }`, `
    uniform vec3 A, B, C, D; varying vec3 v; varying float x;
    void main(){ vec3 n = normalize(cross(dFdx(v), dFdy(v))); if (n.z < 0.) n = -n; float l = dot(n, normalize(vec3(-.55, .62, .5)));
      float h = l < .2 ? .45 : l < .6 ? .7 : .95;
      gl_FragColor = vec4(ramp(A, B, C, D, clamp(h + x * .06, 0., 1.)), 1.); }`, { depthWrite: true, side: THREE.FrontSide, ...o });
  const tip = new THREE.ConeGeometry(.13, LEN * .35, 6).rotateZ(-Math.PI / 2).translate(LEN * .175 + LEN * .1, 0, 0);
  const tail = new THREE.ConeGeometry(.13, LEN * .65, 6).rotateZ(Math.PI / 2).translate(-LEN * .325 + LEN * .1, 0, 0);
  const needle = new THREE.Group(); g.add(needle); needle.rotation.set(0, -.42, -.1);
  for (const geo of [tip, tail]) { const m = new THREE.Mesh(geo, lit()); m.renderOrder = 4; needle.add(m);
    const o = new THREE.Mesh(geo, layer({ A: U.A }, `void main(){ vec4 m = modelViewMatrix * vec4(position, 1.); m.xyz += normalize(normalMatrix * normal) * .036; gl_Position = projectionMatrix * m; }`, `uniform vec3 A; void main(){ gl_FragColor = vec4(A, 1.); }`, { depthWrite: true, side: THREE.BackSide })); o.renderOrder = 3; needle.add(o); }
  // Four triangular splinters leaving the exit side
  const tri = new THREE.ConeGeometry(1, 1, 3).rotateZ(-Math.PI / 2), sp = [];
  for (let i = 0; i < 4; i++) { const a = i / 4 * 6.2832 + .6 + RR(-.2, .2), d = V(1, Math.cos(a) * .9, Math.sin(a) * .9).normalize(), s = RR(.9, 1.1);
    const m = new THREE.Mesh(tri, lit()), o = new THREE.Mesh(tri, layer({ A: U.A }, `void main(){ vec4 m = modelViewMatrix * vec4(position, 1.); m.xyz += normalize(normalMatrix * normal) * .036; gl_Position = projectionMatrix * m; }`, `uniform vec3 A; void main(){ gl_FragColor = vec4(A, 1.); }`, { depthWrite: true, side: THREE.BackSide }));
    m.renderOrder = 6; o.renderOrder = 5; const grp = new THREE.Group(); grp.add(o, m); g.add(grp); sp.push({ grp, d, s, spin: RR(3, 5) * (i % 2 ? 1 : -1) }); }
  const Q = new THREE.Quaternion(), X = V(1, 0, 0);
  return t => {
    const th = clamp((t - .14) / .18); needle.position.x = .35 * easeOut(t / .2) + th * .3; needle.scale.set(1 - th * .35, 1 - th * .6, 1 - th * .6); needle.visible = th < .9;
    ring.scale.setScalar(.8 + .3 * easeOut(t / .1)); U.fade.value = clamp((t - .1) / .2); ring.visible = t < .3;
    sp.forEach(p => { const q = t, n = clamp((q - .02) / .28), sc = (1 - n * .5) * p.s * (q < .02 ? 0 : 1);
      p.grp.position.copy(p.d).multiplyScalar(RING * .35 + 1.1 * easeOut(q / .3, 2)).add(V(RING * .5, 0, 0));
      Q.setFromUnitVectors(X, p.d); p.grp.quaternion.copy(Q); p.grp.rotateX(q * p.spin); p.grp.scale.set(.5 * sc, .1 * sc, .3 * sc); p.grp.visible = n < 1; });
  };
}

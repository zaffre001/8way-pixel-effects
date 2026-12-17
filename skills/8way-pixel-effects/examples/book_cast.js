import { THREE, Bits, layer, rgb, rng } from '8way-pixel-effects';
// Spellbook: an open book hovers and bobs in front of the caster while pages tear loose and flutter up and away.
export const info = { title: 'Spellbook', place: 'caster', cell: 128, frames: 16, fps: 16, loop: true, center: [.6, 1.4, 0], time: i => i / 16 };
const VS = `varying vec3 v; void main(){ vec4 m = modelViewMatrix * vec4(position, 1.); v = m.xyz; gl_Position = projectionMatrix * m; }`;
const LIT = `uniform vec3 A, B, C, D; uniform float K; varying vec3 v; void main(){ vec3 n = normalize(cross(dFdx(v), dFdy(v))); if (n.z < 0.) n = -n;
  float l = dot(n, normalize(vec3(-.55, .62, .50))); float h = l < .12 ? .12 : l < .45 ? .36 : l < .80 ? .64 : .92; gl_FragColor = vec4(ramp(A, B, C, D, clamp(h + K, 0., 1.)), 1.); }`;
const OVS = `void main(){ vec4 m = modelViewMatrix * vec4(position, 1.); m.xyz += normalize((modelViewMatrix * vec4(normal, 0.)).xyz) * .036; gl_Position = projectionMatrix * m; }`;
// One lit mesh plus a dark back face one dot thicker behind it
const solid = (geo, C, k = 0) => { geo = geo.index ? geo.toNonIndexed() : geo; geo.computeVertexNormals(); const g = new THREE.Group(); g.U = { ...C, K: { value: k } };
  const m = new THREE.Mesh(geo, layer(g.U, VS, LIT, { depthWrite: true, side: THREE.FrontSide })), o = new THREE.Mesh(geo, layer({ A: C.A }, OVS, `uniform vec3 A; void main(){ gl_FragColor = vec4(A * .6, 1.); }`, { depthWrite: true, side: THREE.BackSide }));
  m.renderOrder = 4; o.renderOrder = 3; m.frustumCulled = o.frustumCulled = false; g.add(o, m); return g; };
export function create(root) {
  const CV = { A: rgb(.18, .04, .08), B: rgb(.50, .10, .20), C: rgb(.78, .26, .30), D: rgb(1., .62, .50) };
  const PG = { A: rgb(.32, .20, .10), B: rgb(.80, .70, .52), C: rgb(.96, .90, .74), D: rgb(1., 1., .95) };
  const book = new THREE.Group(); book.position.set(.55, 1.15, 0); book.rotation.set(.15, .75, 0); book.scale.setScalar(1.6); root.add(book);
  for (const s of [-1, 1]) { const half = new THREE.Group(); half.rotation.x = s * .42; book.add(half);
    const cov = solid(new THREE.BoxGeometry(1.05, .07, .74).translate(0, 0, s * .37), CV); half.add(cov);
    const pg = solid(new THREE.BoxGeometry(.95, .12, .66).translate(0, .09, s * .35), PG); half.add(pg); }
  const R = rng(9), V = (...a) => new THREE.Vector3(...a), N = 6, pages = [];
  for (let i = 0; i < N; i++) { const g = solid(new THREE.BoxGeometry(.62, .07, .48), PG, -.05); root.add(g);
    pages.push({ g, ph: i / N, side: i % 2 ? 1 : -1, sw: .5 + .6 * R(), up: .9 + .5 * R(), fw: .3 + .9 * R(), r: R() * 6 }); }
  const G = { A: rgb(.30, .14, .02), B: rgb(.85, .55, .10), C: rgb(1., .85, .35), D: rgb(1., 1., .85) };
  const sp = Array.from({ length: 8 }, (_, i) => { const ph = i / 8, a = R() * 6.28, d = .3 + .4 * R();
    return t => { const n = (ph + t) % 1; if (n > .7) return null; return { p: V(.55 + Math.cos(a) * d * n * 2, 1.3 + n * 1.0, Math.sin(a) * d * n * 2), v: V(0, 1, 0), s: .05, len: .09, heat: .9 - n }; }; });
  const B = new Bits(root, sp, G);
  return t => { book.position.y = 1.15 + .07 * Math.sin(t * 6.2832);
    pages.forEach(p => { const n = (p.ph + t) % 1, k = Math.min(1, n * 5), s = n < .7 ? 1 : 1 - (n - .7) / .3;
      p.g.visible = s > .2 && k > .3; p.g.scale.setScalar(Math.max(s, .01) * (.6 + .4 * k));
      p.g.position.set(.55 + p.fw * n * 1.0, 1.3 + p.up * n * 1.1 - n * n * .3, p.side * (.2 + p.sw * n * 1.3));
      p.g.rotation.set(p.r + n * 9 * p.side, n * 4, Math.sin(n * 12 + p.r) * .9); });
    B.update(t); };
}

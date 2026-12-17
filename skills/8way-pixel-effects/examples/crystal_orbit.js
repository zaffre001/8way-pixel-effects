import { THREE, Bits, layer, rgb, rng } from '8way-pixel-effects';
// Crystal orbit: three cut crystals spin on a tilted orbit around the body, trailing a few sparks.
export const info = { title: 'Crystal orbit', place: 'caster', cell: 128, frames: 16, fps: 16, loop: true, split: 1.0, center: [0, 1.0, 0], time: i => i / 16 };
const VS = `varying vec3 v; void main(){ vec4 m = modelViewMatrix * vec4(position, 1.); v = m.xyz; gl_Position = projectionMatrix * m; }`;
const LIT = `uniform vec3 A, B, C, D; uniform float K; varying vec3 v; void main(){ vec3 n = normalize(cross(dFdx(v), dFdy(v))); if (n.z < 0.) n = -n;
  float l = dot(n, normalize(vec3(-.55, .62, .50))); float h = l < .12 ? .12 : l < .45 ? .36 : l < .80 ? .64 : .92; gl_FragColor = vec4(ramp(A, B, C, D, clamp(h + K, 0., 1.)), 1.); }`;
const OVS = `void main(){ vec4 m = modelViewMatrix * vec4(position, 1.); m.xyz += normalize((modelViewMatrix * vec4(normal, 0.)).xyz) * .05; gl_Position = projectionMatrix * m; }`;
// One lit mesh plus a dark back face one dot thicker behind it
const solid = (geo, C, k = 0) => { geo = geo.index ? geo.toNonIndexed() : geo; geo.computeVertexNormals(); const g = new THREE.Group(); g.U = { ...C, K: { value: k } };
  const m = new THREE.Mesh(geo, layer(g.U, VS, LIT, { depthWrite: true, side: THREE.FrontSide })), o = new THREE.Mesh(geo, layer({ A: C.A }, OVS, `uniform vec3 A; void main(){ gl_FragColor = vec4(A * .6, 1.); }`, { depthWrite: true, side: THREE.BackSide }));
  m.renderOrder = 4; o.renderOrder = 3; m.frustumCulled = o.frustumCulled = false; g.add(o, m); return g; };
const RAD = 1.4;
export function create(root) {
  const C = { A: rgb(.12, .04, .30), B: rgb(.32, .24, .84), C: rgb(.56, .76, 1.), D: rgb(.95, 1., 1.) };
  const pts = [[0, -.95], [.45, -.2], [.45, .28], [0, .95]].map(([x, y]) => new THREE.Vector2(x, y));
  const V = (...a) => new THREE.Vector3(...a), pos = a => V(Math.cos(a) * RAD, 1.0 + .32 * Math.sin(a + .7), Math.sin(a) * RAD), cr = [];
  for (let i = 0; i < 3; i++) { const g = solid(new THREE.LatheGeometry(pts, 6), C); root.add(g); cr.push(g); }
  const bits = []; for (let i = 0; i < 3; i++) for (let j = 1; j <= 2; j++) bits.push(t => { const a = i * 2.0944 + t * 6.2832 - j * .32; return { p: pos(a), v: V(-Math.sin(a), 0, Math.cos(a)), s: .085 - j * .012, len: .16 - j * .03, heat: .9 - j * .2 }; });
  const B = new Bits(root, bits, C);
  return t => { cr.forEach((g, i) => { const a = i * 2.0944 + t * 6.2832; g.position.copy(pos(a)); g.rotation.set(.25, t * 12.566 + i, .2 * Math.sin(a)); }); B.update(t); };
}

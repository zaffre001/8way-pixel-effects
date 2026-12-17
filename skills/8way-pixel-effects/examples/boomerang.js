import { THREE, layer, rgb } from '8way-pixel-effects';
// Boomerang: a bent wooden boomerang whirls level while two curved wind trails stream from its tips and break into dashes.
export const info = { title: 'Boomerang', place: 'projectile', cell: 128, frames: 8, fps: 16, loop: true, center: [-.75, .05, .25], time: i => i / 8 };
// Flat-toned solid with a dark back face one dot thicker behind it
const smooth = g => { g = g.index ? g.toNonIndexed() : g; g.computeVertexNormals(); const p = g.attributes.position, n = g.attributes.normal, m = new Map(), key = i => [p.getX(i), p.getY(i), p.getZ(i)].map(x => x.toFixed(3)).join();
  for (let i = 0; i < p.count; i++) { const k = key(i), a = m.get(k) || [0, 0, 0]; a[0] += n.getX(i); a[1] += n.getY(i); a[2] += n.getZ(i); m.set(k, a); }
  const o = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const a = m.get(key(i)), l = Math.hypot(...a) || 1; o.set([a[0] / l, a[1] / l, a[2] / l], i * 3); }
  g.setAttribute("oN", new THREE.BufferAttribute(o, 3)); return g; };
const solid = (geo, c, parent) => { const g = smooth(geo);
  const m = new THREE.Mesh(g, layer(c, `varying vec3 v; void main(){ vec4 m = modelViewMatrix * vec4(position, 1.); v = m.xyz; gl_Position = projectionMatrix * m; }`,
    `uniform vec3 A, B, C, D; varying vec3 v; void main(){ vec3 n = normalize(cross(dFdx(v), dFdy(v))); if (n.z < 0.) n = -n; float l = dot(n, normalize(vec3(-.55, .62, .50)));
      gl_FragColor = vec4(ramp(A, B, C, D, l < .12 ? .14 : l < .45 ? .38 : l < .8 ? .66 : .93), 1.); }`, { depthWrite: true, side: THREE.FrontSide }));
  const o = new THREE.Mesh(g, layer({ A: c.A }, `attribute vec3 oN; void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position + oN * .036, 1.); }`,
    `uniform vec3 A; void main(){ gl_FragColor = vec4(A * .6, 1.); }`, { depthWrite: true, side: THREE.BackSide }));
  m.renderOrder = 3; o.renderOrder = 2; m.frustumCulled = o.frustumCulled = false; parent.add(o, m); return m; };
export function create(root) {
  const W = { A: rgb(.26, .10, .04), B: rgb(.64, .33, .12), C: rgb(.88, .58, .26), D: rgb(1., .86, .56) };
  const bank = new THREE.Group(); bank.rotation.x = .25; root.add(bank);
  const sp = new THREE.Group(); bank.add(sp);
  const sh = new THREE.Shape(); [[-.62, .74], [-.42, .88], [.30, .14], [.36, 0], [.30, -.14], [-.42, -.88], [-.62, -.74], [.04, 0]].forEach(([x, y], i) => i ? sh.lineTo(x, y) : sh.moveTo(x, y));
  solid(new THREE.ExtrudeGeometry(sh, { depth: .12, bevelEnabled: false }).translate(.12, 0, -.06).rotateX(-Math.PI / 2), W, sp);
  const U = { T: { value: 0 }, A: rgb(.08, .22, .32), B: rgb(.36, .70, .80), C: rgb(.70, .93, .98), D: rgb(.97, 1., 1.) };
  const M = layer(U, `varying float u; void main(){ u = uv.x; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    `uniform float T; uniform vec3 A, B, C, D; varying float u; void main(){ float d = fract(u * 5. - T * 3.); if (d > 1. - u * .75 || u > .97) discard; gl_FragColor = vec4(ramp(A, B, C, D, .9 - u * .6), 1.); }`);
  for (const s of [-1, 1]) {
    const pts = Array.from({ length: 9 }, (_, i) => { const f = i / 8; return new THREE.Vector3(-.15 - f * 2.0, s * .08 + .02, s * (.72 - .25 * f) + .7 * f * f); });
    const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, .058, 5), M); m.frustumCulled = false; m.renderOrder = 1; bank.add(m); }
  return t => { sp.rotation.y = -t * Math.PI * 2; U.T.value = t; };
}

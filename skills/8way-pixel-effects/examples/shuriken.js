import { THREE, layer, rgb } from '8way-pixel-effects';
// Shuriken: a flat four-point steel star spins level with short arcs whipping behind each point.
export const info = { title: 'Shuriken', place: 'projectile', cell: 64, frames: 8, fps: 16, loop: true, center: [0, .02, 0], time: i => i / 8 };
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
  const C = { A: rgb(.13, .09, .22), B: rgb(.36, .32, .52), C: rgb(.64, .62, .80), D: rgb(.94, .94, 1.) };
  const lay = new THREE.Group(); lay.rotation.x = -Math.PI / 2 + .12; root.add(lay);
  const sp = new THREE.Group(); lay.add(sp);
  const sh = new THREE.Shape(), Rt = .78, Ri = .2;
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2, b = a + Math.PI / 4;
    k ? sh.lineTo(Math.cos(a) * Rt, Math.sin(a) * Rt) : sh.moveTo(Rt, 0);
    sh.lineTo(Math.cos(a + .2) * .3, Math.sin(a + .2) * .3); sh.lineTo(Math.cos(b) * Ri, Math.sin(b) * Ri); sh.lineTo(Math.cos(b + Math.PI / 4 - .2) * .3, Math.sin(b + Math.PI / 4 - .2) * .3); }
  const hole = new THREE.Path(); hole.absarc(0, 0, .085, 0, Math.PI * 2, true); sh.holes.push(hole);
  solid(new THREE.ExtrudeGeometry(sh, { depth: .11, bevelEnabled: false, curveSegments: 6 }).translate(0, 0, -.055), C, sp);
  const W = layer({ A: C.A, B: rgb(.62, .55, .90), C: rgb(.85, .82, 1.), D: C.D }, `varying float u; void main(){ u = uv.x; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    `uniform vec3 A, B, C, D; varying float u; void main(){ if (u > .9) discard; gl_FragColor = vec4(ramp(A, B, C, D, .8 - u * .5), 1.); }`);
  for (let k = 0; k < 4; k++) { const a = new THREE.Mesh(new THREE.TorusGeometry(.7, .05, 4, 10, .9), W); a.rotation.z = k * Math.PI / 2 + .06; a.frustumCulled = false; sp.add(a); }
  return t => { sp.rotation.z = -t * Math.PI; };
}

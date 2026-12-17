import { THREE, layer, rgb } from '8way-pixel-effects';
// Throwing knife: a solid steel knife with a wrapped handle tumbles end over end, a pale arc trailing its point.
export const info = { title: 'Throwing knife', place: 'projectile', cell: 64, frames: 8, fps: 16, loop: true, center: [.05, 0, 0], time: i => i / 8 };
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
  const steel = { A: rgb(.12, .16, .26), B: rgb(.45, .52, .62), C: rgb(.75, .82, .88), D: rgb(.97, 1., 1.) };
  const wrap = { A: rgb(.24, .04, .06), B: rgb(.62, .12, .14), C: rgb(.86, .30, .24), D: rgb(1., .62, .46) };
  const tilt = new THREE.Group(); tilt.rotation.x = .45; root.add(tilt);
  const sp = new THREE.Group(); tilt.add(sp);
  const sh = new THREE.Shape(); [[0, .12], [.55, .12], [.92, 0], [.5, -.10], [0, -.10]].forEach(([x, y], i) => i ? sh.lineTo(x, y) : sh.moveTo(x, y));
  solid(new THREE.ExtrudeGeometry(sh, { depth: .1, bevelEnabled: false }).translate(-.02, 0, -.05), steel, sp);
  solid(new THREE.BoxGeometry(.08, .36, .14), steel, sp);
  solid(new THREE.CylinderGeometry(.07, .08, .42, 6).rotateZ(Math.PI / 2).translate(-.25, 0, 0), wrap, sp);
  solid(new THREE.TorusGeometry(.09, .04, 4, 8).translate(-.53, 0, 0), steel, sp);
  const arc = new THREE.Mesh(new THREE.TorusGeometry(.9, .055, 4, 24, 1.7), layer({ A: steel.A, B: rgb(.55, .78, .92), C: rgb(.82, .95, 1.), D: steel.D },
    `varying float u; void main(){ u = uv.x; vec3 p = position; p.xy *= 1. - u * .1; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`,
    `uniform vec3 A, B, C, D; varying float u; void main(){ if (fract(u * 3.) > 1. - u * .7 || u > .95) discard; gl_FragColor = vec4(ramp(A, B, C, D, .85 - u * .55), 1.); }`));
  arc.frustumCulled = false; arc.renderOrder = 1; sp.add(arc);
  return t => { sp.rotation.z = -t * Math.PI * 2; };
}

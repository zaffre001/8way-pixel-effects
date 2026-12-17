import { THREE, layer, rgb } from '8way-pixel-effects';
// Halo: a tilted solid gold ring hovers above the head while short and long rays turn around it and pulse. Loops.
export const info = { title: 'Halo', place: 'caster', cell: 128, frames: 16, fps: 14, loop: true, center: [0, 2.0, 0], time: i => i / 16 };
const C = { A: rgb(.44, .12, .12), B: rgb(.98, .60, .32), C: rgb(1., .86, .58), D: rgb(1., 1., .92) };
const VS = `varying vec3 v, lp; void main(){ lp = position; vec4 m = modelViewMatrix * vec4(position, 1.); v = m.xyz; gl_Position = projectionMatrix * m; }`;
const CUT = `if (fade > 0. && fbm(lp.xy * 4. + lp.z * 3. + 5.) < fade) discard;`;
const FS = `uniform vec3 A, B, C, D; uniform float k, fade; varying vec3 v, lp; void main(){ ${CUT}
  vec3 n = normalize(cross(dFdx(v), dFdy(v))); if (n.z < 0.) n = -n; float l = dot(n, normalize(vec3(-.55, .62, .5)));
  float h = l < .12 ? .1 : l < .45 ? .36 : l < .8 ? .66 : .95; gl_FragColor = vec4(ramp(A, B, C, D, clamp(h + k, 0., 1.)), 1.); }`;
// A lit solid with one tone per face and a dark back face one dot larger behind it.
function solid(parent, geo, C) {
  geo.computeBoundingBox(); const c = geo.boundingBox.getCenter(new THREE.Vector3()), s = geo.boundingBox.getSize(new THREE.Vector3()); geo.translate(-c.x, -c.y, -c.z);
  const U = { ...C, k: { value: 0 }, fade: { value: 0 } }, g = new THREE.Group(); g.position.copy(c);
  const m = new THREE.Mesh(geo, layer(U, VS, FS, { depthWrite: true, side: THREE.FrontSide }));
  const o = new THREE.Mesh(geo, layer(U, VS, `uniform vec3 A; uniform float fade; varying vec3 v, lp; void main(){ ${CUT} gl_FragColor = vec4(A * .62, 1.); }`, { depthWrite: true, side: THREE.BackSide }));
  o.scale.set(1 + .07 / Math.max(s.x, .05), 1 + .07 / Math.max(s.y, .05), 1 + .07 / Math.max(s.z, .05)); m.renderOrder = 3; o.renderOrder = 2; m.frustumCulled = o.frustumCulled = false;
  g.add(m, o); parent.add(g); g.U = U; return g;
}
export function create(root) {
  const tilt = new THREE.Group(); tilt.position.y = 2.2; tilt.rotation.set(0, 0, -.28); root.add(tilt);
  const ring = solid(tilt, new THREE.TorusGeometry(.8, .11, 6, 24).rotateX(Math.PI / 2), C);
  const spin = new THREE.Group(); tilt.add(spin); const rays = [];
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, arm = new THREE.Group(); arm.rotation.y = -a; spin.add(arm);
    const g = solid(arm, new THREE.OctahedronGeometry(1, 0).scale(.5, .1, .14), C); g.position.set(.96, 0, 0); rays.push({ g, a, long: i % 2 === 0 }); }
  return t => { const T = t * 6.2832, rot = t * Math.PI / 3; spin.rotation.y = -rot; tilt.position.y = 2.2 + .05 * Math.sin(T);
    ring.U.k.value = .08 + .08 * Math.sin(T);
    rays.forEach(r => { const d = r.a + rot - T, p = .5 + .5 * Math.cos(d), L = (r.long ? .7 : .4) * (.65 + .5 * p);
      r.g.scale.set(L, 1, 1); r.g.position.x = .9 + L / 2; r.g.U.k.value = .25 * p * p; }); };
}

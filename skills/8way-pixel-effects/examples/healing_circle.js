import { THREE, Bits, layer, rgb, rng } from '8way-pixel-effects';
// Healing circle: eight solid petals of light turn slowly on the ground inside a dashed ring while motes drift up. Loops.
export const info = { title: 'Healing circle', place: 'caster', cell: 128, frames: 16, fps: 14, loop: true, center: [0, .45, 0], time: i => i / 16 };
const C = { A: rgb(.04, .22, .32), B: rgb(.24, .68, .78), C: rgb(.64, .95, .90), D: rgb(.95, 1., 1.) };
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
  const ring = new THREE.Group(); root.add(ring); const P = [];
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, g = solid(ring, new THREE.OctahedronGeometry(1, 1).scale(.42, .1, .19), C);
    g.position.set(Math.cos(a) * .98, .14, Math.sin(a) * .98); g.rotation.set(0, -a, .32); P.push({ g, a }); }
  const U = { ...C, T: { value: 0 } };
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4).rotateX(-Math.PI / 2).translate(0, .01, 0), layer(U, `varying vec2 q; void main(){ q = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, `
    uniform vec3 A, B, C, D; uniform float T; varying vec2 q;
    void main(){ float r = length(q), a = atan(q.y, q.x) / 6.2832, h = -1.;
      if (r > 1.44 && r < 1.58 && fract(a * 16. + T) < .62) h = .45 + .2 * step(r, 1.5);
      if (r > .44 && r < .58) h = .3 + .35 * vn(vec2(a * 12. - T * 12., 0.), vec2(12., 512.));
      if (h < 0.) discard; gl_FragColor = vec4(ramp(A, B, C, D, h), 1.); }`));
  floor.renderOrder = 1; floor.frustumCulled = false; root.add(floor);
  const R = rng(3), V = (...a) => new THREE.Vector3(...a);
  const motes = Array.from({ length: 6 }, (_, i) => { const ph = i / 6, a = i * 2.3 + R(), r = .7 + .5 * R();
    return t => { const n = (ph + t) % 1; if (n > .8) return null; return { p: V(Math.cos(a) * r, .2 + n * 1.5, Math.sin(a) * r), v: V(0, 1, 0), s: .07 * (1 - n * .4), len: .14, heat: .95 - n * .4 }; }; });
  const B = new Bits(root, motes, C);
  return t => { const rot = t * Math.PI / 4; ring.rotation.y = -rot; U.T.value = t;
    P.forEach(p => { const d = p.a + rot - t * 6.2832; p.g.U.k.value = .32 * ((.5 + .5 * Math.cos(d)) ** 4); }); B.update(t); };
}

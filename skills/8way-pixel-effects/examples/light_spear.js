import { THREE, Bits, layer, rgb, clamp, easeOut, rng } from '8way-pixel-effects';
// Light spear: a winged spear of light plunges into the target, flashes a ring on the ground, then breaks into its parts.
export const info = { title: 'Light spear', place: 'target', cell: 128, frames: 16, fps: 18, loop: false, center: [0, 1.3, 0], time: i => .02 + i * .038 };
const C = { A: rgb(.07, .14, .42), B: rgb(.33, .55, .95), C: rgb(.74, .90, 1.), D: rgb(1., 1., 1.) };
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
  const spear = new THREE.Group(); spear.rotation.z = .38; spear.scale.setScalar(1.2); root.add(spear);
  const body = new THREE.Group(); body.rotation.y = .7; spear.add(body);
  const parts = [], add = (geo, x, y, z, rz, rx = 0) => { const g = solid(body, geo, C); g.position.set(x, y, z); g.rotation.set(rx, 0, rz); parts.push({ g, o: g.position.clone() }); };
  add(new THREE.OctahedronGeometry(1, 0).scale(.26, .5, .26), 0, .38, 0, 0);
  for (let i = 0; i < 3; i++) add(new THREE.CylinderGeometry(.13, .13, .5, 6), 0, .98 + i * .52, 0, 0);
  for (const s of [-1, 1]) for (let j = 0; j < 3; j++)
    add(new THREE.OctahedronGeometry(1, 0).scale(.12, .56 - j * .1, .22), 0, 1.75 + j * .16, s * (.22 + j * .02), 0, s * (1.15 - j * .25));
  const U = { ...C, e: { value: 0 }, fade: { value: 0 } };
  const ring = new THREE.Mesh(new THREE.PlaneGeometry(3, 3).rotateX(-Math.PI / 2).translate(0, .01, 0), layer(U, `varying vec2 q; void main(){ q = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, `
    uniform vec3 A, B, C, D; uniform float e, fade; varying vec2 q;
    void main(){ float r = length(q), n = fbm(q * 1.5 + 2.), R = 1.35 * e, w = .2;
      float f = 1. - abs(r - R) / w; if (r < R * .45) f = max(f, (.35 - r / max(R, .01)) * 3. * (1. - fade * 2.));
      f -= fade * 2. * (1.2 - n); if (f < .05 || e < .05) discard;
      gl_FragColor = vec4(ramp(A, B, C, D, clamp(.25 + f * .5 + n * .2, 0., 1.)), 1.); }`));
  ring.renderOrder = 1; ring.frustumCulled = false; root.add(ring);
  const R = rng(8), V = (...a) => new THREE.Vector3(...a);
  const bits = Array.from({ length: 0 }, (_, i) => { const a = i / 10 * 6.28, v = V(Math.cos(a) * (1.6 + R()), 1.5 + 1.5 * R(), Math.sin(a) * (1.6 + R())), L = .25 + .15 * R();
    return t => { const q = t - .14, n = q / L; if (q < 0 || n > 1) return null; const p = V(0, .1, 0).addScaledVector(v, q); p.y -= 6 * q * q; return { p, v: V(v.x, v.y - 12 * q, v.z), s: .075 * (1 - n * .4), len: .2, heat: 1 - n * .5 }; }; });
  const B = new Bits(root, bits, C);
  const dir = new THREE.Vector3(-Math.sin(.38), Math.cos(.38), 0);
  return t => { const d = .6 * (1 - easeOut(t / .14, 1.6)) - .22; spear.position.copy(dir).multiplyScalar(d);
    const br = clamp((t - .5) / .27);
    parts.forEach(p => { p.g.position.copy(p.o);
      const q = Math.max(0, t - .5); p.g.position.x += Math.sin(p.o.y * 7) * q * 1.6; p.g.position.z += Math.cos(p.o.y * 5) * q * 1.6; p.g.position.y += q * .8;
      p.g.scale.setScalar(Math.max(1e-4, 1 - br)); p.g.U.k.value = t > .13 && t < .24 ? .3 : 0; });
    U.e.value = easeOut((t - .13) / .22); U.fade.value = clamp((t - .4) / .3); B.update(t); };
}

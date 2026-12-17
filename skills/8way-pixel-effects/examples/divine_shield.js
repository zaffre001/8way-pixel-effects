import { THREE, Bits, layer, rgb, clamp, easeOut, rng } from '8way-pixel-effects';
// Divine shield: a large kite shield appears in front, takes a blow, rings out kite-shaped waves, then crumbles away.
export const info = { title: 'Divine shield', place: 'caster', cell: 128, frames: 16, fps: 18, loop: false, center: [.5, 1.2, 0], time: i => .02 + i * .05 };
const F = { A: rgb(.09, .13, .32), B: rgb(.34, .45, .72), C: rgb(.72, .80, .94), D: rgb(1., 1., 1.) };
const G = { A: rgb(.32, .16, .03), B: rgb(.82, .56, .14), C: rgb(1., .85, .40), D: rgb(1., 1., .82) };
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
const kite = s => { const k = new THREE.Shape(); k.moveTo(-.52 * s, .5 * s); k.quadraticCurveTo(0, .7 * s, .52 * s, .5 * s); k.lineTo(.47 * s, -.05 * s);
  k.quadraticCurveTo(.32 * s, -.62 * s, 0, -1.08 * s); k.quadraticCurveTo(-.32 * s, -.62 * s, -.47 * s, -.05 * s); k.closePath(); return k; };
const ex = (sh, d) => new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: false, curveSegments: 6 });
export function create(root) {
  const shield = new THREE.Group(); root.add(shield);
  const S = [solid(shield, ex(kite(1), .1), G), solid(shield, ex(kite(.82), .1).translate(0, .03, .07), F),
    solid(shield, new THREE.BoxGeometry(.13, .86, .09).translate(0, .02, .2), G), solid(shield, new THREE.BoxGeometry(.56, .13, .09).translate(0, .18, .2), G)];
  const RU = { ...G, fade: { value: 0 } }, rings = [];
  for (let i = 0; i < 3; i++) { const sh = kite(1); sh.holes.push(kite(.86)); const u = { ...RU, n: { value: 0 } };
    const m = new THREE.Mesh(ex(sh, .06), layer(u, `varying vec2 p; void main(){ p = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, `
      uniform vec3 A, B, C, D; uniform float n; varying vec2 p; void main(){ float k = fbm(p * 3. + ${i * 7}.); if (n <= 0. || k < n * 1.1 - .1) discard; gl_FragColor = vec4(ramp(A, B, C, D, clamp(.95 - n * .5 + (k - .5) * .2, 0., 1.)), 1.); }`));
    m.renderOrder = 5; m.frustumCulled = false; shield.add(m); rings.push({ m, u, b: .1 + i * .09 }); }
  const R = rng(2), V = (...a) => new THREE.Vector3(...a);
  const bits = Array.from({ length: 10 }, (_, i) => { const a = i / 10 * 6.28, v = V(Math.cos(a) * 2.2, Math.sin(a) * 2.2 + .5, 1 + R()), L = .2 + .15 * R();
    return t => { const q = t - .1, n = q / L; if (q < 0 || n > 1) return null; return { p: V(0, .1, .25).addScaledVector(v, q), v, s: .07 * (1 - n * .4), len: .18, heat: 1 - n * .5 }; }; });
  const B = new Bits(shield, bits, G);
  const Q = new THREE.Quaternion(), cam = new THREE.Vector3();
  return t => { root.getWorldQuaternion(Q); cam.set(0, 0, 1).applyQuaternion(Q.invert());
    const nx = .45 + cam.x, nz = cam.z, a = Math.atan2(nx, nz), q = t - .1, hit = q > 0 ? -.12 * Math.exp(-q * 14) * Math.cos(q * 45) : 0;
    shield.rotation.y = a; shield.position.set(.72 + Math.sin(a) * hit, 1.42, Math.cos(a) * hit);
    const pop = easeOut(t / .08, 2), fade = clamp((t - .55) / .25); shield.scale.setScalar(Math.max(1e-4, pop * 1.3));
    S.forEach(s => { s.U.fade.value = fade; s.U.k.value = q > 0 && q < .08 ? .35 : 0; });
    rings.forEach(r => { const z = t - r.b, n = z / .4; r.u.n.value = z < 0 || n > 1 ? 0 : Math.max(.01, n); r.m.scale.setScalar(1.08 + easeOut(clamp(n), 2) * .55); r.m.position.z = -.02; });
    B.update(t); };
}

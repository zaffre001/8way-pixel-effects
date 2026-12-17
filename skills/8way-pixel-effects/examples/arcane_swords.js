import { THREE, Bits, layer, rgb, clamp, easeOut, rng } from '8way-pixel-effects';
// Arcane swords: a fan of light swords appears one by one in the air, holds, then each launches forward and shatters.
export const info = { title: 'Arcane swords', place: 'caster', cell: 128, frames: 16, fps: 16, loop: false, center: [.55, 1.35, 0], time: i => .02 + i * .041 };
const VS = `varying vec3 v; void main(){ vec4 m = modelViewMatrix * vec4(position, 1.); v = m.xyz; gl_Position = projectionMatrix * m; }`;
const LIT = `uniform vec3 A, B, C, D; uniform float K; varying vec3 v; void main(){ vec3 n = normalize(cross(dFdx(v), dFdy(v))); if (n.z < 0.) n = -n;
  float l = dot(n, normalize(vec3(-.55, .62, .50))); float h = l < .12 ? .12 : l < .45 ? .36 : l < .80 ? .64 : .92; gl_FragColor = vec4(ramp(A, B, C, D, clamp(h + K, 0., 1.)), 1.); }`;
const OVS = `void main(){ vec4 m = modelViewMatrix * vec4(position, 1.); m.xyz += normalize((modelViewMatrix * vec4(normal, 0.)).xyz) * .036; gl_Position = projectionMatrix * m; }`;
// One lit mesh plus a dark back face one dot thicker behind it
const solid = (geo, C, k = 0) => { geo = geo.index ? geo.toNonIndexed() : geo; geo.computeVertexNormals(); const g = new THREE.Group(); g.U = { ...C, K: { value: k } };
  const m = new THREE.Mesh(geo, layer(g.U, VS, LIT, { depthWrite: true, side: THREE.FrontSide })), o = new THREE.Mesh(geo, layer({ A: C.A }, OVS, `uniform vec3 A; void main(){ gl_FragColor = vec4(A * .6, 1.); }`, { depthWrite: true, side: THREE.BackSide }));
  m.renderOrder = 4; o.renderOrder = 3; m.frustumCulled = o.frustumCulled = false; g.add(o, m); return g; };
export function create(root) {
  const C = { A: rgb(.10, .10, .40), B: rgb(.34, .44, .95), C: rgb(.66, .86, 1.), D: rgb(.96, 1., 1.) };
  const G = { A: rgb(.32, .16, .04), B: rgb(.84, .58, .14), C: rgb(1., .86, .40), D: rgb(1., 1., .86) };
  const R = rng(12), V = (...a) => new THREE.Vector3(...a), sw = [];
  for (let j = -2; j <= 2; j++) { const s = new THREE.Group(); root.add(s);
    s.add(solid(new THREE.ConeGeometry(.26, 1.7, 4).rotateY(Math.PI / 4).scale(1, 1, .8).rotateZ(-Math.PI / 2).translate(.3, 0, 0), C));
    s.add(solid(new THREE.BoxGeometry(.14, .14, .6).translate(-.75, 0, 0), G));
    s.add(solid(new THREE.BoxGeometry(.14, .12, .5).translate(-.55, 0, 0), G, -.1));
    const home = V(-.2 - .12 * Math.abs(j), 1.35 + .34 * j, j * .14), b = (j + 2) * .05, go = .42 + Math.abs(j) * .035;
    sw.push({ s, home, b, go, hit: go + .14 }); }
  const bits = []; sw.forEach(w => { for (let k = 0; k < 3; k++) { const v = V(.8 + R() * 1.0, R() * 2 - .6, R() * 2 - 1), sz = .1 + R() * .04;
    bits.push(t => { const q = t - w.hit, n = q / .16; if (q < 0 || n > 1) return null; const p = V(w.home.x + .8, w.home.y * .8, w.home.z * .7).addScaledVector(v, q); p.y -= 3 * q * q; return { p, v, s: sz * (1 - n * .5), len: sz * 2.6, heat: .95 - n * .5 }; }); } });
  const B = new Bits(root, bits, C);
  return t => { sw.forEach(w => { const a = easeOut((t - w.b) / .09, 2), q = clamp((t - w.go) / (w.hit - w.go)), f = q * q;
      w.s.visible = a > .1 && t < w.hit; w.s.scale.set(a * (1 + f * .6), a, a);
      w.s.position.set(w.home.x + .8 * f, w.home.y - w.home.y * .2 * f, w.home.z * (1 - .3 * f)); w.s.position.y += (1 - a) * .3; });
    B.update(t); };
}

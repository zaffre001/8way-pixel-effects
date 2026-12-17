import { THREE, Bits, layer, rgb, rng } from '8way-pixel-effects';
// Air bullet: a squeezed lens of air flies forward, shedding pressure rings that widen and thin out behind it. Loops seamlessly.
export const info = { title: 'Air bullet', place: 'projectile', cell: 64, frames: 8, fps: 16, loop: true, center: [-.32, 0, 0], time: i => i / 8 };
export function create(root) {
  const V = (...a) => new THREE.Vector3(...a), R = rng(9);
  const C = { A: rgb(.12, .26, .40), B: rgb(.44, .74, .86), C: rgb(.80, .96, 1.), D: rgb(1., 1., 1.) };
  const lit = (f) => layer({ ...C, k: { value: 0 } }, `varying vec3 v; void main(){ vec4 m = modelViewMatrix * vec4(position, 1.); v = m.xyz; gl_Position = projectionMatrix * m; }`, /* glsl */`
    uniform vec3 A, B, C, D; uniform float k; varying vec3 v;
    void main(){ vec3 n = normalize(cross(dFdx(v), dFdy(v))); if (n.z < 0.) n = -n; float l = dot(n, normalize(vec3(-.55, .62, .5)));
      float h = l < .1 ? .2 : l < .45 ? .42 : l < .78 ? .68 : .95; gl_FragColor = vec4(ramp(A, B, C, D, clamp(h + k, 0., 1.)), 1.); }`, { depthWrite: true, side: THREE.FrontSide });
  const ol = layer({ A: C.A }, `void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position + normal * .036, 1.); }`, `uniform vec3 A; void main(){ gl_FragColor = vec4(A * .6, 1.); }`, { depthWrite: true, side: THREE.BackSide });
  const add = (g, m, o) => { const a = new THREE.Mesh(g, m), b = new THREE.Mesh(g, o); a.renderOrder = 3; b.renderOrder = 2; a.frustumCulled = b.frustumCulled = false; const G = new THREE.Group(); G.add(a, b); root.add(G); return G; };
  const lensGeo = new THREE.SphereGeometry(1, 16, 10); lensGeo.scale(.17, .34, .34);
  const lens = add(lensGeo, lit(), ol); lens.position.x = .2;
  const ringGeo = new THREE.TorusGeometry(.28, .075, 6, 24).rotateY(Math.PI / 2).rotateX(.25).rotateY(.75);
  const rings = Array.from({ length: 3 }, (_, i) => ({ g: add(ringGeo, lit(), ol), ph: i / 3 }));
  const sp = Array.from({ length: 5 }, (_, i) => { const ph = i / 5, a = i * 1.26 + R(), w = .42;
    return t => { const n = (ph + t) % 1; if (n < .1 || n > .8) return null; return { p: V(.15 - n * 1.1, Math.sin(a) * w, Math.cos(a) * w), v: V(-1, 0, 0), s: .045, len: .16 * (1 - n) + .05, heat: .75 - n * .4 }; }; });
  const B = new Bits(root, sp, C);
  return t => { const b = 1 + .05 * Math.sin(t * Math.PI * 4); lens.scale.set(1 / b, b, b);
    rings.forEach(r => { const n = (r.ph + t) % 1; r.g.visible = n < .85; const s = .75 + n * .7; r.g.position.x = .02 - n * 1.0; r.g.scale.set(1.0 - n * .45, s, s); });
    B.update(t); };
}

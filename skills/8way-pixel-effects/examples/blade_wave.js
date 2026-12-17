import { THREE, Bits, layer, rgb, clamp, rng } from '8way-pixel-effects';
// Blade wave: an upright solid crescent of sword energy flies forward rocking and pulsing as streaks of energy stream off its back. Loops; the game moves it.
export const info = { title: 'Blade wave', place: 'projectile', cell: 64, frames: 8, fps: 14, loop: true, center: [-.4, .05, 0], time: i => i / 8 };
const VS = `varying vec3 v; void main(){ vec4 m = modelViewMatrix * vec4(position, 1.); v = m.xyz; gl_Position = projectionMatrix * m; }`;
const FS = `uniform vec3 A, B, C, D; uniform float k; varying vec3 v;
  void main(){ vec3 n = normalize(cross(dFdx(v), dFdy(v))); if (n.z < 0.) n = -n; float l = dot(n, normalize(vec3(-.55, .62, .5)));
    float h = l < .1 ? .18 : l < .45 ? .42 : l < .8 ? .7 : .95; gl_FragColor = vec4(ramp(A, B, C, D, clamp(h + k, 0., 1.)), 1.); }`;
export function create(root) {
  const C = { A: rgb(.05, .14, .30), B: rgb(.16, .52, .78), C: rgb(.55, .92, .98), D: rgb(.96, 1., 1.) };
  const sh = new THREE.Shape(), K = 24, out = [], inn = [];
  for (let i = 0; i <= K; i++) { const a = (i / K * 2 - 1) * 1.35, w = .3 * Math.cos(a / 1.35 * Math.PI / 2) ** .8; out.push([Math.cos(a) * .72, Math.sin(a) * .72]); inn.push([Math.cos(a) * (.72 - w) - w * .3, Math.sin(a) * (.72 - w * .6)]); }
  out.forEach(([x, y], i) => i ? sh.lineTo(x, y) : sh.moveTo(x, y)); inn.reverse().forEach(([x, y]) => sh.lineTo(x, y));
  const geo = new THREE.ExtrudeGeometry(sh, { depth: .26, bevelEnabled: true, bevelThickness: .06, bevelSize: .03, bevelSegments: 1 }).translate(-.42, 0, -.13);
  const U = { ...C, k: { value: 0 } }, g = new THREE.Group();
  const m = new THREE.Mesh(geo, layer(U, VS, FS, { depthWrite: true, side: THREE.FrontSide })), o = new THREE.Mesh(geo, layer({ A: C.A }, `void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position + normal * .05, 1.); }`, `uniform vec3 A; void main(){ gl_FragColor = vec4(A * .6, 1.); }`, { depthWrite: true, side: THREE.BackSide }));
  m.renderOrder = 3; o.renderOrder = 0; g.add(o, m); g.scale.setScalar(1.15); root.add(g);
  const R = rng(8), V = (x, y, z) => new THREE.Vector3(x, y, z);
  const bits = Array.from({ length: 5 }, (_, i) => { const ph = i / 5, y = (i / 4 - .5) * 1.3 + (R() - .5) * .15, z = (R() - .5) * .3;
    return t => { const n = (ph + t) % 1; return { p: V(-.35 - n * .9, y * (1 - n * .35), z), v: V(-1, 0, 0), s: .09 * (1 - n * .6), len: .38 * (1 - n) + .06, heat: .9 - n * .6 }; }; });
  const Bt = new Bits(root, bits, C);
  return t => { const w = Math.sin(t * Math.PI * 2);
    g.rotation.set(.25 + w * .22, Math.cos(t * Math.PI * 2) * .25, 0); g.position.x = w * .08; U.k.value = .1 * Math.sin(t * Math.PI * 4);
    Bt.update(t); };
}

import { THREE, Bits, layer, rgb, clamp, easeOut, rng, lerp } from '8way-pixel-effects';
// Chain sweep: a chain of solid steel links with a spiked weight swings in a low arc across the front, then drops and breaks apart link by link.
export const info = { title: 'Chain sweep', place: 'caster', cell: 128, frames: 16, fps: 20, loop: false, center: [.25, .4, 0], time: i => .02 + i * .04 };
const SWING = .22, A0 = 120, A1 = -105, NL = 13, rad = Math.PI / 180;
const VS = `varying vec3 v; void main(){ vec4 m = modelViewMatrix * vec4(position, 1.); v = m.xyz; gl_Position = projectionMatrix * m; }`;
const FS = `uniform vec3 A, B, C, D; uniform float k; varying vec3 v;
  void main(){ vec3 n = normalize(cross(dFdx(v), dFdy(v))); if (n.z < 0.) n = -n; float l = dot(n, normalize(vec3(-.55, .62, .5)));
    float h = l < .1 ? .14 : l < .45 ? .4 : l < .8 ? .66 : .93; gl_FragColor = vec4(ramp(A, B, C, D, clamp(h + k, 0., 1.)), 1.); }`;
export function create(root) {
  const U = { A: rgb(.08, .08, .15), B: rgb(.40, .44, .56), C: rgb(.72, .77, .88), D: rgb(1., .97, .88), k: { value: 0 } };
  const mat = layer(U, VS, FS, { depthWrite: true, side: THREE.FrontSide }), omat = layer({ A: U.A }, `void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position + normal * .035, 1.); }`, `uniform vec3 A; void main(){ gl_FragColor = vec4(A * .6, 1.); }`, { depthWrite: true, side: THREE.BackSide });
  const part = geo => { const g = new THREE.Group(), m = new THREE.Mesh(geo, mat), o = new THREE.Mesh(geo, omat); m.renderOrder = 3; o.renderOrder = 2; g.add(o, m); root.add(g); return g; };
  const link = new THREE.TorusGeometry(.13, .055, 4, 10).scale(1.5, 1, 1);
  const links = Array.from({ length: NL }, () => part(link)), ball = part(new THREE.IcosahedronGeometry(.24, 0));
  const R = rng(17), V = (x, y, z) => new THREE.Vector3(x, y, z), drop = links.map(() => ({ v: V((R() - .5) * 1.2, .6 + R(), (R() - .5) * 1.2), d: R() * .1 }));
  const Q = new THREE.Quaternion(), Qr = new THREE.Quaternion(), X = V(1, 0, 0);
  const sp = { A: rgb(.4, .12, .02), B: rgb(.95, .55, .15), C: rgb(1., .88, .5), D: rgb(1., 1., .9) };
  const bits = Array.from({ length: 9 }, (_, i) => { const f = .2 + .75 * i / 9, a = lerp(A0, A1, f) * rad, born = SWING * f, o = V(Math.cos(a) * 1.9, .05, Math.sin(a) * 1.9), v = V(Math.sin(a), .9, -Math.cos(a)).multiplyScalar(-1.6 - R());
    return t => { const q = t - born, n = q / .2; if (q < 0 || n > 1) return null; return { p: o.clone().addScaledVector(v, q), v, s: .05, len: .14 * (1 - n * .5), heat: 1 - n * .6 }; }; });
  const Bt = new Bits(root, bits, sp);
  // the weight leads (index NL) and the links trail behind it along the circle; at rest they bunch up behind the caster
  const pos = (i, t) => { const head = lerp(A0, A1, easeOut(t / SWING, 2)), a = Math.min(head + (NL - i) * 9.5, 160) * rad, r = 1.55 - (NL - i) * .012;
    return V(Math.cos(a) * r, .32 + Math.sin(i * 1.3) * .03, Math.sin(a) * r); };
  return t => { const br = t - SWING - .12;
    for (let i = 0; i <= NL; i++) { const g = i < NL ? links[i] : ball, p = pos(i, Math.min(t, SWING + .15)), dn = pos(Math.min(i + 1, NL), Math.min(t, SWING + .15)).sub(p), d = drop[Math.min(i, NL - 1)];
      const q = Math.max(0, br - (NL - i) * .012 - d.d), s = Math.max(.001, 1 - q / .22);
      if (dn.lengthSq() < 1e-6) dn.set(1, 0, 0); Q.setFromUnitVectors(X, dn.normalize()); Qr.setFromAxisAngle(X, i % 2 ? Math.PI / 2 : .25); g.quaternion.copy(Q).multiply(Qr);
      g.position.copy(p).addScaledVector(d.v, q); g.position.y = Math.max(.06, g.position.y - 4 * q * q); g.scale.setScalar(s); g.visible = q < .22; }
    U.k.value = t < SWING ? .08 : 0; Bt.update(t); };
}

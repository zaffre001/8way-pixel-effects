import { THREE, Bits, layer, rgb, clamp, rng, lerp } from '8way-pixel-effects';
// Bite: an upper and a lower row of fangs slam shut on the target, a snap flash bursts, and the teeth fly apart.
export const info = { title: 'Bite', place: 'target', cell: 64, frames: 8, fps: 18, loop: false, center: [0, .9, 0], time: i => .02 + i * .048 };
const SHUT = .1, rad = Math.PI / 180;
const VS = `varying vec3 v; void main(){ vec4 m = modelViewMatrix * vec4(position, 1.); v = m.xyz; gl_Position = projectionMatrix * m; }`;
const FS = `uniform vec3 A, B, C, D; uniform float k; varying vec3 v;
  void main(){ vec3 n = normalize(cross(dFdx(v), dFdy(v))); if (n.z < 0.) n = -n; float l = dot(n, normalize(vec3(-.55, .62, .5)));
    float h = l < .1 ? .12 : l < .45 ? .4 : l < .8 ? .66 : .92; gl_FragColor = vec4(ramp(A, B, C, D, clamp(h + k, 0., 1.)), 1.); }`;
const OVS = `void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position + normal * .04, 1.); }`;
export function create(root) {
  const bone = { A: rgb(.24, .08, .12), B: rgb(.78, .70, .58), C: rgb(.95, .91, .80), D: rgb(1., 1., .96), k: { value: 0 } };
  const gum = { A: rgb(.22, .02, .08), B: rgb(.58, .08, .16), C: rgb(.88, .28, .30), D: rgb(1., .7, .6), k: { value: 0 } };
  const solid = (geo, U) => { const g = new THREE.Group(), m = new THREE.Mesh(geo, layer(U, VS, FS, { depthWrite: true, side: THREE.FrontSide })), o = new THREE.Mesh(geo, layer({ A: U.A }, OVS, `uniform vec3 A; void main(){ gl_FragColor = vec4(A * .6, 1.); }`, { depthWrite: true, side: THREE.BackSide }));
    m.renderOrder = 3; o.renderOrder = 2; g.add(o, m); return g; };
  const jaws = [1, -1].map(s => { const j = new THREE.Group(); root.add(j);
    const arc = solid(new THREE.TorusGeometry(.55, .09, 4, 16, 150 * rad).rotateX(-Math.PI / 2).rotateY(-75 * rad), gum); arc.position.x = -.1; j.add(arc);
    const fangs = Array.from({ length: 7 }, (_, i) => { const a = lerp(-66, 66, i / 6) * rad, long = i === 1 || i === 5 ? 1.35 : 1, h = .36 * long;
      const f = solid(new THREE.ConeGeometry(.1, h, 4).translate(0, -h / 2, 0).rotateY(.6), bone); if (s < 0) f.rotation.x = Math.PI;
      f.userData = { x: Math.cos(a) * .55 - .1, z: Math.sin(a) * .55, a }; j.add(f); return f; });
    return { j, s, arc, fangs }; });
  const R = rng(9), V = (x, y, z) => new THREE.Vector3(x, y, z);
  const fl = { A: rgb(.5, .05, .1), B: rgb(.95, .3, .2), C: rgb(1., .8, .5), D: rgb(1., 1., .95) };
  const bits = Array.from({ length: 8 }, (_, i) => { const a = i / 8 * 6.28 + .3, v = V(Math.cos(a) * .5 + .3, Math.sin(a), Math.cos(a) * .9).normalize().multiplyScalar(2.0), s = i % 2 ? .07 : .09;
    return t => { const q = t - SHUT, n = q / .16; if (q < 0 || n > 1) return null; return { p: V(.15, .9, 0).addScaledVector(v, .1 + q * .9), v, s: s * (1 - n * .5), len: .3 * (1 - n * .6), heat: 1 - n * .6 }; }; });
  const Bt = new Bits(root, bits, fl);
  return t => { const c = clamp(t / SHUT) ** 2, br = clamp((t - .19) / .26);
    bone.k.value = t > SHUT && t < SHUT + .06 ? .25 : 0;
    jaws.forEach(({ j, s, arc, fangs }) => { j.position.y = s > 0 ? lerp(1.56, 1.2, c) + br * .15 : lerp(.2, .57, c) - br * .12;
      arc.scale.setScalar(Math.max(.001, 1 - br * 1.4));
      fangs.forEach((f, i) => { const d = f.userData, q = Math.max(0, br - i * .03), out = q * .55, sc = Math.max(.001, 1 - q * 1.15);
        f.position.set(d.x + Math.cos(d.a) * out, s * (R && q * .3), d.z + Math.sin(d.a) * out); f.scale.setScalar(sc); }); });
    Bt.update(t); };
}

import { THREE, Bits, layer, rgb, rng } from '8way-pixel-effects';
// Arrow: a solid wooden arrow with a steel head and red fletching flies forward, leaving a short wake of air streaks. Loops; the game moves it.
export const info = { title: 'Arrow', place: 'projectile', cell: 64, frames: 8, fps: 16, loop: true, center: [-.4, 0, 0], time: i => i / 8 };
const PARTS = [
  [p => new THREE.CylinderGeometry(.055 + p, .055 + p, 1.25 + 2 * p, 6).rotateZ(-Math.PI / 2).translate(-.37, 0, 0), [.22, .11, .05], [.55, .33, .15], [.78, .56, .28], [.95, .82, .55]],
  [p => new THREE.CylinderGeometry(0, .14 + p, .34 + 3 * p, 4).rotateZ(-Math.PI / 2).translate(.42, 0, 0), [.14, .16, .24], [.46, .52, .62], [.78, .84, .90], [1, 1, 1]],
  [p => merge(new THREE.BoxGeometry(.38 + 2 * p, .32 + 2 * p, .035 + 2 * p), new THREE.BoxGeometry(.38 + 2 * p, .035 + 2 * p, .32 + 2 * p)).translate(-.8, 0, 0), [.32, .03, .06], [.78, .12, .14], [.97, .42, .32], [1, .86, .72]]];
function merge(...gs) { const a = []; gs.forEach(g => a.push(...g.toNonIndexed().attributes.position.array)); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(a, 3)); return g; }
const VS = `varying vec3 v; void main(){ vec4 m = modelViewMatrix * vec4(position, 1.); v = m.xyz; gl_Position = projectionMatrix * m; }`;
const FS = `uniform vec3 A, B, C, D; varying vec3 v;
  void main(){ vec3 n = normalize(cross(dFdx(v), dFdy(v))); if (n.z < 0.) n = -n; float l = dot(n, normalize(vec3(-.55, .62, .50)));
    gl_FragColor = vec4(ramp(A, B, C, D, l < .12 ? .12 : l < .45 ? .38 : l < .80 ? .66 : .92), 1.); }`;
export function create(root) {
  const arrow = new THREE.Group(); root.add(arrow);
  PARTS.forEach(([g, a, b, c, d]) => {
    const m = new THREE.Mesh(g(0), layer({ A: rgb(...a), B: rgb(...b), C: rgb(...c), D: rgb(...d) }, VS, FS, { depthWrite: true, side: THREE.FrontSide }));
    const o = new THREE.Mesh(g(.034), layer({ A: rgb(...a) }, `void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, `uniform vec3 A; void main(){ gl_FragColor = vec4(A * .6, 1.); }`, { depthWrite: true, side: THREE.BackSide }));
    m.renderOrder = 3; o.renderOrder = 2; m.frustumCulled = o.frustumCulled = false; arrow.add(m, o); });
  const R = rng(3), V = (...a) => new THREE.Vector3(...a);
  const wake = Array.from({ length: 6 }, (_, i) => { const ph = i / 6, a = i * 2.3 + R(), w = .13 + .08 * R();
    return t => { const n = (ph + t) % 1; if (n > .7) return null; const r = w * (1 + n);
      return { p: V(-.95 - n * .55, Math.sin(a) * r, Math.cos(a) * r), v: V(-1, 0, 0), s: .045, len: .22 * (1 - n) + .06, heat: .85 - n * .5 }; }; });
  const B = new Bits(root, wake, { A: rgb(.30, .36, .46), B: rgb(.62, .70, .80), C: rgb(.86, .92, .98), D: rgb(1, 1, 1) });
  return t => { arrow.rotation.x = t * Math.PI * 2; arrow.position.y = .02 * Math.sin(t * Math.PI * 4); B.update(t); };
}

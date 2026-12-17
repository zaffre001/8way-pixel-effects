import { THREE, Bits, layer, rgb, clamp, rng } from '8way-pixel-effects';
// Arrow rain: a volley of solid arrows falls at a slant into the area ahead, sticks in the ground with a puff of dirt, then splinters away.
export const info = { title: 'Arrow rain', place: 'caster', cell: 128, frames: 16, fps: 18, loop: false, center: [1.4, .95, 0], time: i => .02 + i * .045 };
const PARTS = [
  [p => new THREE.CylinderGeometry(.055 + p, .055 + p, 1.05 + 2 * p, 6).rotateZ(-Math.PI / 2).translate(-.3, 0, 0), [.22, .11, .05], [.55, .33, .15], [.78, .56, .28], [.95, .82, .55]],
  [p => new THREE.CylinderGeometry(0, .14 + p, .32 + 3 * p, 4).rotateZ(-Math.PI / 2).translate(.38, 0, 0), [.14, .16, .24], [.46, .52, .62], [.78, .84, .90], [1, 1, 1]],
  [p => merge(new THREE.BoxGeometry(.34 + 2 * p, .3 + 2 * p, .035 + 2 * p), new THREE.BoxGeometry(.34 + 2 * p, .035 + 2 * p, .3 + 2 * p)).translate(-.66, 0, 0), [.06, .16, .10], [.18, .48, .30], [.50, .78, .52], [.90, 1, .80]]];
function merge(...gs) { const a = []; gs.forEach(g => a.push(...g.toNonIndexed().attributes.position.array)); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(a, 3)); return g; }
const VS = `varying vec3 v; void main(){ vec4 m = modelViewMatrix * instanceMatrix * vec4(position, 1.); v = m.xyz; gl_Position = projectionMatrix * m; }`;
const FS = `uniform vec3 A, B, C, D; varying vec3 v;
  void main(){ vec3 n = normalize(cross(dFdx(v), dFdy(v))); if (n.z < 0.) n = -n; float l = dot(n, normalize(vec3(-.55, .62, .50)));
    gl_FragColor = vec4(ramp(A, B, C, D, l < .12 ? .12 : l < .45 ? .38 : l < .80 ? .66 : .92), 1.); }`;
export function create(root) {
  const R = rng(17), V = (...a) => new THREE.Vector3(...a), RR = (a, b) => a + (b - a) * R(), N = 9;
  const dir = V(.55, -1, .22).normalize(), Q = new THREE.Quaternion().setFromUnitVectors(V(1, 0, 0), dir);
  const list = Array.from({ length: N }, (_, i) => { const P = V(RR(.6, 2.15), 0, RR(-.85, .85)); return { P, c: P.clone().addScaledVector(dir, -.32), tl: .08 + i * .034 + RR(0, .02), e: .5 + i * .022 }; });
  let IM = null;
  const meshes = PARTS.map(([g, a, b, c, d]) => {
    const m = new THREE.InstancedMesh(g(0), layer({ A: rgb(...a), B: rgb(...b), C: rgb(...c), D: rgb(...d) }, VS, FS, { depthWrite: true, side: THREE.FrontSide }), N);
    const o = new THREE.InstancedMesh(g(.034), layer({ A: rgb(...a) }, `void main(){ gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }`, `uniform vec3 A; void main(){ gl_FragColor = vec4(A * .6, 1.); }`, { depthWrite: true, side: THREE.BackSide }), N);
    if (!IM) IM = m.instanceMatrix; m.instanceMatrix = o.instanceMatrix = IM; m.renderOrder = 3; o.renderOrder = 2; m.frustumCulled = o.frustumCulled = false; root.add(m, o); return m; });
  const bits = [];
  list.forEach(a => { for (let k = 0; k < 3; k++) { const v = V(RR(-1, 1), RR(1.2, 2.2), RR(-1, 1)), s = RR(.05, .07);
      bits.push(t => { const q = t - a.tl, n = q / .2; if (q < 0 || n > 1) return null; const p = a.P.clone().addScaledVector(v, q); p.y = Math.max(.03, p.y + .03 - 6 * q * q); return { p, v, s, len: s * 1.6, heat: .55 - n * .3 }; }); }
    for (let k = 0; k < 3; k++) { const f = .2 + k * .3, v = V(RR(-.8, .8), RR(.8, 1.6), RR(-.8, .8)), s = RR(.06, .08);
      bits.push(t => { const q = t - a.e, n = q / .18; if (q < 0 || n > 1) return null; const p = a.c.clone().addScaledVector(dir, -(f - .3) * 1.2).addScaledVector(v, q); p.y -= 5 * q * q; return { p, v: dir, s: s * (1 - n * .4), len: .2 * (1 - n * .5), heat: .7 - n * .3 }; }); } });
  const B = new Bits(root, bits, { A: rgb(.20, .11, .05), B: rgb(.50, .34, .18), C: rgb(.74, .58, .36), D: rgb(.92, .82, .62) });
  const M = new THREE.Matrix4(), S = V(1, 1, 1), Z = V(0, 0, 0);
  return t => { list.forEach((a, i) => { const k = clamp((t - a.tl + .1) / .1), on = t > a.tl - .1 && t < a.e;
      if (!on) M.compose(Z, Q, Z); else M.compose(a.c.clone().addScaledVector(dir, -.8 * (1 - k)), Q, S);
      meshes[0].setMatrixAt(i, M); });
    meshes[0].instanceMatrix.needsUpdate = true; B.update(t); };
}

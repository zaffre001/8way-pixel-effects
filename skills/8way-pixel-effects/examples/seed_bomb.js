import { THREE, Bits, layer, rgb, clamp, lerp, easeOut, rng } from '8way-pixel-effects';
// Seed bomb: a pod swells and throbs, bursts into four husks that peel open, and flings a spray of hard seeds that bounce and shrink.
export const info = { title: 'Seed bomb', place: 'target', cell: 128, frames: 16, fps: 18, loop: false, center: [0, .65, 0], time: i => .02 + i * .042 };
// Faceted solid: one tone per face, light fixed at the top left, and a dark back face one dot thicker behind it.
const VS = `varying vec3 v; void main(){ vec4 p = vec4(position, 1.);
#ifdef USE_INSTANCING
p = instanceMatrix * p;
#endif
vec4 m = modelViewMatrix * p; v = m.xyz; gl_Position = projectionMatrix * m; }`;
const FS = `uniform vec3 A, B, C, D; uniform float k; varying vec3 v; void main(){ vec3 n = normalize(cross(dFdx(v), dFdy(v))); if (n.z < 0.) n = -n;
float l = dot(n, normalize(vec3(-.55, .62, .5))); float h = l < .12 ? .1 : l < .45 ? .36 : l < .8 ? .66 : .95; gl_FragColor = vec4(ramp(A, B, C, D, clamp(h + k, 0., 1.)), 1.); }`;
const VO = `void main(){ vec4 p = vec4(position, 1.); vec3 n = normal;
#ifdef USE_INSTANCING
p = instanceMatrix * p; n = mat3(instanceMatrix) * n;
#endif
vec3 N = mat3(modelMatrix) * n; float L = length(N); vec4 w = modelMatrix * p; w.xyz += N / max(L, 1e-6) * .036; gl_Position = L < 1e-6 ? vec4(9., 9., 9., 1.) : projectionMatrix * viewMatrix * w; }`;
function solid(parent, geo, col, n = 0, k = 0, side = THREE.FrontSide) {
  const mk = (mat, o) => { const m = n ? new THREE.InstancedMesh(geo, mat, n) : new THREE.Mesh(geo, mat); m.frustumCulled = false; m.renderOrder = o; return m; };
  const body = mk(layer({ ...col, k: { value: k } }, VS, FS, { depthWrite: true, side }), 3);
  const line = mk(layer({ A: col.A }, VO, `uniform vec3 A; void main(){ gl_FragColor = vec4(A * .62, 1.); }`, { depthWrite: true, side: THREE.BackSide }), 2);
  if (n) { line.instanceMatrix = body.instanceMatrix; parent.add(line); } else body.add(line);
  parent.add(body); return body;
}
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = V(), Dv = V(), Pv = V(), HIDE = new THREE.Matrix4().makeScale(0, 0, 0);
// Unit cylinder or cone (height 1 along Y) stretched from a to b with radius r
const seg = (a, b, r) => { Dv.subVectors(b, a); const L = Dv.length(); Q.setFromUnitVectors(UP, Dv.divideScalar(L || 1)); return M.compose(Pv.addVectors(a, b).multiplyScalar(.5), Q, S.set(r, L + r * .5, r)); };
export function create(root) {
  const P = { A: rgb(.2, .16, .04), B: rgb(.55, .5, .14), C: rgb(.8, .74, .3), D: rgb(1, .96, .66) };
  const Sd = { A: rgb(.15, .07, .03), B: rgb(.44, .24, .1), C: rgb(.7, .45, .2), D: rgb(.95, .76, .46) };
  const husks = [0, 1, 2, 3].map(j => { const g = new THREE.Group(); root.add(g); const h = solid(g, new THREE.SphereGeometry(1, 6, 8, j * Math.PI / 2, Math.PI / 2), P, 0, 0, THREE.DoubleSide);
    h.scale.set(.5, .68, .5); h.position.y = .68; return { g, h, a: j * Math.PI / 2 + Math.PI / 4 }; });
  const NS = 12, R = rng(14), seeds = solid(root, new THREE.IcosahedronGeometry(1, 0), Sd, NS);
  const sd = Array.from({ length: NS }, (_, i) => { const a = i / NS * 6.283 + R() * .4, sp = 2.4 + R() * 1.4; return { v: V(Math.cos(a) * sp, 2.2 + R() * 1.8, Math.sin(a) * sp * .9), s: .1 + R() * .04, rot: V(R(), R(), R()).normalize() }; });
  const bits = Array.from({ length: 8 }, (_, i) => { const v = V(R() - .5, R() * .6, R() - .5).normalize().multiplyScalar(3.5), p0 = V(0, .7, 0);
    return t => { const q = t - .22, n = q / .16; if (q < 0 || n > 1) return null; return { p: p0.clone().addScaledVector(v, q), v, s: .05, len: .16 * (1 - n) + .05, heat: 1 - n * .5 }; }; });
  const B = new Bits(root, bits, P), E = V(), X = V(1, 0, 0);
  return t => { const pre = clamp(t / .22), swell = .75 + .3 * easeOut(pre) + .07 * Math.sin(pre * 20) * pre, open = easeOut((t - .22) / .14, 2), k = clamp((t - .42) / .26);
    husks.forEach(o => { const ax = V(-Math.sin(o.a), 0, Math.cos(o.a)); o.g.quaternion.setFromAxisAngle(ax, -open * 1.75);
      o.g.position.set(Math.cos(o.a) * open * .35, 0, Math.sin(o.a) * open * .35); o.g.scale.setScalar(t < .22 ? swell : (1 - k * .7)); o.g.visible = k < .9; });
    sd.forEach((o, i) => { const q = t - .22; if (q < 0 || k > .9) { seeds.setMatrixAt(i, HIDE); return; }
      const fall = Math.min(q, .32), p = V(0, .7, 0).addScaledVector(o.v, Math.min(q, .32) * .9); p.y = Math.max(.08, .7 + o.v.y * fall - 9 * fall * fall);
      Q.setFromAxisAngle(o.rot, q * 14); const s = o.s * (1 - k * .6); seeds.setMatrixAt(i, M.compose(p, Q, S.set(s * 1.4, s, s))); });
    seeds.instanceMatrix.needsUpdate = true; B.update(t); };
}

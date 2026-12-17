import { THREE, Bits, layer, rgb, clamp, lerp, easeOut, rng } from '8way-pixel-effects';
// Flower bloom: a closed bud pushes up from the ground and opens into a wide flower, sheds a rising spiral of pollen, then its petals fall away.
export const info = { title: 'Flower bloom', place: 'target', cell: 128, frames: 16, fps: 16, loop: false, center: [0, .55, 0], time: i => .02 + i * .055 };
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
function petalGeo(len, wid) { const g = new THREE.SphereGeometry(1, 12, 6), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), u = (x + 1) / 2, w = Math.sin(Math.PI * Math.pow(u, .7)) / Math.max(Math.sqrt(1 - x * x), .05);
    p.setXYZ(i, u * len, y * .07 + z * z * .1 * w * w, z * wid * Math.min(w, 2)); }
  g.computeVertexNormals(); return g; }
export function create(root) {
  const Pt = { A: rgb(.2, .07, .36), B: rgb(.5, .3, .86), C: rgb(.76, .62, 1), D: rgb(.97, .93, 1) };
  const In = { A: rgb(.3, .1, .4), B: rgb(.82, .5, .92), C: rgb(.97, .78, 1), D: rgb(1, .97, 1) };
  const Y = { A: rgb(.4, .22, .04), B: rgb(.9, .66, .12), C: rgb(1, .88, .32), D: rgb(1, 1, .78) };
  const NO = 6, NI = 5, outer = solid(root, petalGeo(1.35, .42), Pt, NO, 0, THREE.DoubleSide), inner = solid(root, petalGeo(.8, .3), In, NI, 0, THREE.DoubleSide);
  const core = solid(root, new THREE.IcosahedronGeometry(.24, 1), Y); const E = new THREE.Euler(), R = rng(6);
  const place = (mesh, n, i, a, pitch, s, drop) => { E.set(0, -a, pitch, 'YZX'); Q.setFromEuler(E);
    mesh.setMatrixAt(i, s < .05 ? HIDE : M.compose(V(Math.cos(a) * (.08 + drop * .9), .08 - drop * .25, Math.sin(a) * (.08 + drop * .9)), Q, S.set(s, s, s))); };
  const bits = Array.from({ length: 12 }, (_, i) => { const b = .3 + i * .018, a0 = i * 2.1, r0 = .25 + R() * .2, s = .05 + .025 * R();
    return t => { const q = t - b, n = q / .42; if (q < 0 || n > 1) return null; const a = a0 + q * 7, r = r0 + q * 1.6; return { p: V(Math.cos(a) * r, .3 + q * 3.2, Math.sin(a) * r), v: V(-Math.sin(a), .6, Math.cos(a)), s: s * (1 - n * .4), len: s * 1.6, heat: 1 - n * .6 }; }; });
  const B = new Bits(root, bits, Y);
  return t => { const up = easeOut(t / .12, 2), open = easeOut((t - .12) / .2, 2), k = clamp((t - .55) / .3);
    for (let i = 0; i < NO; i++) { const a = i / NO * 6.283, kk = clamp(k * 1.6 - (i % 3) * .2), s = up * (1 - kk * .75) * (kk > .9 ? 0 : 1);
      place(outer, NO, i, a + kk * .5, lerp(1.45, .18, open) - kk * .25, s, kk); }
    for (let i = 0; i < NI; i++) { const a = (i + .5) / NI * 6.283, kk = clamp(k * 1.6 - .1 - (i % 2) * .2), s = up * (1 - kk * .75) * (kk > .9 ? 0 : 1);
      place(inner, NI, i, a - kk * .5, lerp(1.5, .7, easeOut((t - .18) / .2, 2)) - kk * .4, s, kk * .8); }
    outer.instanceMatrix.needsUpdate = inner.instanceMatrix.needsUpdate = true;
    core.position.set(0, .18, 0); core.scale.setScalar(Math.max(0, clamp((t - .14) / .1) * (1 + .25 * Math.sin(clamp((t - .28) / .12) * Math.PI)) * (1 - k))); core.visible = core.scale.x > .25; B.update(t); };
}

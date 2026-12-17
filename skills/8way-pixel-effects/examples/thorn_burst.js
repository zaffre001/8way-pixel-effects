import { THREE, Bits, layer, rgb, clamp, lerp, easeOut, rng } from '8way-pixel-effects';
// Thorn burst: a seed cracks and long thorns stab out in every direction, then each thorn snaps in two and the pieces fly apart and shrink.
export const info = { title: 'Thorn burst', place: 'target', cell: 128, frames: 8, fps: 18, loop: false, center: [0, .75, 0], time: i => .02 + i * .036 };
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
  const G = { A: rgb(.1, .12, .06), B: rgb(.32, .4, .14), C: rgb(.62, .7, .26), D: rgb(.94, .95, .62) };
  const Sd = { A: rgb(.22, .06, .1), B: rgb(.56, .16, .2), C: rgb(.86, .38, .3), D: rgb(1, .78, .6) };
  const R = rng(3), C0 = V(0, .75, 0), N = 9;
  const th = Array.from({ length: N }, (_, i) => { const a = i * 2.39996 + R() * .3, y = lerp(-.35, .8, ((i * .618) % 1)), c = Math.sqrt(1 - y * y);
    return { d: V(Math.cos(a) * c, y, Math.sin(a) * c), L: 1.35 + R() * .45, r: .18 + R() * .05, spin: V(R() - .5, R() - .5, R() - .5).normalize() }; });
  const cone = new THREE.ConeGeometry(1, 1, 5).translate(0, .5, 0), stub = new THREE.CylinderGeometry(.55, 1, 1, 5).translate(0, .5, 0);
  const tips = solid(root, cone, G, N), bases = solid(root, stub, G, N, -.08), seed = solid(root, new THREE.IcosahedronGeometry(.34, 0), Sd);
  seed.position.copy(C0);
  const bits = Array.from({ length: 8 }, (_, i) => { const v = V(R() - .5, R() * .8 + .2, R() - .5).normalize().multiplyScalar(3 + R() * 2), s = .05;
    return t => { const n = t / .25; if (n > 1) return null; return { p: C0.clone().addScaledVector(v, t), v, s, len: .14 * (1 - n) + .05, heat: 1 - n * .6 }; }; });
  const B = new Bits(root, bits, Sd), E = V();
  return t => { const g = easeOut(t / .07, 3), k = clamp((t - .17) / .24);
    seed.scale.setScalar(t < .05 ? 1 + t * 6 : Math.max(0, 1.3 - k * 2.5)); seed.visible = seed.scale.x > .2; seed.rotation.set(t * 4, t * 6, 0);
    th.forEach((o, i) => { if (k > .93) { tips.setMatrixAt(i, HIDE); bases.setMatrixAt(i, HIDE); return; }
      const L = o.L * g, cut = .5, sh = 1 - k * .5;
      Q.setFromUnitVectors(UP, o.d); bases.setMatrixAt(i, M.compose(E.copy(C0).addScaledVector(o.d, .15 - k * .1), Q, S.set(o.r * sh, (L * cut) * sh, o.r * sh)));
      const q2 = new THREE.Quaternion().setFromAxisAngle(o.spin, k * 2.2).multiply(Q);
      tips.setMatrixAt(i, M.compose(E.copy(C0).addScaledVector(o.d, .15 + L * cut + k * .5), q2, S.set(o.r * .95 * sh, L * (1 - cut) * sh, o.r * .95 * sh))); });
    tips.instanceMatrix.needsUpdate = bases.instanceMatrix.needsUpdate = true; B.update(t); };
}

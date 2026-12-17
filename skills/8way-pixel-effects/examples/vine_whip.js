import { THREE, Bits, layer, rgb, clamp, lerp, easeOut, rng } from '8way-pixel-effects';
// Thorned vine: shoots forward along the ground, its tip rears up and cracks down, then it snaps into chunks that sink away.
export const info = { title: 'Vine whip', place: 'caster', cell: 128, frames: 16, fps: 20, loop: false, center: [1.6, .4, 0], time: i => .02 + i * .037 };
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
  const G = { A: rgb(.05, .17, .07), B: rgb(.2, .47, .15), C: rgb(.48, .74, .24), D: rgb(.85, .95, .52) };
  const T = { A: rgb(.24, .1, .05), B: rgb(.6, .34, .14), C: rgb(.88, .64, .3), D: rgb(1, .92, .68) };
  const N = 30, vine = solid(root, new THREE.CylinderGeometry(1, 1, 1, 6), G, N), thorn = solid(root, new THREE.ConeGeometry(1, 1, 4).translate(0, .5, 0), T, N);
  // Centre line of the vine at arc position s (0 base, 1 tip)
  const pt = (s, t) => { const hump = t < .16 ? easeOut(t / .16, 2) : t < .24 ? 1 - (t - .16) / .08 : .12 * Math.sin(clamp((t - .24) / .1) * Math.PI);
    return V(.25 + s * 3.0, .12 + 1.4 * s * s * s * hump, .5 * Math.sin(s * 4.4 - t * 5) * Math.pow(s, .7)); };
  const R = rng(4), bits = Array.from({ length: 9 }, (_, i) => { const v = V(R() * 1.6 - .3, 1.4 + R() * 1.4, (R() - .5) * 2.6), s = .045 + .03 * R(), x = 2.2 + R() * 1.1;
    return t => { const q = t - .24, n = q / .3; if (q < 0 || n > 1) return null; const p = V(x, .1, 0).addScaledVector(v, q); p.y = Math.max(.04, p.y - 5 * q * q); return { p, v: V(v.x, v.y - 10 * q, v.z), s, len: s * 2.2, heat: .9 - n * .5 }; }; });
  const B = new Bits(root, bits, G);
  return t => { const grow = easeOut(t / .2, 2), k = clamp((t - .36) / .26);
    for (let i = 0; i < N; i++) { const s0 = i / N, s1 = (i + 1) / N, gap = i % 5 === 4 && k > 0;
      if (s1 > grow + .02 || gap || k > .92) { vine.setMatrixAt(i, HIDE); thorn.setMatrixAt(i, HIDE); continue; }
      const c = Math.floor(i / 5), sink = V((c - 2.5) * .25 * k, -.06 * k, (c % 2 ? .3 : -.3) * k), a = pt(s0, t).add(sink), b = pt(s1, t).add(sink);
      const r = lerp(.16, .075, s0) * (1 - k * .55); vine.setMatrixAt(i, seg(a, b, r));
      const d = V().subVectors(b, a).normalize(), side = i % 2 ? 1 : -1, o = V(-d.z * side, .55, d.x * side).normalize();
      Q.setFromUnitVectors(UP, o); thorn.setMatrixAt(i, M.compose(a.addScaledVector(o, r * .7), Q, S.set(r * .55, r * 2.1, r * .55))); }
    vine.instanceMatrix.needsUpdate = thorn.instanceMatrix.needsUpdate = true; B.update(t); };
}
